import type { ComponentMeta } from '../../meta';

export const meta: ComponentMeta = {
  name: 'Toast',
  group: 'Feedback',
  summary: 'A short message at the top right that confirms or warns about something that just happened, then leaves on its own.',
  status: 'beta',
  states: [
    { name: 'Long message', description: 'A message wider than the toast wraps onto more lines; the icon stays centered beside it.' },
    { name: 'With action', description: 'An `action` button after the message does the next step there and then ("Undo", "Create code"); choosing it dismisses the toast, which stays 8 seconds instead of 3.5.' },
    { name: 'Dismissible', description: 'With `onDismiss` on the region (`dismissToast` from `useToasts()`), every toast has a close button.' },
  ],
  variants: [
    { name: 'success', description: 'The default tone: something was done, e.g. "List saved".' },
    { name: 'info', description: '`tone="info"`: news that needs no action.' },
    { name: 'warning', description: '`tone="warning"`: done, but with something to check.' },
    { name: 'error', description: '`tone="error"`: it did not work. It interrupts a screen reader.' },
  ],
  keyboard: [],
  labels: ['close'],
  aria: [
    '`ToastRegion` is a polite live region (`role="status"`): a screen reader reads each new toast when it is free.',
    'An error toast is an `alert`, so it is read at once.',
    'Each tone has its own icon as well as its own color.',
    'A toast leaves by itself, so never put the only copy of important information in one; its action must also be reachable elsewhere in the app.',
    'With an action or a close button the toast takes clicks; a plain one lets them through to the page under it.',
    '`useToasts()` gives the list for the region, `showToast(message, tone, { action })` and `dismissToast(id)`. A toast stays 3.5 seconds (8 with an action), then slides out.',
  ],
  related: ['ProgressBar', 'Modal'],
};
