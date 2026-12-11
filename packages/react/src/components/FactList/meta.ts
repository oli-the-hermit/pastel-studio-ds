import type { ComponentMeta } from '../../meta';

export const meta: ComponentMeta = {
  name: 'FactList',
  group: 'Feedback',
  summary: 'What is known about one thing, as names and values: a file\'s details in a dialog, an album\'s, the facts in a pane.',
  status: 'beta',
  states: [
    { name: 'Several values', description: 'A fact whose `value` is an array shows each under the other, beside the one name: two sound tracks, three subtitles.' },
    { name: 'Long values', description: 'A long value (a path) breaks anywhere and stays in its column.' },
  ],
  variants: [
    { name: 'beside', description: 'The default: the names in a column at the left (`--ps-fact-list-label` wide), the values beside them. For a dialog of details.' },
    { name: 'rows', description: '`variant="rows"`: each fact a tonal row, the name at the left and the value at the right, the list rounded as one block. For a narrow pane; `DetailsPane` uses it.' },
  ],
  keyboard: [],
  labels: [],
  aria: [
    'A description list (`<dl>`): each name is a `<dt>`, each value a `<dd>`, so a screen reader says them in pairs.',
    'The text can be selected and copied.',
    'It has no words of its own: the names arrive translated.',
  ],
  related: ['DetailsPane', 'Modal'],
};
