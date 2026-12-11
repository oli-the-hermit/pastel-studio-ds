import React from 'react';
import { ShortcutList } from '@pastel-studio/react';
import type { ComponentDemo } from './types';

const groups = [
  {
    title: 'Playing',
    shortcuts: [
      { keys: 'Space', label: 'Play or pause' },
      { keys: ['←', '→'], label: 'Back or on 10 seconds' },
      { keys: ['↑', '↓'], label: 'Louder or quieter' },
      { keys: 'M', label: 'Mute' },
      { keys: 'F', label: 'Full screen' },
    ],
  },
  {
    title: 'Moving about',
    shortcuts: [
      { keys: ['Esc', 'Backspace'], label: 'Back' },
      { keys: ['Alt + ←', 'Alt + →'], label: 'The page before, the page after' },
      { keys: 'Ctrl + F', label: 'Search' },
    ],
  },
  {
    title: 'In a list',
    shortcuts: [
      { keys: 'Enter', label: 'Open' },
      { keys: 'Ctrl + A', label: 'Select all' },
      { keys: 'Delete', label: 'Remove from the list' },
    ],
  },
];

const card = (node: React.ReactNode, width?: number) => (
  <div className="docs-gallery-span">
    <div className="docs-check-list" style={{ width: width ? `min(${width}px, 100%)` : '100%' }}>{node}</div>
  </div>
);

function Demo() {
  return card(<ShortcutList groups={groups} />);
}

export const demo: ComponentDemo = {
  Demo,
  states: {
    'Several ways': card(<ShortcutList groups={[groups[1]]} />, 420),
    Narrow: card(<ShortcutList groups={groups.slice(0, 2)} />, 340),
  },
  variants: {
    'One group': card(<ShortcutList groups={[groups[0]]} />, 420),
  },
  dos: [
    'Group the keys by what the person is doing: playing, moving about, working in a list.',
    'Say what the key does in a few words, the way the menu says it.',
    'Write the keys as they are printed on the keyboard: "Ctrl + F", "Esc".',
  ],
  donts: [
    "Don't list keys the app does not handle on this computer: leave them out.",
    "Don't use it for one key beside a control: a Tooltip's `shortcut` says that.",
  ],
};
