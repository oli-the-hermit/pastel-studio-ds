import type { ComponentMeta } from '../../meta';

export const meta: ComponentMeta = {
  name: 'SelectionBar',
  group: 'Media',
  summary: 'A bar for what is selected in a grid or a list: how many, what can be done with them all, and a cross that leaves the selection.',
  status: 'beta',
  states: [
    { name: 'With actions', description: 'The count, then the actions in order, then the cross. The actions are quiet buttons (TextButton), or a Menu where an action has choices.' },
    { name: 'Nothing selected yet', description: 'The count says so ("Select titles") and the actions are disabled: the bar is there from the moment selecting starts.' },
    { name: 'Count only', description: 'Without children it is the count and the cross.' },
  ],
  variants: [],
  keyboard: [
    { keys: 'Tab', action: 'Through the actions, then the cross.' },
    { keys: 'Enter / Space', action: 'On the cross: leaves the selection.' },
  ],
  labels: ['clearSelection'],
  aria: [
    'A `group` named by the count; the count is also a `status`, so a change is read out politely.',
    'The cross is a button named "Clear selection".',
  ],
  related: ['TitleTile', 'Toolbar', 'StatusBar'],
};
