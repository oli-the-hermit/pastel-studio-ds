import React, { useState } from 'react';
import { Checkbox } from '@pastel-studio/react';
import type { ComponentDemo } from './types';

const noop = () => {};
/** A list row on a card, where a checkbox usually sits. */
const row = (box: React.ReactNode, text: string) => (
  <label className="docs-check-row">{box}<span>{text}</span></label>
);

const tasks = [
  { key: 'draft', text: 'Write the draft' },
  { key: 'figures', text: 'Check the figures' },
  { key: 'send', text: 'Send it' },
];

function Demo() {
  const [done, setDone] = useState<Record<string, boolean>>({ draft: true });
  return (
    <div className="docs-check-list">
      {tasks.map((t) => (
        <React.Fragment key={t.key}>{row(<Checkbox checked={!!done[t.key]} onChange={(on) => setDone((d) => ({ ...d, [t.key]: on }))} />, t.text)}</React.Fragment>
      ))}
    </div>
  );
}

export const demo: ComponentDemo = {
  Demo,
  states: {
    Unchecked: <div className="docs-check-list">{row(<Checkbox checked={false} onChange={noop} />, 'A task to do')}</div>,
    Checked: <div className="docs-check-list">{row(<Checkbox checked onChange={noop} />, 'A task done')}</div>,
    Mixed: <div className="docs-check-list">{row(<Checkbox checked={false} mixed onChange={noop} />, 'On 3 of 7 selected photos')}</div>,
    'Read-only': <div className="docs-check-list">{row(<Checkbox checked={false} onChange={noop} aria-disabled="true" title="Done when its sessions are" />, 'Follows its sessions')}</div>,
    Disabled: <div className="docs-check-list">{row(<Checkbox checked={false} onChange={noop} disabled />, 'Not available')}</div>,
  },
  variants: {
    'With a label': (
      <div className="docs-demo-stack">
        <Checkbox checked onChange={noop} label="Skip trailers and extras" />
        <Checkbox checked={false} onChange={noop} label="Hide what is already in the library" />
        <Checkbox checked={false} onChange={noop} label="Not available here" disabled />
      </div>
    ),
  },
  dos: [
    'Put the label beside it (`label`), and let the whole row toggle it.',
    'On a surface where the default fill is too close to the row, set `--ps-checkbox-fill` a step further down.',
  ],
  donts: [
    'Don\'t use it for a setting that applies at once: a Switch says that better.',
  ],
};
