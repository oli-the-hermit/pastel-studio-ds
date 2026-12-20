import type { ComponentMeta } from '../../meta';

export const meta: ComponentMeta = {
  name: 'CategoryTile',
  group: 'Media',
  summary: 'A category as a small picture: its own color, one large quiet shape, its name and how much is in it.',
  status: 'beta',
  states: [
    { name: 'Default', description: 'The name and the count in white on the category\'s color, with the shape at the right edge.' },
    { name: 'Without a shape', description: 'A category the app has no drawing for: the color alone.' },
    { name: 'Without a count', description: 'The name alone, while how much is in it is not known.' },
  ],
  variants: [],
  keyboard: [{ keys: 'Enter / Space', action: 'Opens the category.' }],
  labels: [],
  aria: [
    'A button named by its `label` and its `count`: "Drama 24 films". The shape is hidden from a screen reader.',
    'The words are white in both themes: give a `color` that leaves them 4.5 to 1, also under the shape.',
  ],
  related: ['MediaRow', 'TitleTile', 'FilterToggle'],
};
