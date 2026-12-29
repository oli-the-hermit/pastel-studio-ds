import React, { forwardRef, useMemo, useRef, useState } from 'react';
import { IconClock, IconGrip, IconPause, IconPlay } from '../../icons';
import { useLabels, type LabelOverrides } from '../../labels';
import { cx } from '../../lib/cx';
import { formatTime } from '../../lib/format';
import type { Track } from '../../lib/types';
import { useWindowedRows, WINDOWED_ROWS_THRESHOLD } from '../../lib/useWindowedRows';
import { CoverArt } from '../CoverArt';
import { Equalizer } from '../Equalizer';
import { LikeButton } from '../LikeButton';
import { Menu, type MenuItem } from '../Menu';
import { PlayerControl } from '../PlayerControl';
import { useSortable } from '../SortableList';
import { TrackInfo } from '../TrackInfo';

type TrackListWords = 'trackNumber' | 'trackTitle' | 'album' | 'dateAdded' | 'duration' | 'playTrack' | 'pauseTrack' | 'trackActions' | 'dragToReorder' | 'movedTo' | 'like' | 'unlike' | 'disc';

export interface TrackListProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'onPlay' | 'onPause'> {
  tracks: Track[];
  /** The track loaded in the player: marked in the accent, with the "now playing" bars. */
  currentId?: string;
  playing?: boolean;
  /** Plays a track: a double click, Enter, or the play button on its number. */
  onPlay: (track: Track) => void;
  /** What plays a row with a pointer: a `doubleClick` (default), or a `click` anywhere on it, for a finger. */
  playOn?: 'doubleClick' | 'click';
  /**
   * A double click or Enter on a track with `unavailable`, in place of `onPlay`: the way to fix it,
   * e.g. a page to find the file. Such a row has no play button.
   */
  onUnavailable?: (track: Track) => void;
  onPause?: () => void;
  likedIds?: ReadonlySet<string>;
  /** Shows a heart on each row. */
  onLikedChange?: (track: Track, liked: boolean) => void;
  /** The ⋮ menu of a row. */
  rowActions?: (track: Track) => MenuItem[];
  /** Columns beyond number, title and duration. `cover` shows each track's art (a playlist). */
  columns?: { cover?: boolean; album?: boolean; added?: boolean };
  /** Discs with a name of their own, by number: "Disc 3 · Paris 1937". */
  discNames?: Readonly<Record<number, string>>;
  /** Makes the rows reorderable (a playlist): move `sourceId` to where `targetId` is. */
  onReorder?: (sourceId: string, targetId: string) => void;
  /** Shows the row of column names. */
  header?: boolean;
  /** The list's accessible name, e.g. the album's title. */
  ariaLabel?: string;
  labels?: LabelOverrides<TrackListWords>;
}

/**
 * A list of tracks: the number (a play button on hover, the bars while playing), title and artist,
 * an optional cover, album and date, a heart, the length and a ⋮ menu. Columns fold away as it narrows.
 * An album of several discs has a heading over each disc's tracks ("Disc 2"), and a track with no
 * number of its own is counted on its disc. `discNames` adds a disc's own name to its heading.
 * With more than 200 tracks it draws only the rows near the screen, as the page or the panel
 * around it scrolls, so a library of thousands of songs stays quick.
 */
export const TrackList = forwardRef<HTMLDivElement, TrackListProps>(
  (
    {
      tracks,
      currentId,
      playing = false,
      onPlay,
      playOn = 'doubleClick',
      onUnavailable,
      onPause,
      likedIds,
      onLikedChange,
      rowActions,
      columns = {},
      discNames,
      onReorder,
      header = true,
      ariaLabel,
      labels: ownLabels,
      className,
      ...rest
    },
    ref
  ) => {
    const labels = useLabels(ownLabels);
    // Where a row went after Alt + ↑ / ↓, for a screen reader: the move itself is silent.
    const [announcement, setAnnouncement] = useState('');
    const ids = useMemo(() => tracks.map((t) => t.id), [tracks]);
    const sortable = useSortable({
      ids,
      onReorder: onReorder ?? (() => {}),
      onKeyboardMove: (_, index) =>
        setAnnouncement(labels.movedTo.replace('{position}', String(index + 1)).replace('{total}', String(tracks.length))),
    });
    const named = (word: string, t: Track) => word.replace('{title}', t.title);
    // A long list draws only the rows near the screen. The row that last had the keyboard focus
    // and the row being dragged stay drawn wherever the scroll is: the focus is never lost, and a
    // drag can scroll the list under it.
    const listRef = useRef<HTMLOListElement>(null);
    const [focusId, setFocusId] = useState<string | null>(null);
    const indexOf = (id: string | null) => (id === null ? -1 : ids.indexOf(id));
    const rows = useWindowedRows(listRef, {
      count: tracks.length,
      keep: tracks.length > WINDOWED_ROWS_THRESHOLD ? [indexOf(focusId), indexOf(sortable.draggedId)] : undefined,
    });
    // Each track's place on its disc, for one with no number of its own; and whether there are discs to head.
    const { onDisc, discs } = useMemo(() => {
      const counted = new Map<number, number>();
      const onDisc = tracks.map((t) => {
        const n = (counted.get(t.disc ?? 1) ?? 0) + 1;
        counted.set(t.disc ?? 1, n);
        return n;
      });
      return { onDisc, discs: counted.size > 1 };
    }, [tracks]);
    // A long list draws only some rows, all of one height: it has no headings.
    const headed = discs && !rows.windowed;
    return (
      <div
        ref={ref}
        className={cx(
          'ps-track-list',
          columns.album && 'ps-track-list--album',
          playOn === 'click' && 'ps-track-list--click',
          columns.added && 'ps-track-list--added',
          onReorder && 'ps-track-list--reorderable',
          className
        )}
        {...rest}
      >
        {header && (
          <div className="ps-track-list-head" aria-hidden="true">
            <span className="ps-track-list-num">{labels.trackNumber}</span>
            <span className="ps-track-list-title">{labels.trackTitle}</span>
            {columns.album && <span className="ps-track-list-album">{labels.album}</span>}
            {columns.added && <span className="ps-track-list-added">{labels.dateAdded}</span>}
            <span className="ps-track-list-like" />
            <span className="ps-track-list-duration" title={labels.duration}><IconClock size={15} /></span>
            <span className="ps-track-list-more" />
          </div>
        )}
        <ol
          ref={listRef}
          className="ps-track-list-rows"
          aria-label={ariaLabel}
          onFocus={rows.windowed ? (e) => {
            // The focus is in a row, or in one of its tools; a row's menu, drawn elsewhere, is neither.
            const row = (e.target as HTMLElement).closest<HTMLElement>('[data-index]');
            if (row?.parentElement === e.currentTarget) setFocusId(ids[Number(row.dataset.index)] ?? null);
          } : undefined}
        >
          {rows.slots.map((slot) => {
            // The rows left out, as one empty item of their height: the scroll stays the whole list's.
            if (slot.kind === 'gap') return <li key={slot.key} className="ps-track-list-gap" aria-hidden="true" style={{ height: slot.height }} />;
            const i = slot.index;
            const t = tracks[i];
            const current = t.id === currentId;
            const isPlaying = current && playing;
            const liked = likedIds?.has(t.id) ?? false;
            const drag = onReorder ? sortable.itemProps(t.id) : undefined;
            // A track that can't be played says why where its artist was, and is never played.
            const unavailable = t.unavailable || undefined;
            const activate = () => (unavailable ? onUnavailable?.(t) : onPlay(t));
            // A track with nothing to do to it has no menu; one that also can't play is only listed, without a
            // heart either (a song of an album that is not in the library).
            const actions = rowActions?.(t);
            const listedOnly = !!unavailable && actions?.length === 0;
            const disc = headed && (i === 0 || (tracks[i - 1].disc ?? 1) !== (t.disc ?? 1)) && (
              <li key={`disc-${i}`} className="ps-track-list-disc" role="none">
                <span role="heading" aria-level={3}>{labels.disc.replace('{disc}', String(t.disc ?? 1))}{discNames?.[t.disc ?? 1] && <span className="ps-track-list-disc-name"> · {discNames[t.disc ?? 1]}</span>}</span>
              </li>
            );
            const row = (
              <li
                key={t.id}
                className={cx(
                  'ps-track-list-row',
                  current && 'is-current',
                  unavailable && 'is-unavailable',
                  sortable.isDragging(t.id) && 'is-dragging',
                  sortable.isDragOver(t.id) && 'is-drag-over'
                )}
                tabIndex={0}
                // Only some rows are drawn: each says its place in the whole list.
                data-index={rows.windowed ? i : undefined}
                aria-posinset={rows.windowed ? i + 1 : undefined}
                aria-setsize={rows.windowed ? tracks.length : undefined}
                aria-current={current ? 'true' : undefined}
                aria-label={`${t.title}, ${t.artist}, ${formatTime(t.duration)}${unavailable ? `, ${unavailable}` : ''}`}
                onDoubleClick={playOn === 'doubleClick' ? activate : undefined}
                // Not from the row's own tools, nor from its menu, which is drawn elsewhere but is the row's in React.
                onClick={playOn === 'click' ? (e) => {
                  const target = e.target as HTMLElement;
                  if (e.currentTarget.contains(target) && !target.closest('button, a')) activate();
                } : undefined}
                {...drag}
                onKeyDown={(e) => {
                  drag?.onKeyDown(e);
                  if (e.defaultPrevented) return;
                  if (e.key === 'Enter' && e.target === e.currentTarget) activate();
                }}
              >
                {drag && <IconGrip className="ps-track-list-grip" title={labels.dragToReorder} />}
                <span className="ps-track-list-num">
                  <span className="ps-track-list-num-text">{current ? <Equalizer playing={isPlaying} size={14} /> : t.number ?? onDisc[i]}</span>
                  {!unavailable && (
                    <PlayerControl
                      className="ps-track-list-num-play"
                      variant="ghost"
                      size="sm"
                      label={named(isPlaying ? labels.pauseTrack : labels.playTrack, t)}
                      tabIndex={-1}
                      onClick={() => (isPlaying ? onPause?.() : onPlay(t))}
                    >
                      {isPlaying ? <IconPause size={14} /> : <IconPlay size={14} />}
                    </PlayerControl>
                  )}
                </span>
                <span className="ps-track-list-title">
                  {columns.cover && <CoverArt size="xs" src={t.cover} />}
                  <TrackInfo title={t.title} artist={unavailable ?? t.artist} explicit={t.explicit} size="sm" />
                </span>
                {columns.album && <span className="ps-track-list-album">{t.album}</span>}
                {columns.added && <span className="ps-track-list-added">{t.addedAt ? new Date(t.addedAt).toLocaleDateString() : ''}</span>}
                <span className="ps-track-list-like">
                  {onLikedChange && !listedOnly && (
                    <LikeButton liked={liked} onLikedChange={(v) => onLikedChange(t, v)} labels={{ like: labels.like, unlike: labels.unlike }} className={cx(liked && 'ps-track-list-liked')} />
                  )}
                </span>
                <span className="ps-track-list-duration">{formatTime(t.duration)}</span>
                <span className="ps-track-list-more">
                  {actions && actions.length > 0 && <Menu ariaLabel={named(labels.trackActions, t)} items={actions} triggerSize="xs" />}
                </span>
              </li>
            );
            return disc ? (
              <React.Fragment key={t.id}>
                {disc}
                {row}
              </React.Fragment>
            ) : (
              row
            );
          })}
        </ol>
        {onReorder && <span role="status" className="ps-visually-hidden">{announcement}</span>}
      </div>
    );
  }
);
TrackList.displayName = 'TrackList';
