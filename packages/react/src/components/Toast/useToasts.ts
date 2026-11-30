import type React from 'react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { cssDurationMs } from '../../lib/css';
import type { ToastAction, ToastData, ToastTone } from './Toast';

/** How long a toast stays before it slides out. */
const VISIBLE_MS = 3500;
/** A toast with an action waits longer, so there is time to read it and decide. */
const ACTION_VISIBLE_MS = 8000;

export interface ShowToastOptions {
  /** A button after the message ("Undo", "Create code"); choosing it dismisses the toast. */
  action?: ToastAction;
}

/**
 * The list of toasts for a `ToastRegion`. `showToast` adds one; it slides out by itself after
 * a few seconds (longer with an action) and is removed once its exit animation has played.
 * `dismissToast` sends one away early: pass it to the region's `onDismiss` for close buttons.
 */
export function useToasts() {
  const [toasts, setToasts] = useState<ToastData[]>([]);
  const nextId = useRef(0);
  const timers = useRef(new Set<number>());

  useEffect(() => {
    const pending = timers.current;
    return () => pending.forEach((t) => window.clearTimeout(t));
  }, []);

  const later = (run: () => void, ms: number) => {
    const t = window.setTimeout(() => {
      timers.current.delete(t);
      run();
    }, ms);
    timers.current.add(t);
  };

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.map((t) => (t.id === id ? { ...t, leaving: true } : t)));
    // Removed once the slide-out transition (--ps-dur-2 in toast.css) has played.
    later(() => setToasts((prev) => prev.filter((t) => t.id !== id)), cssDurationMs('--ps-dur-2'));
  }, []);

  const showToast = useCallback((message: React.ReactNode, tone: ToastTone = 'success', options: ShowToastOptions = {}) => {
    const id = `ps-toast-${++nextId.current}`;
    setToasts((prev) => [...prev, { id, message, tone, action: options.action }]);
    later(() => dismissToast(id), options.action ? ACTION_VISIBLE_MS : VISIBLE_MS);
  }, [dismissToast]);

  return { toasts, showToast, dismissToast };
}
