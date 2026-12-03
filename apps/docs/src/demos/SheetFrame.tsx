import React, { useState } from 'react';
import { SheetFrame, Slider } from '@pastel-studio/react';
import type { ComponentDemo } from './types';

/** A sheet drawn here, so the page needs no picture file: five frames across, two rows, each with its number. */
export const demoSheet = (() => {
  const shades = ['#7c8cf8', '#58b8a8', '#f0a868', '#e07898', '#9a84e8', '#68a8e0', '#c8b060', '#70c088', '#d88868', '#8898b0'];
  const tiles = shades
    .map((fill, i) => {
      const [x, y] = [(i % 5) * 160, Math.floor(i / 5) * 90];
      return `<rect x="${x}" y="${y}" width="160" height="90" fill="${fill}"/><text x="${x + 80}" y="${y + 56}" font-family="sans-serif" font-size="34" font-weight="700" text-anchor="middle" fill="#ffffff">${i + 1}</text>`;
    })
    .join('');
  return `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="800" height="180" viewBox="0 0 800 180">${tiles}</svg>`)}`;
})();

/** The frame of a moment in a video of `duration` seconds whose sheet has one frame for each tenth of it. */
export const demoFrame = (time: number, duration: number, size?: number) => (
  <SheetFrame src={demoSheet} columns={5} rows={2} index={Math.min(9, Math.floor((time / duration) * 10))} aspectRatio={16 / 9} size={size} />
);

function Demo() {
  const [at, setAt] = useState(30);
  return (
    <div className="docs-demo-stack">
      {demoFrame(at, 100, 240)}
      <Slider label="Moment" value={at} max={99} onChange={setAt} preview={(v) => `Frame ${Math.floor(v / 10) + 1}`} />
    </div>
  );
}

export const demo: ComponentDemo = {
  Demo,
  states: {
    'A frame': (
      <div className="docs-demo-row">
        {[0, 4, 7].map((i) => <SheetFrame key={i} src={demoSheet} columns={5} rows={2} index={i} aspectRatio={16 / 9} />)}
      </div>
    ),
    Upright: (
      <div className="docs-demo-row">
        <SheetFrame src={demoSheet} columns={5} rows={2} index={2} aspectRatio={16 / 9} />
        <SheetFrame src={demoSheet} columns={10} rows={2} index={5} aspectRatio={9 / 16} />
      </div>
    ),
  },
  variants: {},
  dos: [
    'Use it where many small pictures of one thing are shown one at a time: the frame over a seek bar, a strip of moments.',
    'Give every frame of a sheet the same size, and say how many columns and rows that sheet has: a last sheet may be shorter.',
  ],
  donts: [
    'Do not use it for a single picture: an `img` does that, with words for it.',
    'Do not scale a small frame far up: it is as sharp as the sheet was made.',
  ],
};
