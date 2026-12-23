import React, { forwardRef, useLayoutEffect, useRef } from 'react';
import { cx } from '../../lib/cx';
import { Card } from '../Card';

export interface BrowseLayoutProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'children'> {
  /** The page's controls, usually a `Toolbar`: the views and filters, the tile size, the sort, the search, the actions. */
  toolbar: React.ReactNode;
  /** The grid or the list. */
  children: React.ReactNode;
  /**
   * A card beside the content, before it: what narrows it (its filters). It stays in view while the content scrolls,
   * and scrolls on its own when it is taller than the room. Over the content where the page is narrow.
   */
  aside?: React.ReactNode;
  /** The aside's name, e.g. "Filters". */
  asideLabel?: string;
  /** The content's name: the content card is a section a screen reader can jump to. */
  label: string;
  /**
   * `page` (default): the page scrolls, and the toolbar card stays at its top while the content passes under it.
   * `inside`: the layout fills the page's height and the content card scrolls on its own, as a file browser.
   */
  scroll?: 'page' | 'inside';
  /** The content card's padding: `md` 16px (default) for a grid, `none` for a list that brings its own. */
  padding?: 'md' | 'none';
  /**
   * No cards: the controls and the content stand on the page itself, as on a showcase, where the pictures are what
   * stands out. The controls still stay at the top while the page scrolls. The aside stays a card.
   */
  bare?: boolean;
}

/** What scrolls an element: the nearest one over it that does. */
function scrollerOf(el: HTMLElement): HTMLElement | null {
  for (let up = el.parentElement; up; up = up.parentElement) if (/auto|scroll/.test(getComputedStyle(up).overflowY)) return up;
  return null;
}

/** Keeps the head's height and the room under it on the layout, for the aside that stays in view beside the content. */
function useRoom(on: boolean) {
  const head = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = head.current;
    const layout = el?.parentElement;
    if (!on || !el || !layout || typeof ResizeObserver === 'undefined') return;
    const scroller = scrollerOf(el);
    const measure = () => {
      layout.style.setProperty('--ps-browse-head', `${el.offsetHeight}px`);
      layout.style.setProperty('--ps-browse-room', `${scroller ? scroller.clientHeight : window.innerHeight}px`);
    };
    const sizes = new ResizeObserver(measure);
    sizes.observe(el);
    if (scroller) sizes.observe(scroller);
    measure();
    return () => sizes.disconnect();
  }, [on]);
  return head;
}

/**
 * A page to browse: a toolbar card with every control of the page over a content card with the grid or the list.
 * The same frame in every app, so a shelf of covers and a folder of files are looked through the same way.
 */
export const BrowseLayout = forwardRef<HTMLDivElement, BrowseLayoutProps>(
  ({ toolbar, children, label, aside, asideLabel, scroll = 'page', padding = 'md', bare = false, className, ...rest }, ref) => {
    const head = useRoom(!!aside && scroll === 'page');
    const bodyClass = cx('ps-browse-body', padding === 'none' && 'ps-browse-body--flush');
    const body = bare ? (
      <section aria-label={label} className={bodyClass}>{children}</section>
    ) : (
      <Card as="section" padding="none" aria-label={label} className={bodyClass}>{children}</Card>
    );
    return (
    <div ref={ref} className={cx('ps-browse', scroll === 'inside' && 'ps-browse--inside', bare && 'ps-browse--bare', className)} {...rest}>
      <div ref={head} className="ps-browse-head">
        {bare ? <div className="ps-browse-toolbar">{toolbar}</div> : <Card padding="sm" className="ps-browse-toolbar">{toolbar}</Card>}
      </div>
      {/* The same element with and without the aside, so the content keeps its state when it opens. */}
      <div className={cx('ps-browse-main', !!aside && 'ps-browse-main--aside')}>
        {aside ? <Card as="aside" padding="none" aria-label={asideLabel} className="ps-browse-aside">{aside}</Card> : null}
        {body}
      </div>
    </div>
    );
  }
);
BrowseLayout.displayName = 'BrowseLayout';
