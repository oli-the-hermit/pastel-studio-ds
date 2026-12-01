import React, { forwardRef, useId } from 'react';
import { IconPlay } from '../../icons';
import { useLabels, type LabelOverrides } from '../../labels';
import { cx } from '../../lib/cx';
import { Button } from '../Button';
import { TitlePicture } from '../TitleTile/TitlePicture';

export interface UpNextCardProps extends Omit<React.HTMLAttributes<HTMLElement>, 'title'> {
  /** What plays next: an episode's name. Two lines at most. */
  title: string;
  /** Which one it is, over the title: "Season 1 · Episode 4". */
  overline?: string;
  /** A 16:9 picture's address. Without one, or when it fails, `icon` sits on a quiet surface. */
  image?: string;
  icon?: React.ReactNode;
  /** Seconds until it plays by itself. Leave it out when nothing plays by itself. */
  seconds?: number;
  /** What `seconds` started from: the bar along the top fills up to it (default 10). */
  total?: number;
  /** Asked in place of the countdown: "Are you still watching?". */
  question?: string;
  onPlay: () => void;
  /** Leaves what plays now alone: the second button. */
  onCancel?: () => void;
  labels?: LabelOverrides<'upNext' | 'playNow' | 'playsIn' | 'cancel'>;
}

/**
 * What plays next, near the end of a video: its picture and name, how long until it plays, and
 * buttons to play it now or not at all. The caller counts and plays; the card only shows it. Meant
 * for `VideoPlayer`'s `corner`.
 */
export const UpNextCard = forwardRef<HTMLElement, UpNextCardProps>(
  ({ title, overline, image, icon, seconds, total = 10, question, onPlay, onCancel, labels: ownLabels, className, ...rest }, ref) => {
    const labels = useLabels(ownLabels);
    const id = useId();
    const counting = seconds !== undefined && !question;
    const left = Math.max(0, Math.ceil(seconds ?? 0));
    const done = counting && total > 0 ? Math.min(1, Math.max(0, 1 - (seconds ?? 0) / total)) : 0;
    return (
      <section ref={ref} className={cx('ps-up-next-card', className)} aria-labelledby={id} {...rest}>
        {counting && (
          <span className="ps-up-next-card-bar" aria-hidden="true">
            <span className="ps-up-next-card-bar-fill" style={{ width: `${done * 100}%` }} />
          </span>
        )}
        <div className="ps-up-next-card-body">
          <div className="ps-up-next-card-picture">
            <TitlePicture image={image} icon={icon} watchedLabel="" />
          </div>
          {/* Read once, when the card appears: the seconds are not in it, so it isn't read again. */}
          <div className="ps-up-next-card-text" role="status">
            <span className="ps-up-next-card-label">{question ?? labels.upNext}</span>
            <span className="ps-up-next-card-title" id={id}>{title}</span>
            {overline && <span className="ps-up-next-card-overline">{overline}</span>}
          </div>
        </div>
        <div className="ps-up-next-card-actions">
          {counting && <span className="ps-up-next-card-count">{labels.playsIn.replace('{seconds}', String(left))}</span>}
          {onCancel && <Button size="sm" surface={2} onClick={onCancel}>{labels.cancel}</Button>}
          <Button size="sm" variant="primary" icon={<IconPlay size={14} />} onClick={onPlay}>{labels.playNow}</Button>
        </div>
      </section>
    );
  }
);
UpNextCard.displayName = 'UpNextCard';
