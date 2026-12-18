import React, { forwardRef, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { IconChevronLeft, IconChevronRight } from '../../icons';
import { cx } from '../../lib/cx';

export interface OverflowRowProps extends React.HTMLAttributes<HTMLDivElement> {
  /** The tabs, pills or chips: each one an element of its own, side by side. */
  children?: React.ReactNode;
}

/** The one that is chosen, however its row says so. */
const CHOSEN = '[aria-selected="true"], [aria-checked="true"], [aria-pressed="true"], [aria-current]:not([aria-current="false"])';
/** Room kept beside a tab that is brought into view, so it never ends up under an arrow. */
const PAD = 56;
/** A press that moves further than this is a drag, not a click. */
const DRAG = 6;
/** Clicks are let go for this long (ms) after an arrow: at the last step it goes, and a tab is under the pointer. */
const AFTER_STEP = 350;
/** Positions land a fraction of a pixel off on scaled displays. */
const SLACK = 1;

interface Hidden { before: number; after: number }
const NONE: Hidden = { before: 0, after: 0 };

const calm = () => typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * One line of tabs that may not fit. What does not fit is hidden, without a scrollbar, and an arrow at
 * the cut edge says how many are hidden on that side; pressing it moves the line by most of its width.
 * A drag, the wheel and a swipe move it too. The chosen tab, and the one the keyboard is on, are always
 * brought into view. `Tabs`, `SegmentedControl`, `FilterChips` and `SectionBar` draw their row with it:
 * use it yourself only for a row of your own.
 */
export const OverflowRow = forwardRef<HTMLDivElement, OverflowRowProps>(({ className, children, ...rest }, ref) => {
  const scroller = useRef<HTMLDivElement>(null);
  const [hidden, setHidden] = useState(NONE);
  const [dragging, setDragging] = useState(false);
  const chosen = useRef<Element | null>(null);
  const press = useRef<{ x: number; left: number; moved: boolean } | null>(null);
  const deafUntil = useRef(0);

  /** Counts what is cut off or out of sight on each side. */
  const measure = useCallback((): Hidden => {
    const row = scroller.current;
    if (!row) return NONE;
    const box = row.getBoundingClientRect();
    const tabs = Array.from(row.children, (tab) => tab.getBoundingClientRect());
    const next: Hidden = {
      before: tabs.filter((tab) => tab.left < box.left - SLACK).length,
      after: tabs.filter((tab) => tab.right > box.right + SLACK).length,
    };
    setHidden((now) => (now.before === next.before && now.after === next.after ? now : next));
    return next;
  }, []);

  const moveTo = useCallback((left: number, smooth: boolean) => {
    const row = scroller.current;
    if (!row) return;
    if (row.scrollTo) row.scrollTo({ left, behavior: smooth && !calm() ? 'smooth' : 'auto' });
    else row.scrollLeft = left;
  }, []);

  /** Brings a tab out from behind an arrow; near an end, all the way to it. */
  const reveal = useCallback((tab: Element | null | undefined, smooth: boolean) => {
    const row = scroller.current;
    const { before, after } = measure();
    if (!row || !tab || (!before && !after)) return;
    const box = row.getBoundingClientRect();
    const at = tab.getBoundingClientRect();
    const max = row.scrollWidth - row.clientWidth;
    let to = row.scrollLeft;
    if (at.right > box.right - PAD) to += at.right - (box.right - PAD);
    // Last, so a tab wider than the room shows its start.
    if (at.left - (to - row.scrollLeft) < box.left + PAD) to = row.scrollLeft + at.left - (box.left + PAD);
    to = to < PAD ? 0 : to > max - PAD ? max : to;
    if (Math.abs(to - row.scrollLeft) > SLACK) moveTo(to, smooth);
  }, [measure, moveTo]);

  // Another tab was chosen: it comes into view. Words that changed length change what fits.
  useLayoutEffect(() => {
    const now = scroller.current?.querySelector(CHOSEN) ?? null;
    if (now !== chosen.current) {
      const first = chosen.current === null;
      chosen.current = now;
      reveal(now, !first);
    } else measure();
  });

  useEffect(() => {
    const row = scroller.current;
    if (!row) return;
    // The wheel moves the row while there is somewhere to go; at an end it is the page's again.
    const onWheel = (e: WheelEvent) => {
      const by = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      const { before, after } = measure();
      if (e.ctrlKey || !(by < 0 ? before : after)) return;
      e.preventDefault();
      row.scrollLeft += by;
    };
    row.addEventListener('wheel', onWheel, { passive: false });
    const sizes = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => reveal(chosen.current, false));
    sizes?.observe(row);
    return () => {
      row.removeEventListener('wheel', onWheel);
      sizes?.disconnect();
    };
  }, [measure, reveal]);

  // A drag with the mouse (a finger scrolls the row by itself). It may end anywhere in the window.
  const onPointerDown = (e: React.PointerEvent) => {
    const row = scroller.current;
    if (!row || e.pointerType !== 'mouse' || e.button !== 0) return;
    const started = { x: e.clientX, left: row.scrollLeft, moved: false };
    press.current = started;
    const onMove = (move: PointerEvent) => {
      const by = move.clientX - started.x;
      if (!started.moved && (Math.abs(by) < DRAG || (!hidden.before && !hidden.after))) return;
      if (!started.moved) { started.moved = true; setDragging(true); }
      row.scrollLeft = started.left - by;
    };
    const onEnd = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onEnd);
      window.removeEventListener('pointercancel', onEnd);
      setDragging(false);
      // The click that ends the drag comes right after this.
      window.setTimeout(() => { if (press.current === started) press.current = null; });
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onEnd);
    window.addEventListener('pointercancel', onEnd);
  };

  const onClickCapture = (e: React.MouseEvent) => {
    if (!press.current?.moved && e.timeStamp >= deafUntil.current) return;
    e.preventDefault();
    e.stopPropagation();
  };

  // The keyboard's tab comes into view. Not under a press: the tab would move away from the pointer.
  const onFocus = (e: React.FocusEvent) => {
    if (press.current) return;
    reveal(Array.from(scroller.current?.children ?? []).find((tab) => tab.contains(e.target)), true);
  };

  const step = (e: React.MouseEvent, direction: 1 | -1) => {
    const row = scroller.current;
    if (!row) return;
    deafUntil.current = e.timeStamp + AFTER_STEP;
    moveTo(row.scrollLeft + direction * Math.max(PAD * 2, row.clientWidth * 0.7), true);
  };

  // Out of the way of the keyboard and of a screen reader: both reach every tab without the arrows.
  const arrow = (direction: 1 | -1, count: number) => count > 0 && (
    <button
      type="button"
      className={cx('ps-overflow-row-arrow', direction < 0 ? 'is-before' : 'is-after')}
      tabIndex={-1}
      aria-hidden="true"
      onMouseDown={(e) => e.preventDefault()}
      onClick={(e) => step(e, direction)}
    >
      {direction < 0 && <IconChevronLeft size={14} />}
      {count}
      {direction > 0 && <IconChevronRight size={14} />}
    </button>
  );

  return (
    <div
      ref={ref}
      className={cx('ps-overflow-row', hidden.before > 0 && 'is-cut-before', hidden.after > 0 && 'is-cut-after', dragging && 'is-dragging', className)}
      {...rest}
    >
      <div ref={scroller} className="ps-overflow-row-items" onScroll={measure} onPointerDown={onPointerDown} onClickCapture={onClickCapture} onFocus={onFocus}>
        {children}
      </div>
      {arrow(-1, hidden.before)}
      {arrow(1, hidden.after)}
    </div>
  );
});
OverflowRow.displayName = 'OverflowRow';
