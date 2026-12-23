import React, { useState } from 'react';
import { FilterChips, FilterMenu, FilterToggle, IconBookmark } from '@pastel-studio/react';
import type { ComponentDemo } from './types';

const noop = () => {};
const watch = [
  { value: 'all', label: 'All' },
  { value: 'unwatched', label: 'Not watched' },
  { value: 'watched', label: 'Watched' },
];
const decades = ['1980s', '1990s', '2000s'].map((label) => ({ value: label, label }));

function Demo() {
  const [seen, setSeen] = useState('all');
  const [saved, setSaved] = useState(false);
  const [decade, setDecade] = useState<string[]>([]);
  return (
    <div className="docs-demo-stack">
      <div className="docs-demo-row">
        <FilterChips ariaLabel="Watched" options={watch} value={seen} onChange={setSeen} />
        <FilterToggle label="Saved" pressed={saved} onChange={setSaved} />
        <FilterMenu label="Decade" options={decades} value={decade} onChange={setDecade} />
      </div>
      <span className="docs-demo-status" role="status">
        {saved ? 'Only what was saved' : 'Everything'}
      </span>
    </div>
  );
}

export const demo: ComponentDemo = {
  Demo,
  states: {
    Off: <FilterToggle label="Saved" pressed={false} onChange={noop} />,
    On: <FilterToggle label="Saved" pressed onChange={noop} />,
    'With a count': <FilterToggle label="Saved" count={12} pressed={false} onChange={noop} />,
    'With an icon': <FilterToggle label="Saved" icon={<IconBookmark size={16} />} pressed onChange={noop} />,
    Disabled: <FilterToggle label="1950s" pressed={false} disabled onChange={noop} />,
  },
  variants: {
    md: <FilterToggle label="Saved" pressed={false} onChange={noop} />,
    lg: <FilterToggle label="Saved" pressed onChange={noop} size="lg" />,
  },
  dos: [
    'Put it on the line of the FilterChips and FilterMenus of the same list, for something that is either kept or not.',
    'Name it by what it keeps ("Saved"), not by the action ("Show saved").',
  ],
  donts: [
    'Don\'t use it for a setting that is not a filter: that is a Switch.',
    'Don\'t put several in a row for choices that exclude each other: that is FilterChips.',
  ],
};
