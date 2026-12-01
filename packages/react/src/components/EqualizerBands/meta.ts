import type { ComponentMeta } from '../../meta';

export const meta: ComponentMeta = {
  name: 'EqualizerBands',
  group: 'Media',
  summary: 'An equalizer\'s bands as standing sliders, each with its gain and frequency, and the preamp in front of them.',
  status: 'beta',
  states: [
    { name: 'Default', description: 'Each band\'s fill goes up or down from 0; its gain in dB over it, its frequency under it.' },
    { name: 'With preamp', description: '`preamp` with `onPreampChange`: a column of its own, set apart by a hairline.' },
    { name: 'Disabled', description: '`disabled`: the equalizer is off. The bands keep their places, in the quiet colors.' },
  ],
  variants: [],
  keyboard: [
    { keys: 'Tab', action: 'Moves from band to band.' },
    { keys: '↑ ↓', action: 'One step (half a decibel) up or down; Page Up and Page Down jump further, Home and End to the ends.' },
  ],
  labels: ['equalizer', 'preamp', 'equalizerBand'],
  aria: [
    'A group named "Equalizer"; each band is a vertical `slider` named by its frequency, with its gain as the spoken value ("+3 dB").',
    'A double click sets a band back to 0; Home, End and the arrows do the same from the keyboard.',
  ],
  related: ['Slider', 'NowPlayingBar', 'MediaControls'],
};
