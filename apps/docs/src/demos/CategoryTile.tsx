import React, { useState } from 'react';
import { CategoryTile, MediaRow } from '@pastel-studio/react';
import type { ComponentDemo } from './types';

const noop = () => {};
const genres = [
  { label: 'Drama', count: '24 films', color: '#6B3A4C', shape: 'M60 28a34 34 0 1 1 0 68 34 34 0 0 1 0-68z' },
  { label: 'Comedy', count: '18 films', color: '#73540F', shape: 'M14 50h72a36 36 0 0 1-72 0z' },
  { label: 'Thriller', count: '12 films', color: '#2F4A63', shape: 'M90 0v104L20 52z' },
  { label: 'Action', count: '9 films', color: '#7C3B22', shape: 'M60 4 24 60h26l-12 44 44-60H54z' },
  { label: 'Horror', count: '7 films', color: '#2F4B36', shape: 'M30 104V50a26 26 0 0 1 52 0v54z' },
];

function Demo() {
  const [opened, setOpened] = useState('');
  return (
    <div className="docs-demo-stack">
      <MediaRow title="Genres">
        {genres.map((g) => <CategoryTile key={g.label} {...g} onClick={() => setOpened(g.label)} />)}
      </MediaRow>
      <span className="docs-demo-status" role="status">{opened ? `Opens ${opened}` : 'Nothing opened yet'}</span>
    </div>
  );
}

export const demo: ComponentDemo = {
  Demo,
  states: {
    Default: <CategoryTile {...genres[0]} onClick={noop} />,
    'Without a shape': <CategoryTile label="Other" count="3 films" color="#4A4A50" onClick={noop} />,
    'Without a count': <CategoryTile {...genres[2]} count={undefined} onClick={noop} />,
  },
  variants: {},
  dos: [
    'Give each category one color and one shape, the same wherever it appears.',
    'Put the fullest categories first.',
  ],
  donts: [
    'Don\'t use it for a filter that can be on and off: that is a FilterToggle.',
    'Don\'t use a light color: the words on it are white.',
  ],
};
