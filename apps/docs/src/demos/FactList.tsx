import React, { useState } from 'react';
import { FactList, SegmentedControl } from '@pastel-studio/react';
import type { ComponentDemo } from './types';

const file = [
  { label: 'File', value: 'harbour.at.dusk.2001.2160p.mkv' },
  { label: 'Size', value: '18.4 GB' },
  { label: 'Length', value: '1 h 52 min' },
  { label: 'Picture', value: '3840 × 2160, HDR10' },
  { label: 'Sound', value: ['English, 5.1', 'Spanish, stereo'] },
  { label: 'Added', value: '12 March 2026' },
];
const long = [
  { label: 'Folder', value: 'D:\\Films\\Drama\\2001\\Harbour.at.dusk.2001.2160p.UHD.BluRay.HDR10.DTS-HD.MA.5.1-GROUP' },
  { label: 'Size', value: '18.4 GB' },
];

const card = (node: React.ReactNode, width = 520) => (
  <div className="docs-gallery-span">
    <div className="docs-check-list" style={{ width: `min(${width}px, 100%)` }}>{node}</div>
  </div>
);

function Demo() {
  const [variant, setVariant] = useState<'beside' | 'rows'>('beside');
  return (
    <div className="docs-gallery-span docs-demo-stack">
      <SegmentedControl ariaLabel="Layout" value={variant} onChange={setVariant} options={[{ value: 'beside', label: 'Beside' }, { value: 'rows', label: 'Rows' }]} />
      {card(<FactList variant={variant} facts={file} />, variant === 'rows' ? 340 : 520)}
    </div>
  );
}

export const demo: ComponentDemo = {
  Demo,
  states: {
    'Several values': card(<FactList facts={[{ label: 'Sound', value: ['English, 5.1', 'Spanish, stereo', 'Commentary, stereo'] }, { label: 'Subtitles', value: ['English', 'Spanish'] }]} />),
    'Long values': card(<FactList facts={long} />, 420),
  },
  variants: {
    beside: card(<FactList facts={file.slice(0, 4)} />),
    rows: card(<FactList variant="rows" facts={file.slice(1, 5)} />, 340),
  },
  dos: [
    'Use it for what is known about one thing: a file, an album, a title.',
    'Keep the names short and the same from one thing to the next, so the eye finds them.',
    'Pass several values of one kind as an array: each sound track, each subtitle.',
  ],
  donts: [
    "Don't use it for values the person can change: that is a form, with Field.",
    "Don't use it to compare several things: that is a table.",
  ],
};
