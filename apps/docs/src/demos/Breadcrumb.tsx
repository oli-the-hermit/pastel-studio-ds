import React, { useState } from 'react';
import { Breadcrumb, Button, IconFileVideo, IconPlay, TitleHeader } from '@pastel-studio/react';
import { covers } from '@pastel-studio/catalog/fixtures';
import type { ComponentDemo } from './types';

const noop = () => {};
const film = [
  { id: 'movies', label: 'Movies' },
  { id: 'horror', label: 'Horror' },
  { id: 'saga', label: 'The harbour films' },
];
const long = [
  { id: 'series', label: 'Series' },
  { id: 'documentary', label: 'Documentary' },
  { id: 'saga', label: 'Four winters with a sound recordist on the night ferry, the whole collection' },
  { id: 'more', label: 'Second season' },
];

function Demo() {
  const [message, setMessage] = useState('Each link opens the place it names.');
  const names = Object.fromEntries(film.map((c) => [c.id, c.label]));
  return (
    <div className="docs-gallery-span docs-demo-stack">
      <Breadcrumb label="Where it belongs" items={film} onNavigate={(id) => setMessage(`The app would open ${names[id]}.`)} />
      <span className="docs-demo-status" role="status">{message}</span>
    </div>
  );
}

export const demo: ComponentDemo = {
  Demo,
  states: {
    Wrapped: (
      <div style={{ width: 280 }}>
        <Breadcrumb label="Where it belongs" items={long} onNavigate={noop} />
      </div>
    ),
  },
  variants: {
    'Under a title': (
      <div className="docs-gallery-span">
        <div className="docs-title-header">
          <TitleHeader
            overline="Film"
            title="Harbour at dusk"
            headingLevel={3}
            facts={['2001', '1 h 52 min', 'Drama, Mystery']}
            poster={covers.midnight}
            backdrop={covers.tidal}
            icon={<IconFileVideo />}
            path={<Breadcrumb label="Where it belongs" items={film} onNavigate={noop} />}
            actions={<Button variant="primary" icon={<IconPlay />}>Play</Button>}
          />
        </div>
      </div>
    ),
  },
  dos: [
    'List the places from the widest to the nearest: the section, the category in it, the group in that.',
    'Keep it to three or four places; each must have a page of its own to open.',
    'Name it for a screen reader (`label`): "Where it belongs".',
  ],
  donts: [
    "Don't put the page itself last in the line: its own title already says where the reader is.",
    "Don't use it for a folder's location in a file browser: that is an AddressBar, which folds and can be typed in.",
    "Don't use it to go back: that is HistoryNav, which returns to where the reader came from.",
  ],
};
