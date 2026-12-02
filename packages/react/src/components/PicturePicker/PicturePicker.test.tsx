import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { PicturePicker, type PictureOption } from './PicturePicker';

const options: PictureOption[] = ['One', 'Two', 'Three', 'Four', 'Five'].map((label) => ({
  value: label.toLowerCase(), label, image: `/${label.toLowerCase()}.jpg`,
}));

/** Lays the tiles out in rows of `columns`, which jsdom doesn't do. */
function layOut(columns: number) {
  screen.getAllByRole('radio').forEach((tile, i) => {
    Object.defineProperty(tile, 'offsetTop', { configurable: true, value: Math.floor(i / columns) * 100 });
  });
}

describe('PicturePicker', () => {
  it('is a named radio group of named pictures, with the chosen one checked', () => {
    const { container } = render(<PicturePicker options={options} value="three" onChange={() => {}} ariaLabel="Poster" />);
    expect(screen.getByRole('radiogroup', { name: 'Poster' })).toBeTruthy();
    const three = screen.getByRole('radio', { name: 'Three' });
    expect(three.getAttribute('aria-checked')).toBe('true');
    expect(three.title).toBe('Three');
    expect(three.querySelector('.ps-picture-option-check')).toBeTruthy();
    expect(three.querySelector('img')?.getAttribute('src')).toBe('/three.jpg');
    expect(screen.getByRole('radio', { name: 'Two' }).querySelector('.ps-picture-option-check')).toBeNull();
    expect((container.firstChild as HTMLElement).className).toBe('ps-picture-picker ps-picture-picker--poster');
  });

  it('has one tab stop, the chosen picture, or the first when none is chosen', () => {
    const { rerender } = render(<PicturePicker options={options} value="four" onChange={() => {}} ariaLabel="Poster" />);
    expect(screen.getAllByRole('radio').map((r) => r.tabIndex)).toEqual([-1, -1, -1, 0, -1]);
    rerender(<PicturePicker options={options} value={null} onChange={() => {}} ariaLabel="Poster" />);
    expect(screen.getAllByRole('radio').map((r) => r.tabIndex)).toEqual([0, -1, -1, -1, -1]);
  });

  it('chooses with a click, and moves and chooses with the arrow keys, Home and End, by the rows as they are laid out', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<PicturePicker options={options} value="one" onChange={onChange} ariaLabel="Poster" />);
    layOut(2);
    await user.click(screen.getByRole('radio', { name: 'Five' }));
    expect(onChange).toHaveBeenLastCalledWith('five');
    screen.getByRole('radio', { name: 'One' }).focus();
    await user.keyboard('{ArrowRight}');
    expect(onChange).toHaveBeenLastCalledWith('two');
    expect(document.activeElement).toBe(screen.getByRole('radio', { name: 'Two' }));
    screen.getByRole('radio', { name: 'One' }).focus();
    await user.keyboard('{ArrowDown}');
    expect(onChange).toHaveBeenLastCalledWith('three');
    await user.keyboard('{End}');
    expect(onChange).toHaveBeenLastCalledWith('five');
    await user.keyboard('{Home}');
    expect(onChange).toHaveBeenLastCalledWith('one');
  });

  it('shows a picture still being fetched as loading, and one that is missing with a mark', () => {
    render(
      <PicturePicker
        options={[{ value: 'a', label: 'Coming' }, { value: 'b', label: 'None', image: null }, { value: 'c', label: 'Here', image: '/c.jpg' }]}
        value={null}
        onChange={() => {}}
        ariaLabel="Backdrop"
        shape="wide"
      />
    );
    const coming = screen.getByRole('radio', { name: 'Coming' });
    expect(coming.className).toContain('is-loading');
    expect(coming.getAttribute('aria-busy')).toBe('true');
    expect(coming.querySelector('img, svg')).toBeNull();
    const none = screen.getByRole('radio', { name: 'None' });
    expect(none.className).not.toContain('is-loading');
    expect(none.querySelector('svg')).toBeTruthy();
    expect(screen.getByRole('radio', { name: 'Here' }).getAttribute('aria-busy')).toBeNull();
  });

  it('draws a badge, a caption, and the surface a logo reads on', () => {
    const { container } = render(
      <PicturePicker
        options={[{ value: 'a', label: 'White logo', image: '/a.png', on: 'dark', badge: 'Now', caption: 'TMDB · English' }]}
        value="a"
        onChange={() => {}}
        ariaLabel="Logo"
        shape="logo"
      />
    );
    expect((container.firstChild as HTMLElement).className).toContain('ps-picture-picker--logo');
    const tile = screen.getByRole('radio', { name: 'White logo' });
    expect(tile.className).toContain('is-on-dark');
    expect(tile.querySelector('.ps-picture-option-badge')?.textContent).toBe('Now');
    expect(tile.querySelector('.ps-picture-option-caption')?.textContent).toBe('TMDB · English');
  });

  it('has an action after the group that is a button, which no arrow key reaches', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const onClick = vi.fn();
    render(<PicturePicker options={options} value="five" onChange={onChange} ariaLabel="Poster" action={{ label: 'Choose an image…', onClick }} />);
    const action = screen.getByRole('button', { name: 'Choose an image…' });
    expect(screen.getByRole('radiogroup').contains(action)).toBe(false);
    screen.getByRole('radio', { name: 'Five' }).focus();
    await user.keyboard('{ArrowRight}{End}');
    expect(document.activeElement).toBe(screen.getByRole('radio', { name: 'Five' }));
    expect(onChange).not.toHaveBeenCalled();
    await user.tab();
    expect(document.activeElement).toBe(action);
    await user.keyboard('{Enter}');
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('keeps a disabled action from being taken', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(<PicturePicker options={[]} value={null} onChange={() => {}} ariaLabel="Poster" action={{ label: 'Choose an image…', onClick, disabled: true }} />);
    await user.click(screen.getByRole('button', { name: 'Choose an image…' }));
    expect(onClick).not.toHaveBeenCalled();
  });

  it('forwards the ref and other attributes', () => {
    const ref = React.createRef<HTMLDivElement>();
    render(<PicturePicker ref={ref} options={options} value={null} onChange={() => {}} ariaLabel="Poster" className="mine" data-role="poster" />);
    expect(ref.current?.className).toBe('ps-picture-picker ps-picture-picker--poster mine');
    expect(ref.current?.getAttribute('data-role')).toBe('poster');
  });
});
