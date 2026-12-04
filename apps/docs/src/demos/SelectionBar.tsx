import React, { useState } from 'react';
import { SelectionBar, TextButton, TitleGrid, TitleTile } from '@pastel-studio/react';
import { covers } from '@pastel-studio/catalog/fixtures';
import type { ComponentDemo } from './types';

const noop = () => {};
const films = ['A walk in the dunes', 'The long shore', 'Night trains', 'Paper harbour'];

function Demo() {
  const [picked, setPicked] = useState<string[]>(['The long shore']);
  const [selecting, setSelecting] = useState(true);
  const toggle = (name: string) => setPicked(picked.includes(name) ? picked.filter((n) => n !== name) : [...picked, name]);
  return (
    <div className="docs-demo-stack">
      <TitleGrid shape="poster" aria-label="Films">
        {films.map((name) => (
          <TitleTile key={name} shape="poster" title={name} image={covers.dune} selected={selecting ? picked.includes(name) : undefined} onClick={() => (selecting ? toggle(name) : setSelecting(true))} />
        ))}
      </TitleGrid>
      {selecting && (
        <SelectionBar
          label={picked.length ? `${picked.length} selected` : 'Select films'}
          onClear={() => {
            setPicked([]);
            setSelecting(false);
          }}
        >
          <TextButton disabled={picked.length === 0} onClick={noop}>Labels</TextButton>
          <TextButton disabled={picked.length === 0} onClick={noop}>Add to collection</TextButton>
          <TextButton disabled={picked.length === 0} onClick={noop}>Mark as watched</TextButton>
        </SelectionBar>
      )}
    </div>
  );
}

export const demo: ComponentDemo = {
  Demo,
  states: {
    'With actions': (
      <SelectionBar label="3 selected" onClear={noop}>
        <TextButton onClick={noop}>Labels</TextButton>
        <TextButton onClick={noop}>Add to collection</TextButton>
        <TextButton onClick={noop}>Mark as watched</TextButton>
      </SelectionBar>
    ),
    'Nothing selected yet': (
      <SelectionBar label="Select films" onClear={noop}>
        <TextButton disabled onClick={noop}>Labels</TextButton>
        <TextButton disabled onClick={noop}>Add to collection</TextButton>
      </SelectionBar>
    ),
    'Count only': <SelectionBar label="12 selected" onClear={noop} />,
  },
  variants: {},
  dos: [
    'Put it after the grid or the list it acts on, inside what scrolls: it sticks to the lower edge.',
    'Keep the actions few and in the order people reach for them; put choices behind a Menu.',
  ],
  donts: [
    'Don\'t show it when nothing can be selected: it is not a toolbar for the page.',
    'Don\'t put actions on it that act on one item only.',
  ],
};
