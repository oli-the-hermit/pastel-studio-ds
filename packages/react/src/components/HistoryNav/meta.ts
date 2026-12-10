import type { ComponentMeta } from '../../meta';

export const meta: ComponentMeta = {
  name: 'HistoryNav',
  group: 'Actions',
  summary: 'Back and Forward for pages that open one over another: a chevron with the name of where it goes, and a chevron that returns to the page just left.',
  status: 'beta',
  states: [
    { name: 'Nothing ahead', description: 'Without `onForward`, Forward is shown but can\'t be pressed: it stays in its place, so Back never moves.' },
    { name: 'Something ahead', description: 'After a step back, Forward returns to the page that was left.' },
    { name: 'A long name', description: 'The name of where Back goes is cut with "…"; the tooltip says it whole.' },
  ],
  variants: [
    { name: 'Bare', description: 'Without `backLabel` Back is a chevron alone, for the start of a toolbar. Without `onBack` it can\'t be pressed.' },
    { name: 'Back only', description: '`forward={false}` for a page that only goes back.' },
    { name: 'Small', description: '`size="sm"`: smaller chevrons, for a slim strip at a page\'s top and a line that is short of room.' },
  ],
  keyboard: [
    { keys: 'Tab', action: 'Moves from Back to Forward.' },
    { keys: 'Enter', action: 'Goes back, or forth.' },
  ],
  labels: ['back', 'forward', 'backTo'],
  aria: [
    'Two buttons. Back with a name is named by it ("Home") and described by its tooltip ("Back to Home"); bare, it is named "Back". Forward is named "Forward".',
    '`backShortcut` and `forwardShortcut` are shown in the tooltips and set as `aria-keyshortcuts`; the page handles the keys itself.',
    'A button that has nowhere to go is `disabled`, not removed.',
  ],
  related: ['Breadcrumb', 'TextButton', 'IconButton', 'Toolbar'],
};
