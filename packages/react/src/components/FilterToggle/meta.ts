import type { ComponentMeta } from '../../meta';

export const meta: ComponentMeta = {
  name: 'FilterToggle',
  group: 'Inputs',
  summary: 'A filter that is on or off, as a chip: "Saved". Sits beside FilterChips and FilterMenu.',
  status: 'beta',
  states: [
    { name: 'Off', description: 'The chip says what it would keep (`label`) and filters nothing.' },
    { name: 'On', description: 'The chip takes the accent container: only what it names is shown.' },
    { name: 'With a count', description: '`count` shows as a quieter number after the label: how many it would leave.' },
    { name: 'With an icon', description: 'A small `icon` before the label.' },
    { name: 'Disabled', description: 'It would leave nothing: quieter, and it keeps its place, so the other chips do not move.' },
  ],
  variants: [
    { name: 'md', description: 'The default, the height of FilterChips.' },
    { name: 'lg', description: '`size="lg"`: beside FilterChips of that size.' },
  ],
  keyboard: [{ keys: 'Enter / Space', action: 'Turns the filter on or off.' }],
  labels: [],
  aria: ['A button with `aria-pressed`, named by `label` (and its count).'],
  related: ['FilterChips', 'FilterMenu', 'Switch'],
};
