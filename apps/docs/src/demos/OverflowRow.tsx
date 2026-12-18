import React, { useState } from 'react';
import { OverflowRow, Tabs, buttonClass } from '@pastel-studio/react';
import type { ComponentDemo } from './types';

const noop = () => {};
const names = ['All', 'Ambient', 'Classical', 'Electronic', 'Folk', 'Hip-hop', 'Jazz', 'Pop', 'Rock', 'Soundtracks', 'World'];
const tabs = names.map((label) => ({ key: label.toLowerCase(), label }));

/** Buttons of one's own in a row; the pressed one is the one that stays in view. */
function Row({ labels, value, onChange = noop }: { labels: string[]; value: string; onChange?: (label: string) => void }) {
  return (
    <OverflowRow>
      {labels.map((label) => (
        <button key={label} type="button" className={buttonClass({ size: 'sm', variant: label === value ? 'primary' : 'secondary' })} aria-pressed={label === value} onClick={() => onChange(label)}>{label}</button>
      ))}
    </OverflowRow>
  );
}

const narrow = (row: React.ReactNode) => <div className="docs-overflow-row-narrow">{row}</div>;

function Demo() {
  const [genre, setGenre] = useState('all');
  return (
    <div className="docs-appearance-stage">
      <Tabs tabs={tabs} value={genre} onChange={setGenre} ariaLabel="Genre">
        <p className="docs-tabs-panel">{tabs.find((t) => t.key === genre)?.label}. Press an arrow, drag the tabs, or turn the wheel over them.</p>
      </Tabs>
    </div>
  );
}

export const demo: ComponentDemo = {
  Demo,
  states: {
    'Everything fits': narrow(<Row labels={names.slice(0, 3)} value="All" />),
    'Hidden after': narrow(<Row labels={names} value="All" />),
    'Hidden on both sides': narrow(<Row labels={names} value="Folk" />),
  },
  variants: {
    'A row of your own': narrow(<Row labels={names} value="Jazz" />),
  },
  dos: [
    'Use Tabs, SegmentedControl, FilterChips or SectionBar first: they do this by themselves.',
    'Mark the chosen one (`aria-selected`, `aria-checked`, `aria-pressed` or `aria-current`), so it stays in view.',
    'Set `--ps-overflow-row-gap` for the room between two tabs, and `--ps-overflow-row-room` where the focus ring needs more than 4px.',
  ],
  donts: [
    'Don\'t use it for a page\'s content, a table or a toolbar: those get narrower, wrap, or the page scrolls down.',
    'Don\'t use it for posters or covers: that is a MediaRow.',
  ],
};
