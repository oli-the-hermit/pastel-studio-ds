import React, { useState } from 'react';
import { FilterChips, HistoryNav, Toolbar, ToolbarSpacer } from '@pastel-studio/react';
import type { ComponentDemo } from './types';

const noop = () => {};
const pages = ['Home', 'The harbour films', 'Harbour at dusk', 'Mara Lindqvist'];

/** A small history: Back steps down the pages, Forward returns to the one just left. */
function Demo() {
  const [at, setAt] = useState(2);
  const [top, setTop] = useState(2);
  return (
    <div className="docs-gallery-span docs-demo-stack">
      <HistoryNav
        backLabel={at > 0 ? pages[at - 1] : undefined}
        onBack={at > 0 ? () => setAt(at - 1) : undefined}
        onForward={at < top ? () => setAt(at + 1) : undefined}
        backShortcut="Alt+←"
        forwardShortcut="Alt+→"
      />
      <span className="docs-demo-status" role="status">
        You are on “{pages[at]}”.{' '}
        {at < pages.length - 1 && at === top && (
          <button
            type="button"
            className="ps-text-button ps-text-button--accent"
            onClick={() => {
              setAt(at + 1);
              setTop(at + 1);
            }}
          >
            Open “{pages[at + 1]}”
          </button>
        )}
      </span>
    </div>
  );
}

export const demo: ComponentDemo = {
  Demo,
  states: {
    'Nothing ahead': <HistoryNav backLabel="Home" onBack={noop} />,
    'Something ahead': <HistoryNav backLabel="Home" onBack={noop} onForward={noop} />,
    'A long name': <HistoryNav backLabel="Four winters with a sound recordist on the night ferry" onBack={noop} />,
  },
  variants: {
    Bare: (
      <div className="docs-gallery-span">
        <Toolbar label="Streaming">
          <HistoryNav onForward={noop} backShortcut="Alt+←" forwardShortcut="Alt+→" />
          <FilterChips ariaLabel="Section" options={[{ value: 'home', label: 'Home' }, { value: 'movies', label: 'Movies' }, { value: 'series', label: 'Series' }]} value="movies" onChange={noop} />
          <ToolbarSpacer />
        </Toolbar>
      </div>
    ),
    'Back only': <HistoryNav backLabel="All albums" onBack={noop} forward={false} />,
    Small: <HistoryNav size="sm" backLabel="Home" onBack={noop} onForward={noop} />,
  },
  dos: [
    'Put it at the top left of every page that opens over another, always in the same place.',
    'Name Back by where it goes: the page under this one ("Home", "Alien"), not just "Back".',
    'Keep Forward in its place when nothing is ahead: it is disabled, so Back never moves.',
  ],
  donts: [
    "Don't use it to say where a page belongs: that is a Breadcrumb.",
    "Don't handle Alt+← and Alt+→ in it: the page owns the history and its keys; pass the shortcuts for the tooltips.",
  ],
};
