import type { ComponentMeta } from '../../meta';

export const meta: ComponentMeta = {
  name: 'PicturePicker',
  group: 'Media',
  summary: 'Pictures to choose one from (a title\'s poster, backdrop or logo, an album\'s cover): a radio group in a grid that fills its width.',
  status: 'beta',
  states: [
    { name: 'Chosen', description: 'The chosen picture has an accent ring and a check at its top right.' },
    { name: 'Nothing chosen', description: '`value` is null or names none of them: no picture is checked, and the first is the tab stop.' },
    { name: 'Loading', description: 'An option with no `image` yet pulses in its shape, and is `aria-busy`.' },
    { name: 'No picture', description: '`image: null`: there is none to show, so a picture mark stands in.' },
    { name: 'With badge and caption', description: '`badge` is a word over the picture\'s corner ("Now"); `caption` a line under it (where it is from).' },
  ],
  variants: [
    { name: 'poster', description: 'The default: 2:3, for posters.' },
    { name: 'wide', description: '16:9, for backdrops and an episode\'s picture.' },
    { name: 'logo', description: '16:9 with the picture shown whole; `on` puts it on the light or the dark surface it reads on, in both themes.' },
    { name: 'square', description: '1:1, for an album\'s cover.' },
    { name: 'With action', description: '`action` adds a tile after the pictures that is a button, not a choice: "Choose an image…".' },
  ],
  keyboard: [
    { keys: 'Tab', action: 'Enters the grid at the chosen picture (or the first), then goes to the action, then leaves.' },
    { keys: '← → ↑ ↓', action: 'Moves to the next picture, or the one above or below, and chooses it.' },
    { keys: 'Home / End', action: 'Jumps to the first or the last picture.' },
    { keys: 'Enter / Space', action: 'On the action: does it.' },
  ],
  labels: [],
  aria: [
    'A `radiogroup` named by `ariaLabel`; each picture is a `radio` with `aria-checked` and its `label`, also its tooltip. The pictures themselves are decorative.',
    'Give each option a `label` that tells it from the others: where it is from, its language, its size.',
    'The action is a button after the group, outside it: an arrow key never reaches it, so moving through the pictures can\'t open a file dialog.',
  ],
  related: ['ColorSwatchGrid', 'TitleTile', 'Modal'],
};
