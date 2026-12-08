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
    expect(body.parentElement?.className).toContain('ps-browse--inside');
  });
});
