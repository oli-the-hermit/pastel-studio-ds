import type { ComponentMeta } from '../../meta';

export const meta: ComponentMeta = {
  name: 'Picture',
  group: 'Media',
  summary: 'An image that fades in once it is loaded, and is asked for only when it comes near the screen.',
  status: 'beta',
  states: [
    { name: 'Waiting', description: 'Not loaded yet: nothing of it shows, the frame it stands in does (a surface, an icon).' },
    { name: 'Arrived', description: 'Loaded: it fades in. One the browser already held is there at once, with no fade.' },
  ],
  variants: [
    { name: 'Lazy', description: 'The default: loaded when it comes near the screen, nearest first.' },
    { name: 'At once', description: '`lazy={false}`: for what is on screen from the start, like the head of a page.' },
  ],
  keyboard: [],
  labels: [],
  aria: ['An `img`. `alt` is empty by default (decorative, beside its own title); give it words when the picture says something by itself.'],
  related: ['TitleTile', 'CoverArt', 'PersonCard'],
};
