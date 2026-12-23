import React, { forwardRef } from 'react';
import { IconCheck } from '../../icons';
import { useLabels, type LabelOverrides } from '../../labels';
import { cx } from '../../lib/cx';
import { formatTime } from '../../lib/format';
import { CoverArt } from '../CoverArt';

type TrackCompareWords = 'disc' | 'compareAgrees' | 'compareNumber' | 'compareName' | 'compareLength' | 'compareOnly';

/** One of the two albums, as it stands over its songs. */
export interface TrackCompareSide {
  /** Which of the two it is, in a word or two: "Your files", "MusicBrainz". */
  name: string;
  title: string;
  artist?: string;
  /** What else tells it: "1971 · 10 songs". */
  facts?: string;
  cover?: string;
}

export interface TrackCompareSong {
  number?: number;
  title: string;
  /** Seconds; leave it out when it is not known. */
  duration?: number;
}

export type TrackCompareDifference = 'number' | 'title' | 'duration';

/** A song of both albums, or of one of them. */
export interface TrackCompareRow {
  id: string;
  /** The disc it is on: a heading stands where it changes, when there are several. */
  disc?: number;
  left?: TrackCompareSong;
  right?: TrackCompareSong;
  /** What does not agree. Nothing when the two are the same, or when only one side has the song. */
  differs?: readonly TrackCompareDifference[];
}

export interface TrackCompareProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'children'> {
  left: TrackCompareSide;
  right: TrackCompareSide;
  rows: readonly TrackCompareRow[];
  /** The list's accessible name. */
  ariaLabel?: string;
  labels?: LabelOverrides<TrackCompareWords>;
}

/**
 * Two albums side by side, to see whether they are the same one: the covers and names, then song by
 * song, each beside the one it is. What does not agree is marked and said in words at the row's end;
 * a song only one of them has stands alone. Under 640px the two halves of a row stand one over the other.
 */
export const TrackCompare = forwardRef<HTMLDivElement, TrackCompareProps>(({ left, right, rows, ariaLabel, labels: ownLabels, className, ...rest }, ref) => {
  const labels = useLabels(ownLabels);
  const said: Record<TrackCompareDifference, string> = { number: labels.compareNumber, title: labels.compareName, duration: labels.compareLength };
  const discs = new Set(rows.map((r) => r.disc ?? 1)).size > 1;

  const side = (s: TrackCompareSide) => (
    <div className="ps-track-compare-side">
      <CoverArt src={s.cover} size="lg" />
      <div className="ps-track-compare-about">
        <span className="ps-track-compare-name">{s.name}</span>
        <span className="ps-track-compare-title">{s.title}</span>
        {s.artist && <span className="ps-track-compare-artist">{s.artist}</span>}
        {s.facts && <span className="ps-track-compare-facts">{s.facts}</span>}
      </div>
    </div>
  );
  const half = (song: TrackCompareSong | undefined, off: ReadonlySet<TrackCompareDifference>) => (
    <span className={cx('ps-track-compare-half', !song && 'is-empty')}>
      {song && (
        <>
          <span className={cx('ps-track-compare-number', off.has('number') && 'is-off')}>{song.number}</span>
          <span className={cx('ps-track-compare-song', off.has('title') && 'is-off')} title={song.title}>{song.title}</span>
          <span className={cx('ps-track-compare-time', off.has('duration') && 'is-off')}>{song.duration === undefined ? '' : formatTime(song.duration)}</span>
        </>
      )}
    </span>
  );

  return (
    <div ref={ref} className={cx('ps-track-compare', className)} {...rest}>
      <div className="ps-track-compare-head">
        {side(left)}
        {side(right)}
      </div>
      <ol className="ps-track-compare-rows" aria-label={ariaLabel}>
        {rows.map((r, i) => {
          const off = new Set(r.left && r.right ? r.differs : []);
          const alone = !r.left || !r.right;
          const words = alone ? labels.compareOnly.replace('{side}', r.left ? left.name : right.name) : [...off].map((d) => said[d]).join(' · ');
          return (
            <React.Fragment key={r.id}>
              {discs && (i === 0 || (rows[i - 1].disc ?? 1) !== (r.disc ?? 1)) && (
                <li className="ps-track-compare-disc" role="none">
                  <span role="heading" aria-level={3}>{labels.disc.replace('{disc}', String(r.disc ?? 1))}</span>
                </li>
              )}
              <li className={cx('ps-track-compare-row', alone && 'is-alone', off.size > 0 && 'is-different')}>
                {half(r.left, off)}
                {half(r.right, off)}
                <span className="ps-track-compare-mark">{words || <span className="ps-track-compare-same" role="img" aria-label={labels.compareAgrees} title={labels.compareAgrees}><IconCheck size={16} /></span>}</span>
              </li>
            </React.Fragment>
          );
        })}
      </ol>
    </div>
  );
});
TrackCompare.displayName = 'TrackCompare';
