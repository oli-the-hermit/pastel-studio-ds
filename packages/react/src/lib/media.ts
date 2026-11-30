import { useEffect, useState } from 'react';

/** Why nothing plays: the file couldn't be read, its data is damaged, or the format isn't one this player knows. */
export type MediaErrorKind = 'network' | 'decode' | 'unsupported';

/** What a player shows. Times in seconds; volume 0–1; `buffered` is the end of the loaded range. */
export interface MediaState {
  playing: boolean;
  currentTime: number;
  duration: number;
  buffered: number;
  volume: number;
  muted: boolean;
  rate: number;
  /** Stalled while loading more data. */
  waiting: boolean;
  ended: boolean;
  /** The picture's own size in pixels, as the element reports it (rotation applied). 0 for audio and until it is known. */
  width: number;
  height: number;
  /** Set when the media failed; a new source clears it. */
  error?: MediaErrorKind;
}

/**
 * One object every media component reads: the state and the actions that change it. Bind it to a
 * real `<audio>` or `<video>` with `useMediaElement`, or drive it with a simulation in demos and tests.
 */
export interface MediaController extends MediaState {
  play: () => void;
  pause: () => void;
  toggle: () => void;
  seek: (time: number) => void;
  skip: (delta: number) => void;
  setVolume: (volume: number) => void;
  toggleMute: () => void;
  setRate: (rate: number) => void;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export const INITIAL_MEDIA_STATE: MediaState = {
  playing: false,
  currentTime: 0,
  duration: 0,
  buffered: 0,
  volume: 0.8,
  muted: false,
  rate: 1,
  waiting: false,
  ended: false,
  width: 0,
  height: 0,
};

const EVENTS = ['play', 'pause', 'timeupdate', 'durationchange', 'progress', 'volumechange', 'ratechange', 'waiting', 'playing', 'ended', 'loadedmetadata', 'seeked', 'resize', 'error', 'emptied', 'loadstart'];

// MediaError's codes; 1 (the app stopped the download itself) is not a failure.
const ERROR_KINDS: Record<number, MediaErrorKind> = { 2: 'network', 3: 'decode', 4: 'unsupported' };

// A source that can't play rejects play(): the element's own error says so, the promise needn't too.
const start = (el: HTMLMediaElement | null) => void el?.play()?.catch(() => {});

/** A MediaController bound to an `<audio>` or `<video>` element. */
export function useMediaElement(ref: React.RefObject<HTMLMediaElement>): MediaController {
  const [s, setS] = useState<MediaState>(INITIAL_MEDIA_STATE);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const sync = () =>
      setS({
        playing: !el.paused && !el.ended,
        currentTime: el.currentTime,
        duration: Number.isFinite(el.duration) ? el.duration : 0,
        buffered: el.buffered.length ? el.buffered.end(el.buffered.length - 1) : 0,
        volume: el.volume,
        muted: el.muted,
        rate: el.playbackRate,
        waiting: el.readyState < 3 && !el.paused,
        ended: el.ended,
        width: 'videoWidth' in el ? (el as HTMLVideoElement).videoWidth : 0,
        height: 'videoHeight' in el ? (el as HTMLVideoElement).videoHeight : 0,
        error: el.error ? ERROR_KINDS[el.error.code] : undefined,
      });
    EVENTS.forEach((e) => el.addEventListener(e, sync));
    sync();
    return () => EVENTS.forEach((e) => el.removeEventListener(e, sync));
  }, [ref]);

  const el = () => ref.current;
  return {
    ...s,
    play: () => start(el()),
    pause: () => el()?.pause(),
    toggle: () => {
      const m = el();
      if (!m) return;
      if (m.paused || m.ended) start(m);
      else m.pause();
    },
    seek: (t) => {
      const m = el();
      if (m) m.currentTime = clamp(t, 0, m.duration || 0);
    },
    skip: (d) => {
      const m = el();
      if (m) m.currentTime = clamp(m.currentTime + d, 0, m.duration || 0);
    },
    setVolume: (v) => {
      const m = el();
      if (!m) return;
      m.volume = clamp(v, 0, 1);
      m.muted = v === 0;
    },
    toggleMute: () => {
      const m = el();
      if (m) m.muted = !m.muted;
    },
    setRate: (r) => {
      const m = el();
      if (m) m.playbackRate = r;
    },
  };
}
