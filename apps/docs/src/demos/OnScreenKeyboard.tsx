import React, { useEffect, useRef, useState } from 'react';
import { Button, OnScreenKeyboard } from '@pastel-studio/react';
import type { ComponentDemo } from './types';

const noop = () => {};

function Demo() {
  const [value, setValue] = useState('');
  const [open, setOpen] = useState(false);
  return (
    <div className="docs-demo-stack docs-demo-wide">
      <div className="docs-demo-row">
        <Button onClick={() => setOpen(true)}>Type a search</Button>
        <span className="docs-demo-status" role="status">{value ? `Searching for "${value}"` : 'Nothing typed yet'}</span>
      </div>
      {open && <OnScreenKeyboard value={value} onChange={setValue} onDone={() => setOpen(false)} placeholder="Search films and series" />}
    </div>
  );
}

export const demo: ComponentDemo = {
  Demo,
  states: {
    Empty: <div className="docs-gallery-span"><OnScreenKeyboard value="" onChange={noop} onDone={noop} placeholder="Search films and series" inline /></div>,
    Typing: <div className="docs-gallery-span"><OnScreenKeyboard value="the third man" onChange={noop} onDone={noop} inline /></div>,
    Shift: <div className="docs-gallery-span"><ShiftOn /></div>,
  },
  variants: {
    Text: <div className="docs-gallery-span"><OnScreenKeyboard value="tidal lines" onChange={noop} onDone={noop} inline /></div>,
    Masked: <div className="docs-gallery-span"><OnScreenKeyboard value="2468" onChange={noop} onDone={noop} masked inline /></div>,
    Inline: <div className="docs-gallery-span"><OnScreenKeyboard value="" onChange={noop} onDone={noop} placeholder="Search" inline /></div>,
  },
  dos: [
    'Show it when a field was gone into with Enter or a gamepad\'s accept (`SPATIAL_ENTER_EVENT`), on a screen with no keys to type with.',
    'Write each change into the field as it comes, so a list that filters as you type follows along.',
    'Give the focus back to the field when it is put away.',
  ],
  donts: [
    'Don\'t show it at a desk, or when the person is typing on a real keyboard already.',
    'Don\'t cover the field with it when the field is all that says what is being typed: `placeholder` names it in the keyboard\'s own line.',
  ],
};

/** Shift pressed once, as it is until the next key. */
function ShiftOn() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.querySelector<HTMLButtonElement>('[data-key="shift"][aria-pressed="false"]')?.click();
  }, []);
  return <OnScreenKeyboard ref={ref} value="tidal " onChange={noop} onDone={noop} inline />;
}
