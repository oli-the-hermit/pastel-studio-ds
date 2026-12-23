import React, { createRef } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { CategoryTile } from './CategoryTile';

describe('CategoryTile', () => {
  it('is a button named by its category and how much is in it, on its color', async () => {
    const onClick = vi.fn();
    render(<CategoryTile label="Drama" count="24 films" color="#6B3A4C" shape="M0 0h9v9z" onClick={onClick} />);
    const tile = screen.getByRole('button', { name: 'Drama 24 films' });
    expect(tile.style.getPropertyValue('--ps-category-tile-bg')).toBe('#6B3A4C');
    expect(tile.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
    await userEvent.setup().click(tile);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('can do without a shape and a count, and passes a ref, a class and other attributes', () => {
    const ref = createRef<HTMLButtonElement>();
    render(<CategoryTile ref={ref} label="Drama" color="#6B3A4C" className="mine" tabIndex={-1} data-id="7" />);
    expect(ref.current?.className).toBe('ps-category-tile mine');
    expect(ref.current?.tabIndex).toBe(-1);
    expect(ref.current?.dataset.id).toBe('7');
    expect(ref.current?.textContent).toBe('Drama');
    expect(ref.current?.querySelector('svg')).toBeNull();
  });
});
