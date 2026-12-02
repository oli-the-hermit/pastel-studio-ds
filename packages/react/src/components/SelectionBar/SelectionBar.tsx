import React, { forwardRef } from 'react';
import { IconClose } from '../../icons';
import { useLabels, type LabelOverrides } from '../../labels';
import { cx } from '../../lib/cx';
import { IconButton } from '../IconButton';

export interface SelectionBarProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'role'> {
  /** How many are selected, in words: "3 selected". Read out politely when it changes. */
  label: string;
  /** What can be done with them, in order: TextButtons, or Menus for an action with choices. */
  children?: React.ReactNode;
  /** Leaves the selection: the cross at the bar's end. */
  onClear: () => void;
  labels?: LabelOverrides<'clearSelection'>;
}

/**
 * A bar for what is selected in a grid or a list: how many, what can be done with them all, and a
 * cross that leaves the selection. It floats over the lower edge of what scrolls (sticky), so it
 * stays in reach in a long grid. Show it only while something can be selected.
 */
export const SelectionBar = forwardRef<HTMLDivElement, SelectionBarProps>(({ label, children, onClear, labels: ownLabels, className, ...rest }, ref) => {
  const labels = useLabels(ownLabels);
  return (
    <div ref={ref} className={cx('ps-selection-bar', className)} role="group" aria-label={label} {...rest}>
      <span className="ps-selection-bar-count" role="status">{label}</span>
      {children ? <span className="ps-selection-bar-actions">{children}</span> : null}
      <IconButton label={labels.clearSelection} size="sm" onClick={onClear}>
        <IconClose size={18} />
      </IconButton>
    </div>
  );
});
SelectionBar.displayName = 'SelectionBar';
