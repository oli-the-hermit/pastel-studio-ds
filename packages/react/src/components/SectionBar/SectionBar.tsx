import React, { forwardRef, useRef } from 'react';
import { cx } from '../../lib/cx';
import { OverflowRow } from '../OverflowRow';

export interface SectionBarItem {
  key: string;
  label: string;
  icon?: React.ReactNode;
}

export interface SectionBarProps extends Omit<React.HTMLAttributes<HTMLElement>, 'onSelect'> {
  /** Accessible name, e.g. "Main". */
  label: string;
  items: SectionBarItem[];
  activeKey: string;
  /** A section was chosen (Enter, a click), by its key. Moving along the bar chooses nothing. */
  onSelect: (key: string) => void;
  /**
   * Only the icons are drawn, each as wide as it is high, for a phone: the words stay for screen readers. Every item
   * then needs an `icon`, and the page's title has to say which section is open.
   */
  iconOnly?: boolean;
  /** Before the sections: the way back (an IconButton). */
  start?: React.ReactNode;
  /** After the sections: a few tools. */
  end?: React.ReactNode;
}

/**
 * The app's sections as a bar across the top, for a screen that is worked with the arrows of a
 * remote or a gamepad: NavRail's place on a TV, as AppShell's `topBar`. The sections are one stop
 * for the arrows of a page (`useSpatialFocus`): the focus arrives on the current one, ← and → walk
 * along them, and Enter opens the one it is on. `start` and `end` are stops of their own beside them.
 */
export const SectionBar = forwardRef<HTMLElement, SectionBarProps>(({ label, items, activeKey, onSelect, iconOnly = false, start, end, className, ...rest }, ref) => {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const current = items.findIndex((item) => item.key === activeKey);
  const tabStop = current >= 0 ? current : 0;

  const onKeyDown = (e: React.KeyboardEvent, i: number) => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    const to = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? items.length - 1 : null;
    // Past an end the key is the page's: to what stands before or after the sections.
    if (to === null || to === i || to < 0 || to >= items.length) return;
    e.preventDefault();
    refs.current[to]?.focus();
  };

  return (
    <nav ref={ref} className={cx('ps-section-bar', iconOnly && 'ps-section-bar--icons', className)} aria-label={label} {...rest}>
      {start && <div className="ps-section-bar-start">{start}</div>}
      <div className="ps-section-bar-items" data-ps-spatial="group">
        <OverflowRow>
          {items.map((item, i) => {
            const active = i === current;
            return (
              <button
                key={item.key}
                ref={(el) => { refs.current[i] = el; }}
                type="button"
                className={cx('ps-section-bar-item', active && 'is-active')}
                data-key={item.key}
                aria-current={active ? 'page' : undefined}
                tabIndex={i === tabStop ? 0 : -1}
                onClick={() => onSelect(item.key)}
                onKeyDown={(e) => onKeyDown(e, i)}
              >
                {item.icon && <span className="ps-section-bar-icon" aria-hidden="true">{item.icon}</span>}
                <span className={cx('ps-section-bar-label', iconOnly && !!item.icon && 'ps-visually-hidden')}>{item.label}</span>
              </button>
            );
          })}
        </OverflowRow>
      </div>
      {end && <div className="ps-section-bar-end">{end}</div>}
    </nav>
  );
});
SectionBar.displayName = 'SectionBar';
