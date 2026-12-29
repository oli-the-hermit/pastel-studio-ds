import React, { useState } from 'react';
import { AccountPanel, IconHelp, IconLogOut, IconPalette, IconSettings, TopBar, type AccountPanelItem, type AccountProfile } from '@pastel-studio/react';
import type { ComponentDemo } from './types';

const noop = () => {};
const profile: AccountProfile = { name: 'Sam Rivera' };
// A flat square picture, made here so the docs need no image file.
const picture = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><rect width="40" height="40" fill="#5EC8B8"/><circle cx="20" cy="16" r="7" fill="#00201C"/><rect x="8" y="27" width="24" height="13" rx="6" fill="#00201C"/></svg>')}`;
const items = (pick: (label: string) => void): AccountPanelItem[] => [
  { key: 'appearance', label: 'Appearance', icon: <IconPalette />, onSelect: () => pick('Appearance') },
  { key: 'settings', label: 'Settings', icon: <IconSettings />, onSelect: () => pick('Settings') },
  { key: 'help', label: 'Help', icon: <IconHelp />, onSelect: () => pick('Help') },
  { key: 'switch', label: 'Switch profile', icon: <IconLogOut />, onSelect: () => pick('Switch profile') },
];

function Demo() {
  const [said, setSaid] = useState('Press the avatar. On a phone the panel is as wide as the page.');
  const pick = (label: string) => setSaid(`${label} pressed.`);
  return (
    <div className="docs-demo-stack docs-demo-wide">
      <TopBar title="Music" tools={<AccountPanel profile={profile} onProfile={() => pick('Profile')} items={items(pick)} />} />
      <span className="docs-demo-status" role="status">{said}</span>
    </div>
  );
}

export const demo: ComponentDemo = {
  Demo,
  states: {
    Closed: <AccountPanel profile={profile} onProfile={noop} items={items(noop)} />,
    'With picture': <AccountPanel profile={{ ...profile, avatar: picture }} onProfile={noop} items={items(noop)} />,
  },
  variants: {
    Panel: <AccountPanel profile={profile} onProfile={noop} items={items(noop)} />,
  },
  dos: [
    'Put it last in the top bar\'s tools, on a page with a 16px margin, so its columns are the page\'s.',
    'Give it four buttons beside the badge: they fill the two columns.',
  ],
  donts: [
    'Don\'t use it in a navigation drawer at a desk: that is the AccountMenu.',
  ],
};
