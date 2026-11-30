import { createContext, useContext } from 'react';
import type { ToggleAction } from '../MediaControls';

/** What a MediaViewer offers to whatever it holds: its full screen, and its zoom when it has one. */
export interface MediaViewerControls {
  /** The viewer's full screen: give it to a VideoPlayer as `fullscreen`. */
  fullscreen: ToggleAction;
  zoom?: {
    zoomed: boolean;
    zoomIn: () => void;
    zoomOut: () => void;
    fit: () => void;
    /** Actual size, when the media is larger than the stage. */
    actualSize?: () => void;
  };
  /** Videos only: while on, a drag pans and a click doesn't play or pause. */
  hand?: ToggleAction;
}

export const MediaViewerContext = createContext<MediaViewerControls | null>(null);

/** The controls of the MediaViewer around the caller; null outside one. */
export const useMediaViewer = (): MediaViewerControls | null => useContext(MediaViewerContext);
