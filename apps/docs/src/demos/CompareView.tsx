import React, { useState } from 'react';
import { CompareView, type CompareItem, type CompareMark } from '@pastel-studio/react';
import type { ComponentDemo } from './types';

// The same scene, saved three ways: full size, a smaller copy and a protected original.
// Raw colors are content here.
const scene = (w: number, h: number) =>
  `data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 320 180"><rect width="320" height="180" fill="#272A2F"/><circle cx="230" cy="60" r="26" fill="#F2B654"/><rect y="115" width="320" height="65" fill="#103B36"/><rect y="124" width="320" height="4" fill="#5EC8B8"/><rect x="70" y="80" width="14" height="40" fill="#F1F2EC"/><polygon points="66,80 88,80 77,66" fill="#FF6B5B"/></svg>`)}`;

const group: CompareItem[] = [
  { key: 'a', src: scene(3200, 1800), name: 'Harbour at dusk.jpg', width: 3200, height: 1800, size: 4_404_019, format: 'JPEG', modified: '2026-03-14T18:20:00Z', folder: 'Pictures / Coast' },
  { key: 'b', src: scene(1600, 900), name: 'Harbour at dusk (1).jpg', width: 1600, height: 900, size: 1_208_311, format: 'JPEG', modified: '2026-05-02T09:41:00Z', folder: 'Downloads' },
  { key: 'c', src: scene(3200, 1800), name: 'IMG_2041.heic', width: 3200, height: 1800, size: 2_950_112, format: 'HEIC', modified: '2026-03-14T18:20:00Z', folder: 'Phone / Camera', protected: true },
];

// A box with room for it: the view fills its container.
const Frame = ({ height = 560, still = false, children }: { height?: number; still?: boolean; children: React.ReactNode }) => (
  <div style={{ height }} {...(still ? { inert: '' } : {})}>{children}</div>
);

function Demo() {
  const [index, setIndex] = useState(2);
  const [marked, setMarked] = useState<Record<string, CompareMark | undefined>>({});
  const [pair, setPair] = useState<[number, number]>([0, 1]);
  const items = index % 2 ? group.slice(0, 2) : group;
  return (
    <Frame>
      <CompareView
        items={items}
        leftIndex={Math.min(pair[0], items.length - 1)}
        rightIndex={Math.min(pair[1], items.length - 1)}
        onIndicesChange={(l, r) => setPair([l, r])}
        marked={marked}
        onMarkChange={(key, mark) => setMarked((m) => ({ ...m, [key]: mark }))}
        onOpen={() => {}}
        group={{ current: index + 1, total: 41 }}
        onPrevGroup={index > 0 ? () => { setIndex(index - 1); setPair([0, 1]); } : undefined}
        onNextGroup={index < 40 ? () => { setIndex(index + 1); setPair([0, 1]); } : undefined}
        autoFocus={false}
      />
    </Frame>
  );
}

const still = (props: Partial<React.ComponentProps<typeof CompareView>> = {}) => (
  <Frame height={480} still>
    <CompareView items={group.slice(0, 2)} onOpen={() => {}} onClose={() => {}} group={{ current: 3, total: 41 }} onNextGroup={() => {}} autoFocus={false} {...props} />
  </Frame>
);

export const demo: ComponentDemo = {
  Demo,
  states: {
    'Side by side': still(),
    Swipe: still({ swipe: true }),
    'Group of more than two': still({ items: group, leftIndex: 0, rightIndex: 2 }),
    Marked: still({ marked: { a: 'keep', b: 'remove' } }),
    Protected: still({ items: group, leftIndex: 2, rightIndex: 0 }),
  },
  variants: {},
  dos: [
    'Pass every member of the group and its real size in pixels and bytes: the differences and the markers come from them.',
    'Keep the marks in the app, by file key, so they survive moving between groups and members.',
    'Use Open to hand a file to the app\'s viewer when one picture needs a closer look on its own.',
  ],
  donts: [
    'Don\'t remove files from here: marks are a plan; apply them from the results, with a confirmation.',
    'Don\'t give the view a fixed shape: it fills the room it is given and fits the pictures to it.',
  ],
};
