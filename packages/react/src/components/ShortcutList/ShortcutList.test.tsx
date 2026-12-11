import React, { createRef } from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ShortcutList } from './ShortcutList';

const groups = [
  { title: 'Playing', shortcuts: [{ keys: 'Space', label: 'Play or pause' }, { keys: ['Esc', 'Backspace'], label: 'Back' }] },
  { title: 'Moving about', shortcuts: [{ keys: 'Alt + ←', label: 'The page before' }] },
];

describe('ShortcutList', () => {
  it('is a section for each group, named by its title', () => {
    render(<ShortcutList groups={groups} />);
    expect(screen.getByRole('region', { name: 'Playing' })).toBeTruthy();
    expect(screen.getByRole('region', { name: 'Moving about' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Playing', level: 3 })).toBeTruthy();
  });

  it('says what a key does, then the key', () => {
    render(<ShortcutList groups={groups} />);
    const what = screen.getByText('Play or pause');
    expect(what.tagName).toBe('DT');
    expect(what.nextElementSibling?.querySelector('kbd')?.textContent).toBe('Space');
  });

  it('shows each way to the same in a cap of its own', () => {
    render(<ShortcutList groups={groups} />);
    const keys = screen.getByText('Back').nextElementSibling?.querySelectorAll('kbd');
    expect(Array.from(keys ?? []).map((k) => k.textContent)).toEqual(['Esc', 'Backspace']);
  });

  it('takes another heading level, and forwards its ref, className and other attributes', () => {
    const ref = createRef<HTMLDivElement>();
    render(<ShortcutList ref={ref} groups={groups} headingLevel={2} className="mine" data-list="keys" />);
    expect(screen.getByRole('heading', { name: 'Playing', level: 2 })).toBeTruthy();
    expect(ref.current?.className).toBe('ps-shortcut-list mine');
    expect(ref.current?.dataset.list).toBe('keys');
  });
});
