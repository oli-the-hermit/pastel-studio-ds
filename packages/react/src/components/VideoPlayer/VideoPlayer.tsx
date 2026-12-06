import React, { forwardRef, useEffect, useRef, useState } from 'react';
import { IconChevronLeft } from '../../icons';
import { useLabels, type LabelOverrides } from '../../labels';
import { cx } from '../../lib/cx';
import { padInUse } from '../../lib/intents';
import type { MediaController } from '../../lib/media';
import { useIdle } from '../../lib/useIdle';
import { useSpatialFocus } from '../../lib/useSpatialFocus';
import { IconButton } from '../IconButton';
import { MediaControls, type Chapter, type MediaControlsProps, type ToggleAction } from '../MediaControls';
import type { MenuItem } from '../Menu';
import { VideoSurface } from '../VideoSurface';

export interface VideoPlayerProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'children' | 'title'> {
  media: MediaController;
  /** The picture: a `<video>` bound with `useMediaElement`, or a canvas. */
  children: React.ReactNode;
  /** `basic` a video file; `movie` films and episodes (chapters, captions, next). */
  variant?: 'basic' | 'movie';
  /** `filled` the controls under the picture, on a card; `overlay` a dock over it (always in full screen). */
  controls?: 'filled' | 'overlay';
  /** Width / height of the picture. Without `fill`, the player takes its width and this sets its height. */
  aspectRatio?: number;
  /**
   * Fill the parent: for a viewer or a pane whose size is set from outside. The picture is fitted
   * inside whatever its shape (a 9:16 clip in a wide pane keeps its full height) and is never cropped.
   */
  fill?: boolean;
  title?: string;
  /** Above the title, e.g. "Season 1 · Episode 3". */
  overline?: string;
  chapters?: Chapter[];
  /** A picture of the moment pointed at on the seek bar, above the time: a `SheetFrame` (see MediaControls). */
  seekPreview?: (time: number) => React.ReactNode;
  /** The captions toggle and the line to show now. */
  captions?: ToggleAction & { text?: string };
  settings?: MenuItem[];
  onNext?: () => void;
  hasNext?: boolean;
  pip?: ToggleAction;
  /**
   * Full screen kept by whatever holds the player (a MediaViewer: `useMediaViewer()?.fullscreen`).
   * The button, F and a double click use it, and the player has no full screen of its own.
   */
  fullscreen?: ToggleAction;
  /** Why the video can't be shown. Left out, it says so when `media.error` is set. */
  error?: React.ReactNode;
  /** What can be done about it: a button or two under the reason. */
  errorActions?: React.ReactNode;
  theater?: ToggleAction;
  /** More controls at the end of the bar, e.g. the list of episodes. */
  tools?: React.ReactNode;
  /** Over the picture, above the controls at the end: a skip button, an UpNextCard. Stays while the controls hide. */
  corner?: React.ReactNode;
  /** A panel over the end side of the picture, e.g. the episodes. The app opens and closes it. */
  panel?: React.ReactNode;
  /** Over the picture once it has ended, in place of "Play again". */
  ending?: React.ReactNode;
  /** A back button in the overlay header, to leave the film. */
  onBack?: () => void;
  /** Hides the overlay controls after a moment without activity while playing (default true). */
  autoHide?: boolean;
  /**
   * The controls are hidden now, said by the app: for one that keeps the time itself (`autoHide={false}`),
   * where the picture is drawn by something this player does not see move. It is as the player's own wait:
   * the controls fade, and the focus goes back to the picture.
   */
  idle?: boolean;
  /**
   * The arrows are a D-pad's (a remote, a gamepad), with nothing else to reach the controls with: on the picture
   * ↑ goes to the Back button and ↓ to the controls (first to what stands in `corner`), and from a control they
   * go to the one next to it. ← and → still seek on the picture; the volume is the slider's then. Left out, it is
   * so while a gamepad or a remote is what is in use (`notePadInput`).
   */
  dpad?: boolean;
  labels?: MediaControlsProps['labels'] & LabelOverrides<'back' | 'videoPlayer' | 'videoError'>;
}

/**
 * A video player: VideoSurface and MediaControls, with full screen, controls that hide while you
 * watch, and keyboard shortcuts when it has focus: Space, K or Enter play, J and L 10 s, ← and → 5 s,
 * ↑ and ↓ volume, M mute, F full screen, C captions, 0–9 jump to 0–90%. With a D-pad (`dpad`) ↑ and ↓
 * go to the Back button and to the controls instead, and the arrows move between the controls.
 */
export const VideoPlayer = forwardRef<HTMLDivElement, VideoPlayerProps>(
  (
    {
      media,
      children,
      variant = 'basic',
      controls = 'filled',
      aspectRatio = 16 / 9,
      fill = false,
      title,
      overline,
      chapters,
      seekPreview,
      captions,
      settings,
      onNext,
      hasNext,
      pip,
      fullscreen,
      error,
      errorActions,
      theater,
      tools,
      corner,
      panel,
      ending,
      onBack,
      autoHide = true,
      idle: idleSaid = false,
      dpad,
      labels: ownLabels,
      className,
      ...rest
    },
    forwardedRef
  ) => {
    const labels = useLabels(ownLabels);
    const rootRef = useRef<HTMLDivElement | null>(null);
    const [isFullscreen, setFullscreen] = useState(false);
    const overlay = controls === 'overlay' || isFullscreen;
    const fills = fill || isFullscreen;
    // Filling, the picture's edge comes from the video itself once it is known: a file's stored
    // size can be wrong (a phone clip filmed upright), and the element's never is.
    const ratio = fills && media.width > 0 && media.height > 0 ? media.width / media.height : aspectRatio;
    const [idleByItself, wake, wakeOnMove] = useIdle(overlay && autoHide && media.playing);
    const idle = idleByItself || idleSaid;
    const isDpad = () => dpad ?? padInUse(rootRef.current?.ownerDocument);
    /** True while the focus is put back on the picture: that is no activity. */
    const returning = useRef(false);
    const arrows = useSpatialFocus({ disabled: () => !isDpad() });

    // The controls hide with the focus on one of them: it goes back to the picture, so that the next key is the
    // picture's (Space plays) and does not press a button nobody sees. What stays in view keeps it.
    useEffect(() => {
      const el = rootRef.current;
      const focused = el?.ownerDocument.activeElement;
      if (!idle || !el || !focused || focused === el || !el.contains(focused)) return;
      if (focused.closest('.ps-video-player-corner, .ps-video-player-panel, .ps-video-player-ending')) return;
      returning.current = true;
      el.focus({ preventScroll: true });
      returning.current = false;
    }, [idle]);

    useEffect(() => {
      const doc = rootRef.current?.ownerDocument;
      if (!doc) return;
      const sync = () => setFullscreen(doc.fullscreenElement === rootRef.current);
      doc.addEventListener('fullscreenchange', sync);
      return () => doc.removeEventListener('fullscreenchange', sync);
    }, []);

    const toggleFullscreen = () => {
      if (fullscreen) return fullscreen.onToggle();
      const el = rootRef.current;
      if (!el) return;
      if (el.ownerDocument.fullscreenElement) void el.ownerDocument.exitFullscreen();
      else void el.requestFullscreen?.();
    };

    /** From the picture with a D-pad: up to the way back, down to what is offered now, else to Play. */
    const toControls = (up: boolean) => {
      const el = rootRef.current;
      if (!el) return;
      const first = (part: string) =>
        Array.from(el.querySelectorAll<HTMLElement>(`${part} :is(button, a[href], [tabindex="0"])`)).find((c) => c.tabIndex >= 0 && !c.matches(':disabled'));
      const to = el.querySelector('.ps-video-player-ending')
        ? first('.ps-video-player-ending')
        : up
          ? (first('.ps-video-player-header') ?? first('.ps-video-player-panel'))
          : (first('.ps-video-player-corner') ?? el.querySelector<HTMLElement>('.ps-video-player-controls .ps-transport-controls-play') ?? first('.ps-video-player-controls'));
      to?.focus({ preventScroll: true, focusVisible: true } as FocusOptions);
    };

    const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
      wake();
      // Ctrl, Alt and Cmd combinations belong to the app around the player.
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const onControl = (e.target as HTMLElement).closest('button, [role="slider"], input');
      const k = e.key.toLowerCase();
      const act = (fn: () => void) => {
        e.preventDefault();
        fn();
      };
      if (k === ' ' && !onControl) act(media.toggle);
      else if (k === 'k') act(media.toggle);
      else if (k === 'j') act(() => media.skip(-10));
      else if (k === 'l') act(() => media.skip(10));
      else if (k === 'm') act(media.toggleMute);
      else if (k === 'f') act(toggleFullscreen);
      else if (k === 'c' && captions) act(captions.onToggle);
      // On a control the key is its own; an arrow it has no use for goes to the control next to it (a D-pad).
      else if (onControl) arrows.onKeyDown(e);
      else if (k === 'enter') act(media.toggle);
      else if (isDpad() && (k === 'arrowup' || k === 'arrowdown')) act(() => toControls(k === 'arrowup'));
      else if (k === 'arrowleft') act(() => media.skip(-5));
      else if (k === 'arrowright') act(() => media.skip(5));
      else if (k === 'arrowup') act(() => media.setVolume(Math.min(1, media.volume + 0.05)));
      else if (k === 'arrowdown') act(() => media.setVolume(Math.max(0, media.volume - 0.05)));
      else if (/^[0-9]$/.test(k)) act(() => media.seek((Number(k) / 10) * media.duration));
    };

    const over = ending !== undefined && ending !== null && media.ended;
    const problem = error ?? (media.error ? labels.videoError : undefined);

    return (
      <div
        ref={(el) => {
          rootRef.current = el;
          if (typeof forwardedRef === 'function') forwardedRef(el);
          else if (forwardedRef) forwardedRef.current = el;
        }}
        className={cx('ps-video-player', overlay && 'ps-video-player--overlay', fill && 'ps-video-player--fill', isFullscreen && 'is-fullscreen', idle && 'is-idle', !media.playing && 'is-paused', className)}
        tabIndex={0}
        aria-label={title ?? labels.videoPlayer}
        onPointerMove={wakeOnMove}
        onPointerDown={wake}
        onKeyDown={onKeyDown}
        onKeyDownCapture={arrows.onKeyDownCapture}
        onFocus={() => {
          if (!returning.current) wake();
        }}
        {...rest}
      >
        <VideoSurface
          aspectRatio={ratio}
          fill={fills}
          playing={media.playing}
          waiting={media.waiting}
          ended={media.ended}
          error={problem}
          errorActions={errorActions}
          caption={captions?.active ? captions.text : undefined}
          showCenterPlay={!over}
          onPlay={media.play}
          onReplay={
            over
              ? undefined
              : () => {
                  media.seek(0);
                  media.play();
                }
          }
          onClick={(e) => {
            if ((e.target as HTMLElement).closest('.ps-video-surface-media') && !problem) media.toggle();
          }}
          onDoubleClick={toggleFullscreen}
          className="ps-video-player-surface"
          labels={ownLabels}
        >
          {children}
        </VideoSurface>

        {over && <div className="ps-video-player-ending" data-theme="dark">{ending}</div>}

        {overlay && (title || onBack) && (
          <div className="ps-video-player-header">
            {onBack && (
              <IconButton label={labels.back} surface="overlay" className="ps-video-player-back" onClick={onBack}>
                <IconChevronLeft size={18} />
              </IconButton>
            )}
            {title && (
              <div className="ps-video-player-heading">
                {overline && <span className="ps-video-player-overline">{overline}</span>}
                <span className="ps-video-player-title">{title}</span>
              </div>
            )}
          </div>
        )}

        {corner && <div className="ps-video-player-corner" data-theme="dark">{corner}</div>}
        {panel && <div className="ps-video-player-panel" data-theme="dark">{panel}</div>}

        <MediaControls
          className="ps-video-player-controls"
          media={media}
          variant={variant}
          surface={overlay ? 'overlay' : 'filled'}
          title={overlay ? undefined : title}
          chapters={chapters}
          seekPreview={seekPreview}
          captions={captions}
          settings={settings}
          onNext={onNext}
          hasNext={hasNext}
          pip={pip}
          theater={theater}
          endSlot={tools}
          fullscreen={{ active: fullscreen ? fullscreen.active : isFullscreen, onToggle: toggleFullscreen }}
          labels={ownLabels}
        />
      </div>
    );
  }
);
VideoPlayer.displayName = 'VideoPlayer';
