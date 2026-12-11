import type { ComponentMeta } from '../../meta';

export const meta: ComponentMeta = {
  name: 'ListRow',
  group: 'Actions',
  summary: 'A row in a list: an icon or a picture, a title over a short description. A destination with a chevron, such as a Help page; with its own controls at the end; or a row that only shows.',
  status: 'beta',
  states: [
    { name: 'External', description: '`external` swaps the chevron for an external-link mark, for a row that opens a page outside the app.' },
  ],
  variants: [
    { name: 'With description', description: 'A title and one line saying what is there.' },
    { name: 'With a picture', description: '`picture` puts a 2:3 poster in place of the icon; `null` keeps the place, with the icon in it, until there is one. `pictureShape="square"` for an album\'s cover.' },
    { name: 'Title only', description: 'Without `description` the row keeps its height.' },
    { name: 'With actions', description: '`actions` puts the row\'s own controls at its end, beside its button and in the chevron\'s place: a ⋮ `Menu`, one or two small buttons.' },
    { name: 'Not a button', description: '`as="div"`: a row that says something and opens nothing, with no chevron and no hover. Its `actions` are its only controls; `children` add a line of chips under the description.' },
  ],
  keyboard: [
    { keys: 'Enter / Space', action: 'Opens the destination.' },
    { keys: 'Tab', action: 'With `actions`: from the row\'s button to its controls.' },
  ],
  labels: [],
  aria: [
    'A `<button>` named by its title and described by its description. The icon and the chevron are hidden from screen readers.',
    'With `actions` the button and the controls are siblings in one row: a button holds no other button. Name each control for the row it acts on ("More about Harbour at dusk").',
    '`as="div"` has no role of its own: give it `role="listitem"` in a list.',
  ],
  related: ['Modal', 'ActionRow', 'Menu'],
};
