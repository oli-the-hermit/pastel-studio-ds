import type { ComponentMeta } from '../../meta';

export const meta: ComponentMeta = {
  name: 'FilterMenu',
  group: 'Inputs',
  summary: 'A filter with several values to choose at once, as a chip that opens a ticked list: a decade, a picture quality. Sits beside FilterChips.',
  status: 'beta',
  states: [
    { name: 'Nothing chosen', description: 'The chip says what it filters by (`label`) and filters nothing.' },
    { name: 'In use', description: 'With values chosen the chip takes the accent container and names them, in the options\' order: "1990s, 2000s".' },
    { name: 'Open', description: 'A list with a tick for each value. It stays open while values are ticked; Escape or a click outside closes it.' },
    { name: 'With counts', description: 'An option\'s `count` shows as a quieter number at the end of its row.' },
    { name: 'With logos', description: 'An option\'s `icon` (a MediaBadge: "4K", "HDR") comes before its words; the tick then sits at the row\'s end.' },
    { name: 'Many chosen', description: 'Words past the chip\'s width limit end with an ellipsis; the tooltip has them all.' },
  ],
  variants: [
    { name: 'md', description: 'The default, the height of FilterChips.' },
    { name: 'lg', description: '`size="lg"`: beside FilterChips of that size.' },
  ],
  keyboard: [
    { keys: 'Enter / Space', action: 'On the chip: opens the list. On a row: ticks or unticks it; the list stays open.' },
    { keys: '↑ ↓', action: 'Moves between the rows.' },
    { keys: 'Home / End', action: 'The first and the last row.' },
    { keys: 'Escape', action: 'Closes the list; the focus goes back to the chip.' },
  ],
  labels: [],
  aria: [
    'The chip is a button with `aria-haspopup="menu"` and `aria-expanded`, named by `label` and, in use, what is chosen: "Decade: 1990s, 2000s".',
    'Each value is a `menuitemcheckbox` with `aria-checked`.',
  ],
  related: ['FilterChips', 'Menu', 'Select'],
};
