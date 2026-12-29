import React, { forwardRef } from 'react';
import { cx } from '../../lib/cx';

export interface AppShellProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'children'> {
  /**
   * The navigation drawer (NavRail). It floats on the page background with the page margin around it.
   * Left out, the column takes the whole window: for a TV, where the sections are a SectionBar in `topBar`.
   */
  nav?: React.ReactNode;
  /** Where the navigation stands: `side` (default), or `bottom`, under everything, for a phone held upright (NavRail `variant="bar"`). */
  navAt?: 'side' | 'bottom';
  /** The bar above the page, beside the drawer (TopBar, a SectionBar, or any bar of the app's own). */
  topBar: React.ReactNode;
  /** The page, usually a few `AppShellPage`s. It scrolls on its own, under the top bar. */
  children: React.ReactNode;
  /** Rendered inside the shell, above everything: toasts, alerts, celebrations, the tour. */
  overlays?: React.ReactNode;
  /** A stack in the bottom-right corner of the window, e.g. the UpdateCard (toasts sit at the top right). */
  corner?: React.ReactNode;
  /** A bar across the column under the page, e.g. the now-playing bar. */
  bottomBar?: React.ReactNode;
  /** A side panel beside the page, e.g. a queue; shown while `asideOpen`. */
  aside?: React.ReactNode;
  asideOpen?: boolean;
  /** `transparent` leaves the page area see-through, for a picture drawn behind the window's page. */
  surface?: 'solid' | 'transparent';
  /**
   * A slimmer frame around the page: the drawer 56px wide and 8px from the window's edge, a 56px top bar with the
   * title on its lower edge, quieter tools, and the window's buttons on a panel in the corner. Everything in it
   * sits on steps of 4 and 8. Leave it off with a SectionBar as the `topBar`: a TV wants its size.
   */
  compact?: boolean;
}

/**
 * The app's window: a navigation drawer floating at the left, and beside it a column with the top
 * bar over the page. Only the page scrolls. The margin and gutter (16px, 20 from 1024, 24 from
 * 1920; `compact` keeps 16 up to 1920) are set on the shell, so everything inside reads `--ps-grid-margin` and `--ps-grid-gutter`.
 * It measures itself, not the screen, so it also fits a window inside a page. Give it a height.
 *
 * For the arrow keys of the whole window (`useSpatialFocus` spread on the shell, as on a TV), the page is a
 * region: the arrows walk it to its top or bottom before a bar takes the focus.
 */
export const AppShell = forwardRef<HTMLDivElement, AppShellProps>(({
  nav, navAt = 'side', topBar, children, overlays, corner, bottomBar, aside, asideOpen = false, surface = 'solid', compact = false, className, ...rest
}, ref) => {
  const hasNav = nav !== undefined && nav !== null && nav !== false;
  const atBottom = hasNav && navAt === 'bottom';
  return (
  <div ref={ref} className={cx('ps-app-shell', compact && 'ps-app-shell--compact', className)} data-surface={surface} {...rest}>
    <div className={cx('ps-app-shell-frame', !hasNav && 'ps-app-shell-frame--bare', atBottom && 'ps-app-shell-frame--stacked')}>
      {hasNav && !atBottom && <div className="ps-app-shell-nav">{nav}</div>}
      <div className="ps-app-shell-column">
        <div className="ps-app-shell-top">{topBar}</div>
        <div className="ps-app-shell-body">
          <main className="ps-app-shell-main" data-ps-spatial="region">{children}</main>
          {aside && asideOpen && <div className="ps-app-shell-aside">{aside}</div>}
        </div>
        {bottomBar && <div className="ps-app-shell-bottom">{bottomBar}</div>}
      </div>
      {atBottom && <div className="ps-app-shell-nav">{nav}</div>}
    </div>
    {corner && <div className="ps-app-shell-corner">{corner}</div>}
    {overlays}
  </div>
  );
});
AppShell.displayName = 'AppShell';

export interface AppShellPageProps extends React.HTMLAttributes<HTMLElement> {
  /** Only the active page shows. The others stay mounted, so they keep their state. */
  active: boolean;
  /** The page fills the shell's height and lays its parts out in a column (a calendar). */
  fill?: boolean;
}

/** One page of the app. A page change slides the new page in. */
export const AppShellPage = forwardRef<HTMLElement, AppShellPageProps>(({ active, fill = false, className, ...rest }, ref) => (
  <section ref={ref} className={cx('ps-app-shell-page', fill && 'ps-app-shell-page--fill', active && 'is-active', className)} {...rest} />
));
AppShellPage.displayName = 'AppShellPage';
