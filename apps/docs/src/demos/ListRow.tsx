import React, { useState } from 'react';
import { Button, Chip, IconBug, IconCheck, IconFileVideo, IconInfo, IconKeyboard, IconMusic, IconTrash, ListRow, Menu } from '@pastel-studio/react';
import { covers } from '@pastel-studio/catalog/fixtures';
import type { ComponentDemo } from './types';

const list = (node: React.ReactNode) => <div className="docs-demo-form">{node}</div>;
/** A list as wide as a page's column, where a row has room for its controls. */
const wide = (node: React.ReactNode) => <div className="docs-gallery-span docs-demo-form" style={{ maxWidth: 560 }}>{node}</div>;
const noop = () => {};
const more = (name: string) => (
  <Menu
    align="end"
    ariaLabel={`More about ${name}`}
    items={[
      { key: 'watched', label: 'Mark as watched', icon: <IconCheck size={16} />, onSelect: noop },
      { key: 'remove', label: 'Remove from the list', icon: <IconTrash size={16} />, onSelect: noop },
    ]}
  />
);

function Demo() {
  const [said, setSaid] = useState('A Help page: each row opens its page.');
  return (
    <div className="docs-demo-form">
      <ListRow icon={<IconKeyboard size={20} />} title="Keyboard shortcuts" description="Every key the app knows" onClick={() => setSaid('Opened Keyboard shortcuts')} />
      <ListRow icon={<IconInfo size={20} />} title="About" description="Version, license and credits" onClick={() => setSaid('Opened About')} />
      <ListRow icon={<IconBug size={20} />} title="Report a problem" description="Opens an issue on GitHub" external onClick={() => setSaid('Would open GitHub')} />
      <span className="docs-demo-status" role="status">{said}</span>
    </div>
  );
}

export const demo: ComponentDemo = {
  Demo,
  states: {
    External: list(<ListRow icon={<IconBug size={20} />} title="Report a problem" description="Opens an issue on GitHub" external />),
  },
  variants: {
    'With description': list(<ListRow icon={<IconKeyboard size={20} />} title="Keyboard shortcuts" description="Every key the app knows" />),
    'With a picture': list(<ListRow icon={<IconInfo size={20} />} picture={covers.midnight} title="Harbour at dusk (2001)" description="The ferry is late again." />),
    'Title only': list(<ListRow icon={<IconInfo size={20} />} title="About" />),
    'With actions': wide(
      <>
        <ListRow icon={<IconFileVideo size={20} />} picture={covers.midnight} title="Harbour at dusk" description="2001 · 48 min left" actions={more('Harbour at dusk')} />
        <ListRow icon={<IconFileVideo size={20} />} picture={null} title="The night ferry" description="1998 · Not watched" actions={more('The night ferry')} />
      </>
    ),
    'Not a button': wide(
      <div role="list" className="docs-demo-form">
        <ListRow
          as="div"
          role="listitem"
          icon={<IconFileVideo size={20} />}
          picture={covers.tidal}
          title="Harbour at dusk (2001)"
          description="harbour.at.dusk.2001.2160p.mkv"
          actions={
            <>
              <Button size="sm">Looks right</Button>
              <Button size="sm" variant="tonal">Find another</Button>
            </>
          }
        >
          <Chip tone="accent">The year differs</Chip>
          <Chip tone="accent">Two films share this name</Chip>
        </ListRow>
        <ListRow as="div" role="listitem" icon={<IconMusic size={20} />} picture={covers.orchard} pictureShape="square" title="Night ferry" description="An album · 11 songs" actions={<Button size="sm">Looks right</Button>} />
      </div>
    ),
  },
  dos: [
    'Use it for a short list of places to go, such as the rows of a Help page.',
    'Keep the description to one line that says what is there.',
    'Give a row its own controls with `actions`: a ⋮ menu, or one or two small buttons. Name each for the row it acts on.',
    'Use `as="div"` for a row that only shows something and is answered with its buttons, such as a match to confirm.',
  ],
  donts: [
    'Don\'t use it for settings that change in place: use a Switch or a Select in a FormLayout.',
    'Don\'t float a menu beside a row by hand: `actions` keeps it inside the row\'s surface.',
    'Don\'t put more than two buttons in `actions`: the rest goes in a menu.',
  ],
};
