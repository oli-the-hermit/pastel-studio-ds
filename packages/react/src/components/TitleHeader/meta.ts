import type { ComponentMeta } from '../../meta';

export const meta: ComponentMeta = {
  name: 'TitleHeader',
  group: 'Media',
  summary: 'The head of a film or series page: a poster beside the kind, the title, its facts and rating, the overview and the buttons, over a wide picture that fades into the page.',
  status: 'beta',
  states: [
    { name: 'With a backdrop', description: '`backdrop` covers the header behind everything. It shows to the right of the text (without a poster, in a band above it too), is only a trace under the text, rises softly beside it and fades toward the lower edge, so the text stays readable in both themes and no edge shows. `backdropFocus` is what stays in view (a face); without it, the upper part. The header and everything in it grow with its width.' },
    { name: 'Without a backdrop', description: 'No `backdrop`, or one that fails to load: the same poster and text with nothing behind, and no empty band above them.' },
    { name: 'No poster', description: 'Without `poster`, or when it fails to load, `icon` sits in its place on a quiet surface. With neither, the text starts at the left edge.' },
    { name: 'With a rating', description: '`rating` is a chip beside the facts: the source, then the score in the primary text color.' },
    { name: 'With a logo', description: '`logo` shows the title as it is drawn in place of its name in type; the heading is still named by `title`. One that fails to load gives way to the name. With `logoInverted` its light and dark are turned over, its colours kept: a logo picked by the person whose tone does not read on this theme.' },
    { name: 'With stars', description: '`rating.stars` (0 to 5) puts the score on a line of its own: five ochre stars filled that far, the score, then its source.' },
    { name: 'With tools', description: '`tools` sit in a dock at the top right corner, over the picture: what can be done about the title itself.' },
    { name: 'With a second column', description: '`aside` is a column at the far end, a fifth of the width, standing on the same line as the text\'s end; under the text when there is no room beside it.' },
    { name: 'With badges', description: '`badges` follow the facts, each in an outline: the age rating, the picture, the sound.' },
    { name: 'Long text', description: 'A long title wraps. The overview is shown whole, on lines no longer than the text\'s measure. `summaryColumns` sets a long one (someone\'s life) in two columns where the header is at least 1400px wide; under that it stays one column.' },
  ],
  variants: [
    { name: 'Title only', description: 'Only `title` is required: the overline, the facts, the rating, the overview, the pictures, the actions and the last line are each optional.' },
    { name: 'Narrow', description: 'Under 640px wide the poster is smaller and sits above the text, and the backdrop is the band above them.' },
    { name: 'Round picture', description: '`posterShape="round"`: someone\'s face in a circle, smaller than a poster, for an artist\'s or an actor\'s page. It stays at the top however long the text beside it is.' },
    { name: 'With its path', description: '`path` is a line right under the title, before the facts: where it belongs, as a `Breadcrumb` (its section, its category, its saga).' },
  ],
  keyboard: [
    { keys: 'Tab', action: 'Moves through the buttons in `actions`, then anything in the last line and in the second column, then the tools.' },
  ],
  labels: [],
  aria: [
    'A `header`; the title is a heading (`h2`, or the `headingLevel` given: use 1 when it is the page\'s title).',
    'The backdrop and the poster are decorative (`alt=""`): the title says what they show.',
    'The rating reads as its text, "IMDb 7.8". With `rating.label` the chip is an image named by it instead: "IMDb rating 7.8 out of 10".',
    'The stars are decorative: the score beside them says the same. The dock of tools is a group, named by `toolsLabel`.',
    'It has no words of its own: the overline, the facts and the buttons arrive translated.',
  ],
  related: ['MediaBadge', 'PersonCard', 'HeroBanner', 'EpisodeCard', 'MediaRow', 'TitleTile', 'AlbumHeader'],
};
