import React, { useEffect, useId, useRef, useState } from 'react';
import { IconClose } from '../../icons';
import { useLabels, type LabelOverrides } from '../../labels';
import { cssDurationMs } from '../../lib/css';
import { cx } from '../../lib/cx';
import { useBlockingOverlay } from '../../lib/overlays';
import { InPortal } from '../../lib/portal';
import { deepActiveElement } from '../../lib/shadowDom';
import { useSpatialFocus } from '../../lib/useSpatialFocus';
import { IconButton } from '../IconButton';

export interface ModalProps {
  isOpen: boolean;
  title: string;
  /** Called by the close button, and by Escape when `dismissible`. */
  onClose: () => void;
  /** A line under the title, in quieter type: what the dialog is about ("3 files in Harbour at dusk"). */
  description?: string;
  /**
   * How wide it may be: `md` for a question or a short form, `lg` for two columns or a long form, `xl` for a table
   * or a grid of pictures. It never passes the window's width.
   */
  size?: 'md' | 'lg' | 'xl';
  /** The same as `size="lg"`; `size` wins when both are given. */
  wide?: boolean;
  /**
   * When true, Escape also closes the modal. Form modals leave this off so typed
   * input is only discarded through the explicit close and Cancel buttons.
   * Clicking the backdrop never closes a modal.
   */
  dismissible?: boolean;
  children: React.ReactNode;
  /** Extra class on the dialog, e.g. to size a dialog built on it. */
  className?: string;
  /**
   * Where focus goes when the modal opens. By default the first field, or the dialog itself when
   * there is none. A ref, or a function that finds the element (e.g. a tree's current row), sends
   * it there instead; `'dialog'` keeps it on the dialog. Falls back to the dialog when it finds
   * nothing.
   */
  initialFocus?: React.RefObject<HTMLElement | null> | (() => HTMLElement | null | undefined) | 'dialog';
  labels?: LabelOverrides<'close'>;
}

const FOCUSABLE = 'a[href], button:not(:disabled), input:not(:disabled):not([type="hidden"]), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])';

/** A dialog over the page: a title, a close button and whatever it asks or shows. */
export function Modal({ isOpen, title, description, onClose, size, wide = false, dismissible = false, children, className, initialFocus, labels: ownLabels }: ModalProps) {
  const labels = useLabels(ownLabels);
  const initialFocusRef = useRef(initialFocus);
  initialFocusRef.current = initialFocus;
  const titleId = useId();
  const descriptionId = useId();
  const width = size ?? (wide ? 'lg' : 'md');
  const modalRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  // Keep the last content on screen while the exit animation plays.
  const [mounted, setMounted] = useState(isOpen);
  useBlockingOverlay(isOpen || mounted);
  const lastRef = useRef({ title, description, children });
  if (isOpen) lastRef.current = { title, description, children };

  // What had the focus when it opened, noted before a child takes it (`autoFocus` does so before any effect).
  const openerRef = useRef<HTMLElement | null>(null);
  const wasOpen = useRef(false);
  if (isOpen && !wasOpen.current) openerRef.current = deepActiveElement() as HTMLElement | null;
  wasOpen.current = isOpen;

  useEffect(() => {
    if (isOpen) {
      setMounted(true);
      return;
    }
    // Stays mounted while the exit animation (--ps-dur-2 in modal.css) plays.
    const t = window.setTimeout(() => setMounted(false), cssDurationMs('--ps-dur-2'));
    return () => window.clearTimeout(t);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || !dismissible) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      // Taken: whoever sent the key (a gamepad's Back) knows it closed something.
      e.preventDefault();
      onCloseRef.current();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, dismissible]);

  useEffect(() => {
    if (!isOpen) return;
    // Focus goes back to whatever opened the modal once it closes.
    const opener = openerRef.current;

    // Focus the first field (or what `initialFocus` names), or the dialog itself, unless a child
    // already claimed focus (autoFocus).
    const timer = setTimeout(() => {
      const modal = modalRef.current;
      if (!modal || modal.contains(deepActiveElement())) return;
      const want = initialFocusRef.current;
      const target =
        want === 'dialog'
          ? modal
          : typeof want === 'function'
            ? want()
            : want
              ? want.current
              : modal.querySelector<HTMLElement>('input:not([type="hidden"]), textarea, select, .ps-select-trigger');
      (target ?? modal).focus();
    }, 50);

    return () => {
      clearTimeout(timer);
      if (opener?.isConnected) opener.focus();
    };
  }, [isOpen]);

  // The arrow keys go from one control of the dialog to the next, as on a page (and as a gamepad's do).
  const arrows = useSpatialFocus();
  // Tab stays inside the dialog: the page behind it is not reachable while it is open.
  const keepFocusInside = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'Tab') return arrows.onKeyDown(e);
    const items = Array.from(e.currentTarget.querySelectorAll<HTMLElement>(FOCUSABLE));
    if (!items.length) {
      e.preventDefault();
      return;
    }
    const first = items[0];
    const last = items[items.length - 1];
    const active = deepActiveElement();
    if (e.shiftKey && (active === first || active === e.currentTarget)) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && active === last) {
      e.preventDefault();
      first.focus();
    }
  };

  if (!isOpen && !mounted) return null;
  const shown = isOpen ? { title, description, children } : lastRef.current;

  return (
    <InPortal>
    <div className={cx('ps-modal-backdrop', !isOpen && 'is-closing')} aria-hidden={!isOpen || undefined}>
      <div
        ref={modalRef}
        className={cx('ps-modal', width === 'lg' && 'ps-modal--wide', width === 'xl' && 'ps-modal--xl', className)}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={shown.description ? descriptionId : undefined}
        tabIndex={-1}
        onKeyDown={keepFocusInside}
        onKeyDownCapture={arrows.onKeyDownCapture}
      >
        <div className="ps-modal-header">
          <div className="ps-modal-heading">
            <h3 className="ps-modal-title" id={titleId}>{shown.title}</h3>
            {shown.description && <p className="ps-modal-description" id={descriptionId}>{shown.description}</p>}
          </div>
          {/* The way back out for a gamepad when Escape does not close it: `performIntent('back')`. */}
          <IconButton label={labels.close} onClick={onClose} data-ps-intent="back">
            <IconClose size={18} strokeWidth={2.2} />
          </IconButton>
        </div>
        <div className="ps-modal-body">
          {shown.children}
        </div>
      </div>
    </div>
    </InPortal>
  );
}
