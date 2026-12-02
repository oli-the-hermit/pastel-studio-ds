import type { ComponentMeta } from '../../meta';

export const meta: ComponentMeta = {
  name: 'FieldLock',
  group: 'Inputs',
  summary: 'Says that a field\'s value is the person\'s own, kept as it is, with the way back to the automatic one. For a Field\'s `action`.',
  status: 'beta',
  states: [
    { name: 'Own', description: '`own`: a small lock, "Edited by you", and "Use automatic", which calls `onReset`.' },
    { name: 'Automatic', description: 'Nothing is drawn, and the label\'s row keeps its height.' },
    { name: 'Disabled', description: '`disabled` while the form is saving: the words stay, the way back waits.' },
  ],
  variants: [],
  keyboard: [
    { keys: 'Enter / Space', action: 'On "Use automatic": lets go of the person\'s value.' },
  ],
  labels: ['editedByYou', 'useAutomatic'],
  aria: [
    'The words are a `status`: that a value became the person\'s own is read out, once.',
    '"Use automatic" is a button, there only while the value is the person\'s own. After it, move the focus to the field: the button is gone.',
  ],
  related: ['Field', 'TextButton'],
};
