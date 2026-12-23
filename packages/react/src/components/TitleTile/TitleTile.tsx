import React, { forwardRef, useRef, useState } from 'react';
import { useLabels, type LabelOverrides } from '../../labels';
import { IconCheck } from '../../icons';
import { cellItem } from '../../lib/cellItem';
import { cx } from '../../lib/cx';
import { columnsFromTops, gridKeyTarget } from '../../lib/gridLayout';
import { mergeRefs } from '../../lib/mergeRefs';
import { TitlePicture } from './TitlePicture';

/** A title's picture: a square cover, a 2:3 poster, a 16:9 frame, a 9:16 upright frame, or a circle with centred text. */
export type TitleTileShape = 'cover' | 'poster' | 'wide' | 'tall' | 'round';

export interface TitleTileProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'title'> {
  /** The title's name, under the picture: one line, cut off with an ellipsis. With `captions="inside"`: up to two lines. */
  title: string;
  /** A second, quieter line: the artist, the year, "Season 1 · Episode 3". */
  subtitle?: string;
  /**
   * One short fact in a small pill right after the quieter line: an album's year. The line gives way to it when
   * there is little room, and an `unavailable` title leaves it out. Only under the picture, and not for `round`.
   */
  tag?: string;
  /** `cover` 1:1 (default) for albums, `poster` 2:3 for films and series, `wide` 16:9 for episodes and videos, `tall` 9:16 for upright videos, `round` a circle with centred text for artists. */
  shape?: TitleTileShape;
  /**
   * Where the name and the quieter line stand. `under` the picture (default), or `inside` it: over its lower
   * part on a soft dark rise, there while the pointer is on the tile or the focus is in it, and always where
   * nothing can hover or the tile has no picture. At rest the picture is all there is, with its `badge`. For
   * pictures of videos (`wide`, `tall`); not for `round`.
   */
  captions?: 'under' | 'inside';
  /**
   * A short fact at the picture's lower right corner, on the see-through dark: a video's length. It steps
   * aside while the tile's `action` and `menu` show, and while a name inside the picture does. It is
   * decorative, so say it in the `subtitle` too.
   */
  badge?: string;
  /** The picture's address; it fills the shape, cropped. Without one, or when it fails, `icon` sits on a quiet surface. */
  image?: string;
  /**
   * Several pictures for a title made of others (a playlist's album covers), used when `image` is
   * not given: four or more distinct ones make a mosaic of the first four, two rows of two; fewer
   * show the first alone. One that fails to load is left out.
   */
  images?: string[];
  /** Shown in place of a picture: the kind of title, e.g. `<IconMusic />`. */
  icon?: React.ReactNode;
  /** How far it has been played, 0 to 1: a thin bar along the picture's lower edge. Not shown when undefined or 0. */
  progress?: number;
  /** A check at the picture's top right: played to the end. */
  watched?: boolean;
  /** The title that is playing: an accent ring and name, and `aria-current`. */
  current?: boolean;
  /**
   * Why the title can't be played, in a few words: "Can't find this file". The picture is dimmed
   * under a warning mark and the reason takes the subtitle's place. The tile stays a button, so
   * a click can open the way to fix it.
   */
  unavailable?: string;
  /**
   * What can be done with the title straight from its tile, over the picture's middle: one
   * button, usually Play (an `IconButton` with `surface="overlay"`). It is a button of its own
   * beside the tile's, there while the pointer is on the tile or the focus is in it.
   */
  action?: React.ReactNode;
  /** A menu of what else can be done, at the picture's lower right corner, shown with `action`: a `Menu` with `triggerSurface="overlay"`. */
  menu?: React.ReactNode;
  /**
   * While several titles are being chosen (a selection): `true` or `false` puts a check box at the
   * picture's top left corner, filled when true, and makes the tile a toggle (`aria-pressed`). Its
   * click then ticks it, so leave out `action` and `menu`. Left out, the tile is as always.
   */
  selected?: boolean;
  labels?: LabelOverrides<'watched'>;
}

/**
 * A title of a music or video library as a button: its picture, its name and a quieter line under
 * it. On its own it is as wide as its shape's narrowest (`--ps-title-tile-min`); in a TitleGrid
 * it fills its cell. Defaults to `type="button"`. With an `action` or a `menu` the button sits in
 * a frame that holds those over its picture; the ref and other attributes stay the button's.
 */
export const TitleTile = forwardRef<HTMLButtonElement, TitleTileProps>(
  ({ title, subtitle, tag, shape = 'cover', captions = 'under', badge, image, images, icon, progress, watched = false, current = false, unavailable, action, menu, selected, labels: ownLabels, className, type = 'button', ...rest }, ref) => {
    const labels = useLabels(ownLabels);
    const second = unavailable || subtitle;
    const fact = !unavailable && captions === 'under' && shape !== 'round' ? tag : undefined;
    const quiet = second && <span className="ps-title-tile-subtitle">{second}</span>;
    const words = (
      <>
        <span className="ps-title-tile-title">{title}</span>
        {fact ? <>{' '}<span className="ps-title-tile-line">{quiet}{' '}<span className="ps-title-tile-tag">{fact}</span></span></> : quiet && <>{' '}{quiet}</>}
      </>
    );
    const tile = (
      <button
        ref={ref}
        type={type}
        className={cx('ps-title-tile', `ps-title-tile--${shape}`, captions === 'inside' && 'ps-title-tile--inside', current && 'is-current', unavailable && 'is-unavailable', selected !== undefined && 'is-selectable', selected && 'is-selected', className)}
        aria-current={current ? 'true' : undefined}
        aria-pressed={selected}
        {...rest}
      >
        <TitlePicture image={image} images={images} icon={icon} progress={progress} watched={watched} watchedLabel={labels.watched} unavailable={!!unavailable} badge={badge} />
        {selected !== undefined && (
          <span className="ps-title-tile-select" aria-hidden="true">
            {selected && <IconCheck size={14} />}
          </span>
        )}
        {/* The spaces keep the words apart in the button's name; a flex container draws none of them. */}
        {' '}
        {captions === 'inside' ? <span className="ps-title-tile-caption">{words}</span> : words}
      </button>
    );
    if (!action && !menu) return tile;
    return (
      // The quick action and the menu are also reached from the tile without the pointer: `intentTarget`.
      <span className={cx('ps-title-tile-frame', shape !== 'cover' && `ps-title-tile-frame--${shape}`, captions === 'inside' && 'ps-title-tile-frame--inside')} data-ps-intent-scope="">
        {tile}
        <span className="ps-title-tile-over">
          {action && <span className="ps-title-tile-action" data-ps-intent="play">{action}</span>}
          {menu && <span className="ps-title-tile-menu" data-ps-intent="menu">{menu}</span>}
        </span>
      </span>
    );
  }
);
TitleTile.displayName = 'TitleTile';

export interface TitleGridProps extends Omit<React.HTMLAttributes<HTMLUListElement>, 'role'> {
  /** The shape of its tiles, which sets the narrowest column: 160px, or 256px for `wide`. */
  shape?: TitleTileShape;
  /**
   * The tiles. Each child becomes one list item; a fragment counts as one child. A child should be
   * one element that can take the focus and passes `tabIndex` on (a TitleTile does): the grid gives
   * it the tab stop.
   */
  children?: React.ReactNode;
}

/** What scrolls the grid: the nearest element around it that scrolls up and down, else the window. */
function viewportHeight(list: HTMLElement): number {
  const view = list.ownerDocument.defaultView;
  for (let el = list.parentElement; el && view; el = el.parentElement) {
    const overflow = view.getComputedStyle(el).overflowY;
    if ((overflow === 'auto' || overflow === 'scroll') && el.scrollHeight > el.clientHeight) return el.clientHeight;
  }
  return view?.innerHeight ?? 0;
}

/**
 * A grid of TitleTiles that fills its width with as many columns as fit. A list: each child is
 * wrapped in a list item. Name it with `aria-label` or `aria-labelledby`. One tab stop for the
 * whole grid: the arrow keys move between its tiles by its columns, Home and End jump to the
 * first and the last, Page Up and Page Down move by a screen, and the tile that takes the focus
 * scrolls into view. ↑ on the first row and ↓ on the last are left alone, for the page
 * (`useSpatialFocus`, for which the grid is one stop).
 */
export const TitleGrid = forwardRef<HTMLUListElement, TitleGridProps>(({ shape = 'cover', className, children, ...rest }, ref) => {
  const listRef = useRef<HTMLUListElement | null>(null);
  const [stop, setStop] = useState(0);
  const items = React.Children.toArray(children);
  const count = items.length;
  // The tile with the tab stop; when tiles leave, the last one takes it.
  const tabStop = Math.min(stop, count - 1);

  const onKeyDown = (e: React.KeyboardEvent, index: number) => {
    // Only from the tile itself: a button or a menu over it keeps its own keys.
    if (e.target !== cellItem(e.currentTarget) || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    const list = listRef.current;
    if (!list) return;
    const cells = Array.from(list.children) as HTMLElement[];
    const tops = cells.map((cell) => cell.getBoundingClientRect().top);
    const columns = columnsFromTops(tops);
    // From one row's top to the next; a grid of one row moves a row at a time.
    const stride = columns < cells.length ? tops[columns] - tops[0] : 0;
    const pageRows = stride > 0 ? Math.floor(viewportHeight(list) / stride) : 1;
    const target = gridKeyTarget(e.key, index, count, columns, pageRows);
    if (target === null) return;
    e.preventDefault();
    const cell = cells[target];
    if (target === index || !cell) return;
    setStop(target);
    cellItem(cell)?.focus({ preventScroll: true });
    cell.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
  };

  return (
    <ul ref={mergeRefs(ref, listRef)} role="list" className={cx('ps-title-grid', (shape === 'cover' || shape === 'wide') && `ps-title-grid--${shape}`, className)} data-ps-spatial="group" {...rest}>
      {items.map((child, index) => (
        <li
          key={React.isValidElement(child) && child.key !== null ? child.key : index}
          className="ps-title-grid-item"
          onFocus={(e) => { if (e.target === cellItem(e.currentTarget)) setStop(index); }}
          onKeyDown={(e) => onKeyDown(e, index)}
        >
          {React.isValidElement<{ tabIndex?: number }>(child) && child.type !== React.Fragment ? React.cloneElement(child, { tabIndex: index === tabStop ? 0 : -1 }) : child}
        </li>
      ))}
    </ul>
  );
});
TitleGrid.displayName = 'TitleGrid';
