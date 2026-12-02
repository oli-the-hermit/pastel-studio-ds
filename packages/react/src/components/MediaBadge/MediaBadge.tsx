import React, { forwardRef } from 'react';
import { cx } from '../../lib/cx';

export type MediaBadgeProps = React.HTMLAttributes<HTMLSpanElement>;

/** What a video is, in a few outlined letters: "4K", "HDR10", "5.1", "PG-13". */
export const MediaBadge = forwardRef<HTMLSpanElement, MediaBadgeProps>(({ className, ...rest }, ref) => (
  <span ref={ref} className={cx('ps-media-badge', className)} {...rest} />
));
MediaBadge.displayName = 'MediaBadge';
