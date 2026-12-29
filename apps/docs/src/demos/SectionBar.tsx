import React, { useState } from 'react';
import { IconBack, IconButton, IconFullscreenExit, IconGallery, IconHelp, IconMusic, IconPlay, SectionBar, type SectionBarItem } from '@pastel-studio/react';
import type { ComponentDemo } from './types';

const noop = () => {};
const items: SectionBarItem[] = [
  { key: 'player', label: 'Player', icon: <IconPlay size={20} /> },
  { key: 'streaming', label: 'Streaming', icon: <IconGallery size={20} /> },
  { key: 'music', label: 'Music', icon: <IconMusic size={20} /> },
  { key: 'library', label: 'Library' },
];
const back = <IconButton label="Back"><IconBack size={20} /></IconButton>;
const tools = (
  <>
    <IconButton label="Help"><IconHelp size={20} /></IconButton>
    <IconButton label="Leave Big Picture"><IconFullscreenExit size={20} /></IconButton>
  </>
);

function Demo() {
  const [section, setSection] = useState('streaming');
  return (
    <div className="docs-demo-stack docs-demo-wide">
      <SectionBar label="Main" items={items} activeKey={section} onSelect={setSection} start={back} end={tools} />
      <span className="docs-demo-status" role="status">On {items.find((i) => i.key === section)?.label}. ← and → walk the sections; Enter opens one.</span>
    </div>
  );
}

export const demo: ComponentDemo = {
  Demo,
  states: {
    Current: <div className="docs-gallery-span"><SectionBar label="Main" items={items} activeKey="music" onSelect={noop} /></div>,
    'Nothing current': <div className="docs-gallery-span"><SectionBar label="Main" items={items} activeKey="settings" onSelect={noop} /></div>,
    'More than fit': <div className="docs-gallery-span"><div className="docs-overflow-row-narrow"><SectionBar label="Main" items={items} activeKey="streaming" onSelect={noop} /></div></div>,
  },
  variants: {
    Sections: <div className="docs-gallery-span"><SectionBar label="Main" items={items} activeKey="streaming" onSelect={noop} /></div>,
    'With a way back and tools': <div className="docs-gallery-span"><SectionBar label="Main" items={items} activeKey="streaming" onSelect={noop} start={back} end={tools} /></div>,
    'Icons only': <div className="docs-gallery-span"><SectionBar label="Main" items={items.slice(0, 3)} activeKey="streaming" onSelect={noop} iconOnly /></div>,
  },
  dos: [
    'Use it as AppShell\'s `topBar` with no `nav`, on a screen worked with a remote or a gamepad: `data-ps-mode="tv"` on the root.',
    'Spread `useSpatialFocus` on the shell, so ↑ from the top of the page arrives on the current section and ↓ goes back into the page.',
    'Put a way back in `start` when the remote may have no Back key of its own.',
  ],
  donts: [
    'Don\'t use it at a desk: there the sections are a NavRail, which leaves the page its full height.',
    'Don\'t open a section as the focus passes it: the page under the bar would change with every press of an arrow.',
    'Don\'t fill `end` with tools: on a TV each one is a stop the arrows have to pass.',
  ],
};
