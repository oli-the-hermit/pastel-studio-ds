import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { MediaBadge } from './MediaBadge';

describe('MediaBadge', () => {
  it('is its text, and passes other attributes', () => {
    render(<MediaBadge className="mine" title="Full HD">FHD</MediaBadge>);
    const badge = screen.getByText('FHD');
    expect(badge.className).toBe('ps-media-badge mine');
    expect(badge.title).toBe('Full HD');
  });
});
