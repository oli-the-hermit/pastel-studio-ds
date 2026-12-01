import type { ComponentMeta } from '../../meta';

export const meta: ComponentMeta = {
  name: 'UpNextCard',
  group: 'Media',
  summary: 'What plays next, over the end of a video: its picture and name, the seconds left until it plays, and buttons to play it now or not at all.',
  status: 'beta',
  states: [
    { name: 'Counting down', description: '`seconds`: the words say how many are left and the bar along the top fills. The caller counts.' },
    { name: 'Asking', description: '`question` takes the place of the countdown: nothing plays until someone answers.' },
    { name: 'Waiting', description: 'Without `seconds`, only the buttons: nothing plays by itself.' },
  ],
  variants: [
    { name: 'No picture', description: 'Without `image`, or when it fails to load, `icon` on a quiet surface.' },
  ],
  keyboard: [
    { keys: 'Tab', action: 'Moves between the two buttons.' },
    { keys: 'Enter / Space', action: 'Presses the one with focus.' },
  ],
  labels: ['upNext', 'playNow', 'playsIn', 'cancel'],
  aria: [
    'A region named by what plays next. What it is, is read once when the card appears; the countdown is not read every second.',
    'It never takes focus by itself: someone in the middle of something else is not moved.',
  ],
  related: ['VideoPlayer', 'EpisodeCard', 'PlayQueue'],
};
