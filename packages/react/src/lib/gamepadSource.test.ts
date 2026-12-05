import { afterEach, describe, expect, it, vi } from 'vitest';
import { createGamepadSource, DEFAULT_PAD_MAP, PAD_BUTTON, REPEAT_FIRST_MS } from './gamepadSource';
import type { InputIntent } from './intents';

interface FakePad {
  index: number;
  connected: boolean;
  mapping: string;
  buttons: { pressed: boolean; value: number }[];
  axes: number[];
}

/** A pad with the standard layout and nothing pressed. */
const pad = (over: Partial<FakePad> = {}): FakePad => ({
  index: 0,
  connected: true,
  mapping: 'standard',
  buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })),
  axes: [0, 0, 0, 0],
  ...over,
});
const hold = (p: FakePad, button: number, down = true) => {
  p.buttons[button] = { pressed: down, value: down ? 1 : 0 };
};

function setUp(pads: (FakePad | null)[], more: { focused?: () => boolean; map?: Record<number, InputIntent> } = {}) {
  const seen: string[] = [];
  const scrolled: [number, number][] = [];
  const source = createGamepadSource({
    onIntent: (intent, info) => seen.push(`${intent}${info.repeat ? '+' : ''}`),
    onScroll: (dx, dy) => scrolled.push([Math.round(dx), Math.round(dy)]),
    getGamepads: () => pads as unknown as (Gamepad | null)[],
    hasFocus: more.focused ?? (() => true),
    map: more.map,
    doc: null,
  });
  return { source, seen, scrolled };
}

afterEach(() => {
  document.documentElement.removeAttribute('data-ps-input');
});

describe('createGamepadSource', () => {
  it('says each button once when it is pressed, by the standard layout', () => {
    const p = pad();
    const { source, seen } = setUp([p]);
    source.poll(0);
    const order: [number, InputIntent][] = [
      [PAD_BUTTON.a, 'accept'],
      [PAD_BUTTON.b, 'back'],
      [PAD_BUTTON.view, 'back'],
      [PAD_BUTTON.x, 'play'],
      [PAD_BUTTON.y, 'menu'],
      [PAD_BUTTON.menu, 'options'],
      [PAD_BUTTON.lb, 'sectionPrevious'],
      [PAD_BUTTON.rb, 'sectionNext'],
    ];
    let now = 0;
    for (const [button] of order) {
      hold(p, button);
      source.poll((now += 16));
      // Held: nothing more, however long.
      source.poll((now += 2000));
      hold(p, button, false);
      source.poll((now += 16));
    }
    expect(seen).toEqual(order.map(([, intent]) => intent));
    expect(DEFAULT_PAD_MAP[PAD_BUTTON.leftStick]).toBeUndefined();
  });

  it('repeats a held direction like a held key, and a held trigger more slowly', () => {
    const p = pad();
    const { source, seen } = setUp([p]);
    source.poll(0);
    hold(p, PAD_BUTTON.down);
    source.poll(10);
    source.poll(10 + REPEAT_FIRST_MS - 1);
    expect(seen).toEqual(['down']);
    source.poll(10 + REPEAT_FIRST_MS);
    source.poll(10 + REPEAT_FIRST_MS + 109);
    source.poll(10 + REPEAT_FIRST_MS + 110);
    expect(seen).toEqual(['down', 'down+', 'down+']);
    hold(p, PAD_BUTTON.down, false);
    source.poll(1000);
    seen.length = 0;

    // A trigger counts once it is pulled past half.
    p.buttons[PAD_BUTTON.rt] = { pressed: false, value: 0.4 };
    source.poll(1100);
    expect(seen).toEqual([]);
    p.buttons[PAD_BUTTON.rt] = { pressed: false, value: 0.8 };
    source.poll(1116);
    source.poll(1116 + REPEAT_FIRST_MS);
    source.poll(1116 + REPEAT_FIRST_MS + 249);
    source.poll(1116 + REPEAT_FIRST_MS + 250);
    expect(seen).toEqual(['seekForward', 'seekForward+', 'seekForward+']);
  });

  it('reads the left stick as the D-pad: past the threshold, along the axis pushed most, without flicker', () => {
    const p = pad();
    const { source, seen } = setUp([p]);
    source.poll(0);
    p.axes = [0.5, 0.1, 0, 0];
    source.poll(16);
    expect(seen).toEqual([]);
    p.axes = [0.7, 0.3, 0, 0];
    source.poll(32);
    // Back under the threshold it was pushed past, but not under the lower one: still held, not pressed again.
    p.axes = [0.5, 0.1, 0, 0];
    source.poll(48);
    p.axes = [0.7, 0.1, 0, 0];
    source.poll(64);
    expect(seen).toEqual(['right']);
    // Rolled to another direction: that is a new press.
    p.axes = [0.2, -0.9, 0, 0];
    source.poll(80);
    p.axes = [0, 0, 0, 0];
    source.poll(96);
    p.axes = [-0.9, 0, 0, 0];
    source.poll(112);
    expect(seen).toEqual(['right', 'up', 'left']);
  });

  it('says a direction once when the stick and the D-pad both give it', () => {
    const p = pad();
    const { source, seen } = setUp([pad({ index: 1 }), p]);
    source.poll(0);
    p.axes = [0, 0.9, 0, 0];
    hold(p, PAD_BUTTON.down);
    source.poll(16);
    expect(seen).toEqual(['down']);
  });

  it('scrolls with the right stick: nothing near the middle, faster toward the edge, by the time that passed', () => {
    const p = pad();
    const { source, scrolled } = setUp([p]);
    source.poll(0);
    p.axes = [0, 0, 0, 0.15];
    source.poll(16);
    expect(scrolled).toEqual([]);
    p.axes = [0, 0, 0, 1];
    source.poll(32);
    p.axes = [0, 0, 0, -0.6];
    source.poll(48);
    // A long gap (the window was hidden) counts as one frame's worth, not as a jump.
    p.axes = [0, 0, 1, 0];
    source.poll(5048);
    expect(scrolled).toEqual([
      [0, 29],
      [0, -7],
      [90, 0],
    ]);
  });

  it('says nothing while the window does not have the keyboard, nor until the buttons were let go after', () => {
    let focus = false;
    const p = pad();
    const { source, seen } = setUp([p], { focused: () => focus });
    hold(p, PAD_BUTTON.a);
    source.poll(0);
    source.poll(16);
    // The window gets the keyboard while A is still held from the other window.
    focus = true;
    source.poll(32);
    source.poll(500);
    expect(seen).toEqual([]);
    hold(p, PAD_BUTTON.a, false);
    source.poll(516);
    hold(p, PAD_BUTTON.a);
    source.poll(532);
    expect(seen).toEqual(['accept']);
  });

  it('takes the press that made the browser show the pad', () => {
    const pads: (FakePad | null)[] = [null];
    const { source, seen } = setUp(pads);
    source.poll(0);
    const p = pad();
    hold(p, PAD_BUTTON.down);
    pads[0] = p;
    source.poll(16);
    expect(seen).toEqual(['down']);
  });

  it('can be suspended, and takes no button held through it', () => {
    const p = pad();
    const { source, seen } = setUp([p]);
    source.poll(0);
    const resume = source.suspend();
    hold(p, PAD_BUTTON.b);
    source.poll(16);
    resume();
    resume();
    source.poll(32);
    expect(seen).toEqual([]);
    hold(p, PAD_BUTTON.b, false);
    source.poll(48);
    hold(p, PAD_BUTTON.b);
    source.poll(64);
    expect(seen).toEqual(['back']);
  });

  it('reads only pads with the standard layout, and takes another map', () => {
    const odd = pad({ mapping: '' });
    const gone = pad({ index: 1, connected: false });
    const good = pad({ index: 2 });
    const { source, seen } = setUp([odd, gone, good], { map: { [PAD_BUTTON.a]: 'playPause' } });
    source.poll(0);
    for (const p of [odd, gone, good]) {
      hold(p, PAD_BUTTON.a);
      hold(p, PAD_BUTTON.b);
    }
    source.poll(16);
    expect(seen).toEqual(['playPause']);
  });

  it('marks the document as driven by a pad when something comes', () => {
    const p = pad();
    const source = createGamepadSource({ onIntent: () => {}, getGamepads: () => [p] as unknown as Gamepad[], hasFocus: () => true });
    source.poll(0);
    expect(document.documentElement.hasAttribute('data-ps-input')).toBe(false);
    hold(p, PAD_BUTTON.a);
    source.poll(16);
    expect(document.documentElement.getAttribute('data-ps-input')).toBe('pad');
  });

  it('reads the pads every frame once started, and not at all once stopped', () => {
    const frames: FrameRequestCallback[] = [];
    vi.stubGlobal('requestAnimationFrame', (run: FrameRequestCallback) => frames.push(run));
    vi.stubGlobal('cancelAnimationFrame', () => {
      frames.length = 0;
    });
    const p = pad();
    const { source, seen } = setUp([p]);
    source.start();
    source.start();
    expect(frames).toHaveLength(1);
    frames.shift()!(0);
    hold(p, PAD_BUTTON.x);
    frames.shift()!(16);
    expect(seen).toEqual(['play']);
    source.stop();
    expect(frames).toHaveLength(0);
    vi.unstubAllGlobals();
  });
});
