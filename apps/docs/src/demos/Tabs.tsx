import React, { useState } from 'react';
import { Field, IconBell, IconDownload, IconFolder, IconMusic, IconUser, ListRow, Switch, Tabs, TextInput, type TabItem } from '@pastel-studio/react';
import type { ComponentDemo } from './types';

const noop = () => {};
const withIcons: TabItem[] = [
  { key: 'notifications', label: 'Notifications', icon: <IconBell size={16} /> },
  { key: 'music', label: 'Music', icon: <IconMusic size={16} /> },
  { key: 'updates', label: 'Updates', icon: <IconDownload size={16} /> },
  { key: 'profiles', label: 'Profiles', icon: <IconUser size={16} /> },
];
const textOnly: TabItem[] = withIcons.map(({ key, label }) => ({ key, label }));
const many: TabItem[] = ['Notifications', 'Music', 'Updates', 'Profiles', 'Shortcuts', 'Appearance', 'Privacy', 'Storage', 'Languages'].map((label) => ({ key: label.toLowerCase(), label }));
const panels: Record<string, string> = {
  notifications: 'When a focus or a break ends, and how.',
  music: 'Focus playlists and where they are kept.',
  updates: 'Checking for new versions.',
  profiles: 'The profiles on this device.',
};

function Panel({ tab }: { tab: string }) {
  const [on, setOn] = useState(true);
  const [name, setName] = useState('');
  return (
    <div className="docs-tabs-panel">
      <p>{panels[tab]}</p>
      <Switch label="A setting in this tab" checked={on} onChange={setOn} />
      <Field label="A field in this tab">
        <TextInput value={name} onChange={(e) => setName(e.target.value)} placeholder="One step above the panel" />
      </Field>
      <ListRow as="div" icon={<IconFolder size={20} />} title="A row in this tab" description="One step above the panel too" />
    </div>
  );
}

const stage = (tabs: TabItem[], value: string) => (
  <div className="docs-gallery-span docs-appearance-stage">
    <Tabs tabs={tabs} value={value} onChange={noop} ariaLabel="Settings"><p className="docs-tabs-panel">{panels[value]}</p></Tabs>
  </div>
);

function Demo() {
  const [tab, setTab] = useState('notifications');
  return (
    <div className="docs-appearance-stage">
      <Tabs tabs={withIcons} value={tab} onChange={setTab} ariaLabel="Settings"><Panel tab={tab} /></Tabs>
    </div>
  );
}

export const demo: ComponentDemo = {
  Demo,
  states: {
    'First tab active': stage(textOnly, 'notifications'),
    'Another tab active': stage(textOnly, 'updates'),
    'More than fit': stage(many, 'profiles'),
  },
  variants: {
    'Text only': stage(textOnly, 'music'),
    'With icons': stage(withIcons, 'music'),
  },
  dos: [
    'Use it inside a dialog or a card whose surface is one step below the panel, so the folder reads.',
    'Keep the labels short and the tabs few (two to five), or the dialog wide enough for all of them: a hidden tab is found later; give the dialog a fixed height so switching tabs doesn\'t make it jump.',
    'Keep every panel quick to show: tabs open as the arrow keys move.',
    'Put fields, a segmented control or a list picker straight in the panel: they sit one step above it by themselves.',
  ],
  donts: [
    'Don\'t use tabs to switch views of the same data (a week or a month): a SegmentedControl does that.',
    'Don\'t nest tabs inside a tab\'s panel.',
  ],
};
