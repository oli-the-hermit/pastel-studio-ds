import type { ComponentMeta } from '../../meta';

export const meta: ComponentMeta = {
  name: 'Breadcrumb',
  group: 'Actions',
  summary: 'Where a page belongs, as a line of quiet links with a chevron between them: a section, a category in it, a group in that.',
  status: 'beta',
  states: [
    { name: 'Wrapped', description: 'Short of room the links go on to a second line; a single long name is cut with "…".' },
  ],
  variants: [
    { name: 'Under a title', description: "In a `TitleHeader`'s `path`: right under the name, before the facts." },
  ],
  keyboard: [
    { keys: 'Tab', action: 'Moves from link to link.' },
    { keys: 'Enter', action: 'Opens that place.' },
  ],
  labels: [],
  aria: [
    'A `<nav>` named by `label`, holding an ordered list of buttons; the chevrons are decorative.',
    'The page itself is not among the links: its own heading says where the reader is.',
  ],
  related: ['TitleHeader', 'HistoryNav', 'AddressBar'],
};
