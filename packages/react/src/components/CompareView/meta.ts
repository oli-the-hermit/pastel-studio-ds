import type { ComponentMeta } from '../../meta';

export const meta: ComponentMeta = {
  name: 'CompareView',
  group: 'Media',
  summary: 'Two files of a group of duplicates side by side, zooming and panning together, with their facts, what differs between them, and Keep, Remove and Open for each.',
  status: 'beta',
  states: [
    { name: 'Side by side', description: 'Two equal stages; the wheel, a drag, a double-click or the zoom box zoom and pan both pictures together.' },
    { name: 'Swipe', description: 'The swipe button lays the right picture over the left one, shown right of a divider that is dragged or moved with the arrow keys.' },
    { name: 'Group of more than two', description: 'A strip of the group\'s members over the stages; a member picked there goes to the active side, and the two sides swap when it is the other side\'s.' },
    { name: 'Marked', description: 'A kept side carries a success ring and a removed one a danger ring; the members in the strip show their mark.' },
    { name: 'Protected', description: '`protected` shows a lock beside the name and disables Remove.' },
  ],
  variants: [],
  keyboard: [
    { keys: '← / →', action: 'Make the left or the right side active (the side K and R act on, and that a member from the strip goes to)' },
    { keys: 'K', action: 'Keep the active side\'s file (again: undecided)' },
    { keys: 'R / Delete', action: 'Remove the active side\'s file (again: undecided); nothing on a protected file' },
    { keys: 'Ctrl + / Ctrl − / Ctrl 0', action: 'Zoom in, zoom out, back to fitted (also without Ctrl)' },
    { keys: '← / → on the divider', action: 'Move the swipe divider; Home and End put it at the edges' },
    { keys: 'Escape', action: 'Calls `onClose`' },
  ],
  labels: [
    'compare', 'compareGroupOf', 'previousGroup', 'nextGroup', 'compareSwipe', 'compareDivider', 'compareMembers', 'compareLeft', 'compareRight',
    'compareKeep', 'compareRemove', 'compareProtected', 'compareResolution', 'compareFileSize', 'compareFormat', 'compareModified', 'compareFolder',
    'compareHigher', 'compareLarger', 'compareDifferent', 'open', 'close', 'zoomIn', 'zoomOut', 'zoomFit',
  ],
  aria: [
    'A region named "Compare" that takes focus when it appears (`autoFocus`); its keys work while focus is inside it, and never for a menu or dialog opened from it.',
    'Each side\'s facts are a section named by the side and the file; a value that differs reads "(Different)", and the better resolution or size reads its marker\'s name.',
    'Keep and Remove are toggle buttons (`aria-pressed`); the strip\'s members are toggle buttons pressed while they are compared.',
    'The swipe divider is a slider from 0 to 100.',
    'Each picture\'s `alt` is its file\'s name.',
  ],
  related: ['MediaViewer', 'MediaGrid', 'SelectionBar'],
};
