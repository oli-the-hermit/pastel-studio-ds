import React, { forwardRef } from 'react';
import { cx } from '../../lib/cx';

export interface FilterToggleProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'onChange' | 'value' | 'children'> {
  /** What it keeps when on: "Saved". */
  label: React.ReactNode;
  /** On: only what `label` says is shown. */
  pressed: boolean;
  onChange: (pressed: boolean) => void;
  /** How many items it would leave, as a quieter number after the label. */
  count?: number;
  /** A small icon before the label. */
  icon?: React.ReactNode;
  /** `lg` beside FilterChips of that size. */
  size?: 'md' | 'lg';
}

/**
 * A filter that is on or off, as a chip beside FilterChips and FilterMenu: "Saved". On, it takes
 * the accent container. A toggle button (`aria-pressed`); Space or Enter turns it.
 */
export const FilterToggle = forwardRef<HTMLButtonElement, FilterToggleProps>(
  ({ label, pressed, onChange, count, icon, size = 'md', className, type = 'button', onClick, ...rest }, ref) => (
    <button
      ref={ref}
      type={type}
      className={cx('ps-filter-toggle', size === 'lg' && 'ps-filter-toggle--lg', pressed && 'is-pressed', className)}
      aria-pressed={pressed}
      onClick={(e) => {
        onClick?.(e);
        if (!e.defaultPrevented) onChange(!pressed);
      }}
      {...rest}
    >
      {icon}
      <span className="ps-filter-toggle-label">{label}</span>
      {/* The space keeps the words apart in the button's name; a flex container draws none of it. */}
      {count !== undefined && <>{' '}<span className="ps-filter-toggle-count">{count}</span></>}
    </button>
  )
);
FilterToggle.displayName = 'FilterToggle';
