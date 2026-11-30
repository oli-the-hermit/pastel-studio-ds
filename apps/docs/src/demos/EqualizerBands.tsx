import React, { useState } from 'react';
import { Button, EqualizerBands } from '@pastel-studio/react';
import type { ComponentDemo } from './types';

const FREQUENCIES = [31, 62, 125, 250, 500, 1000, 2000, 4000, 8000, 16000];
const ROCK = [5, 4, 3, 1, -1, -1, 1, 3, 4, 5];
const noop = () => {};

function Demo() {
  const [gains, setGains] = useState(ROCK);
  const [preamp, setPreamp] = useState(-5);
  return (
    <div className="docs-demo-form">
      <EqualizerBands
        frequencies={FREQUENCIES}
        gains={gains}
        onChange={(index, gain) => setGains((all) => all.map((g, i) => (i === index ? gain : g)))}
        preamp={preamp}
        onPreampChange={setPreamp}
      />
      <div className="docs-demo-actions">
        <Button size="sm" onClick={() => { setGains(FREQUENCIES.map(() => 0)); setPreamp(0); }}>Reset</Button>
      </div>
    </div>
  );
}

export const demo: ComponentDemo = {
  Demo,
  states: {
    Default: <div className="docs-demo-wide"><EqualizerBands frequencies={FREQUENCIES} gains={ROCK} onChange={noop} /></div>,
    'With preamp': <div className="docs-demo-wide"><EqualizerBands frequencies={FREQUENCIES} gains={ROCK} onChange={noop} preamp={-5} onPreampChange={noop} /></div>,
    Disabled: <div className="docs-demo-wide"><EqualizerBands frequencies={FREQUENCIES} gains={ROCK} onChange={noop} preamp={-5} onPreampChange={noop} disabled /></div>,
  },
  variants: {},
  dos: [
    'Put a switch that turns it off beside it, and presets over it.',
    'Keep the sound going while a band is dragged, so each change is heard.',
  ],
  donts: [
    'Don\'t use more than ten or so bands: each needs room for a finger.',
  ],
};
