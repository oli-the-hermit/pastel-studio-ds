import type { ComponentMeta } from '../../meta';

export const meta: ComponentMeta = {
  name: 'TrackCompare',
  group: 'Media',
  summary: 'Two albums side by side, song by song, with what does not agree marked: to see whether an album is the one it was taken for.',
  status: 'beta',
  states: [
    { name: 'The same', description: 'A song that agrees has a check at its row\'s end, and stays quiet.' },
    { name: 'Different', description: '`differs`: the number, title or length that does not agree is marked on both sides, and said in words at the end.' },
    { name: 'On one side only', description: 'A row without `left` or `right`: the song stands alone, and the end says which album has it.' },
    { name: 'Discs', description: 'Rows of more than one `disc`: a heading over each disc\'s songs.' },
  ],
  variants: [
    { name: 'Narrow', description: 'Under 640px the two halves of a row stand one over the other, and so do the two albums. It follows its own width, not the window\'s.' },
  ],
  keyboard: [],
  labels: ['disc', 'compareAgrees', 'compareNumber', 'compareName', 'compareLength', 'compareOnly'],
  aria: [
    'An ordered list named by `ariaLabel`: each item reads the left song, the right one, then what does not agree. A difference is never told by color alone.',
    'A check is named "The same". The covers are decorative: each name stands beside its cover.',
    'A disc\'s heading is a level 3 heading in an item of no role of its own, so the list counts only its songs.',
  ],
  related: ['TrackList', 'CompareView', 'AlbumPage'],
};
