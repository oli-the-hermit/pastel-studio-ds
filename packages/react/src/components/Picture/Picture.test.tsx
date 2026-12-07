import React from 'react';
import { fireEvent, render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Picture } from './Picture';

const img = (container: HTMLElement) => container.querySelector('img')!;
/** As a browser that already holds the picture: complete, with a size. */
function held(run: () => void) {
  const complete = vi.spyOn(HTMLImageElement.prototype, 'complete', 'get').mockReturnValue(true);
  const width = vi.spyOn(HTMLImageElement.prototype, 'naturalWidth', 'get').mockReturnValue(342);
  try {
    run();
  } finally {
    complete.mockRestore();
    width.mockRestore();
  }
}

describe('Picture', () => {
  it('is hidden while it loads, and fades in once it is there', () => {
    const onLoad = vi.fn();
    const { container } = render(<Picture src="/poster.jpg" onLoad={onLoad} />);
    expect(img(container).classList.contains('is-waiting')).toBe(true);
    fireEvent.load(img(container));
    expect(img(container).className).toBe('ps-picture');
    expect(onLoad).toHaveBeenCalledTimes(1);
  });

  it('is there at once, without the fade, when the browser already holds it', () => {
    held(() => {
      const { container } = render(<Picture src="/poster.jpg" />);
      expect(img(container).classList.contains('is-there')).toBe(true);
      expect(img(container).classList.contains('is-waiting')).toBe(false);
    });
  });

  it('waits again for another picture', () => {
    const { container, rerender } = render(<Picture src="/one.jpg" />);
    fireEvent.load(img(container));
    rerender(<Picture src="/two.jpg" />);
    expect(img(container).classList.contains('is-waiting')).toBe(true);
  });

  it('is asked for only near the screen, unless told otherwise, and is decorative unless named', () => {
    const { container, rerender } = render(<Picture src="/poster.jpg" className="mine" />);
    expect(img(container).getAttribute('loading')).toBe('lazy');
    expect(img(container).getAttribute('decoding')).toBe('async');
    expect(img(container).getAttribute('alt')).toBe('');
    expect(img(container).classList.contains('mine')).toBe(true);
    rerender(<Picture src="/poster.jpg" lazy={false} alt="Heat, the poster" />);
    expect(img(container).hasAttribute('loading')).toBe(false);
    expect(img(container).getAttribute('alt')).toBe('Heat, the poster');
  });

  it('says when it cannot be loaded', () => {
    const onError = vi.fn();
    const { container } = render(<Picture src="/gone.jpg" onError={onError} />);
    fireEvent.error(img(container));
    expect(onError).toHaveBeenCalledTimes(1);
    expect(img(container).classList.contains('is-waiting')).toBe(true);
  });
});
