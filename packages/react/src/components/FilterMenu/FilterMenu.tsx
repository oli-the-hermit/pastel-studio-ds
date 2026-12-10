import type { ReactNode } from 'react';
import { IconChevronDown } from '../../icons';
import { cx } from '../../lib/cx';
import { Menu } from '../Menu';

export interface FilterMenuOption<T extends string> {
  value: T;
  label: string;
  /** How many items it would leave: a quieter number at the row's end. */
  count?: number;
  /** A small picture before the words (a MediaBadge for a resolution: "4K"); the tick then goes to the row's end. */
  icon?: ReactNode;
}

export interface FilterMenuProps<T extends string> {
  /** What is filtered by: "Decade". The chip's words while nothing is chosen, and the start of its name. */
  label: string;
  options: FilterMenuOption<T>[];
  /** The chosen values. None filters nothing. */
  value: readonly T[];
  /** The values chosen now, in the order of `options`. */
  onChange: (value: T[]) => void;
  /** `lg` beside FilterChips of that size. */
  size?: 'md' | 'lg';
  /** The edge of the chip the list lines up with. */
  align?: 'start' | 'end';
  className?: string;
}

/**
 * A filter with several values to choose at once, as a chip beside FilterChips: it opens a list
 * with a tick for each value, which stays open while they are ticked. In use, the chip takes the
 * accent container and says what is chosen.
 */
export function FilterMenu<T extends string>({ label, options, value, onChange, size = 'md', align = 'start', className }: FilterMenuProps<T>) {
  const chosen = options.filter((o) => value.includes(o.value));
  const words = chosen.map((o) => o.label).join(', ');
  const logos = options.some((o) => o.icon != null);
  const toggled = (v: T) => options.filter((o) => (o.value === v ? !value.includes(v) : value.includes(o.value))).map((o) => o.value);
  return (
    <Menu
      align={align}
      menuClassName={logos ? 'ps-filter-menu-list--logos' : undefined}
      ariaLabel={chosen.length > 0 ? `${label}: ${words}` : label}
      triggerClassName={cx('ps-filter-menu', size === 'lg' && 'ps-filter-menu--lg', chosen.length > 0 && 'is-chosen', className)}
      trigger={
        <>
          <span className="ps-filter-menu-words">{chosen.length > 0 ? words : label}</span>
          <IconChevronDown size={16} />
        </>
      }
      items={options.map((o) => ({
        key: o.value,
        label: o.label,
        icon: o.icon,
        hint: o.count === undefined ? undefined : String(o.count),
        checked: value.includes(o.value),
        keepOpen: true,
        onSelect: () => onChange(toggled(o.value)),
      }))}
    />
  );
}
