import type { ComponentMeta } from '../../meta';

export const meta: ComponentMeta = {
  name: 'AccountPanel',
  group: 'Layout',
  summary: 'The signed-in profile in the top bar of a phone: the avatar opens a panel on the page\'s three columns, with the badge in the first and the other buttons in the two that are left.',
  status: 'beta',
  states: [
    { name: 'Closed', description: 'The avatar alone, at the end of the top bar\'s tools. While the panel is open a cross stands in its place, which closes the panel.' },
    { name: 'With picture', description: '`avatar` shows the profile\'s picture; without one, the name\'s initials.' },
  ],
  variants: [
    { name: 'Panel', description: 'It slides down from under the bar, over the top of the page. The badge opens the profile; each other button is an icon over its word.' },
  ],
  keyboard: [
    { keys: 'Enter / Space', action: 'Opens the panel, with the focus on the badge.' },
    { keys: 'Tab', action: 'Moves through the badge and the buttons.' },
    { keys: 'Esc', action: 'Closes the panel and returns the focus to the avatar.' },
  ],
  labels: [],
  aria: [
    'The avatar is a button named by the profile\'s name, with `aria-haspopup="dialog"` and `aria-expanded`; the panel is a dialog of the same name.',
    'The initials and the picture are decoration; the name carries the meaning.',
  ],
  related: ['AccountMenu', 'TopBar', 'NavRail'],
};
