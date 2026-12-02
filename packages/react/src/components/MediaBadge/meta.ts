import type { ComponentMeta } from '../../meta';

export const meta: ComponentMeta = {
  name: 'MediaBadge',
  group: 'Media',
  summary: 'What a video is, in a few outlined letters: its picture (HD, FHD, 4K), HDR, its sound, its age rating.',
  status: 'beta',
  states: [
    { name: 'Picture', description: 'SD, HD, FHD, 2K, 4K, 8K.' },
    { name: 'Other facts', description: 'HDR10, 5.1, an age rating: anything a few letters say.' },
  ],
  variants: [
    { name: 'In a row', description: 'Several beside each other, or beside a line of text.' },
  ],
  keyboard: [],
  labels: [],
  aria: [
    'Text, read as it is written. Where the letters say too little ("FHD"), the words beside it should say the rest.',
  ],
  related: ['Chip', 'TitleHeader'],
};
