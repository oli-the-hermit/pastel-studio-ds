import type { ComponentMeta } from '../../meta';

export const meta: ComponentMeta = {
  name: 'MediaRow',
  group: 'Media',
  summary: 'A heading over one row of tiles that scrolls sideways: "Continue watching", "Recently added", with See all and arrows to move a page at a time.',
  status: 'beta',
  states: [
    { name: 'Scrolls', description: 'More items than fit: Previous and Next show beside the heading and scroll about one page; the row comes to rest on an item and shows no scrollbar.' },
    { name: 'Cut off', description: 'An item the end of the row cuts off fades out toward that end; items wholly in view never do.' },
    { name: 'At an end', description: 'Previous is disabled at the start and Next at the end.' },
    { name: 'Everything fits', description: 'When every item is in view, the arrows are not shown.' },
    { name: 'With See all', description: '`onSeeAll` adds "See all" at the heading\'s end, for the page with everything.' },
  ],
  variants: [
    { name: 'Covers', description: 'Square TitleTiles: albums and playlists.' },
    { name: 'Wide tiles', description: '`shape="wide"` TitleTiles: episodes and videos, with their progress.' },
    { name: 'See all as an arrow', description: '`seeAllAs="icon"`: an arrow in place of the words, for a phone. A screen reader still says "See all".' },
  ],
  keyboard: [
    { keys: 'Tab', action: 'Moves to See all, to the arrows, then into the row at one item, and out again.' },
    { keys: '← →', action: 'Moves to the previous or next item and scrolls it into view.' },
    { keys: 'Home', action: 'Moves to the first item.' },
    { keys: 'End', action: 'Moves to the last item.' },
    { keys: 'Enter', action: 'Opens the focused item.' },
    { keys: '↑ ↓', action: 'Left alone. On a page with `useSpatialFocus` they go to what is above or below, and the row is one stop that they come to at the item it was left on; See all and the arrows are out of their way (Tab reaches them).' },
  ],
  labels: ['seeAll', 'previous', 'next'],
  aria: [
    'A `region` named by its heading (`h2`, or the `headingLevel` given); the items are a `list`, each child in a list item.',
    'One tab stop for the whole row: the row sets `tabIndex` on each child, so a child must be one focusable element that passes it on, like a TitleTile. A child that wraps its button (a TitleTile with an `action` or a `menu`) works too: the element the `tabIndex` reaches is the item.',
    'See all and the arrows are described by the heading, so "See all" is read with the row it belongs to; the arrows say which list they move with `aria-controls`.',
    'An arrow pressed at the last page hands the focus to the other one before it is disabled.',
    'The row scrolls smoothly, and at once with reduced motion.',
    'For a gamepad (`performIntent`): the row is a `data-ps-intent-scope` and See all is marked `options`, so a button of the pad presses it from any item of the row.',
  ],
  related: ['TitleTile', 'EpisodeCard', 'HeroBanner', 'TextButton', 'IconButton'],
};
