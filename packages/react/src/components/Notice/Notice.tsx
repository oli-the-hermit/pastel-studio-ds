import React, { forwardRef } from 'react';
import { IconCheck, IconInfo, IconWarning } from '../../icons';
import { cx } from '../../lib/cx';

export interface NoticeProps extends React.HTMLAttributes<HTMLDivElement> {
  /** What kind of thing it says: something to know (`neutral`), to look at (`warning`), gone wrong (`danger`), gone well (`success`). */
  tone?: 'neutral' | 'warning' | 'danger' | 'success';
  /** Its mark; by default the tone's own. `false` for none. */
  icon?: React.ReactNode;
  /** What to do about it, at its end: one or two small buttons. */
  actions?: React.ReactNode;
  /** What it says: a sentence. */
  children: React.ReactNode;
}

const MARKS = { neutral: IconInfo, warning: IconWarning, danger: IconWarning, success: IconCheck };

/**
 * A sentence that stays on the page where it applies, with what to do about it: an unsure match on a title's own
 * page, a folder that is not connected. Not a toast: it does not go away by itself.
 */
export const Notice = forwardRef<HTMLDivElement, NoticeProps>(({ tone = 'neutral', icon, actions, className, children, role = 'note', ...rest }, ref) => {
  const Mark = MARKS[tone];
  const mark = icon === undefined ? <Mark size={18} /> : icon;
  const shown = (node: React.ReactNode) => node !== undefined && node !== null && node !== false && node !== '';
  return (
    <div ref={ref} role={role} className={cx('ps-notice', `ps-notice--${tone}`, className)} {...rest}>
      {shown(mark) && <span className="ps-notice-icon" aria-hidden="true">{mark}</span>}
      <span className="ps-notice-text">{children}</span>
      {shown(actions) && <span className="ps-notice-actions">{actions}</span>}
    </div>
  );
});
Notice.displayName = 'Notice';
