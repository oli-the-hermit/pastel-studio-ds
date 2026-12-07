import type { ComponentMeta } from '../../meta';

export const meta: ComponentMeta = {
  name: 'OnScreenKeyboard',
  group: 'Inputs',
  summary: 'A keyboard on the screen, for a field where there are no keys to type with: a TV worked with a remote or a gamepad.',
  status: 'beta',
  states: [
    { name: 'Empty', description: 'Nothing typed yet: the line over the keys says what the field is for (`placeholder`).' },
    { name: 'Typing', description: 'The line over the keys shows what is typed, with a caret at its end.' },
    { name: 'Shift', description: 'Shift is on for the next key only: the letters show as capitals, the digits and marks as their other signs.' },
  ],
  variants: [
    { name: 'Text', description: 'The default: letters, digits and a few marks in ten columns, with Shift, Space, Backspace and Done under them.' },
    { name: 'Masked', description: '`masked`: a dot for each character, for a password or a PIN.' },
    { name: 'Inline', description: '`inline`: a part of the page instead of lying over the window, as on a search page. One stop for the arrows of the page, and an arrow past its edge goes on.' },
  ],
  keyboard: [
    { keys: '← ↑ → ↓', action: 'Moves from key to key. Down to Space and up again comes back to the same column.' },
    { keys: 'Enter / Space', action: 'Presses the key the focus is on (Enter; a real keyboard\'s Space types a space).' },
    { keys: 'Escape', action: 'Puts the keyboard away, as Done does.' },
    { keys: 'Backspace', action: 'Takes the last character away.' },
    { keys: 'Any letter, digit or mark', action: 'A real keyboard still types into the text.' },
    { keys: 'Tab', action: 'Stays on the keyboard until it is put away.' },
  ],
  labels: ['keyboard', 'keySpace', 'keyBackspace', 'keyShift', 'keyDone'],
  aria: [
    'A `dialog` named "Keyboard" (`inline`, a `group`); the keys are buttons, one tab stop among them.',
    'The line over the keys is a live region, so what is typed is read out.',
    'Shift is a toggle with `aria-pressed`; Shift and Backspace are named in words, not by their signs.',
    'Over the window it reports itself as a blocking overlay while it shows, so an app\'s own shortcuts wait.',
  ],
  related: ['Combobox', 'SearchField', 'Field'],
};
