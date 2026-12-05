import React, { createRef } from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SheetFrame } from './SheetFrame';

const frame = (c: HTMLElement) => c.querySelector<HTMLElement>('.ps-sheet-frame')!;

describe('SheetFrame', () => {
  it('draws the sheet behind a window one frame large, moved to the frame asked for', () => {
    const { container, rerender } = render(<SheetFrame src="sheet.jpg" columns={10} rows={4} index={0} aspectRatio={16 / 9} />);
    const el = frame(container);
    expect(el.style.backgroundImage).toContain('sheet.jpg');
    expect(el.style.backgroundSize).toBe('1000% 400%');
    expect(el.style.backgroundPosition).toBe('0% 0%');
    expect(el.style.width).toBe('160px');
    // The last frame of the second row: all the way across, a third of the way down.
    rerender(<SheetFrame src="sheet.jpg" columns={10} rows={4} index={19} aspectRatio={16 / 9} />);
    expect(frame(container).style.backgroundPosition).toBe(`100% ${(1 / 3) * 100}%`);
    rerender(<SheetFrame src="sheet.jpg" columns={10} rows={4} index={39} aspectRatio={16 / 9} />);
    expect(frame(container).style.backgroundPosition).toBe('100% 100%');
  });

  it('stays inside the sheet whatever it is asked, and draws a sheet of one row or one frame', () => {
    const { container, rerender } = render(<SheetFrame src="s.jpg" columns={10} rows={1} index={250} aspectRatio={2} />);
    expect(frame(container).style.backgroundPosition).toBe('100% 0%');
    expect(frame(container).style.backgroundSize).toBe('1000% 100%');
    rerender(<SheetFrame src="s.jpg" columns={1} rows={1} index={-3} aspectRatio={2} />);
    expect(frame(container).style.backgroundPosition).toBe('0% 0%');
  });

  it('takes its width from size, or its height when the frame is upright', () => {
    const { container, rerender } = render(<SheetFrame src="s.jpg" columns={2} rows={2} index={1} aspectRatio={2} size={200} />);
    expect(frame(container).style.width).toBe('200px');
    expect(frame(container).style.aspectRatio.startsWith('2')).toBe(true);
    rerender(<SheetFrame src="s.jpg" columns={2} rows={2} index={1} aspectRatio={0.5} size={200} />);
    expect(frame(container).style.width).toBe('100px');
  });

  it('is decoration unless it is given words, and passes its ref, class and attributes on', () => {
    const ref = createRef<HTMLSpanElement>();
    const { container, rerender } = render(<SheetFrame ref={ref} src="s.jpg" columns={2} rows={2} index={0} aspectRatio={1.5} className="mine" data-x="1" />);
    const el = frame(container);
    expect(ref.current).toBe(el);
    expect(el.getAttribute('aria-hidden')).toBe('true');
    expect(el.classList.contains('mine') && el.dataset.x === '1').toBe(true);
    rerender(<SheetFrame src="s.jpg" columns={2} rows={2} index={0} aspectRatio={1.5} alt="The harbour at dusk" />);
    expect(screen.getByRole('img', { name: 'The harbour at dusk' })).toBe(frame(container));
  });
});
