import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { BrowseLayout } from './BrowseLayout';

describe('BrowseLayout', () => {
  it('puts the controls in a card over a named section with the content', () => {
    const ref = React.createRef<HTMLDivElement>();
    render(<BrowseLayout ref={ref} className="mine" label="Albums" toolbar={<button>Sort</button>}><p>Covers</p></BrowseLayout>);
    expect(screen.getByRole('button', { name: 'Sort' }).closest('.ps-browse-toolbar')).not.toBeNull();
    expect(screen.getByRole('region', { name: 'Albums' }).textContent).toBe('Covers');
    expect(ref.current?.className).toBe('ps-browse mine');
  });

  it('scrolls inside and drops the padding when asked', () => {
    render(<BrowseLayout label="Files" scroll="inside" padding="none" toolbar={null}><p>Rows</p></BrowseLayout>);
    const body = screen.getByRole('region', { name: 'Files' });
    expect(body.className).toContain('ps-browse-body--flush');
    expect(body.closest('.ps-browse--inside')).not.toBeNull();
  });

  it('has no cards when bare, and stays a named section under its controls', () => {
    render(<BrowseLayout bare label="Films" toolbar={<button>Sort</button>} aside={<button>Horror</button>} asideLabel="Filters"><p>Posters</p></BrowseLayout>);
    const body = screen.getByRole('region', { name: 'Films' });
    expect(body.tagName).toBe('SECTION');
    expect(body.closest('.ps-card')).toBeNull();
    expect(screen.getByRole('button', { name: 'Sort' }).closest('.ps-card')).toBeNull();
    expect(screen.getByRole('complementary', { name: 'Filters' }).classList.contains('ps-card')).toBe(true);
  });

  it('shows a named card before the content, which keeps its state as that opens and closes', () => {
    const layout = (aside?: React.ReactNode) => <BrowseLayout label="Films" toolbar={null} aside={aside} asideLabel="Filters"><input aria-label="Name" /></BrowseLayout>;
    const { rerender } = render(layout());
    const field = screen.getByRole('textbox', { name: 'Name' });
    expect(screen.queryByRole('complementary')).toBeNull();
    rerender(layout(<button>Horror</button>));
    const aside = screen.getByRole('complementary', { name: 'Filters' });
    expect(aside.nextElementSibling).toBe(screen.getByRole('region', { name: 'Films' }));
    expect(screen.getByRole('textbox', { name: 'Name' })).toBe(field);
  });
});
