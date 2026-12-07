// A gamepad as a source of intents: its buttons and its left stick become `InputIntent`s, held
// directions repeat as a held key does, and its right stick scrolls. Read with the browser's
// Gamepad API, only while the window has the keyboard, so a game played in another window with the
// same pad moves nothing here. A TV remote that a streaming client hands on as a gamepad (its
// arrows as the D-pad, OK as A) comes in the same way.
import { notePadInput, type InputIntent } from './intents';

/** The buttons of a pad with the standard layout, by their number (an Xbox pad's names). */
export const PAD_BUTTON = { a: 0, b: 1, x: 2, y: 3, lb: 4, rb: 5, lt: 6, rt: 7, view: 8, menu: 9, leftStick: 10, rightStick: 11, up: 12, down: 13, left: 14, right: 15 } as const;

/** What each button means, unless a `map` says otherwise. */
export const DEFAULT_PAD_MAP: Readonly<Record<number, InputIntent>> = {
  [PAD_BUTTON.a]: 'accept',
  [PAD_BUTTON.b]: 'back',
  [PAD_BUTTON.view]: 'back',
  [PAD_BUTTON.x]: 'play',
  [PAD_BUTTON.y]: 'menu',
  [PAD_BUTTON.menu]: 'options',
  [PAD_BUTTON.lb]: 'sectionPrevious',
  [PAD_BUTTON.rb]: 'sectionNext',
  [PAD_BUTTON.lt]: 'seekBack',
  [PAD_BUTTON.rt]: 'seekForward',
  [PAD_BUTTON.up]: 'up',
  [PAD_BUTTON.down]: 'down',
  [PAD_BUTTON.left]: 'left',
  [PAD_BUTTON.right]: 'right',
};

/** Held, these come again: the first after `REPEAT_FIRST_MS`, then every so many milliseconds. */
const REPEAT_EVERY_MS: Partial<Record<InputIntent, number>> = { up: 110, down: 110, left: 110, right: 110, seekBack: 250, seekForward: 250 };
export const REPEAT_FIRST_MS = 400;
/** The left stick counts as a direction past this, and stops counting under the second (so it does not flicker at the edge). */
const STICK_ON = 0.6;
const STICK_OFF = 0.4;
/** A trigger is pressed past this much of its travel. */
const TRIGGER_ON = 0.5;
/** The right stick scrolls past this, up to so many pixels a second. */
const SCROLL_DEAD = 0.2;
const SCROLL_PX_S = 1800;
/** Scrolling counts at most this much time a frame: a window that was hidden does not jump. */
const FRAME_CAP_MS = 50;

export interface PadIntent {
  /** A held button coming again, not its first press. */
  repeat: boolean;
  /** Which pad, by the browser's number for it. */
  pad: number;
}

export interface GamepadSourceOptions {
  onIntent: (intent: InputIntent, info: PadIntent) => void;
  /** The right stick, in pixels to scroll this frame. */
  onScroll?: (dx: number, dy: number) => void;
  /** What each button means: its number in the standard layout to an intent. Replaces `DEFAULT_PAD_MAP`. */
  map?: Readonly<Record<number, InputIntent>>;
  /** The pads, as `navigator.getGamepads()` gives them. For tests. */
  getGamepads?: () => readonly (Gamepad | null)[];
  /** Whether this window has the keyboard. Defaults to `document.hasFocus()`. */
  hasFocus?: () => boolean;
  /** The document that is marked as driven by a pad (`notePadInput`). Defaults to the global one; `null` marks none. */
  doc?: Document | null;
}

export interface GamepadSource {
  /** Starts watching for pads; reads them once a frame while there is one. */
  start: () => void;
  stop: () => void;
  /** Reads the pads once, as at the time `now` (milliseconds). `start` does this every frame. */
  poll: (now: number) => void;
  /**
   * Stops listening to the pads until what it returns is called: for a screen that shows what a pad
   * sends without acting on it. Buttons held meanwhile are not taken as presses afterwards.
   */
  suspend: () => () => void;
}

interface Held {
  intent: InputIntent;
  /** When it came last, and whether it has come again since its press. */
  last: number;
  repeated: boolean;
}

interface PadState {
  held: Map<string, Held>;
  /** Not until every button was let go: after the window got the keyboard back, or after a suspension. */
  armed: boolean;
}

const defaultPads = (): readonly (Gamepad | null)[] => (typeof navigator !== 'undefined' && typeof navigator.getGamepads === 'function' ? navigator.getGamepads() : []);

/** The left stick as a direction: the axis it is pushed along most, once past the threshold. */
function stickDirection(x: number, y: number, on: boolean): InputIntent | null {
  const threshold = on ? STICK_OFF : STICK_ON;
  if (Math.abs(x) < threshold && Math.abs(y) < threshold) return null;
  if (Math.abs(x) > Math.abs(y)) return x > 0 ? 'right' : 'left';
  return y > 0 ? 'down' : 'up';
}

const scrollBy = (value: number, ms: number) => {
  const size = Math.abs(value);
  if (size < SCROLL_DEAD) return 0;
  // Slow near the middle, fast at the edge.
  const part = (size - SCROLL_DEAD) / (1 - SCROLL_DEAD);
  return Math.sign(value) * part * part * SCROLL_PX_S * (ms / 1000);
};

/**
 * Reads gamepads and says what their buttons mean. Only pads with the standard layout are read
 * (every Xbox pad, and what Sunshine or Steam present, has it). A button's intent comes once when
 * it is pressed; a held direction or seek comes again like a held key. The left stick is the
 * D-pad; the right stick goes to `onScroll`.
 *
 * Nothing comes while the window does not have the keyboard, and after it gets it back a pad says
 * nothing until all its buttons were let go: a press meant for another window is never taken.
 */
export function createGamepadSource({ onIntent, onScroll, map = DEFAULT_PAD_MAP, getGamepads = defaultPads, hasFocus, doc }: GamepadSourceOptions): GamepadSource {
  const states = new Map<number, PadState>();
  const marked = doc === undefined ? (typeof document === 'undefined' ? null : document) : doc;
  const focused = hasFocus ?? (() => typeof document === 'undefined' || document.hasFocus());
  const entries = Object.entries(map).map(([button, intent]) => [Number(button), intent] as const);
  let suspended = 0;
  let lastPoll: number | null = null;
  let frame: number | null = null;
  let running = false;

  const emit = (intent: InputIntent, info: PadIntent) => {
    if (marked) notePadInput(marked);
    onIntent(intent, info);
  };

  const poll = (now: number) => {
    const ms = lastPoll === null ? 0 : Math.min(FRAME_CAP_MS, Math.max(0, now - lastPoll));
    lastPoll = now;
    const listening = suspended === 0 && focused();
    const came = new Set<InputIntent>();
    let dx = 0;
    let dy = 0;
    for (const pad of getGamepads()) {
      if (!pad || !pad.connected || pad.mapping !== 'standard') continue;
      // A pad seen for the first time is listened to at once: the press that made the browser show it was meant for this window.
      const state = states.get(pad.index) ?? { held: new Map<string, Held>(), armed: listening };
      states.set(pad.index, state);

      const down = new Map<string, InputIntent>();
      for (const [button, intent] of entries) {
        const b = pad.buttons[button];
        if (b && (b.pressed || b.value > TRIGGER_ON)) down.set(`b${button}`, intent);
      }
      const stick = stickDirection(pad.axes[0] ?? 0, pad.axes[1] ?? 0, state.held.has('stick'));
      if (stick) down.set('stick', stick);

      if (!listening) {
        state.armed = false;
        state.held.clear();
        continue;
      }
      if (!state.armed) {
        state.armed = !pad.buttons.some((b) => b.pressed) && !stick;
        continue;
      }
      for (const [key, intent] of down) {
        const held = state.held.get(key);
        if (!held || held.intent !== intent) {
          state.held.set(key, { intent, last: now, repeated: false });
          if (!came.has(intent)) emit(intent, { repeat: false, pad: pad.index });
          came.add(intent);
          continue;
        }
        const every = REPEAT_EVERY_MS[intent];
        if (every === undefined || now - held.last < (held.repeated ? every : REPEAT_FIRST_MS)) continue;
        held.last = now;
        held.repeated = true;
        if (!came.has(intent)) emit(intent, { repeat: true, pad: pad.index });
        came.add(intent);
      }
      for (const key of Array.from(state.held.keys())) if (!down.has(key)) state.held.delete(key);

      dx += scrollBy(pad.axes[2] ?? 0, ms);
      dy += scrollBy(pad.axes[3] ?? 0, ms);
    }
    if (onScroll && (dx !== 0 || dy !== 0)) {
      if (marked) notePadInput(marked);
      onScroll(dx, dy);
    }
  };

  const anyPad = () => getGamepads().some((pad) => !!pad && pad.connected);
  const tick = (now: number) => {
    frame = null;
    if (!running) return;
    poll(now);
    // Without a pad nothing runs: `gamepadconnected` starts it again.
    if (anyPad()) frame = requestAnimationFrame(tick);
    else lastPoll = null;
  };
  const wake = () => {
    if (running && frame === null && anyPad()) frame = requestAnimationFrame(tick);
  };

  return {
    start: () => {
      if (running || typeof window === 'undefined') return;
      running = true;
      window.addEventListener('gamepadconnected', wake);
      // A pad the browser already shows fires no event; and one that sleeps wakes with the window's focus.
      window.addEventListener('focus', wake);
      wake();
    },
    stop: () => {
      if (!running) return;
      running = false;
      window.removeEventListener('gamepadconnected', wake);
      window.removeEventListener('focus', wake);
      if (frame !== null) cancelAnimationFrame(frame);
      frame = null;
      lastPoll = null;
      states.clear();
    },
    poll,
    suspend: () => {
      suspended += 1;
      let done = false;
      return () => {
        if (done) return;
        done = true;
        suspended -= 1;
      };
    },
  };
}
