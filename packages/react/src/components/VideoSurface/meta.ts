import type { ComponentMeta } from '../../meta';

export const meta: ComponentMeta = {
  name: 'VideoSurface',
  group: 'Media',
  summary: 'The picture area of a video player: the letterbox, the video, captions, and the paused, buffering, ended and failed layers.',
  status: 'beta',
  states: [
    { name: 'Paused', description: 'The big play button in the middle.' },
    { name: 'Playing', description: 'Only the picture.' },
    { name: 'Buffering', description: '`waiting` while playing: a spinner that keeps turning.' },
    { name: 'Ended', description: '`ended` with `onReplay`: a "Play again" button.' },
    { name: 'Failed', description: '`error`: why the video can\'t be shown, with `errorActions` under it, in place of the other layers.' },
    { name: 'Captions', description: '`caption`: the line in a pill of the dock color, read out politely.' },
  ],
  variants: [
    { name: 'Fill', description: 'Without `aspectRatio`, or with `fill`, it fills its parent and the picture is fitted inside, never cropped. With both, a hairline marks where the picture ends.' },
  ],
  keyboard: [],
  labels: ['play', 'playAgain', 'buffering'],
  aria: [
    'The play and replay buttons are named; the spinner is a status named "Buffering".',
    'The reason a video failed is an alert, read out when it appears.',
    'Captions are a polite live region, so a screen reader can follow them without being interrupted.',
    'The surface is dark in both themes: the video sets the mood, not the app.',
  ],
  related: ['MediaControls', 'Spinner'],
};
