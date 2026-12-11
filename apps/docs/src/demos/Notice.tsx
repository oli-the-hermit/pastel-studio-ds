import React, { useState } from 'react';
import { Button, IconRefresh, Notice } from '@pastel-studio/react';
import type { ComponentDemo } from './types';

const wide = (node: React.ReactNode, width = 640) => <div className="docs-gallery-span" style={{ maxWidth: width }}>{node}</div>;
const answers = (
  <>
    <Button size="sm">Looks right</Button>
    <Button size="sm" variant="tonal">Find another</Button>
  </>
);

function Demo() {
  const [state, setState] = useState<'unsure' | 'right' | 'find'>('unsure');
  return (
    <div className="docs-gallery-span docs-demo-stack" style={{ maxWidth: 640 }}>
      {state === 'unsure' ? (
        <Notice
          tone="warning"
          actions={
            <>
              <Button size="sm" onClick={() => setState('right')}>Looks right</Button>
              <Button size="sm" variant="tonal" onClick={() => setState('find')}>Find another</Button>
            </>
          }
        >
          This match is not sure: the year differs.
        </Notice>
      ) : (
        <Notice tone={state === 'right' ? 'success' : 'neutral'} role="status" actions={<Button size="sm" variant="tonal" onClick={() => setState('unsure')}>Undo</Button>}>
          {state === 'right' ? 'Kept as Harbour at dusk (2001).' : 'The app would open the search for another title.'}
        </Notice>
      )}
    </div>
  );
}

export const demo: ComponentDemo = {
  Demo,
  states: {
    'With actions': wide(<Notice tone="warning" actions={answers}>This match is not sure: the year differs.</Notice>),
    'Without a mark': wide(
      <div className="docs-demo-form">
        <Notice icon={false}>Three episodes have no number yet.</Notice>
        <Notice icon={<IconRefresh size={18} />}>The library is being read again.</Notice>
      </div>
    ),
  },
  variants: {
    neutral: wide(<Notice>Pictures and plots come from the web when a title is added.</Notice>),
    warning: wide(<Notice tone="warning">2 files in this folder look like one film in two parts.</Notice>),
    danger: wide(<Notice tone="danger" actions={<Button size="sm">Try again</Button>}>The folder D:\Films is not connected.</Notice>),
    success: wide(<Notice tone="success">All 214 files are in the library.</Notice>),
  },
  dos: [
    'Put it on the page or in the dialog where it applies, above what it is about.',
    'Say one thing in one sentence, then offer what to do about it.',
    'Use the tone for what it means: a warning to look at, a danger that is still wrong.',
  ],
  donts: [
    "Don't use it for something that just happened and needs no answer: that is a toast.",
    "Don't use it for a page with nothing in it: that is an EmptyState.",
    "Don't stack several: say the most important one.",
  ],
};
