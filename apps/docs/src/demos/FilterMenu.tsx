import React, { useState } from 'react';
import { FilterChips, FilterMenu, MediaBadge } from '@pastel-studio/react';
import type { ComponentDemo } from './types';

const noop = () => {};
const decades = ['1970s', '1980s', '1990s', '2000s', '2010s', '2020s'].map((label) => ({ value: label, label }));
const pictures = [
  { value: 'uhd', label: 'Ultra HD', count: 18, icon: <MediaBadge>4K</MediaBadge> },
  { value: 'fhd', label: 'Full HD', count: 231, icon: <MediaBadge>1080p</MediaBadge> },
  { value: 'hd', label: 'HD', count: 96, icon: <MediaBadge>720p</MediaBadge> },
  { value: 'sd', label: 'SD', count: 40, icon: <MediaBadge>SD</MediaBadge> },
  { value: 'hdr', label: 'High dynamic range', count: 12, icon: <MediaBadge>HDR</MediaBadge> },
];
const watch = [
  { value: 'all', label: 'All' },
  { value: 'unwatched', label: 'Not watched' },
  { value: 'watched', label: 'Watched' },
];

function Demo() {
  const [seen, setSeen] = useState('all');
  const [decade, setDecade] = useState<string[]>(['1990s']);
  const [picture, setPicture] = useState<string[]>([]);
  return (
    <div className="docs-demo-stack">
      <div className="docs-demo-row">
        <FilterChips ariaLabel="Watched" options={watch} value={seen} onChange={setSeen} />
        <FilterMenu label="Decade" options={decades} value={decade} onChange={setDecade} />
        <FilterMenu label="Resolution" options={pictures} value={picture} onChange={setPicture} />
      </div>
      <span className="docs-demo-status" role="status">
        {[...decade, ...picture].join(', ') || 'Nothing filtered'}
      </span>
    </div>
  );
}

export const demo: ComponentDemo = {
  Demo,
  states: {
    'Nothing chosen': <FilterMenu label="Decade" options={decades} value={[]} onChange={noop} />,
    'In use': <FilterMenu label="Decade" options={decades} value={['1990s', '2000s']} onChange={noop} />,
    Open: <FilterMenu label="Decade" options={decades} value={['1990s']} onChange={noop} />,
    'With counts': <FilterMenu label="Resolution" options={pictures.map(({ icon: _, ...o }) => o)} value={['uhd']} onChange={noop} />,
    'With logos': <FilterMenu label="Resolution" options={pictures} value={['uhd', 'hdr']} onChange={noop} />,
    'Many chosen': <FilterMenu label="Decade" options={decades} value={decades.map((d) => d.value)} onChange={noop} />,
  },
  variants: {
    md: <FilterMenu label="Decade" options={decades} value={[]} onChange={noop} />,
    lg: <FilterMenu label="Decade" options={decades} value={['1990s']} onChange={noop} size="lg" />,
  },
  dos: [
    'Put it after the FilterChips of the same list, on the same line, one chip for each thing to filter by.',
    'Leave out a filter that has nothing to choose from, and offer a way to clear them all once any is in use.',
  ],
  donts: [
    'Don\'t use it to choose one of a few: that is FilterChips, where every choice shows.',
    'Don\'t use it for a sort or a setting: that is a Menu or a Select.',
  ],
};
