import type { ComponentMeta } from '../../meta';

export const meta: ComponentMeta = {
  name: 'PersonCard',
  group: 'Media',
  summary: 'Someone of a film\'s or series\' cast, for a MediaRow: a round portrait over the name and the part they play.',
  status: 'beta',
  states: [
    { name: 'With a portrait', description: '`image` cropped to a circle, keeping the upper part, where the face is.' },
    { name: 'No portrait', description: 'Without `image`, or when it fails to load, the person\'s initials on a quiet surface.' },
  ],
  variants: [
    { name: 'In a row', description: 'In a MediaRow, under "Cast". Every card is as wide as `--ps-person-card-width` (128px).' },
    { name: 'Name only', description: 'Without `part` there is only the name.' },
  ],
  keyboard: [
    { keys: 'Enter / Space', action: 'Opens the person.' },
    { keys: '← →', action: 'In a MediaRow, moves between its cards.' },
  ],
  labels: [],
  aria: [
    'A `<button>` named by the person\'s name and described by their part, so a cast can be gone through by name.',
    'The portrait and the initials are hidden from screen readers: the name says the same.',
  ],
  related: ['MediaRow', 'TitleHeader', 'TitleTile'],
};
