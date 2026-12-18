import type { ComponentMeta } from '../../meta';

export const meta: ComponentMeta = {
  name: 'HeroBanner',
  group: 'Media',
  summary: 'A large banner at the top of a home page, or of the page of a category, that suggests one title at a time, with its facts, a summary and its buttons over a picture.',
  status: 'beta',
  states: [
    { name: 'With a picture', description: '`image` covers the banner and fades out behind the text, which stays on the banner\'s own surface; the dots and arrows take the media dock\'s colors.' },
    { name: 'Without a picture', description: 'No `image`, or one that fails: the text on the plain surface.' },
    { name: 'One item', description: 'A single item shows no dots and no arrows, and the arrow keys do nothing.' },
    { name: 'Long text', description: 'A long title wraps; the summary is cut off after three lines.' },
    { name: 'Auto advance', description: '`autoAdvance={8000}` moves on every 8 seconds. It waits while the pointer is over the banner or the focus is in it, and never runs with reduced motion.' },
  ],
  variants: [
    { name: 'Title only', description: 'Only `title` is required: the overline, the facts, the summary and the actions are each optional.' },
    { name: 'Narrow', description: 'In a narrow place the title shrinks, the text keeps clear of the dots and arrows, and the picture stays faint behind it.' },
  ],
  keyboard: [
    { keys: 'Tab', action: 'Moves through the item\'s buttons, then Previous and Next.' },
    { keys: '← →', action: 'With the focus in the banner, shows the previous or next item; after the last comes the first.' },
    { keys: '↑ ↓', action: 'Left alone. On a page with `useSpatialFocus` the banner is one stop: they come to its first button and go on from any of them.' },
  ],
  labels: ['previous', 'next', 'carousel', 'slideOf'],
  aria: [
    'A named region (`ariaLabel`) with `aria-roledescription="carousel"`; the item in view is a `group` named by its place, "1 of 6", and its title is a heading (`h2`, or the `headingLevel` given).',
    'The item is in a polite live region, so one shown by hand is read out; while the banner advances by itself the region is off.',
    'The picture is decorative, and so are the dots for a screen reader and the keyboard: they are the pointer\'s way to one item, with no tab stop of their own. Previous and Next say what they change with `aria-controls`.',
    'When the item changes, its buttons leave with it: the focus then moves to the button at the same place in the new item (Play stays under the hand), or to the banner itself when that item has none, so the arrow keys keep working.',
    'Auto advance waits for the pointer and the focus but has no pause button: leave it off, or keep it slow, where the text has to be read.',
    'At most six items are shown: pass the six that matter.',
  ],
  related: ['MediaRow', 'TitleTile', 'TitleHeader', 'Button'],
};
