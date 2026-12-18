import type { ComponentMeta } from '../../meta';

export const meta: ComponentMeta = {
  name: 'BrowseLayout',
  group: 'Layout',
  summary: 'A page to browse: a toolbar card with every control of the page over a content card with the grid or the list.',
  status: 'beta',
  states: [
    { name: 'Scrolled', description: 'While the page scrolls, the toolbar card stays at its top and the content passes under it. `--ps-browse-top` on its class moves that place down, under something else that stays at the top.' },
  ],
  variants: [
    { name: 'A shelf', description: 'Views as chips, then the tile size, the sort as a small button and the search; the covers in the content card. The page scrolls.' },
    { name: 'Scrolls inside', description: '`scroll="inside"`: the layout fills the height of the page and the content card scrolls on its own, as a file browser.' },
    { name: 'A list', description: '`padding="none"` for a list that brings its own padding.' },
  ],
  keyboard: [],
  labels: [],
  aria: [
    'The content card is a `section` named by `label`, so a screen reader can jump to it.',
    'Give the toolbar its own name (`Toolbar label`); its ← and → move between its buttons.',
  ],
  related: ['Toolbar', 'Card', 'SearchField', 'FilterChips', 'TitleTile'],
};
