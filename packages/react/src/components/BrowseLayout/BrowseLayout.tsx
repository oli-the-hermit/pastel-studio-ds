import React, { forwardRef } from 'react';
import { cx } from '../../lib/cx';
import { Card } from '../Card';

export interface BrowseLayoutProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'children'> {
  /** The page's controls, usually a `Toolbar`: the views and filters, the tile size, the sort, the search, the actions. */
  toolbar: React.ReactNode;
  /** The grid or the list. */
  children: React.ReactNode;
  /** The content's name: the content card is a section a screen reader can jump to. */
  label: string;
  /**
   * `page` (default): the page scrolls, and the toolbar card stays at its top while the content passes under it.
   * `inside`: the layout fills the page's height and the content card scrolls on its own, as a file browser.
   */
  scroll?: 'page' | 'inside';
  /** The content card's padding: `md` 16px (default) for a grid, `none` for a list that brings its own. */
  padding?: 'md' | 'none';
}

/**
 * A page to browse: a toolbar card with every control of the page over a content card with the grid or the list.
 * The same frame in every app, so a shelf of covers and a folder of files are looked through the same way.
 */
export const BrowseLayout = forwardRef<HTMLDivElement, BrowseLayoutProps>(
  ({ toolbar, children, label, scroll = 'page', padding = 'md', className, ...rest }, ref) => (
    <div ref={ref} className={cx('ps-browse', scroll === 'inside' && 'ps-browse--inside', className)} {...rest}>
      <div className="ps-browse-head">
        <Card padding="sm" className="ps-browse-toolbar">{toolbar}</Card>
      </div>
      <Card as="section" padding="none" aria-label={label} className={cx('ps-browse-body', padding === 'none' && 'ps-browse-body--flush')}>
        {children}
      </Card>
    </div>
  )
);
BrowseLayout.displayName = 'BrowseLayout';
