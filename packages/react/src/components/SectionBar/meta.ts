import type { ComponentMeta } from '../../meta';

export const meta: ComponentMeta = {
  name: 'SectionBar',
  group: 'Layout',
  summary: 'The app\'s sections as a bar across the top, for a TV: what a remote\'s or a gamepad\'s arrows reach from the page under it.',
  status: 'beta',
  states: [
    { name: 'Current', description: 'The section on screen is filled with the accent; the others are quiet until the pointer or the focus is on them.' },
    { name: 'Nothing current', description: 'An `activeKey` that matches no section leaves all of them quiet; the first one takes the tab stop.' },
    { name: 'More than fit', description: 'The sections that don\'t fit are hidden behind an arrow with their number; the one the focus is on comes into view.' },
  ],
  variants: [
    { name: 'Sections', description: 'The default: the sections alone, each a word, or an icon and a word.' },
    { name: 'With a way back and tools', description: '`start` holds the way back (an IconButton) before the sections, `end` a few tools after them, at the far side.' },
    { name: 'Icons only', description: '`iconOnly` draws the icons alone, for a phone; the words stay for screen readers. The page\'s title has to say which section is open.' },
  ],
  keyboard: [
    { keys: 'Tab', action: 'Moves to the current section, and on to what is in `end`.' },
    { keys: '← →', action: 'Moves along the sections without opening one. Past the first or the last, on a page with `useSpatialFocus`: to what is in `start` or `end`.' },
    { keys: 'Enter / Space', action: 'Opens the section the focus is on.' },
    { keys: 'Home / End', action: 'Moves to the first or the last section.' },
    { keys: '↑ ↓', action: 'On a page with `useSpatialFocus` spread on the shell: ↓ goes into the page, ↑ from the top of the page arrives on the current section.' },
  ],
  labels: [],
  aria: [
    'A `nav` named by `label`; the current section has `aria-current="page"`.',
    'The sections are one tab stop, the current one; ← and → move the focus along them, and nothing changes until Enter.',
    'For the arrows of a page the sections are one group (`data-ps-spatial="group"`), so the focus arrives on the current one from anywhere under the bar.',
  ],
  related: ['OverflowRow', 'AppShell', 'NavRail', 'TopBar'],
};
