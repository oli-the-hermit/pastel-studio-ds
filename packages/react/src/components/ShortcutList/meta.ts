import type { ComponentMeta } from '../../meta';

export const meta: ComponentMeta = {
  name: 'ShortcutList',
  group: 'Feedback',
  summary: 'Every key an app knows, in groups: what each does at the left, its keys at the right. For the Shortcuts page of Help.',
  status: 'beta',
  states: [
    { name: 'Several ways', description: 'A shortcut whose `keys` is an array shows each way in a cap of its own: "Esc", "Backspace".' },
    { name: 'Narrow', description: 'Short of room for two groups side by side, they stand one under the other.' },
  ],
  variants: [
    { name: 'One group', description: 'A single group is a single column; its title still says what the keys are for.' },
  ],
  keyboard: [],
  labels: [],
  aria: [
    'Each group is a `<section>` named by its title, a heading (`h3`, or the `headingLevel` given).',
    'Each group\'s rows are a description list: what the key does is the `<dt>`, the keys are `<kbd>` in the `<dd>`.',
    'It has no words of its own: the titles, what the keys do and the keys\' names arrive translated.',
  ],
  related: ['ListRow', 'Modal'],
};
