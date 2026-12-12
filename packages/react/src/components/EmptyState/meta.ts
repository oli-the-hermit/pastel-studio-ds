import type { ComponentMeta } from '../../meta';

export const meta: ComponentMeta = {
  name: 'EmptyState',
  group: 'Feedback',
  summary: 'A quiet, centered message where a list or a view has nothing to show yet.',
  status: 'beta',
  states: [
    { name: 'Message', description: 'Muted text, centered, with room around it.' },
    { name: 'With a picture', description: '`icon` and `title`: a large, thin-lined icon as muted as the text, the line that says what is missing, and under it why, or what to do. `action` is the one thing that fixes it, under the words.' },
    { name: 'Loading', description: 'A `Spinner` as the `icon` while the view is read, so the place never claims to be empty before it is known.' },
  ],
  variants: [
    { name: 'md', description: 'The default, for a page or a card.' },
    { name: 'sm', description: '`size="sm"`: less room, for a list inside a panel.' },
    { name: 'page', description: '`size="page"`: all a page shows. One figure in the middle of the page: the page\'s own icon, large, on a round patch of two tones; the title a page title\'s size; one sentence; the action. A `Spinner` stands in the same place without the patch, so nothing moves when reading turns into "nothing here".' },
  ],
  keyboard: [],
  labels: [],
  aria: [
    'Plain text. When the list empties while someone works, also tell screen readers (a Toast, or a live region).',
    'The picture is decoration (the icons are `aria-hidden`); the title and the text carry the meaning. A Spinner in its place reads "Loading".',
  ],
  related: ['QueuePanel', 'SortableList', 'Spinner', 'MediaGrid'],
};
