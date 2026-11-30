import React, { useState } from 'react';
import { MediaRow, PersonCard } from '@pastel-studio/react';
import { covers } from '@pastel-studio/catalog/fixtures';
import type { ComponentDemo } from './types';

const cast = [
  { name: 'Mara Lind', part: 'The lighthouse keeper', image: covers.midnight },
  { name: 'Tomas Ek', part: 'The pilot', image: covers.tidal },
  { name: 'Iris Holm', part: 'Anna' },
  { name: 'Ulf Berg', part: 'A very long name for a small part in the harbour office', image: covers.dune },
];

function Demo() {
  const [said, setSaid] = useState('Pick someone to see what else they are in.');
  return (
    <div className="docs-gallery-span docs-demo-stack">
      <MediaRow title="Cast">
        {cast.map((p) => <PersonCard key={p.name} {...p} onClick={() => setSaid(`The app would open ${p.name}.`)} />)}
      </MediaRow>
      <span className="docs-demo-status" role="status">{said}</span>
    </div>
  );
}

export const demo: ComponentDemo = {
  Demo,
  states: {
    'With a portrait': <PersonCard {...cast[0]} />,
    'No portrait': <PersonCard {...cast[2]} />,
  },
  variants: {
    'In a row': <div className="docs-gallery-span"><MediaRow title="Cast">{cast.map((p) => <PersonCard key={p.name} {...p} />)}</MediaRow></div>,
    'Name only': <PersonCard name="Mara Lind" image={covers.midnight} />,
  },
  dos: [
    'Put the cards in a MediaRow, in the order the title bills its cast.',
    'Let a card open what the app has of that person.',
  ],
  donts: [
    'Don\'t use it for the person using the app: that is the AccountMenu.',
  ],
};
