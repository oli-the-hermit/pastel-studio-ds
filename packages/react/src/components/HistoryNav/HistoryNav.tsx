import React, { forwardRef, useMemo } from 'react';
import { IconChevronLeft, IconChevronRight } from '../../icons';
import { useLabels, type LabelOverrides } from '../../labels';
import { cx } from '../../lib/cx';
import { IconButton } from '../IconButton';
import { TextButton } from '../TextButton';
import { ariaKeyShortcuts, useTooltip } from '../Tooltip';

/** What a page may add to one of the two buttons: `autoFocus`, `data-*` marks, a `ref`. */
type ButtonExtras = Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'onClick' | 'disabled' | 'aria-label'> & { [mark: `data-${string}`]: string | boolean | undefined };

export interface HistoryNavProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'children'> {
  /** Where Back goes ("Home", "Alien"), written beside its chevron. Without it Back is a bare chevron. */
  backLabel?: string;
  /** Goes back one page. Without it Back is shown but can't be pressed (nothing to go back to). */
  onBack?: () => void;
  /** Goes forth to the page Back just left. Without it Forward can't be pressed (nothing is ahead). */
  onForward?: () => void;
  /** `false` for a page that only goes back: no Forward button at all. */
  forward?: boolean;
  /** The chevrons' size: `sm` beside smaller controls, and where a line is short of room. */
  size?: 'md' | 'sm';
  /** The keys that do the same, as menus print them ("Alt+←"): shown in the tooltips. The page handles the keys. */
  backShortcut?: string;
  forwardShortcut?: string;
  backProps?: ButtonExtras;
  forwardProps?: ButtonExtras;
  labels?: LabelOverrides<'back' | 'forward' | 'backTo'>;
}

/**
 * Back and Forward for pages that open one over another, as a browser's: a chevron with the name of where it goes,
 * and a chevron that returns to the page just left. It draws the two buttons; the page keeps the history.
 */
export const HistoryNav = forwardRef<HTMLDivElement, HistoryNavProps>(
  ({ backLabel, onBack, onForward, forward = true, size = 'md', backShortcut, forwardShortcut, backProps, forwardProps, labels: ownLabels, className, ...rest }, ref) => {
    const labels = useLabels(ownLabels);
    // The name beside the chevron may be cut short: the tooltip says it whole, and what the button does.
    const content = useMemo(() => (backLabel ? { label: labels.backTo.replace('{name}', backLabel), shortcut: backShortcut } : null), [backLabel, backShortcut, labels.backTo]);
    const tip = useTooltip(content);
    return (
      <div ref={ref} className={cx('ps-history-nav', size === 'sm' && 'ps-history-nav--sm', className)} {...rest}>
        {backLabel ? (
          <>
            <TextButton
              {...backProps}
              ref={tip.ref}
              className={cx('ps-history-nav-back', backProps?.className)}
              disabled={!onBack}
              onClick={onBack}
              aria-keyshortcuts={ariaKeyShortcuts(backShortcut)}
              aria-describedby={tip.describedBy}
            >
              <IconChevronLeft size={18} />
              <span className="ps-history-nav-name">{backLabel}</span>
            </TextButton>
            {tip.element}
          </>
        ) : (
          <IconButton {...backProps} size={size} label={labels.back} shortcut={backShortcut} disabled={!onBack} onClick={onBack}>
            <IconChevronLeft size={18} />
          </IconButton>
        )}
        {forward && (
          <IconButton {...forwardProps} size={size} label={labels.forward} shortcut={forwardShortcut} disabled={!onForward} onClick={onForward}>
            <IconChevronRight size={18} />
          </IconButton>
        )}
      </div>
    );
  }
);
HistoryNav.displayName = 'HistoryNav';
