import React, { useState } from 'react';
import { FilterChips } from '@pastel-studio/react';
import type { ComponentDemo } from './types';

const noop = () => {};
type Kind = 'albums' | 'artists' | 'songs' | 'playlists';
const kinds: { value: Kind; label: string }[] = [
  { value: 'albums', label: 'Albums' },
  { value: 'artists', label: 'Artists' },
  { value: 'songs', label: 'Songs' },
  { value: 'playlists', label: 'Playlists' },
];
const counted: { value: Kind; label: string; count: number }[] = [
  { value: 'albums', label: 'Albums', count: 128 },
  { value: 'artists', label: 'Artists', count: 64 },
  { value: 'songs', label: 'Songs', count: 1432 },
  { value: 'playlists', label: 'Playlists', count: 0 },
];
const genres = ['All', 'Ambient', 'Classical', 'Electronic', 'Folk', 'Hip-hop', 'Jazz', 'Pop', 'Rock', 'Soundtracks'].map((label) => ({ value: label.toLowerCase(), label }));

function Demo() {
  const [kind, setKind] = useState<Kind>('albums');
  return (
    <div className="docs-demo-stack">
      <FilterChips ariaLabel="Show" options={counted} value={kind} onChange={setKind} />
      <span className="docs-demo-status" role="status">Showing {counted.find((o) => o.value === kind)?.count} {kind}</span>
    </div>
  );
}

export const demo: ComponentDemo = {
  Demo,
  states: {
    Chosen: <div className="docs-gallery-span"><FilterChips ariaLabel="Show" options={kinds} value="artists" onChange={noop} /></div>,
    'With counts': <div className="docs-gallery-span"><FilterChips ariaLabel="Show" options={counted} value="albums" onChange={noop} /></div>,
    'More than fit': <div className="docs-overflow-row-narrow"><FilterChips ariaLabel="Genre" options={genres} value="all" onChange={noop} /></div>,
    'Nothing chosen': <div className="docs-gallery-span"><FilterChips ariaLabel="Show" options={kinds} value={'films' as Kind} onChange={noop} /></div>,
  },
  variants: {
    md: <div className="docs-gallery-span"><FilterChips ariaLabel="Show" options={kinds} value="albums" onChange={noop} /></div>,
    lg: <div className="docs-gallery-span"><FilterChips ariaLabel="Show" options={kinds} value="albums" onChange={noop} size="lg" /></div>,
    tabs: <div className="docs-gallery-span"><FilterChips ariaLabel="Genre" options={genres} value="jazz" onChange={noop} variant="tabs" /></div>,
    wrap: <div className="docs-gallery-span"><FilterChips ariaLabel="Genre" options={genres} value="jazz" onChange={noop} wrap /></div>,
  },
  dos: [
    'Use it to filter what the list or grid under it shows, with one filter always on.',
    'Keep the labels short, and put the one that shows everything first.',
    'Give the group an `ariaLabel` that names the choice: "Show", "Genre".',
  ],
  donts: [
    'Don\'t use it for a setting with two or three values in a form: that is a SegmentedControl.',
    'Don\'t use it when several filters can be on at once: each of those is a toggle of its own.',
    'Don\'t show a count that is out of date: leave it out until it is known.',
  ],
};
