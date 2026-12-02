import React, { useState } from 'react';
import { Field, FieldLock, TextInput } from '@pastel-studio/react';
import type { ComponentDemo } from './types';

const AUTOMATIC = 'Alien';
const noop = () => {};

function Demo() {
  const [value, setValue] = useState(AUTOMATIC);
  const own = value !== AUTOMATIC;
  return (
    <div className="docs-demo-form">
      <Field label="Title" hint={own ? `Automatic: ${AUTOMATIC}` : undefined} action={<FieldLock own={own} onReset={() => setValue(AUTOMATIC)} />}>
        <TextInput value={value} onChange={(e) => setValue(e.target.value)} />
      </Field>
    </div>
  );
}

const field = (lock: React.ReactNode, value: string) => (
  <div className="docs-demo-form">
    <Field label="Title" action={lock}>
      <TextInput defaultValue={value} />
    </Field>
  </div>
);

export const demo: ComponentDemo = {
  Demo,
  states: {
    Own: field(<FieldLock own onReset={noop} />, 'Alien: the director\'s cut'),
    Automatic: field(<FieldLock own={false} onReset={noop} />, 'Alien'),
    Disabled: field(<FieldLock own disabled onReset={noop} />, 'Alien: the director\'s cut'),
  },
  variants: {},
  dos: [
    'Put it in the `action` of every field a person can make their own, so the rows line up.',
    'Show the automatic value as the field\'s `hint` while it is the person\'s own.',
  ],
  donts: [
    'Don\'t use it for a field that failed: that is the Field\'s `error`.',
  ],
};
