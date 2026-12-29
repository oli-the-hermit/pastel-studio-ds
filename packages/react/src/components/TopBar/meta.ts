import type { ComponentMeta } from '../../meta';

export const meta: ComponentMeta = {
  name: 'TopBar',
  group: 'Layout',
  summary: 'The bar above the page: its title, a status, the tools and, in a frameless window, the window\'s buttons.',
  status: 'beta',
  states: [
    { name: 'With status', description: '`status` goes beside the title: a timer, or what is playing.' },
    { name: 'With window controls', description: '`windowControls` adds the frameless window\'s buttons after the tools and tightens the right padding to sit near the corner.' },
    { name: 'Long title', description: 'A title too long for the bar is cut with an ellipsis; the free space keeps the tools in place.' },
  ],
  variants: [
    { name: 'Status at the end', description: '`statusAlign="end"` moves the status to the far end of the title\'s side, just before the tools: work in progress, away from the title.' },
    { name: 'Parts in the title\'s place', description: '`titleHidden` keeps the title for a screen reader alone, and the page\'s parts stand there as the `status`: a SegmentedControl without a track. For a page whose menu item says its name already.' },
    { name: 'With a way back', description: '`start` holds a Back button before the title, on a page opened from another.' },
  ],
  keyboard: [
    { keys: 'Tab', action: 'Moves through the status, the tools and the window buttons, in that order.' },
  ],
  labels: [],
  aria: [
    'A `<header>` with the page title as its `h1`: one per page.',
    '`dragRegionProps` goes on the bar, the title and the free space, so the window can be moved from any empty part of the bar; the buttons are not part of it.',
    'Give every tool an accessible name (IconButton requires `label`).',
  ],
  related: ['AppShell', 'WindowControls', 'IconButton'],
};
