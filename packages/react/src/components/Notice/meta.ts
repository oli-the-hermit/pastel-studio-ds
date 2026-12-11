import type { ComponentMeta } from '../../meta';

export const meta: ComponentMeta = {
  name: 'Notice',
  group: 'Feedback',
  summary: 'A sentence that stays on the page where it applies, with what to do about it: an unsure match on a title\'s own page, a folder that is not connected.',
  status: 'beta',
  states: [
    { name: 'With actions', description: '`actions` puts one or two small buttons at its end; short of room they go under the sentence.' },
    { name: 'Without a mark', description: '`icon={false}` leaves the mark out; any other `icon` takes its place.' },
  ],
  variants: [
    { name: 'neutral', description: 'The default: something to know, on a quiet surface.' },
    { name: 'warning', description: '`tone="warning"`: something to look at.' },
    { name: 'danger', description: '`tone="danger"`: something that went wrong and is still wrong.' },
    { name: 'success', description: '`tone="success"`: something that went well and is worth keeping in view.' },
  ],
  keyboard: [
    { keys: 'Tab', action: 'Moves through the buttons in `actions`.' },
  ],
  labels: [],
  aria: [
    'A `note` by default. Give it `role="status"` when it appears while the person works and should be read out, `role="alert"` only when it cannot wait.',
    'The mark is decorative: the sentence says what the tone means.',
    'The sentence is in `--ps-text-1` on every tone\'s container, which the contrast rules check in both themes.',
  ],
  related: ['Toast', 'EmptyState', 'FormLayout'],
};
