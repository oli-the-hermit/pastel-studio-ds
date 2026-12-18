import type { ComponentMeta } from '../../meta';

export const meta: ComponentMeta = {
  name: 'OverflowRow',
  group: 'Layout',
  summary: 'One line of tabs that may not fit: the rest is hidden behind an arrow that says how many there are. Tabs, SegmentedControl, FilterChips and SectionBar are drawn with it.',
  status: 'beta',
  states: [
    { name: 'Everything fits', description: 'Nothing is added: no arrow, and no room kept for one.' },
    { name: 'Hidden after', description: 'The tabs fade out at the cut edge, under an arrow with the number of tabs hidden there.' },
    { name: 'Hidden on both sides', description: 'The chosen tab is in the middle of a long row: an arrow at each end, each with its own number.' },
  ],
  variants: [
    { name: 'A row of your own', description: 'Any buttons side by side. The chosen one is found by its `aria-selected`, `aria-checked`, `aria-pressed` or `aria-current`.' },
  ],
  keyboard: [
    { keys: 'The row\'s own keys', action: 'The arrows are no stop for the keyboard: the tab the focus goes to comes into view by itself.' },
  ],
  labels: [],
  aria: [
    'It has no role: the row it stands in is the `tablist`, the `radiogroup` or the `nav`.',
    'The arrows are hidden from screen readers (`aria-hidden`), which reach every tab whether it is in view or not.',
  ],
  related: ['Tabs', 'SegmentedControl', 'FilterChips', 'SectionBar', 'MediaRow'],
};
