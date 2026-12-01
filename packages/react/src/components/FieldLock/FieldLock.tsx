import React, { forwardRef } from 'react';
import { IconLock } from '../../icons';
import { useLabels, type LabelOverrides } from '../../labels';
import { cx } from '../../lib/cx';
import { TextButton } from '../TextButton';

export interface FieldLockProps extends Omit<React.HTMLAttributes<HTMLSpanElement>, 'children'> {
  /** The field holds the person's own value, which nothing automatic replaces. False draws nothing and keeps the row's height. */
  own: boolean;
  /** Lets go of the person's value: the automatic one comes back. */
  onReset: () => void;
  /** The way back can't be taken now (the form is saving). */
  disabled?: boolean;
  labels?: LabelOverrides<'editedByYou' | 'useAutomatic'>;
}

/**
 * Says that a field's value is the person's own and is kept as it is, with the way back to the
 * automatic one. It goes in a Field's `action`, at the far end of the label's row. That it
 * became the person's own is read out; the button is only there while it is.
 */
export const FieldLock = forwardRef<HTMLSpanElement, FieldLockProps>(
  ({ own, onReset, disabled = false, labels: ownLabels, className, ...rest }, ref) => {
    const labels = useLabels(ownLabels);
    return (
      <span ref={ref} className={cx('ps-field-lock', own && 'is-own', className)} {...rest}>
        <span className="ps-field-lock-words" role="status">
          {own && (
            <>
              <IconLock size={12} />
              {labels.editedByYou}
            </>
          )}
        </span>
        {own && (
          <TextButton size="xs" accent disabled={disabled} onClick={onReset}>
            {labels.useAutomatic}
          </TextButton>
        )}
      </span>
    );
  }
);
FieldLock.displayName = 'FieldLock';
