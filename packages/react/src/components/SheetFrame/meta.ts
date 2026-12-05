import type { ComponentMeta } from '../../meta';

export const meta: ComponentMeta = {
  name: 'SheetFrame',
  group: 'Media',
  summary: 'One frame out of a sheet of frames: a single picture holding many small ones in rows, as the frames over a video\'s seek bar are kept.',
  status: 'beta',
  states: [
    { name: 'A frame', description: 'The sheet is drawn behind a window one frame large; `index` counts along the rows from 0.' },
    { name: 'Upright', description: 'A frame taller than wide (`aspectRatio` under 1) is drawn `size` tall, so a row of frames keeps one height.' },
  ],
  variants: [],
  keyboard: [],
  labels: [],
  aria: [
    'Decoration by default (`aria-hidden`): over a seek bar the time beside it says where the frame is from.',
    'With `alt` it is an `img` named by it.',
  ],
  related: ['VideoPlayer', 'MediaControls', 'Slider'],
};
