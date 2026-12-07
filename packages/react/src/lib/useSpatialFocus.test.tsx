import React from 'react';
import { createPortal } from 'react-dom';
import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { HeroBanner } from '../components/HeroBanner';
import { MediaRow } from '../components/MediaRow';
import { SegmentedControl } from '../components/SegmentedControl';
import { TitleGrid, TitleTile } from '../components/TitleTile';
import { moveSpatialFocus, nextSpatialStop, SPATIAL_ENTER_EVENT, spatialStateOf, useSpatialFocus } from './useSpatialFocus';

/** jsdom lays nothing out: says where an element is. One that is given no place is not drawn, so it is no stop. */
const place = (el: Element, left: number, top: number, width: number, height: number) => {
  el.getBoundingClientRect = () => ({ left, top, width, height, right: left + width, bottom: top + height, x: left, y: top, toJSON: () => ({}) });
  return el;
};
const button = (name: string) => screen.getByRole('button', { name });
const radio = (name: string) => screen.getByRole('radio', { name });
const tiles = (prefix: string, count: number, quick = false) =>
  Array.from({ length: count }, (_, i) => {
    const name = `${prefix} ${i + 1}`;
    return <TitleTile key={name} title={name} action={quick ? <button type="button">{`Play ${name}`}</button> : undefined} />;
  });
/** Presses a key on the focused element; false when something used it. */
const press = (key: string, more: KeyboardEventInit = {}) => fireEvent.keyDown(document.activeElement!, { key, ...more });
const focused = () => document.activeElement;

interface PageProps {
  disabled?: boolean;
  onSection?: (to: string) => void;
  children?: React.ReactNode;
}

/**
 * A page as a streaming app has them, top to bottom: its sections, a line with the search and two
 * buttons, a banner, two rows and a grid.
 */
function Page({ disabled, onSection = () => {}, children }: PageProps) {
  const keys = useSpatialFocus({ disabled });
  return (
    <div data-testid="page" {...keys}>
      <SegmentedControl options={[{ value: 'home', label: 'Home' }, { value: 'films', label: 'Films' }]} value="home" onChange={onSection} ariaLabel="Sections" />
      <input aria-label="Search" />
      <button type="button">Select</button>
      <button type="button">Add</button>
      <button type="button" disabled>Sort</button>
      <HeroBanner
        ariaLabel="Featured"
        items={[
          { id: 'a', title: 'Heat', actions: <><button type="button">Play Heat</button><button type="button">More about Heat</button></> },
          { id: 'b', title: 'Ran', actions: <button type="button">Play Ran</button> },
        ]}
      />
      <MediaRow title="New films" onSeeAll={() => {}}>{tiles('Film', 6, true)}</MediaRow>
      <MediaRow title="New series">{tiles('Series', 3)}</MediaRow>
      <TitleGrid aria-label="Everything">{tiles('Title', 6)}</TitleGrid>
      {children}
    </div>
  );
}

/** Places what the page draws: a line of 32px controls, a banner, two rows of tiles and a grid of three columns. */
function layOut() {
  place(screen.getByRole('radiogroup', { name: 'Sections' }), 0, 0, 140, 32);
  place(radio('Home'), 0, 0, 70, 32);
  place(radio('Films'), 70, 0, 70, 32);
  place(screen.getByRole('textbox', { name: 'Search' }), 0, 48, 600, 32);
  place(button('Select'), 620, 48, 32, 32);
  place(button('Add'), 668, 48, 32, 32);
  place(button('Sort'), 716, 48, 32, 32);
  place(screen.getByRole('region', { name: 'Featured' }), 0, 100, 1000, 300);
  place(button('Play Heat'), 40, 340, 100, 40);
  place(button('More about Heat'), 150, 340, 120, 40);
  place(button('Previous'), 900, 360, 32, 32);
  place(button('Next'), 940, 360, 32, 32);
  const [films, series, grid] = screen.getAllByRole('list');
  place(button('See all'), 500, 420, 60, 32);
  place(films, 0, 460, 1000, 300);
  Array.from({ length: 6 }, (_, i) => {
    place(button(`Film ${i + 1}`), 12 + i * 176, 472, 160, 276);
    place(button(`Play Film ${i + 1}`), 72 + i * 176, 560, 40, 40);
  });
  place(series, 0, 820, 1000, 300);
  Array.from({ length: 3 }, (_, i) => place(button(`Series ${i + 1}`), 12 + i * 176, 832, 160, 276));
  place(grid, 0, 1180, 1000, 900);
  Array.from({ length: 6 }, (_, i) => {
    const tile = button(`Title ${i + 1}`);
    place(tile, (i % 3) * 176, 1180 + Math.floor(i / 3) * 284, 160, 276);
    place(tile.parentElement!, (i % 3) * 176, 1180 + Math.floor(i / 3) * 284, 160, 276);
  });
}

const page = (props: PageProps = {}) => {
  const view = render(<Page {...props} />);
  layOut();
  return view;
};

describe('useSpatialFocus', () => {
  const scrolled = vi.fn();
  beforeEach(() => {
    Element.prototype.scrollIntoView = scrolled;
  });
  afterEach(() => {
    scrolled.mockClear();
    delete (Element.prototype as { scrollIntoView?: unknown }).scrollIntoView;
  });

  it('moves down the page, one stop for each banner, row and grid', () => {
    page();
    button('Select').focus();
    expect(press('ArrowDown')).toBe(false);
    // Into the banner at its first button, not at the arrows that are nearer.
    expect(focused()).toBe(button('Play Heat'));
    expect(press('ArrowDown')).toBe(false);
    // Past See all, which is out of the arrows' way.
    expect(focused()).toBe(button('Film 1'));
    expect(press('ArrowDown')).toBe(false);
    expect(focused()).toBe(button('Series 1'));
    expect(press('ArrowDown')).toBe(false);
    expect(focused()).toBe(button('Title 1'));
    // Inside the grid the keys are the grid's.
    expect(press('ArrowDown')).toBe(false);
    expect(focused()).toBe(button('Title 4'));
    // Nothing is under the grid: the key is left alone, so the page can still scroll.
    expect(press('ArrowDown')).toBe(true);
    expect(focused()).toBe(button('Title 4'));
  });

  it('comes back to the tile a row or a grid was left on', () => {
    page();
    button('Film 1').focus();
    press('ArrowRight');
    press('ArrowRight');
    expect(focused()).toBe(button('Film 3'));
    press('ArrowDown');
    expect(focused()).toBe(button('Series 1'));
    press('ArrowUp');
    expect(focused()).toBe(button('Film 3'));
    press('ArrowUp');
    expect(focused()).toBe(button('Play Heat'));
    // From any of the banner's buttons the way on is from the banner's edge.
    button('Next').focus();
    press('ArrowDown');
    expect(focused()).toBe(button('Film 3'));
  });

  it('goes up to the nearest line, and on it to what is most above', () => {
    page();
    button('Play Heat').focus();
    expect(press('ArrowUp')).toBe(false);
    // The search field is right above (the arrows stop on it and go on); not Sort, which is switched off.
    expect(focused()).toBe(screen.getByRole('textbox', { name: 'Search' }));
    expect(press('ArrowUp')).toBe(false);
    expect(focused()).toBe(radio('Home'));
    // Nothing is above: the key is still the page's, so nothing is chosen.
    expect(press('ArrowUp')).toBe(false);
    expect(focused()).toBe(radio('Home'));
  });

  it('moves sideways only along one line', () => {
    page();
    button('Select').focus();
    expect(press('ArrowRight')).toBe(false);
    expect(focused()).toBe(button('Add'));
    expect(press('ArrowRight')).toBe(true);
    expect(focused()).toBe(button('Add'));
    expect(press('ArrowLeft')).toBe(false);
    expect(focused()).toBe(button('Select'));
    // The field before it is a stop; with nothing before the field the key is still the page's, not the caret's.
    expect(press('ArrowLeft')).toBe(false);
    expect(focused()).toBe(screen.getByRole('textbox', { name: 'Search' }));
    expect(press('ArrowLeft')).toBe(false);
    expect(focused()).toBe(screen.getByRole('textbox', { name: 'Search' }));
  });

  it('stops on a field and goes on; Enter goes into it and Esc comes out', () => {
    page();
    const search = screen.getByRole('textbox', { name: 'Search' });
    radio('Home').focus();
    expect(press('ArrowDown')).toBe(false);
    expect(focused()).toBe(search);
    expect(spatialStateOf(search)).toBe('passing');
    expect(press('ArrowDown')).toBe(false);
    expect(focused()).toBe(button('Play Heat'));
    // The mark goes with the focus.
    expect(spatialStateOf(search)).toBeNull();

    expect(press('ArrowUp')).toBe(false);
    expect(press('Enter')).toBe(false);
    expect(spatialStateOf(search)).toBe('entered');
    // Gone into: the arrows are the caret's.
    for (const key of ['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight']) expect(press(key)).toBe(true);
    expect(focused()).toBe(search);
    // Esc comes out, and is not the page's key for "back".
    const onWindow = vi.fn();
    window.addEventListener('keydown', onWindow);
    expect(press('Escape')).toBe(false);
    window.removeEventListener('keydown', onWindow);
    expect(onWindow).not.toHaveBeenCalled();
    expect(spatialStateOf(search)).toBe('passing');
    expect(press('ArrowDown')).toBe(false);
    expect(focused()).toBe(button('Play Heat'));
  });

  it('goes into a field when something is typed, and passes a slider until Enter', () => {
    const onSlider = vi.fn();
    const onChoices = vi.fn();
    render(
      <Page>
        <div role="slider" tabIndex={0} aria-label="Volume" aria-valuenow={5} onKeyDown={(e) => onSlider(e.key)} />
        <button type="button" role="combobox" aria-label="Sort by" aria-expanded="false" aria-controls="none" onKeyDown={(e) => onChoices(e.key)}>Name</button>
      </Page>
    );
    layOut();
    const search = screen.getByRole('textbox', { name: 'Search' });
    const slider = screen.getByRole('slider', { name: 'Volume' });
    const choices = screen.getByRole('combobox', { name: 'Sort by' });
    place(slider, 0, 2100, 300, 24);
    place(choices, 0, 2140, 120, 32);

    radio('Home').focus();
    press('ArrowDown');
    expect(press('a')).toBe(true);
    expect(spatialStateOf(search)).toBe('entered');

    button('Title 4').focus();
    expect(press('ArrowDown')).toBe(false);
    expect(focused()).toBe(slider);
    // Passed: its value does not change on the way.
    expect(press('ArrowDown')).toBe(false);
    expect(onSlider).not.toHaveBeenCalled();
    expect(focused()).toBe(choices);
    // A list of choices is opened by Enter, not gone into: the key is its own.
    expect(press('Enter')).toBe(true);
    expect(onChoices).toHaveBeenCalledWith('Enter');
    expect(spatialStateOf(choices)).toBe('passing');
    expect(press('ArrowUp')).toBe(false);
    expect(focused()).toBe(slider);
    expect(press('Enter')).toBe(false);
    expect(press('ArrowRight')).toBe(true);
    expect(onSlider).toHaveBeenCalledWith('ArrowRight');
    expect(focused()).toBe(slider);
  });

  it('leaves a field its arrows, and a row its ends', () => {
    page();
    const search = screen.getByRole('textbox', { name: 'Search' });
    search.focus();
    for (const key of ['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight']) expect(press(key)).toBe(true);
    expect(focused()).toBe(search);
    button('Film 1').focus();
    // The row uses ← at its first item, so the page does not look further.
    expect(press('ArrowLeft')).toBe(false);
    expect(focused()).toBe(button('Film 1'));
  });

  it('takes ↑ and ↓ from a line of radio buttons, which keeps ← and →', () => {
    const onSection = vi.fn();
    page({ onSection });
    radio('Home').focus();
    expect(press('ArrowDown')).toBe(false);
    expect(focused()).toBe(screen.getByRole('textbox', { name: 'Search' }));
    expect(onSection).not.toHaveBeenCalled();
    radio('Home').focus();
    expect(press('ArrowRight')).toBe(false);
    expect(onSection).toHaveBeenCalledWith('films');
    // With nothing above it still chooses nothing: ↑ and ↓ are the page's.
    onSection.mockClear();
    radio('Films').focus();
    expect(press('ArrowUp')).toBe(false);
    expect(onSection).not.toHaveBeenCalled();
    expect(focused()).toBe(radio('Films'));
  });

  it('moves on from a radio group on several lines as from one, and leaves radio buttons that are no group their arrows', () => {
    const onSection = vi.fn();
    const onSwatch = vi.fn();
    render(
      <Page onSection={onSection}>
        <div role="radiogroup" aria-label="Swatches">
          <button type="button" role="radio" aria-checked="true" onKeyDown={(e) => { e.preventDefault(); onSwatch(e.key); }}>Red</button>
        </div>
      </Page>
    );
    layOut();
    // The sections wrap: Films is under Home.
    place(screen.getByRole('radiogroup', { name: 'Sections' }), 0, 0, 70, 64);
    place(radio('Films'), 0, 32, 70, 32);
    radio('Home').focus();
    expect(press('ArrowDown')).toBe(false);
    expect(onSection).not.toHaveBeenCalled();
    expect(focused()).toBe(screen.getByRole('textbox', { name: 'Search' }));
    place(radio('Red'), 620, 0, 32, 32);
    radio('Red').focus();
    expect(press('ArrowDown')).toBe(false);
    expect(onSwatch).toHaveBeenCalledWith('ArrowDown');
    expect(focused()).toBe(radio('Red'));
  });

  it('moves on from a button over a tile as from its tile', () => {
    page();
    button('Play Film 2').focus();
    expect(press('ArrowDown')).toBe(false);
    expect(focused()).toBe(button('Series 1'));
  });

  it('brings a row into view with its group, then the tile', () => {
    page();
    button('Play Heat').focus();
    press('ArrowDown');
    const [films] = screen.getAllByRole('list');
    expect(scrolled.mock.instances).toEqual([films, button('Film 1')]);
    expect(scrolled).toHaveBeenLastCalledWith({ block: 'nearest', inline: 'nearest' });
    // A grid taller than the window is not pulled into view whole.
    scrolled.mockClear();
    button('Series 1').focus();
    press('ArrowDown');
    expect(scrolled.mock.instances).toEqual([button('Title 1')]);
  });

  it('leaves modified keys, other keys and keys something already used', () => {
    page();
    button('Select').focus();
    for (const more of [{ altKey: true }, { ctrlKey: true }, { metaKey: true }, { shiftKey: true }]) expect(press('ArrowDown', more)).toBe(true);
    expect(press('Enter')).toBe(true);
    expect(focused()).toBe(button('Select'));
    button('Select').addEventListener('keydown', (e) => e.preventDefault(), { once: true });
    expect(press('ArrowDown')).toBe(false);
    expect(focused()).toBe(button('Select'));
  });

  it('does nothing while disabled', () => {
    page({ disabled: true });
    button('Select').focus();
    expect(press('ArrowDown')).toBe(true);
    expect(focused()).toBe(button('Select'));
    radio('Home').focus();
    press('ArrowDown');
    expect(focused()).toBe(radio('Films'));
  });

  it('leaves the keys of a menu or a dialog alone, drawn in the page or outside it', () => {
    render(
      <Page>
        <div role="menu">
          <button type="button">In a menu</button>
        </div>
        {createPortal(<button type="button">Outside</button>, document.body)}
      </Page>
    );
    layOut();
    place(button('In a menu'), 620, 0, 80, 32);
    place(button('Outside'), 620, 0, 80, 32);
    for (const name of ['In a menu', 'Outside']) {
      button(name).focus();
      expect(press('ArrowDown')).toBe(true);
      expect(focused()).toBe(button(name));
    }
  });

  it('skips what is hidden, inert or not drawn', () => {
    render(
      <Page>
        <div hidden><button type="button">Hidden</button></div>
        {/* React 18 does not know `inert` as a word of its own. */}
        <div {...({ inert: '' } as object)}><button type="button">Inert</button></div>
        <button type="button">Not drawn</button>
        <button type="button" tabIndex={-1}>No stop</button>
      </Page>
    );
    layOut();
    // All of them right above Select; none of them takes the focus.
    for (const name of ['Hidden', 'Inert', 'No stop']) place(screen.getByText(name), 620, 36, 32, 8);
    button('Select').focus();
    press('ArrowUp');
    expect(focused()).toBe(radio('Home'));
  });
});

describe('moveSpatialFocus', () => {
  it('starts at the first stop when the focus is not in the page', () => {
    page();
    const root = screen.getByTestId('page');
    expect(nextSpatialStop(root, 'down', document.body)).toBe(radio('Home'));
    expect(moveSpatialFocus(root, 'right', null)).toBe(radio('Home'));
    expect(document.activeElement).toBe(radio('Home'));
  });

  it('answers with the element that took the focus, or null with nowhere to go', () => {
    page();
    const root = screen.getByTestId('page');
    expect(moveSpatialFocus(root, 'right', button('Select'))).toBe(button('Add'));
    expect(document.activeElement).toBe(button('Add'));
    expect(moveSpatialFocus(root, 'right')).toBeNull();
    expect(nextSpatialStop(root, 'down', button('Add'))).toBe(button('Play Heat'));
  });

  it('comes out of a slider with Enter as with Esc, and says when a control was gone into', () => {
    const onSlider = vi.fn();
    const entered = vi.fn();
    render(
      <Page>
        <div role="slider" tabIndex={0} aria-label="Volume" aria-valuenow={5} onKeyDown={(e) => onSlider(e.key)} />
      </Page>
    );
    layOut();
    const root = screen.getByTestId('page');
    root.addEventListener(SPATIAL_ENTER_EVENT, (e) => entered((e.target as HTMLElement).getAttribute('aria-label')));
    const slider = screen.getByRole('slider', { name: 'Volume' });
    const search = screen.getByRole('textbox', { name: 'Search' });
    place(slider, 0, 2100, 300, 24);

    button('Title 4').focus();
    press('ArrowDown');
    expect(press('Enter')).toBe(false);
    expect(spatialStateOf(slider)).toBe('entered');
    expect(entered.mock.calls).toEqual([['Volume']]);
    // Enter again comes out: a remote may have no key for Esc.
    expect(press('Enter')).toBe(false);
    expect(spatialStateOf(slider)).toBe('passing');
    expect(onSlider).not.toHaveBeenCalled();

    // A field says so with Enter, not when it is gone into by typing; and its Enter stays its own once in.
    radio('Home').focus();
    press('ArrowDown');
    press('a');
    expect(spatialStateOf(search)).toBe('entered');
    expect(entered).toHaveBeenCalledTimes(1);
    expect(press('Enter')).toBe(true);
    expect(spatialStateOf(search)).toBe('entered');
    press('Escape');
    press('Enter');
    expect(entered.mock.calls).toEqual([['Volume'], ['Search']]);
  });

  it('asks a function whether it is switched off, at each key', () => {
    let off = true;
    function Sometimes() {
      const keys = useSpatialFocus({ disabled: () => off });
      return (
        <div {...keys}>
          <button type="button">One</button>
          <button type="button">Two</button>
        </div>
      );
    }
    render(<Sometimes />);
    place(button('One'), 0, 0, 100, 32);
    place(button('Two'), 0, 48, 100, 32);
    button('One').focus();
    expect(press('ArrowDown')).toBe(true);
    expect(focused()).toBe(button('One'));
    off = false;
    expect(press('ArrowDown')).toBe(false);
    expect(focused()).toBe(button('Two'));
  });

  it('walks a region to its edge before it leaves it', () => {
    function Shell() {
      const keys = useSpatialFocus();
      return (
        <div data-testid="shell" {...keys}>
          <button type="button">Sections</button>
          <main data-ps-spatial="region">
            <button type="button">Row 1</button>
            <button type="button">Row 2</button>
            <button type="button">Row 3</button>
          </main>
          <button type="button">Now playing</button>
        </div>
      );
    }
    render(<Shell />);
    // The page is scrolled: its first row lies under the bar over it, and nearer to Row 2 the bar is.
    place(button('Sections'), 0, 0, 1000, 60);
    place(button('Row 1'), 0, -130, 1000, 180);
    place(button('Row 2'), 0, 64, 1000, 180);
    place(button('Row 3'), 0, 258, 1000, 180);
    place(button('Now playing'), 0, 450, 1000, 60);
    const shell = screen.getByTestId('shell');
    expect(nextSpatialStop(shell, 'up', button('Row 2'))).toBe(button('Row 1'));
    // Down: the row under it; from the last row, the bar under the page.
    expect(nextSpatialStop(shell, 'down', button('Row 2'))).toBe(button('Row 3'));
    expect(nextSpatialStop(shell, 'down', button('Row 3'))).toBe(button('Now playing'));
    // From outside it the nearest stop counts, wherever it is.
    expect(nextSpatialStop(shell, 'down', button('Sections'))).toBe(button('Row 2'));
    button('Row 2').focus();
    expect(press('ArrowUp')).toBe(false);
    expect(focused()).toBe(button('Row 1'));
    // The page scrolled with the focus: at its top, the bar is next.
    place(button('Row 1'), 0, 64, 1000, 180);
    place(button('Row 2'), 0, 258, 1000, 180);
    place(button('Row 3'), 0, 452, 1000, 180);
    expect(press('ArrowUp')).toBe(false);
    expect(focused()).toBe(button('Sections'));
  });

  it('never moves to what the focus is inside of', () => {
    render(
      <div data-testid="page">
        <div tabIndex={0} aria-label="Player" data-testid="player">
          <button type="button">Mute</button>
          <button type="button">Settings</button>
        </div>
      </div>,
    );
    place(screen.getByTestId('player'), 0, 0, 1000, 600);
    place(button('Mute'), 100, 540, 40, 40);
    place(button('Settings'), 900, 540, 40, 40);
    // The player's own box starts nearer than the button at the far end, and is not where → goes.
    expect(nextSpatialStop(screen.getByTestId('page'), 'right', button('Mute'))).toBe(button('Settings'));
    expect(nextSpatialStop(screen.getByTestId('page'), 'up', button('Mute'))).toBeNull();
  });

  it('leaves a field of a dialog inside the root to the dialog', () => {
    function Dialog() {
      const keys = useSpatialFocus();
      return (
        <div role="dialog" aria-label="PIN" {...keys}>
          <input aria-label="Code" />
          <button type="button">OK</button>
        </div>
      );
    }
    function Shell() {
      const keys = useSpatialFocus();
      return (
        <div data-testid="shell" {...keys}>
          <button type="button">Sections</button>
          <button type="button">Under the dialog</button>
          <Dialog />
        </div>
      );
    }
    render(<Shell />);
    const code = screen.getByRole('textbox', { name: 'Code' });
    place(button('Sections'), 0, 0, 1000, 60);
    place(code, 300, 200, 400, 40);
    place(button('Under the dialog'), 300, 250, 400, 40);
    place(button('OK'), 300, 300, 400, 40);
    // The dialog's own arrows stopped on the field: the next one goes on inside the dialog.
    expect(moveSpatialFocus(screen.getByRole('dialog'), 'down', null)).toBe(code);
    expect(spatialStateOf(code)).toBe('passing');
    expect(press('ArrowDown')).toBe(false);
    expect(focused()).toBe(button('OK'));
  });
});
