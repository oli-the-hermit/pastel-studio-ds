// What a person means, whatever they hold: a keyboard, a gamepad, a remote. A gamepad's buttons
// become intents (`gamepadSource`), and an intent is done here the way the components already
// know: as the key they listen for, sent to whatever has the focus. So a row, a grid, a menu or a
// dialog needs no code of its own for a gamepad.
import { enterSpatialControl, keepsArrows, leavesOnEnter, moveSpatialFocus, opensOnEnter, setSpatialState, spatialStateOf, type SpatialDirection } from './useSpatialFocus';

export type InputIntent =
  | SpatialDirection
  /** Press what has the focus (A, OK). */
  | 'accept'
  /** One layer back: close the menu or the dialog, leave the field, go back a page (B, Back). */
  | 'back'
  /** What else can be done with the thing that has the focus: its menu (Y, the menu key). */
  | 'menu'
  /** What belongs to the part of the page the focus is in: a row's "See all" (Menu). */
  | 'options'
  /** The quick action of the thing that has the focus, usually Play (X). */
  | 'play'
  | 'search'
  | 'playPause'
  | 'seekBack'
  | 'seekForward'
  | 'next'
  | 'previous'
  | 'sectionPrevious'
  | 'sectionNext';

const DIRECTION_KEYS: Record<SpatialDirection, string> = { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight' };
const isDirection = (intent: InputIntent): intent is SpatialDirection => intent in DIRECTION_KEYS;

/** Something that keeps the input to itself: a move never leaves it for the page around it. */
const LAYER = '[role="dialog"], [role="alertdialog"], [role="menu"], [role="listbox"]';
/** What opens over the page (a list of choices may be a part of the page; these never are). */
const OVERLAY = '[role="dialog"], [role="alertdialog"], [role="menu"]';
/** What Enter presses by itself in a browser. A key made here does not, so these are clicked. */
const PRESSED_BY_ENTER = 'button, a[href], summary, input[type="checkbox"], input[type="radio"], input[type="button"], input[type="submit"], input[type="reset"]';
const SCOPE = '[data-ps-intent-scope]';
/** When a menu that was asked for is looked for again, to give it the focus once it is in its place. */
const MENU_WAITS_MS = [0, 60, 200];
const INPUT = 'data-ps-input';

export interface IntentOptions {
  /**
   * The page the arrows move in when nothing open has the focus: what `useSpatialFocus` is spread
   * on. Asked each time, so it can be the page that shows now.
   */
  root?: () => HTMLElement | null;
  /** The document to act in. Defaults to the global one. */
  doc?: Document;
}

/** Not hidden, and not on its way out (a Popover that closes stays a moment, marked `is-leaving`). */
const usable = (el: Element) => !el.closest('[hidden], [inert], [aria-hidden="true"], .is-leaving');

/** What has the focus. In a menu that is closing, it is as good as nowhere. */
const focusedIn = (doc: Document): HTMLElement | null => {
  const el = doc.activeElement;
  return el instanceof HTMLElement && el !== doc.body && el.isConnected && usable(el) ? el : null;
};

/** The dialog or menu that is open on top. */
function openLayer(doc: Document): HTMLElement | null {
  const layers = Array.from(doc.querySelectorAll<HTMLElement>(OVERLAY)).filter(usable);
  return layers[layers.length - 1] ?? null;
}

/**
 * The dialog or menu that is open over what has the focus: a menu opened with a click leaves the
 * focus on the page under it. Nothing under it is to be moved to or pressed.
 */
function layerOver(el: HTMLElement | null, doc: Document): HTMLElement | null {
  const top = openLayer(doc);
  if (!top || (el && top.contains(el))) return null;
  // A list of choices opened from the layer is drawn after it, and is over it.
  const own = el?.closest(LAYER);
  if (own && top.compareDocumentPosition(own) & 4 /* DOCUMENT_POSITION_FOLLOWING */) return null;
  return top;
}

/**
 * Where the focus was when a menu was opened from there with `menu`: that element, then what it
 * is in, outward. A menu that closes takes the focus away with the row that was picked: the next
 * move or press brings it back here, or, when what was picked took the thing away (a tile marked
 * as watched leaves its row), to what is left nearest to it.
 */
let cameFrom: HTMLElement[] = [];
/** What `menu` was just pressed from, until its menu is seen to be open. */
let opener: HTMLElement | null = null;

/** Gives the focus to a layer that is open over it: to its first stop. False while it has none to show yet. */
function enter(over: HTMLElement): boolean {
  if (!moveSpatialFocus(over, 'down', null)) return false;
  if (opener) {
    cameFrom = [];
    for (let each: HTMLElement | null = opener; each && each !== each.ownerDocument.body; each = each.parentElement) cameFrom.push(each);
  }
  opener = null;
  return true;
}

/** Goes into the layer that is open over the focus, or back to where a menu was opened from. */
function settle(el: HTMLElement | null, { root, doc = document }: IntentOptions): boolean {
  const over = layerOver(el, doc);
  if (over) {
    enter(over);
    return true;
  }
  opener = null;
  if (el) {
    if (!el.closest(OVERLAY)) cameFrom = [];
    return false;
  }
  const trail = cameFrom;
  cameFrom = [];
  const at = trail.findIndex((each) => each.isConnected && each.ownerDocument === doc && usable(each));
  if (at < 0) return false;
  const left = trail[at];
  if (at === 0) {
    left.focus({ focusVisible: true } as FocusOptions);
    return focusedIn(doc) === left;
  }
  // Outside the page that shows, the page's own first stop is the better place: the caller's.
  const page = root?.();
  return (!page || (page !== left && page.contains(left))) && !!moveSpatialFocus(left, 'down', null);
}

/** More than zero while a key made here is on its way: it is the pad's, not a keyboard's. */
let sending = 0;

/**
 * Sends a key as if it had been pressed on `target` (the document's body without one): a `keydown`
 * and a `keyup` that every listener gets, React's too. Returns whether something used it (it called
 * `preventDefault`). What a browser does by itself on a real key (press a button, move a caret,
 * scroll) does not happen.
 */
export function sendKey(key: string, target?: Element | null, doc: Document = document): boolean {
  const to = target?.isConnected ? target : doc.body;
  const init: KeyboardEventInit = { key, bubbles: true, cancelable: true, composed: true };
  sending += 1;
  try {
    const used = !to.dispatchEvent(new KeyboardEvent('keydown', init));
    to.dispatchEvent(new KeyboardEvent('keyup', init));
    return used;
  } finally {
    sending -= 1;
  }
}

/**
 * The control an intent is for, from where the focus is: the nearest thing marked
 * `data-ps-intent="<intent>"` in the scope the focus is in, then in the scope around that. A scope
 * is an element marked `data-ps-intent-scope` (a TitleTile with its quick action and its menu, a
 * MediaRow with its "See all"). The mark may be on the control or on something around it.
 */
export function intentTarget(intent: InputIntent, from: Element | null): HTMLElement | null {
  for (let scope = from?.closest(SCOPE) ?? null; scope; scope = scope.parentElement?.closest(SCOPE) ?? null) {
    const marked = Array.from(scope.querySelectorAll<HTMLElement>(`[data-ps-intent~="${intent}"]`)).find((el) => el.closest(SCOPE) === scope && usable(el));
    if (!marked) continue;
    const control = controlOf(marked);
    if (control) return control;
  }
  return null;
}

/** The control a mark is on or around, when it can be pressed. */
function controlOf(marked: HTMLElement): HTMLElement | null {
  const control = marked.matches(PRESSED_BY_ENTER) ? marked : marked.querySelector<HTMLElement>(PRESSED_BY_ENTER);
  return control && !control.matches(':disabled, [aria-disabled="true"]') ? control : null;
}

/**
 * Asks for the menu a right-click on `el` opens, at its middle: what a browser does on the menu
 * key. Returns whether something answered (it called `preventDefault` to show a menu of its own).
 */
function askContextMenu(el: HTMLElement): boolean {
  const box = el.getBoundingClientRect();
  const at = { clientX: box.left + box.width / 2, clientY: box.top + box.height / 2 };
  return !el.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, composed: true, button: 2, ...at }));
}

/** Presses the control an intent is for (`intentTarget`); false when there is none here. */
export function pressIntentTarget(intent: InputIntent, from: Element | null): boolean {
  const control = intentTarget(intent, from);
  if (!control) return false;
  control.click();
  return true;
}

/** Whether a gamepad or a remote is what is in use now (`notePadInput`). */
export const padInUse = (doc: Document = document): boolean => doc.documentElement.getAttribute(INPUT) === 'pad';

let watching: WeakSet<Document> | undefined;

/**
 * Notes that a gamepad or a remote is in use: the document's root gets `data-ps-input="pad"`, which
 * shows the focus ring on whatever has the focus (a browser shows it by itself only after a key).
 * A pointer or a key of a keyboard takes the mark away again.
 */
export function notePadInput(doc: Document = document): void {
  doc.documentElement.setAttribute(INPUT, 'pad');
  watching ??= new WeakSet();
  if (watching.has(doc)) return;
  watching.add(doc);
  const clear = () => {
    if (!sending) doc.documentElement.removeAttribute(INPUT);
  };
  doc.addEventListener('pointerdown', clear, true);
  doc.addEventListener('keydown', clear, true);
}

function move(direction: SpatialDirection, options: IntentOptions): boolean {
  const { root, doc = document } = options;
  const el = focusedIn(doc);
  if (settle(el, options)) return true;
  const state = spatialStateOf(el);
  // A control the arrows only pass keeps none of them; any other gets the key first.
  if (state !== 'passing') {
    if (sendKey(DIRECTION_KEYS[direction], el, doc)) return true;
    // Gone into: the key was its own, used or not. And a key that moved the focus was used.
    if (state === 'entered' || focusedIn(doc) !== el) return true;
  }
  const within = el?.closest<HTMLElement>(LAYER) ?? root?.() ?? null;
  if (!within) return false;
  return !!moveSpatialFocus(within, direction, el && within.contains(el) ? el : null);
}

function accept(options: IntentOptions): boolean {
  const { doc = document } = options;
  const el = focusedIn(doc);
  if (settle(el, options)) return true;
  if (!el) return false;
  const state = spatialStateOf(el);
  if (state === 'passing' && keepsArrows(el) && !opensOnEnter(el)) {
    enterSpatialControl(el);
    return true;
  }
  // A slider that was gone into: accept comes out again (a remote may have no Back).
  if (state === 'entered' && leavesOnEnter(el)) {
    setSpatialState(el, 'passing');
    return true;
  }
  if (sendKey('Enter', el, doc)) return true;
  if (!el.isConnected || !el.matches(PRESSED_BY_ENTER) || el.matches(':disabled, [aria-disabled="true"]')) return false;
  el.click();
  return true;
}

function back({ doc = document }: IntentOptions): boolean {
  const el = focusedIn(doc);
  if (el && spatialStateOf(el) === 'entered') {
    setSpatialState(el, 'passing');
    return true;
  }
  if (sendKey('Escape', el ?? openLayer(doc), doc)) return true;
  // A dialog that Esc does not close (one with a form, so that nothing typed is lost by accident):
  // the focus goes to its way back, its Close button, and from there back presses it.
  const layer = el?.closest<HTMLElement>(OVERLAY) ?? openLayer(doc);
  const marked = layer && Array.from(layer.querySelectorAll<HTMLElement>('[data-ps-intent~="back"]')).find(usable);
  const way = marked && controlOf(marked);
  if (!way) return false;
  if (el === way) way.click();
  else way.focus({ focusVisible: true } as FocusOptions);
  return true;
}

/**
 * Does an intent the way the components already know, and says whether something took it:
 *
 * - a direction is the arrow key, sent to what has the focus; if nothing used it, the focus moves
 *   to the nearest stop that way (`moveSpatialFocus`) inside the dialog or menu that is open, else
 *   inside `root`. With the focus nowhere it goes to the first stop. With a dialog or a menu open
 *   over the focus (a menu opened with a click), it goes into that instead;
 * - `accept` is Enter, and a click on a button or a link (a made key presses nothing by itself);
 *   on a slider or a field the arrows stopped on, it goes into it (`SPATIAL_ENTER_EVENT` says so),
 *   and out of a slider again;
 * - `back` is Esc, and first comes out of a slider or a field that was gone into. In a dialog
 *   that Esc does not close it goes to what is marked `data-ps-intent="back"` (a Modal's Close
 *   button), and from there presses it;
 * - `menu`, `options` and `play` press the control marked for them near the focus
 *   (`intentTarget`); `menu` is else the menu key, which asks for the menu of a right-click. The
 *   menu that opens gets the focus, and once it has closed the next move or press gives it back to
 *   where it was;
 * - `search` is "/".
 *
 * The others (`playPause`, the seeks, `next`, `previous`, the sections) belong to the app: false.
 */
export function performIntent(intent: InputIntent, options: IntentOptions = {}): boolean {
  const doc = options.doc ?? document;
  if (isDirection(intent)) return move(intent, options);
  const el = focusedIn(doc);
  switch (intent) {
    case 'accept':
      return accept(options);
    case 'back':
      return back(options);
    case 'menu': {
      if (layerOver(el, doc)) return false;
      if (!el) return sendKey('ContextMenu', el, doc);
      // Its own menu button; else what the menu key of a keyboard does: the menu of a right-click.
      if (!pressIntentTarget(intent, el) && !sendKey('ContextMenu', el, doc) && !askContextMenu(el)) return false;
      // The menu that opened gets the focus, and the thing it is for gets it back afterwards. A
      // menu is drawn and then put in its place: it gets the focus once it is there, or with the
      // next move.
      opener = el;
      const into = () => {
        const over = opener === el && layerOver(focusedIn(doc), doc);
        if (over) enter(over);
      };
      into();
      if (opener) queueMicrotask(into);
      if (opener) for (const wait of MENU_WAITS_MS) setTimeout(into, wait);
      return true;
    }
    case 'options':
    case 'play':
      return !layerOver(el, doc) && pressIntentTarget(intent, el);
    case 'search':
      return sendKey('/', el, doc);
    default:
      return false;
  }
}

const scrolls = (el: Element, view: Window) => {
  const overflow = view.getComputedStyle(el).overflowY;
  return (overflow === 'auto' || overflow === 'scroll') && el.scrollHeight > el.clientHeight;
};

/**
 * Scrolls what the focus is in by this much (a gamepad's right stick): the nearest part around the
 * focus that scrolls, else the first such part of the dialog that is open, else of `root`. Returns
 * whether something could scroll.
 */
export function scrollFocused(dx: number, dy: number, { root, doc = document }: IntentOptions = {}): boolean {
  const view = doc.defaultView;
  if (!view) return false;
  // What is open over the page is what scrolls, wherever the focus is: in it, or still under it.
  const over = layerOver(focusedIn(doc), doc);
  const focused = over ? null : focusedIn(doc);
  const base = over ?? focused?.closest<HTMLElement>(OVERLAY) ?? root?.() ?? null;
  let target: Element | null = null;
  for (let el: Element | null = focused ?? base; el && el !== doc.body; el = el.parentElement) {
    if (scrolls(el, view)) {
      target = el;
      break;
    }
  }
  target ??= base ? (Array.from(base.querySelectorAll('*')).find((el) => scrolls(el, view)) ?? null) : null;
  if (!target) return false;
  target.scrollBy({ left: dx, top: dy });
  return true;
}
