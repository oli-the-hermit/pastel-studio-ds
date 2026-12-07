import React, { useState } from 'react';
import { Button, Picture } from '@pastel-studio/react';
import type { ComponentDemo } from './types';

/** A made picture: nothing is fetched, and each one is its own address. */
const made = (hue: number, words: string) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="240" height="360"><rect width="240" height="360" fill="hsl(${hue} 45% 38%)"/><text x="120" y="188" font-family="sans-serif" font-size="22" fill="white" text-anchor="middle">${words}</text></svg>`)}`;

const frame: React.CSSProperties = { width: 160, aspectRatio: '2 / 3', borderRadius: 'var(--ps-radius-lg)', overflow: 'hidden', background: 'var(--ps-surface-2)' };
const fit: React.CSSProperties = { display: 'block', width: '100%', height: '100%', objectFit: 'cover' };

function Demo() {
  const [n, setN] = useState(1);
  return (
    <div className="docs-demo-stack">
      <div style={frame}>
        <Picture key={n} src={made((n * 67) % 360, `Poster ${n}`)} style={fit} lazy={false} />
      </div>
      <Button variant="secondary" onClick={() => setN((now) => now + 1)}>Another picture</Button>
    </div>
  );
}

export const demo: ComponentDemo = {
  Demo,
  states: {
    Waiting: <div style={frame}><img className="ps-picture is-waiting" alt="" style={fit} /></div>,
    Arrived: <div style={frame}><Picture src={made(210, 'Arrived')} style={fit} lazy={false} /></div>,
  },
  variants: {
    Lazy: <div style={frame}><Picture src={made(150, 'Lazy')} style={fit} /></div>,
    'At once': <div style={frame}><Picture src={made(20, 'At once')} style={fit} lazy={false} /></div>,
  },
  dos: [
    'Put it in a frame that has the size, the shape and a surface of its own: that is what shows while the picture loads.',
    'Leave `lazy` on in grids and rows; switch it off for the one picture a page opens with.',
  ],
  donts: [
    'Don\'t give it a size of its own in a grid: the frame keeps the place, so nothing jumps when the picture arrives.',
    'Don\'t show a spinner over it: the frame is the placeholder.',
  ],
};
