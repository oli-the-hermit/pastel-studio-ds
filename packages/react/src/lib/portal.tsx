import React, { createContext, useContext, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

const PortalContext = createContext<HTMLElement | null>(null);

export interface PortalProviderProps {
  /** Where floating layers render. Must be styled with the design system, like the app. */
  container: HTMLElement | null;
  children: React.ReactNode;
}

/**
 * Sets where floating layers render: popovers, menus, tours, modals and toasts. Without it,
 * popovers and tours go to the document's body and modals and toasts render in place, which is
 * right for a page. An app inside a shadow root or a transformed element (a node in a graph
 * editor, an embedded widget) gives them a container of its own, outside the transform and
 * inside its styles, so they are neither unstyled nor clipped.
 */
export function PortalProvider({ container, children }: PortalProviderProps) {
  return <PortalContext.Provider value={container}>{children}</PortalContext.Provider>;
}

/** The container set by the nearest PortalProvider, or null. */
export function usePortalContainer(): HTMLElement | null {
  return useContext(PortalContext);
}

/**
 * Where a floating layer of `doc` renders: the container when it is in that document, else the
 * body. In full screen only what is inside the full-screen element is drawn, so a layer goes there.
 */
export function floatingRoot(container: HTMLElement | null, doc: Document): Element {
  const home = container && container.ownerDocument === doc ? container : doc.body;
  const full = doc.fullscreenElement;
  return full && !full.contains(home) ? full : home;
}

/** The element in full screen, or null. */
function useFullscreenElement(): Element | null {
  const [full, setFull] = useState<Element | null>(() => document.fullscreenElement ?? null);
  useEffect(() => {
    const sync = () => setFull(document.fullscreenElement ?? null);
    sync();
    document.addEventListener('fullscreenchange', sync);
    return () => document.removeEventListener('fullscreenchange', sync);
  }, []);
  return full;
}

/**
 * Renders into the PortalProvider's container when there is one, otherwise in place. While
 * something is in full screen, inside that, or it wouldn't be drawn at all.
 */
export function InPortal({ children }: { children: React.ReactNode }) {
  const container = usePortalContainer();
  const full = useFullscreenElement();
  const target = full && !(container && full.contains(container)) ? full : container;
  return target ? createPortal(children, target) : <>{children}</>;
}
