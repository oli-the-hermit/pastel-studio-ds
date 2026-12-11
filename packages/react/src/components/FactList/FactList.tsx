import React, { forwardRef } from 'react';
import { cx } from '../../lib/cx';

export interface Fact {
  /** What the fact is: "Size", "Recorded". */
  label: string;
  /** Its value; several in an array stand one under the other ("Sound": two tracks). */
  value: React.ReactNode | React.ReactNode[];
}

export interface FactListProps extends Omit<React.HTMLAttributes<HTMLDListElement>, 'children'> {
  facts: Fact[];
  /**
   * `beside`: the names in a column at the left, the values beside them, for a dialog of details. `rows`: each fact a
   * tonal row, its name at the left and its value at the right, for a narrow pane.
   */
  variant?: 'beside' | 'rows';
}

/** What is known about one thing, as names and values: a file's details, an album's. The values can be selected. */
export const FactList = forwardRef<HTMLDListElement, FactListProps>(({ facts, variant = 'beside', className, ...rest }, ref) => (
  <dl ref={ref} className={cx('ps-fact-list', `ps-fact-list--${variant}`, className)} {...rest}>
    {facts.map((fact) => (
      <div key={fact.label} className="ps-fact-list-fact">
        <dt>{fact.label}</dt>
        {Array.isArray(fact.value) ? fact.value.map((value, i) => <dd key={i}>{value}</dd>) : <dd>{fact.value}</dd>}
      </div>
    ))}
  </dl>
));
FactList.displayName = 'FactList';
