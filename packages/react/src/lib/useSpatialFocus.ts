// Arrow keys across a whole page: what a row, a grid or any other control did not use moves the
// focus to the nearest stop in that direction. The geometry is the page's own, read when a key is
// pressed, so nothing has to be registered and a page that changes needs no bookkeeping.
import type React from 'react';
import { useMemo, useRef } from 'react';

export type SpatialDirection = 'up' | 'down' | 'left' | 'right';

export interface SpatialFocusOptions {
  /**
   * Leaves every key alone: while the page is under something else, or is not the one in use. A function is
   * asked at each key (a player whose arrows are a D-pad's only while a remote is what is in use).
   */
  disabled?: boolean | (() => boolean);
}

/** What to spread on the page's root element. */
export interface SpatialFocusProps {
  onKeyDown: React.KeyboardEventHandler<HTMLElement>;
  onKeyDownCapture: React.KeyboardEventHandler<HTMLElement>;
}

const KEYS: Record<string, SpatialDirection> = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };
const FOCUSABLE = 'a[href], button, input, select, textarea, summary, [tabindex], [contenteditable=""], [contenteditable="true"]';
/**
 * Controls whose arrow keys are their own (a caret, a value). The arrows stop on one and go on past it; Enter
 * goes into it, and from then on its arrows are its own until Esc comes out of it. One that got the focus
 * another way (Tab, a click) keeps its arrows as always.
 */
const OWN_ARROWS =
  'input:not([type="checkbox"], [type="button"], [type="submit"], [type="reset"]), textarea, select, [contenteditable=""], [contenteditable="true"], [role="slider"], [role="spinbutton"], [role="combobox"], [role="textbox"], [role="searchbox"]';
/** Something open inside the page that keeps the keyboard to itself. */
const OWN_LAYER = '[role="dialog"], [role="alertdialog"], [role="menu"], [role="menubar"], [role="listbox"], [role="tree"], [role="grid"]';
/** Of those, what lies over the page and moves its own focus: a field in one is that one's to pass. */
const OVER = '[role="dialog"], [role="alertdialog"], [role="menu"]';
/** Of those, the ones Enter opens (a list of choices): there is nothing to go into, so they are only passed. */
const OPENS = 'select, [role="combobox"]:not(input)';
const TEXT = 'input, textarea, [contenteditable=""], [contenteditable="true"], [role="textbox"], [role="searchbox"]';
const STATE = 'data-ps-spatial-state';
const OUT = '[hidden], [inert], [aria-hidden="true"], [data-ps-spatial="skip"]';
const GROUP = '[data-ps-spatial="group"]';
const REGION = '[data-ps-spatial="region"]';
/** Sliders and the like, where Enter means nothing of its own: it goes in, and comes out again. */
const ENTER_LEAVES = '[role="slider"]:not(input), [role="spinbutton"]:not(input)';
/** Positions land a fraction of a pixel off on scaled displays. */
const SLACK = 1;

interface Box {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

interface Unit {
  /** What takes the focus. */
  entry: HTMLElement;
  box: Box;
  order: number;
}

const boxOf = (el: Element): Box => {
  const r = el.getBoundingClientRect();
  return { left: r.left, right: r.right, top: r.top, bottom: r.bottom };
};
const drawn = (box: Box) => box.right - box.left > 0 || box.bottom - box.top > 0;
const shown = (el: HTMLElement) =>
  typeof el.checkVisibility === 'function' ? el.checkVisibility({ visibilityProperty: true }) : true;

/**
 * Where a control that keeps its arrow keys stands: `passing` (the arrows stopped on it and go on), `entered`
 * (Enter went into it: its arrows are its own; Esc comes out, and from a slider Enter does too), or `null` (it
 * has the focus another way, or not at all).
 */
export type SpatialState = 'passing' | 'entered' | null;

/** Whether its arrow keys are its own: a field to type in, a slider and the like. */
export const keepsArrows = (el: Element | null | undefined): el is HTMLElement => !!el && el.matches(OWN_ARROWS);
/** Whether Enter opens it (a list of choices) rather than going into it. */
export const opensOnEnter = (el: Element): boolean => el.matches(OPENS);
/** Whether Enter comes out of it again once it was gone into: a slider. A remote may have no key for Esc. */
export const leavesOnEnter = (el: Element): boolean => el.matches(ENTER_LEAVES);

export function spatialStateOf(el: Element | null | undefined): SpatialState {
  const state = el?.getAttribute(STATE);
  return state === 'passing' || state === 'entered' ? state : null;
}

const watched = new WeakSet<Element>();

/** Says where a control that keeps its arrows stands. The mark goes when the focus leaves it. */
export function setSpatialState(el: HTMLElement, state: SpatialState): void {
  if (!state) return el.removeAttribute(STATE);
  el.setAttribute(STATE, state);
  if (watched.has(el)) return;
  watched.add(el);
  el.addEventListener('blur', () => el.removeAttribute(STATE));
}

/**
 * Sent from a control that was gone into with Enter or a gamepad's accept (never by typing); it bubbles. An app
 * may answer it: with an on-screen keyboard for a field, where there are no keys to type with.
 */
export const SPATIAL_ENTER_EVENT = 'ps-spatial-enter';

/** Goes into a control that keeps its arrows: they are its own from now on (`SpatialState`). */
export function enterSpatialControl(el: HTMLElement): void {
  setSpatialState(el, 'entered');
  el.dispatchEvent(new CustomEvent(SPATIAL_ENTER_EVENT, { bubbles: true }));
}

/** Whether the arrows may stop on it: it takes the focus with Tab and is not switched off. */
function isStop(el: HTMLElement, root: HTMLElement): boolean {
  if (el.tabIndex < 0 || el.matches(':disabled, [aria-disabled="true"]')) return false;
  const out = el.closest(OUT);
  return !out || !root.contains(out) || out === root;
}

const groupOf = (el: Element, root: HTMLElement): HTMLElement | null => {
  const group = el.closest<HTMLElement>(GROUP);
  return group && group !== root && root.contains(group) ? group : null;
};

/** The region an element is in, inside the root (`data-ps-spatial="region"`). */
const regionOf = (el: Element | null, root: HTMLElement): HTMLElement | null => {
  const region = el?.closest<HTMLElement>(REGION) ?? null;
  return region && region !== root && root.contains(region) ? region : null;
};

/**
 * Where the focus goes into a group: its one tab stop (the element it gave `tabindex="0"`, as a
 * row or a grid with a roving tab stop does), else the first thing in it that can take the focus.
 */
function entryOf(group: HTMLElement, root: HTMLElement): HTMLElement | null {
  const marked = Array.from(group.querySelectorAll<HTMLElement>('[tabindex="0"]')).find((el) => isStop(el, root));
  return marked ?? Array.from(group.querySelectorAll<HTMLElement>(FOCUSABLE)).find((el) => isStop(el, root)) ?? null;
}

/** Everything the arrows can stop on: each group once, with its whole box, and every other stop by itself. */
function unitsOf(root: HTMLElement, leaving: HTMLElement | null, from: Element | null): Unit[] {
  const units: Unit[] = [];
  const seen = new Set<HTMLElement>();
  let order = 0;
  for (const el of Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE))) {
    if (el.tabIndex < 0) continue;
    // What the focus is inside of (a player that takes the focus itself, around its controls) lies in every
    // direction at once: it is no place to move to.
    if (from && el !== from && el.contains(from)) continue;
    const group = groupOf(el, root);
    if (group) {
      if (seen.has(group)) continue;
      seen.add(group);
      if (group === leaving) continue;
      const entry = entryOf(group, root);
      const box = boxOf(group);
      if (entry && drawn(box) && shown(group)) units.push({ entry, box, order: order++ });
      continue;
    }
    if (el === from || !isStop(el, root)) continue;
    const box = boxOf(el);
    if (drawn(box) && shown(el)) units.push({ entry: el, box, order: order++ });
  }
  return units;
}

const gap = (aStart: number, aEnd: number, bStart: number, bEnd: number) => Math.max(0, bStart - aEnd, aStart - bEnd);

/**
 * The stop the focus moves to from `from`, or null when there is none that way. Up and down go to
 * the nearest line of stops, and on that line to the one most above or below where the focus is;
 * left and right only to a stop on the same line. From inside a group the search starts at the
 * group's edge: what is inside it is the group's own to move through. From inside a region the
 * stops of that region come first, and it is left only when it has none that way: a row scrolled
 * out of a page lies under the bar above the page, and would lose to the bar by distance. With
 * the focus outside the page, the first stop.
 */
export function nextSpatialStop(root: HTMLElement, direction: SpatialDirection, from: Element | null = root.ownerDocument.activeElement): HTMLElement | null {
  const inside = !!from && from !== root && root.contains(from);
  if (!inside) return unitsOf(root, null, null)[0]?.entry ?? null;

  const leaving = groupOf(from, root);
  const own = boxOf(from);
  const around = leaving ? boxOf(leaving) : own;
  const vertical = direction === 'up' || direction === 'down';
  // The line of travel is the focused element's; the edge to get past is its group's.
  const o: Box = vertical ? { left: own.left, right: own.right, top: around.top, bottom: around.bottom } : { left: around.left, right: around.right, top: own.top, bottom: own.bottom };

  const units = unitsOf(root, leaving, from);
  for (let region = regionOf(from, root); region; region = regionOf(region.parentElement, root)) {
    const part = region;
    const to = nearestOf(units.filter((unit) => part.contains(unit.entry)), o, direction);
    if (to) return to;
  }
  return nearestOf(units, o, direction);
}

/** Of these stops, the one an arrow goes to from the box `o`, or null when none lies that way. */
function nearestOf(units: Unit[], o: Box, direction: SpatialDirection): HTMLElement | null {
  const vertical = direction === 'up' || direction === 'down';
  const reach = units.flatMap((unit) => {
    const c = unit.box;
    const cx = (c.left + c.right) / 2;
    const cy = (c.top + c.bottom) / 2;
    const beyond = direction === 'down' ? cy > o.bottom - SLACK : direction === 'up' ? cy < o.top + SLACK : direction === 'right' ? cx > o.right - SLACK : cx < o.left + SLACK;
    if (!beyond) return [];
    const along = direction === 'down' ? c.top - o.bottom : direction === 'up' ? o.top - c.bottom : direction === 'right' ? c.left - o.right : o.left - c.right;
    const across = vertical ? gap(o.left, o.right, c.left, c.right) : gap(o.top, o.bottom, c.top, c.bottom);
    // Sideways only along one line: a stop above or below is Up's and Down's to reach.
    if (!vertical && across > 0) return [];
    return [{ unit, along: Math.max(0, along), across }];
  });
  if (!reach.length) return null;

  const nearest = reach.reduce((a, b) => (b.along < a.along ? b : a));
  // The stops on the nearest one's line; among them the one most in line with where the focus is.
  const n = nearest.unit.box;
  const line = vertical ? reach.filter((r) => gap(n.top, n.bottom, r.unit.box.top, r.unit.box.bottom) === 0) : reach;
  const best = line.reduce((a, b) => (b.across < a.across || (b.across === a.across && (b.along < a.along || (b.along === a.along && b.unit.order < a.unit.order))) ? b : a));
  return best.unit.entry;
}

/**
 * Moves the focus as an arrow key would and keeps it in view; returns the element that took it,
 * or null when there was nowhere to go. For another kind of input than the keyboard (a gamepad:
 * `performIntent`). A control that keeps its arrow keys is only passed: see `SpatialState`.
 */
export function moveSpatialFocus(root: HTMLElement, direction: SpatialDirection, from: Element | null = root.ownerDocument.activeElement): HTMLElement | null {
  const to = nextSpatialStop(root, direction, from);
  if (!to) return null;
  // `focusVisible` (where the browser knows it) shows the ring even when the last input was a pointer.
  to.focus({ preventScroll: true, focusVisible: true } as FocusOptions);
  if (keepsArrows(to)) setSpatialState(to, 'passing');
  // A group that fits on screen is shown whole (its `scroll-margin` can make room for a heading);
  // then the element itself, which in a row may still be off to a side.
  const group = groupOf(to, root);
  const view = root.ownerDocument.defaultView;
  if (group && view && group.getBoundingClientRect().height <= view.innerHeight) group.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
  to.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
  return to;
}

const plain = (e: React.KeyboardEvent) => !e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey;

/**
 * A radio button of a group that is one stop (chips, a segmented control): ← and → choose, and
 * that goes through all of them, so ↑ and ↓ are the page's (and choose nothing). A grid of radio buttons that
 * is not marked a group (swatches) keeps its four arrows.
 */
const radioOfGroup = (target: Element, root: HTMLElement): boolean => target.matches('[role="radio"]') && !!groupOf(target, root);

/**
 * Arrow keys for a whole page. Spread what it returns on the page's root element: an arrow key
 * that nothing inside used (a row's ← and →, a grid's four arrows, a menu's) moves the focus to
 * the nearest stop in that direction and scrolls it into view.
 *
 * A stop is anything Tab reaches. Mark an element `data-ps-spatial="group"` to make everything in
 * it one stop with the element's whole box (MediaRow, TitleGrid, HeroBanner, FilterChips and
 * SegmentedControl are): the focus
 * goes to its tab stop. Mark one `data-ps-spatial="skip"` to keep what is in it out of the arrows'
 * way (a row's "See all"); Tab still reaches it. Mark one `data-ps-spatial="region"` (AppShell's
 * page is) when the root is wider than it, with bars around: the arrows stay in the region while
 * it has somewhere to go, so a page that scrolls under a bar is walked to its top before the bar
 * takes the focus. Fields to type in, sliders and the like keep
 * their arrows, so the arrows only pass them: they stop on one and go on. Enter goes into it (so
 * does typing in a field), then its arrows are its own, and Esc comes out again (from a slider,
 * Enter too: a remote may have no other key). One that got the
 * focus with Tab or a click is as always: its arrows are its own. In a group of radio
 * buttons (FilterChips and SegmentedControl are groups) ← and → stay theirs and ↑ and ↓ move on.
 *
 * Never from a dialog, a menu or anything else drawn outside the root. `moveSpatialFocus` does
 * the same move for another kind of input.
 */
export function useSpatialFocus({ disabled = false }: SpatialFocusOptions = {}): SpatialFocusProps {
  const latest = useRef(disabled);
  latest.current = disabled;
  return useMemo(() => {
    const off = () => (typeof latest.current === 'function' ? latest.current() : latest.current);
    const directionOf = (e: React.KeyboardEvent<HTMLElement>): SpatialDirection | null => {
      if (off() || e.defaultPrevented || !plain(e)) return null;
      const direction = KEYS[e.key];
      const target = e.target as Element;
      // A key from a menu or a dialog drawn elsewhere reaches here through React, not the page.
      if (!direction || !(target instanceof Element) || target === e.currentTarget || !e.currentTarget.contains(target)) return null;
      const layer = target.closest(OWN_LAYER);
      if (layer && layer !== e.currentTarget && e.currentTarget.contains(layer)) return null;
      return direction;
    };
    /** A control that keeps its arrows, reached with them: true when the key was the page's. */
    const passed = (e: React.KeyboardEvent<HTMLElement>): boolean => {
      const target = e.target;
      if (off() || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return false;
      if (!(target instanceof HTMLElement) || !e.currentTarget.contains(target) || !keepsArrows(target)) return false;
      // A dialog inside the root (an app shell holds its dialogs) has arrows of its own.
      const over = target.closest(OVER);
      if (over && over !== e.currentTarget && e.currentTarget.contains(over)) return false;
      const state = spatialStateOf(target);
      if (state === 'entered') {
        if (e.shiftKey || !(e.key === 'Escape' || (e.key === 'Enter' && leavesOnEnter(target)))) return false;
        setSpatialState(target, 'passing');
        return true;
      }
      if (state !== 'passing') return false;
      const direction = e.shiftKey ? undefined : KEYS[e.key];
      if (direction) {
        moveSpatialFocus(e.currentTarget, direction, target);
        return true;
      }
      if (opensOnEnter(target)) return false;
      if (e.key === 'Enter' && !e.shiftKey) {
        enterSpatialControl(target);
        return true;
      }
      // Typing goes into a field by itself; the key is still the field's.
      if (e.key.length === 1 && target.matches(TEXT)) setSpatialState(target, 'entered');
      return false;
    };
    return {
      onKeyDownCapture: (e) => {
        if (passed(e)) {
          e.preventDefault();
          e.stopPropagation();
          return;
        }
        const direction = directionOf(e);
        if ((direction !== 'up' && direction !== 'down') || !radioOfGroup(e.target as Element, e.currentTarget)) return;
        // The key is the page's even with nowhere to go: at the top of a page ↑ must not choose another chip.
        moveSpatialFocus(e.currentTarget, direction, e.target as Element);
        e.preventDefault();
        e.stopPropagation();
      },
      onKeyDown: (e) => {
        const direction = directionOf(e);
        if (!direction || (e.target as Element).closest(OWN_ARROWS)) return;
        if (moveSpatialFocus(e.currentTarget, direction, e.target as Element)) e.preventDefault();
      },
    };
  }, []);
}
