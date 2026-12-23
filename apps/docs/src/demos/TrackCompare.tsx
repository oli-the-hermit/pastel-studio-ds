import { TrackCompare, type TrackCompareRow, type TrackCompareSide } from '@pastel-studio/react';
import { album, covers } from '@pastel-studio/catalog/fixtures';
import type { ComponentDemo } from './types';

const mine: TrackCompareSide = { name: 'Your files', title: `${album.title} (10'' LP)`, artist: album.artist, facts: '4 songs', cover: covers.midnight };
const found: TrackCompareSide = { name: 'MusicBrainz', title: album.title, artist: album.artist, facts: '2026 · 5 songs', cover: covers.midnight };
const song = (i: number) => ({ number: i + 1, title: album.tracks[i].title, duration: album.tracks[i].duration });
const same = (i: number): TrackCompareRow => ({ id: String(i), left: song(i), right: song(i) });
const rows: TrackCompareRow[] = [
  same(0),
  { id: '1', left: { ...song(1), title: 'Track 02' }, right: song(1), differs: ['title'] },
  { id: '2', left: { ...song(2), number: 4, duration: 95 }, right: song(2), differs: ['number', 'duration'] },
  { id: '3', right: song(3) },
  { id: 'x', left: { number: 5, title: 'Hidden song', duration: 61 } },
];

function Demo() {
  return (
    <div className="docs-demo-wide">
      <TrackCompare left={mine} right={found} rows={rows} ariaLabel="Songs of both albums" />
    </div>
  );
}

const still = (list: TrackCompareRow[]) => (
  <div className="docs-gallery-span">
    <TrackCompare left={mine} right={found} rows={list} />
  </div>
);

export const demo: ComponentDemo = {
  Demo,
  states: {
    'The same': still([same(0), same(1)]),
    Different: still([rows[1], rows[2]]),
    'On one side only': still([rows[3], rows[4]]),
    Discs: still([same(0), { ...same(1), disc: 2 }]),
  },
  variants: {
    Narrow: (
      <div style={{ width: 340 }}>
        <TrackCompare left={mine} right={found} rows={rows} />
      </div>
    ),
  },
  dos: [
    'Put each song beside the one it is, not beside the one that happens to have the same number.',
    'Name the two sides by where they are from: "Your files", "MusicBrainz".',
  ],
  donts: ["Don't mark a length that is a second or two off: every rip differs by that much."],
};
