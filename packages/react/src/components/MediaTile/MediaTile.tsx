import React, { forwardRef, useState } from 'react';
import { IconCheck, IconHeart } from '../../icons';
import { useLabels, type LabelOverrides } from '../../labels';
import { cx } from '../../lib/cx';
import { FileIcon } from '../FileIcon';
import { Tooltip } from '../Tooltip';

export interface MediaTileProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'title'> {
  /** The file or folder name, under the thumbnail. */
  name: string;
  /**
   * The parts of the name a search found, as [start, end) places in it, in order and not overlapping.
   * They are marked; a screen reader reads the name as ever.
   */
  marks?: readonly (readonly [number, number])[];
  /** The thumbnail. Without one, or while it loads, the tile shows the file type's icon. */
  src?: string;
  /** `folder` shows a folder in place of a thumbnail. */
  kind?: 'file' | 'folder';
  /** The second line under the name: "1920 × 1080", "12 items". */
  meta?: React.ReactNode;
  /** A short mark in the thumbnail's corner, e.g. a video's duration. */
  duration?: string;
  favorite?: boolean;
  /** A small mark of where the item came from, e.g. a site's icon for a saved web item. */
  source?: React.ReactNode;
  selected?: boolean;
  /** Shows the check on every tile, not only on hover: while anything is selected. */
  selecting?: boolean;
  /** What a Shift + click would do to this tile, while Shift is held over the grid. */
  preview?: 'add' | 'remove';
  /** A pulse while the thumbnail is on its way. */
  loading?: boolean;
  /** Hidden or unavailable items: drawn in the quiet text color. */
  dimmed?: boolean;
  /**
   * Something dragged over the tile would be dropped into it, e.g. files over a folder: an accent
   * ring and tint. The grid's cell handles the drag events; the tile only shows it.
   */
  dropTarget?: boolean;
  /** Quick actions on the thumbnail, shown on hover and focus. Keep them in the item's menu too. */
  actions?: React.ReactNode;
  /**
   * Where the name and meta go: `below` the thumbnail (a file explorer's tiles), or over its lower
   * edge on hover and focus, `overlay` (a photo gallery's), so the tile is all picture at rest.
   * In a MediaGrid, give it the same `captions`.
   */
  caption?: 'below' | 'overlay';
  /**
   * Keeps an `overlay` caption showing: for items the picture doesn't tell apart, e.g. the songs of
   * an album, which share its cover. Put a duration in `meta` then: the caption covers its mark.
   */
  captionShown?: boolean;
  labels?: LabelOverrides<'favorite'>;
}

/** The name with its marked parts. */
function marked(name: string, marks: MediaTileProps['marks']): React.ReactNode {
  if (!marks?.length) return name;
  const parts: React.ReactNode[] = [];
  let at = 0;
  for (const [start, end] of marks) {
    parts.push(name.slice(at, start), <mark key={start} className="ps-media-tile-mark">{name.slice(start, end)}</mark>);
    at = end;
  }
  return [...parts, name.slice(at)];
}

/**
 * One item of a media grid: a square thumbnail with its name and a line of meta under it, a
 * favorite and duration mark, a check for multiple selection and quick actions on hover. The tile
 * draws; the grid around it owns focus, selection and the keyboard. A click on the check (it
 * carries `data-media-check`) toggles the item instead of selecting only it.
 */
export const MediaTile = forwardRef<HTMLDivElement, MediaTileProps>(({
  name, marks, src, kind = 'file', meta, duration, favorite = false, source, selected = false, selecting = false, preview, loading = false,
  dimmed = false, dropTarget = false, actions, caption = 'below', captionShown = false, labels: ownLabels, className, ...rest
}, ref) => {
  const labels = useLabels(ownLabels);
  const [failed, setFailed] = useState<string | null>(null);
  const showImg = src && failed !== src;
  return (
    <div
      ref={ref}
      className={cx(
        'ps-media-tile',
        kind === 'folder' && 'ps-media-tile--folder',
        caption === 'overlay' && 'ps-media-tile--overlay-caption',
        captionShown && 'ps-media-tile--caption-shown',
        selected && 'is-selected',
        selecting && 'is-selecting',
        preview && `is-preview-${preview}`,
        loading && 'is-loading',
        dimmed && 'is-dimmed',
        dropTarget && 'is-drop-target',
        className
      )}
      {...rest}
    >
      <div className="ps-media-tile-frame">
        {showImg ? (
          <img src={src} alt="" draggable={false} onError={() => setFailed(src)} />
        ) : (
          <span className="ps-media-tile-placeholder">
            <FileIcon entry={{ kind, name }} size="xl" />
          </span>
        )}
        {kind === 'file' && (
          <span className="ps-media-tile-check" data-media-check="" aria-hidden="true">
            <IconCheck size={14} />
          </span>
        )}
        {favorite && (
          <span className="ps-media-tile-favorite" role="img" aria-label={labels.favorite} title={labels.favorite}>
            <IconHeart filled size={14} />
          </span>
        )}
        {source && <span className="ps-media-tile-source">{source}</span>}
        {duration && <span className="ps-media-tile-duration">{duration}</span>}
        {actions && <div className="ps-media-tile-actions">{actions}</div>}
      </div>
      <div className="ps-media-tile-caption">
        <Tooltip label={name} onlyWhenClipped>
          <span className="ps-media-tile-name">{marked(name, marks)}</span>
        </Tooltip>
        {meta && <span className="ps-media-tile-meta">{meta}</span>}
      </div>
    </div>
  );
});
MediaTile.displayName = 'MediaTile';
