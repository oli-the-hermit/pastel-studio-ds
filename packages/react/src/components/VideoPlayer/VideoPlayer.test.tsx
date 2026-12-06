import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { INITIAL_MEDIA_STATE, type MediaController } from '../../lib/media';
import { PipPlayer } from '../PipPlayer';
import { VideoPlayer } from './VideoPlayer';

const media = (over: Partial<MediaController> = {}): MediaController => ({
  ...INITIAL_MEDIA_STATE, currentTime: 50, duration: 100, volume: 0.5,
  play: vi.fn(), pause: vi.fn(), toggle: vi.fn(), seek: vi.fn(), skip: vi.fn(), setVolume: vi.fn(), toggleMute: vi.fn(), setRate: vi.fn(), ...over,
});

afterEach(() => vi.useRealTimers());

describe('VideoPlayer', () => {
  it('is a focusable player named by its title, with the shortcuts on its keys', () => {
    const m = media();
    const onCaptions = vi.fn();
    render(<VideoPlayer media={m} title="Tidal Lines" captions={{ onToggle: onCaptions }}><canvas /></VideoPlayer>);
    const player = screen.getByLabelText('Tidal Lines');
    expect(player.tabIndex).toBe(0);
    fireEvent.keyDown(player, { key: 'k' });
    fireEvent.keyDown(player, { key: 'l' });
    fireEvent.keyDown(player, { key: 'ArrowLeft' });
    fireEvent.keyDown(player, { key: 'ArrowUp' });
    fireEvent.keyDown(player, { key: 'm' });
    fireEvent.keyDown(player, { key: 'c' });
    fireEvent.keyDown(player, { key: '3' });
    expect(m.toggle).toHaveBeenCalledTimes(1);
    expect(vi.mocked(m.skip).mock.calls).toEqual([[10], [-5]]);
    expect(m.setVolume).toHaveBeenCalledWith(0.55);
    expect(m.toggleMute).toHaveBeenCalledTimes(1);
    expect(onCaptions).toHaveBeenCalledTimes(1);
    expect(m.seek).toHaveBeenCalledWith(30);
  });

  it('shows what the app puts over the picture, dark in both themes', () => {
    const { container, rerender } = render(
      <VideoPlayer media={media()} title="Tidal Lines" controls="overlay" tools={<button type="button">Episodes</button>} corner={<button type="button">Skip intro</button>} panel={<p>Season 1</p>} ending={<p>More like this</p>}>
        <canvas />
      </VideoPlayer>
    );
    expect(screen.getByRole('button', { name: 'Episodes' }).closest('.ps-video-player-controls')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Skip intro' }).parentElement!.dataset.theme).toBe('dark');
    expect(container.querySelector('.ps-video-player-panel')!.textContent).toBe('Season 1');
    expect(screen.queryByText('More like this')).toBeNull();
    rerender(<VideoPlayer media={media({ ended: true })} title="Tidal Lines" ending={<p>More like this</p>}><canvas /></VideoPlayer>);
    expect(screen.getByText('More like this')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Play again' })).toBeNull();
    rerender(<VideoPlayer media={media({ ended: true })} title="Tidal Lines"><canvas /></VideoPlayer>);
    expect(screen.getByRole('button', { name: 'Play again' })).toBeTruthy();
  });

  it('sizes itself from the aspect ratio by default', () => {
    const { container } = render(<VideoPlayer media={media()} title="Tidal Lines" aspectRatio={9 / 16}><canvas /></VideoPlayer>);
    const surface = container.querySelector<HTMLElement>('.ps-video-surface')!;
    expect(parseFloat(surface.style.aspectRatio)).toBeCloseTo(9 / 16);
    expect(surface.className).not.toContain('ps-video-surface--fill');
    expect(container.querySelector('.ps-video-surface-frame')).toBeNull();
  });

  it('fills its parent with `fill`: no height from the ratio, so a tall picture is fitted, not cropped', () => {
    const { container } = render(<VideoPlayer media={media()} title="Tidal Lines" fill aspectRatio={9 / 16}><canvas /></VideoPlayer>);
    expect(screen.getByLabelText('Tidal Lines').className).toContain('ps-video-player--fill');
    const surface = container.querySelector<HTMLElement>('.ps-video-surface')!;
    expect(surface.className).toContain('ps-video-surface--fill');
    expect(surface.style.aspectRatio).toBe('');
    // The ratio only places the hairline at the picture's edge
    expect(surface.style.getPropertyValue('--ps-video-surface-ratio')).toBe(String(9 / 16));
    expect(container.querySelector('.ps-video-surface-frame')).not.toBeNull();
  });

  it('takes the picture\'s edge from the video itself once its size is known', () => {
    const { container } = render(<VideoPlayer media={media({ width: 1080, height: 1920 })} title="Tidal Lines" fill aspectRatio={16 / 9}><canvas /></VideoPlayer>);
    expect(container.querySelector<HTMLElement>('.ps-video-surface')!.style.getPropertyValue('--ps-video-surface-ratio')).toBe(String(1080 / 1920));
  });

  it('says a video failed, in its own words or the caller\'s, with what can be done, and drops the play layer', () => {
    const m = media({ error: 'unsupported' });
    const { container, rerender } = render(<VideoPlayer media={m} title="Tidal Lines" errorActions={<button type="button">Open</button>}><canvas /></VideoPlayer>);
    expect(screen.getByRole('alert').textContent).toContain('can\'t be played here');
    expect(screen.getByRole('button', { name: 'Open' })).toBeTruthy();
    expect(container.querySelector('.ps-video-surface-center')).toBeNull();
    fireEvent.click(container.querySelector('canvas')!);
    expect(m.toggle).not.toHaveBeenCalled();
    rerender(<VideoPlayer media={media()} title="Tidal Lines" error="No picture."><canvas /></VideoPlayer>);
    expect(screen.getByRole('alert').textContent).toBe('No picture.');
  });

  it('uses the full screen it is given for F, its button and a double click', () => {
    const onToggle = vi.fn();
    const { container } = render(<VideoPlayer media={media()} title="Tidal Lines" fullscreen={{ active: true, onToggle }}><canvas /></VideoPlayer>);
    fireEvent.keyDown(screen.getByLabelText('Tidal Lines'), { key: 'f' });
    fireEvent.doubleClick(container.querySelector('canvas')!);
    fireEvent.click(screen.getByRole('button', { name: 'Exit full screen' }));
    expect(onToggle).toHaveBeenCalledTimes(3);
  });

  it('leaves Ctrl, Alt and Cmd combinations to the app', () => {
    const m = media();
    render(<VideoPlayer media={m} title="Tidal Lines"><canvas /></VideoPlayer>);
    const player = screen.getByLabelText('Tidal Lines');
    fireEvent.keyDown(player, { key: '0', ctrlKey: true });
    fireEvent.keyDown(player, { key: 'ArrowLeft', altKey: true });
    fireEvent.keyDown(player, { key: 'm', metaKey: true });
    expect(m.seek).not.toHaveBeenCalled();
    expect(m.skip).not.toHaveBeenCalled();
    expect(m.toggleMute).not.toHaveBeenCalled();
  });

  it('leaves the arrows to a focused control', () => {
    const m = media();
    render(<VideoPlayer media={m} title="Tidal Lines"><canvas /></VideoPlayer>);
    fireEvent.keyDown(screen.getByRole('slider', { name: 'Seek' }), { key: 'ArrowLeft' });
    expect(m.skip).not.toHaveBeenCalled();
  });

  it('shows the header over the picture and hides the overlay chrome after a while when playing', () => {
    vi.useFakeTimers();
    const onBack = vi.fn();
    render(<VideoPlayer media={media({ playing: true })} controls="overlay" title="Tidal Lines" overline="Episode 2" onBack={onBack}><canvas /></VideoPlayer>);
    const player = screen.getByLabelText('Tidal Lines');
    expect(player.className).toBe('ps-video-player ps-video-player--overlay');
    expect(screen.getByText('Episode 2')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(onBack).toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(3000));
    expect(player.className).toContain('is-idle');
    fireEvent.pointerMove(player);
    expect(player.className).not.toContain('is-idle');
  });

  it('keeps the chrome hidden when a pointer move did not move, and shows it for a real move, a press or a key', () => {
    vi.useFakeTimers();
    render(<VideoPlayer media={media({ playing: true })} controls="overlay" title="Tidal Lines"><canvas /></VideoPlayer>);
    const player = screen.getByLabelText('Tidal Lines');
    const idle = () => player.classList.contains('is-idle');
    fireEvent.pointerMove(player, { screenX: 640, screenY: 360 });
    // A web view sends moves over an embedded video while the pointer rests: the count goes on.
    act(() => vi.advanceTimersByTime(2000));
    fireEvent.pointerMove(player, { screenX: 640, screenY: 360 });
    act(() => vi.advanceTimersByTime(1000));
    expect(idle()).toBe(true);
    fireEvent.pointerMove(player, { screenX: 640, screenY: 360 });
    expect(idle()).toBe(true);
    fireEvent.pointerMove(player, { screenX: 640, screenY: 361 });
    expect(idle()).toBe(false);
    act(() => vi.advanceTimersByTime(3000));
    expect(idle()).toBe(true);
    fireEvent.pointerDown(player, { screenX: 640, screenY: 361 });
    expect(idle()).toBe(false);
    act(() => vi.advanceTimersByTime(3000));
    expect(idle()).toBe(true);
    fireEvent.keyDown(player, { key: 'Shift' });
    expect(idle()).toBe(false);
  });
});

describe('PipPlayer', () => {
  it('plays with Space, closes, and passes its drag attributes to the free space', async () => {
    const m = media();
    const onClose = vi.fn();
    const user = userEvent.setup();
    const { container } = render(
      <PipPlayer media={m} title="Tidal Lines" onClose={onClose} dragHandleProps={{ 'data-drag-region': '' }}><canvas /></PipPlayer>
    );
    const player = screen.getByLabelText('Tidal Lines');
    fireEvent.keyDown(player, { key: ' ' });
    expect(m.toggle).toHaveBeenCalledTimes(1);
    await user.click(screen.getByRole('button', { name: 'Close' }));
    expect(onClose).toHaveBeenCalled();
    expect(container.querySelector('.ps-pip-player-chrome')?.hasAttribute('data-drag-region')).toBe(true);
    expect(container.querySelector('.ps-pip-player-spacer')?.hasAttribute('data-drag-region')).toBe(true);
    expect(container.querySelector('[data-tauri-drag-region]')).toBeNull();
  });

  it('hides its chrome while playing untouched, whatever moves arrive from a pointer at rest', () => {
    vi.useFakeTimers();
    render(<PipPlayer media={media({ playing: true })} title="Tidal Lines"><canvas /></PipPlayer>);
    const player = screen.getByLabelText('Tidal Lines');
    const idle = () => player.classList.contains('is-idle');
    fireEvent.pointerMove(player, { screenX: 80, screenY: 60 });
    act(() => vi.advanceTimersByTime(2000));
    fireEvent.pointerMove(player, { screenX: 80, screenY: 60 });
    act(() => vi.advanceTimersByTime(500));
    expect(idle()).toBe(true);
    fireEvent.pointerMove(player, { screenX: 80, screenY: 60 });
    expect(idle()).toBe(true);
    fireEvent.pointerMove(player, { screenX: 82, screenY: 60 });
    expect(idle()).toBe(false);
    act(() => vi.advanceTimersByTime(2500));
    expect(idle()).toBe(true);
    fireEvent.keyDown(player, { key: 'Shift' });
    expect(idle()).toBe(false);
  });

});

describe('VideoPlayer with a D-pad', () => {
  it('hides its controls when the app says so, and takes the focus back from them', () => {
    const m = media({ playing: true, duration: 600 });
    const view = (idle: boolean) => <VideoPlayer media={m} title="Tidal Lines" variant="movie" controls="overlay" autoHide={false} idle={idle} onBack={() => {}}><canvas /></VideoPlayer>;
    const { container, rerender } = render(view(false));
    const player = container.querySelector<HTMLElement>('.ps-video-player')!;
    expect(player.className).not.toContain('is-idle');
    container.querySelector<HTMLElement>('.ps-transport-controls-play')!.focus();
    rerender(view(true));
    expect(player.className).toContain('is-idle');
    expect(document.activeElement).toBe(player);
    rerender(view(false));
    expect(player.className).not.toContain('is-idle');
  });

  it('plays or pauses with Enter on the picture, and leaves Enter to a control', () => {
    const m = media();
    const onBack = vi.fn();
    render(<VideoPlayer media={m} title="Tidal Lines" controls="overlay" onBack={onBack}><canvas /></VideoPlayer>);
    fireEvent.keyDown(screen.getByLabelText('Tidal Lines'), { key: 'Enter' });
    expect(m.toggle).toHaveBeenCalledTimes(1);
    fireEvent.keyDown(screen.getByRole('button', { name: 'Back' }), { key: 'Enter' });
    expect(m.toggle).toHaveBeenCalledTimes(1);
  });

  it('with a D-pad goes up to the way back and down to the controls, and between them', () => {
    const m = media();
    const place = (el: Element, left: number, top: number, width: number, height: number) => {
      el.getBoundingClientRect = () => ({ left, top, width, height, right: left + width, bottom: top + height, x: left, y: top, toJSON: () => ({}) });
      return el as HTMLElement;
    };
    Element.prototype.scrollIntoView = () => {};
    const { container, rerender } = render(<VideoPlayer media={m} title="Tidal Lines" variant="movie" controls="overlay" onBack={() => {}} dpad><canvas /></VideoPlayer>);
    const player = screen.getByLabelText('Tidal Lines');
    const back = place(screen.getByRole('button', { name: 'Back' }), 12, 12, 40, 40);
    const seek = place(screen.getByRole('slider', { name: 'Seek' }), 300, 500, 16, 16);
    // The dock's Play, not the big one over a paused picture.
    const play = place(container.querySelector('.ps-transport-controls-play')!, 60, 530, 42, 42);
    const forward = place(screen.getByRole('button', { name: 'Forward 10 seconds' }), 110, 534, 34, 34);

    player.focus();
    fireEvent.keyDown(player, { key: 'ArrowUp' });
    expect(document.activeElement).toBe(back);
    // The volume is not the arrows' any more, and seeking on the picture still is.
    expect(m.setVolume).not.toHaveBeenCalled();
    player.focus();
    fireEvent.keyDown(player, { key: 'ArrowRight' });
    expect(m.skip).toHaveBeenCalledWith(5);
    fireEvent.keyDown(player, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(play);

    // From a control: to the one beside it, up to the seek bar (passed until Enter), and on up to Back.
    fireEvent.keyDown(play, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(forward);
    fireEvent.keyDown(forward, { key: 'ArrowUp' });
    expect(document.activeElement).toBe(seek);
    fireEvent.keyDown(seek, { key: 'ArrowRight' });
    expect(m.seek).not.toHaveBeenCalled();
    fireEvent.keyDown(seek, { key: 'Enter' });
    fireEvent.keyDown(seek, { key: 'ArrowRight' });
    expect(m.seek).toHaveBeenCalledWith(55);
    fireEvent.keyDown(seek, { key: 'Enter' });
    fireEvent.keyDown(seek, { key: 'ArrowUp' });
    expect(document.activeElement).toBe(back);

    // What the app offers in the corner comes first on the way down.
    rerender(<VideoPlayer media={m} title="Tidal Lines" variant="movie" controls="overlay" onBack={() => {}} dpad corner={<button type="button">Skip intro</button>}><canvas /></VideoPlayer>);
    player.focus();
    fireEvent.keyDown(player, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Skip intro' }));
    delete (Element.prototype as { scrollIntoView?: unknown }).scrollIntoView;
  });

  it('is a D-pad\'s by itself while a gamepad is in use, and a keyboard\'s again after a key', () => {
    const m = media();
    render(<VideoPlayer media={m} title="Tidal Lines" controls="overlay" onBack={() => {}}><canvas /></VideoPlayer>);
    const player = screen.getByLabelText('Tidal Lines');
    document.documentElement.setAttribute('data-ps-input', 'pad');
    fireEvent.keyDown(player, { key: 'ArrowUp' });
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Back' }));
    document.documentElement.removeAttribute('data-ps-input');
    player.focus();
    fireEvent.keyDown(player, { key: 'ArrowUp' });
    expect(m.setVolume).toHaveBeenCalledWith(0.55);
  });

  it('gives the focus back to the picture when the controls hide under it', () => {
    vi.useFakeTimers();
    render(<VideoPlayer media={media({ playing: true })} title="Tidal Lines" controls="overlay" onBack={() => {}} corner={<button type="button">Skip intro</button>}><canvas /></VideoPlayer>);
    const player = screen.getByLabelText('Tidal Lines');
    act(() => screen.getByRole('button', { name: 'Back' }).focus());
    act(() => void vi.advanceTimersByTime(3000));
    expect(player.className).toContain('is-idle');
    expect(document.activeElement).toBe(player);
    // What stays in view while they hide keeps it.
    act(() => screen.getByRole('button', { name: 'Skip intro' }).focus());
    act(() => void vi.advanceTimersByTime(3000));
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Skip intro' }));
  });
});
