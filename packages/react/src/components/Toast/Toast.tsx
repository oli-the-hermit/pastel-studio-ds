import React, { forwardRef } from 'react';
import { IconCheck, IconClose, IconInfo, IconWarning } from '../../icons';
import { useLabels, type LabelOverrides } from '../../labels';
import { cx } from '../../lib/cx';
import { InPortal } from '../../lib/portal';

export type ToastTone = 'success' | 'info' | 'warning' | 'error';

/** A button in the toast that does the next step there and then: "Undo", "Create code". */
export interface ToastAction {
  label: string;
  onClick: () => void;
}

export interface ToastData {
  id: string;
  /** A few words: "List saved". */
  message: React.ReactNode;
  /** Sets the color and the icon. */
  tone: ToastTone;
  /** A button after the message. Choosing it also dismisses the toast. */
  action?: ToastAction;
  /** Playing its exit animation. */
  leaving?: boolean;
}

/** Every tone has its own icon, so color is never the only signal. */
const TONE_ICONS: Record<ToastTone, React.ReactNode> = {
  success: <IconCheck size={18} strokeWidth={2.4} />,
  info: <IconInfo size={18} />,
  warning: <IconWarning size={18} />,
  error: <IconClose size={18} strokeWidth={2.4} />,
};

export interface ToastProps extends Omit<ToastData, 'id'>, Omit<React.HTMLAttributes<HTMLDivElement>, 'role'> {
  /** Shows a close button: dismisses the toast before it leaves on its own. */
  onDismiss?: () => void;
  labels?: LabelOverrides<'close'>;
}

/** One line of feedback: a tone icon and a message, with an optional action and close button. */
export const Toast = forwardRef<HTMLDivElement, ToastProps>(({ message, tone, action, leaving, onDismiss, labels: ownLabels, className, ...rest }, ref) => {
  const labels = useLabels(ownLabels);
  return (
    <div ref={ref} className={cx('ps-toast', `is-${tone}`, leaving && 'is-leaving', (action || onDismiss) && 'is-actionable', className)} role={tone === 'error' ? 'alert' : undefined} {...rest}>
      <span className="ps-toast-icon" aria-hidden="true">{TONE_ICONS[tone]}</span>
      <span className="ps-toast-message">{message}</span>
      {action && (
        <button
          type="button"
          className="ps-toast-action"
          onClick={() => {
            action.onClick();
            onDismiss?.();
          }}
        >
          {action.label}
        </button>
      )}
      {onDismiss && (
        <button type="button" className="ps-toast-close" aria-label={labels.close} onClick={onDismiss}>
          <IconClose size={16} strokeWidth={2.2} />
        </button>
      )}
    </div>
  );
});
Toast.displayName = 'Toast';

export interface ToastRegionProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'role' | 'children'> {
  /** The toasts to show, oldest first: the list from `useToasts()`. */
  toasts: ToastData[];
  /** Gives every toast a close button: `dismissToast` from `useToasts()`. */
  onDismiss?: (id: string) => void;
}

/**
 * Where toasts appear: the top right of the window. A polite live region; errors interrupt on
 * their own (role="alert"). Set --ps-toast-region-top on its class to clear an app bar.
 */
export const ToastRegion = forwardRef<HTMLDivElement, ToastRegionProps>(({ toasts, onDismiss, className, ...rest }, ref) => (
  <InPortal>
    <div ref={ref} className={cx('ps-toast-region', className)} role="status" aria-live="polite" {...rest}>
      {toasts.map((t) => (
        <Toast key={t.id} message={t.message} tone={t.tone} action={t.action} leaving={t.leaving} onDismiss={onDismiss && (() => onDismiss(t.id))} />
      ))}
    </div>
  </InPortal>
));
ToastRegion.displayName = 'ToastRegion';
