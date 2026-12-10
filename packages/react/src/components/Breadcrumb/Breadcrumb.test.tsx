import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Breadcrumb } from './Breadcrumb';

const items = [
  { id: 'movies', label: 'Movies' },
  { id: 'horror', label: 'Horror' },
  { id: 'saga', label: 'Alien saga' },
];

describe('Breadcrumb', () => {
  it('lists the places as links in a named nav, the widest first', () => {
    const ref = React.createRef<HTMLElement>();
    render(<Breadcrumb ref={ref} className="mine" label="Where it belongs" items={items} onNavigate={() => {}} />);
    const nav = screen.getByRole('navigation', { name: 'Where it belongs' });
    expect(ref.current).toBe(nav);
    expect(nav.className).toBe('ps-breadcrumb mine');
    expect(screen.getAllByRole('button').map((b) => b.textContent)).toEqual(['Movies', 'Horror', 'Alien saga']);
    // A chevron between two links, none before the first.
    expect(nav.querySelectorAll('.ps-breadcrumb-separator')).toHaveLength(2);
  });

  it('opens the place a link names', () => {
    const onNavigate = vi.fn();
    render(<Breadcrumb label="Where it belongs" items={items} onNavigate={onNavigate} />);
    fireEvent.click(screen.getByRole('button', { name: 'Horror' }));
    expect(onNavigate).toHaveBeenCalledWith('horror');
  });

  it('draws nothing with no places', () => {
    const { container } = render(<Breadcrumb label="Where it belongs" items={[]} onNavigate={() => {}} />);
    expect(container.firstChild).toBeNull();
  });
});
