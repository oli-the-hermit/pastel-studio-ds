import React from 'react';
import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { TrackCompare, type TrackCompareRow } from './TrackCompare';

const left = { name: 'Your files', title: 'Blue', artist: 'Joni Mitchel', facts: '3 songs' };
const right = { name: 'MusicBrainz', title: 'Blue', artist: 'Joni Mitchell', facts: '1971 · 3 songs' };
const rows: TrackCompareRow[] = [
  { id: '1', left: { number: 1, title: 'All I Want', duration: 214 }, right: { number: 1, title: 'All I Want', duration: 215 } },
  { id: '2', left: { number: 3, title: 'My Old Man', duration: 90 }, right: { number: 2, title: 'My Old Man', duration: 214 }, differs: ['number', 'duration'] },
  { id: '3', right: { number: 3, title: 'Little Green' }, differs: ['title'] },
];
const items = () => screen.getAllByRole('listitem');

describe('TrackCompare', () => {
  it('shows both albums, and each song beside the one it is', () => {
    render(<TrackCompare left={left} right={right} rows={rows} ariaLabel="Songs" />);
    expect(screen.getByText('Joni Mitchel')).toBeTruthy();
    expect(screen.getByText('1971 · 3 songs')).toBeTruthy();
    expect(within(screen.getByRole('list', { name: 'Songs' })).getAllByRole('listitem')).toHaveLength(3);
    expect(items()[0].textContent).toContain('3:34');
    expect(within(items()[0]).getByTitle('The same')).toBeTruthy();
  });

  it('marks what does not agree and says it in words', () => {
    render(<TrackCompare left={left} right={right} rows={rows} />);
    expect(items()[1].textContent).toContain('Another number · Another length');
    expect([...items()[1].querySelectorAll('.is-off')].map((x) => x.textContent)).toEqual(['3', '1:30', '2', '3:34']);
    // A song of one side alone says whose it is, and is marked nowhere else
    expect(items()[2].textContent).toContain('Only in “MusicBrainz”');
    expect(items()[2].querySelectorAll('.is-off')).toHaveLength(0);
  });

  it('heads the discs of a set, in the words it is given', () => {
    render(<TrackCompare left={left} right={right} rows={rows.map((r, i) => ({ ...r, disc: i < 2 ? 1 : 2 }))} labels={{ disc: 'Disque {disc}' }} />);
    expect(screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)).toEqual(['Disque 1', 'Disque 2']);
    expect(items()).toHaveLength(3);
  });
});
