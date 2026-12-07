import React, { useState } from 'react';
import { act as settle, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MediaRow } from '../components/MediaRow';
import { Menu } from '../components/Menu';
import { Modal } from '../components/Modal';
import { TitleTile } from '../components/TitleTile';
import { intentTarget, notePadInput, padInUse, performIntent, pressIntentTarget, scrollFocused, sendKey } from './intents';
import { SPATIAL_ENTER_EVENT, spatialStateOf, useSpatialFocus } from './useSpatialFocus';

/** jsdom lays nothing out: says where an element is. */
const place = (el: Element, left: number, top: number, width: number, height: number) => {
  el.getBoundingClientRect = () => ({ left, top, width, height, right: left + width, bottom: top + height, x: left, y: top, toJSON: () => ({}) });
  return el;
};
const button = (name: string) => screen.getByRole('button', { name });
const focused = () => document.activeElement;

interface PageProps {
  onPlay?: (name: string) => void;
  onMenu?: (name: string) => void;
  onSeeAll?: () => void;
  onOpen?: (name: string) => void;
  onKey?: (key: string) => void;
  dialog?: boolean;
}

/** A page with a search field, a row of two tiles (each with Play and a menu), a plain button and a slider. */
function Page({ onPlay = () => {}, onMenu = () => {}, onSeeAll, onOpen = () => {}, onKey = () => {}, dialog = false }: PageProps) {
  const keys = useSpatialFocus();
  const [value, setValue] = useState(5);
  return (
    <>
      <div data-testid="page" {...keys}>
        <input aria-label="Search" />
        <MediaRow title="New films" onSeeAll={onSeeAll}>
          {['Heat', 'Ran'].map((name) => (
            <TitleTile
              key={name}
              title={name}
              onClick={() => onOpen(name)}
              action={<button type="button" onClick={() => onPlay(name)}>{`Play ${name}`}</button>}
              menu={<button type="button" onClick={() => onMenu(name)}>{`More about ${name}`}</button>}
            />
          ))}
        </MediaRow>
        <button type="button" onClick={() => onOpen('Settings')} onKeyDown={(e) => onKey(e.key)}>Settings</button>
        <div
          role="slider"
          tabIndex={0}
          aria-label="Volume"
          aria-valuenow={value}
          onKeyDown={(e) => {
            if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
            e.preventDefault();
            setValue((v) => v + (e.key === 'ArrowRight' ? 1 : -1));
          }}
        />
      </div>
      {dialog && (
        <div role="dialog" aria-label="Sure?">
          <button type="button">Cancel</button>
          <button type="button">Remove</button>
        </div>
      )}
    </>
  );
}

function show(props: PageProps = {}) {
  const view = render(<Page {...props} />);
  place(screen.getByRole('textbox', { name: 'Search' }), 0, 0, 600, 32);
  place(screen.getByRole('list'), 0, 80, 1000, 300);
  place(button('Heat'), 12, 92, 160, 276);
  place(button('Ran'), 188, 92, 160, 276);
  place(button('Settings'), 0, 400, 100, 32);
  place(screen.getByRole('slider', { name: 'Volume' }), 0, 450, 300, 24);
  if (props.dialog) {
    place(screen.getByRole('dialog'), 300, 200, 400, 200);
    place(button('Cancel'), 320, 340, 100, 32);
    place(button('Remove'), 440, 340, 100, 32);
  }
  return view;
}

const options = { root: () => screen.getByTestId('page') };
const act = (intent: Parameters<typeof performIntent>[0]) => performIntent(intent, options);

describe('performIntent', () => {
  const scrolled = vi.fn();
  beforeEach(() => {
    Element.prototype.scrollIntoView = scrolled;
  });
  afterEach(() => {
    scrolled.mockClear();
    delete (Element.prototype as { scrollIntoView?: unknown }).scrollIntoView;
    document.documentElement.removeAttribute('data-ps-input');
  });

  it('starts at the first stop with the focus nowhere, then moves as the arrow keys do', () => {
    show();
    expect(focused()).toBe(document.body);
    expect(act('down')).toBe(true);
    expect(focused()).toBe(screen.getByRole('textbox', { name: 'Search' }));
    expect(act('down')).toBe(true);
    expect(focused()).toBe(button('Heat'));
    // Inside the row the key is the row's.
    expect(act('right')).toBe(true);
    expect(focused()).toBe(button('Ran'));
    expect(act('down')).toBe(true);
    expect(focused()).toBe(button('Settings'));
    // Nothing to the right: nothing took it.
    expect(act('right')).toBe(false);
    expect(focused()).toBe(button('Settings'));
  });

  it('lets the app use an arrow with the focus nowhere, before moving anything', () => {
    show();
    const seek = vi.fn((e: KeyboardEvent) => e.key === 'ArrowRight' && e.preventDefault());
    window.addEventListener('keydown', seek);
    expect(act('right')).toBe(true);
    window.removeEventListener('keydown', seek);
    expect(focused()).toBe(document.body);
  });

  it('accepts: Enter for what listens to it, a click for a button, and nothing with the focus nowhere', () => {
    const onOpen = vi.fn();
    const onKey = vi.fn();
    show({ onOpen, onKey });
    expect(act('accept')).toBe(false);
    button('Settings').focus();
    expect(act('accept')).toBe(true);
    expect(onKey).toHaveBeenCalledWith('Enter');
    expect(onOpen).toHaveBeenCalledTimes(1);
    expect(onOpen).toHaveBeenCalledWith('Settings');
    // Something that used Enter itself is not clicked as well.
    const used = (e: KeyboardEvent) => e.key === 'Enter' && e.preventDefault();
    window.addEventListener('keydown', used);
    expect(act('accept')).toBe(true);
    window.removeEventListener('keydown', used);
    expect(onOpen).toHaveBeenCalledTimes(1);
  });

  it('passes a slider, goes into it with accept and comes out with back', () => {
    show();
    const slider = screen.getByRole('slider', { name: 'Volume' });
    button('Settings').focus();
    expect(act('down')).toBe(true);
    expect(focused()).toBe(slider);
    expect(spatialStateOf(slider)).toBe('passing');
    // Passed: its value stays.
    expect(act('right')).toBe(false);
    expect(slider.getAttribute('aria-valuenow')).toBe('5');
    expect(act('accept')).toBe(true);
    expect(spatialStateOf(slider)).toBe('entered');
    settle(() => {
      expect(act('right')).toBe(true);
    });
    expect(slider.getAttribute('aria-valuenow')).toBe('6');
    // Up is not the slider's key, but the focus stays in it until back.
    expect(act('up')).toBe(true);
    expect(focused()).toBe(slider);
    const onWindow = vi.fn();
    window.addEventListener('keydown', onWindow);
    expect(act('back')).toBe(true);
    window.removeEventListener('keydown', onWindow);
    // Coming out is not Esc for the page.
    expect(onWindow).not.toHaveBeenCalled();
    expect(spatialStateOf(slider)).toBe('passing');
    expect(act('up')).toBe(true);
    expect(focused()).toBe(button('Settings'));
  });

  it('moves away from a field that got the focus another way, and back is Esc', () => {
    show();
    const search = screen.getByRole('textbox', { name: 'Search' });
    search.focus();
    expect(act('down')).toBe(true);
    expect(focused()).toBe(button('Heat'));
    const escaped = vi.fn((e: KeyboardEvent) => e.key === 'Escape' && e.preventDefault());
    window.addEventListener('keydown', escaped);
    expect(act('back')).toBe(true);
    window.removeEventListener('keydown', escaped);
    expect(escaped).toHaveBeenCalledTimes(1);
    // Nothing used it: nothing took it.
    expect(act('back')).toBe(false);
  });

  it('stays inside a dialog that is open, and goes to it from nowhere', () => {
    show({ dialog: true });
    expect(act('down')).toBe(true);
    expect(focused()).toBe(button('Cancel'));
    expect(act('right')).toBe(true);
    expect(focused()).toBe(button('Remove'));
    // The page under it is never reached.
    expect(act('up')).toBe(false);
    expect(act('left')).toBe(true);
    expect(focused()).toBe(button('Cancel'));
  });

  it('presses a tile’s quick action and its menu, and a row’s See all, from the tile', () => {
    const onPlay = vi.fn();
    const onMenu = vi.fn();
    const onSeeAll = vi.fn();
    show({ onPlay, onMenu, onSeeAll });
    button('Ran').focus();
    expect(act('play')).toBe(true);
    expect(onPlay).toHaveBeenCalledWith('Ran');
    expect(act('menu')).toBe(true);
    expect(onMenu).toHaveBeenCalledWith('Ran');
    expect(act('options')).toBe(true);
    expect(onSeeAll).toHaveBeenCalledTimes(1);
    expect(intentTarget('play', button('Ran'))).toBe(button('Play Ran'));

    // Elsewhere there is nothing to press: the menu key is sent, the others are the app's.
    button('Settings').focus();
    const keys: string[] = [];
    const onKey = (e: KeyboardEvent) => keys.push(e.key);
    window.addEventListener('keydown', onKey);
    expect(act('play')).toBe(false);
    expect(act('options')).toBe(false);
    expect(act('menu')).toBe(false);
    expect(act('search')).toBe(false);
    window.removeEventListener('keydown', onKey);
    expect(keys).toEqual(['ContextMenu', '/']);
    // The menu key asks for the menu of a right-click, at the middle of what has the focus.
    const asked = vi.fn((e: MouseEvent) => e.preventDefault());
    button('Settings').addEventListener('contextmenu', asked);
    expect(act('menu')).toBe(true);
    expect(asked).toHaveBeenCalledTimes(1);
    expect([asked.mock.calls[0][0].clientX, asked.mock.calls[0][0].clientY]).toEqual([50, 416]);
    expect(pressIntentTarget('play', button('Settings'))).toBe(false);
    expect(onPlay).toHaveBeenCalledTimes(1);
    for (const intent of ['playPause', 'seekBack', 'seekForward', 'next', 'previous', 'sectionPrevious', 'sectionNext'] as const) expect(act(intent)).toBe(false);
  });

  it('goes into the menu a tile opens, keeps to it, and comes back to the tile', async () => {
    // jsdom lays nothing out: the tile, the button under it and the menu's rows are given a place.
    const box = (el: HTMLElement): [number, number, number, number] => {
      const row = Array.from(document.querySelectorAll('.ps-menu-item')).indexOf(el);
      if (row >= 0) return [500, 100 + row * 32, 200, 32];
      if (el.classList.contains('ps-title-tile')) return [el.textContent?.includes('Ran') ? 188 : 12, 92, 160, 276];
      return el.textContent === 'Settings' ? [0, 0, 100, 32] : [0, 0, 0, 0];
    };
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      const [left, top, width, height] = box(this);
      return { left, top, width, height, right: left + width, bottom: top + height, x: left, y: top, toJSON: () => ({}) };
    });
    const onPick = vi.fn();
    const onOpen = vi.fn();
    function WithMenu() {
      const keys = useSpatialFocus();
      const [watched, setWatched] = useState(false);
      const items = [
        { key: 'watched', label: 'Mark as watched', onSelect: () => setWatched(true) },
        { key: 'save', label: 'Save', onSelect: () => onPick('save') },
      ];
      return (
        <div data-testid="page" {...keys}>
          <button type="button">Settings</button>
          <div>
            {!watched && <TitleTile title="Heat" onClick={onOpen} action={<button type="button">Play Heat</button>} menu={<Menu ariaLabel="More about Heat" items={items} />} />}
            <TitleTile title="Ran" />
          </div>
        </div>
      );
    }
    render(<WithMenu />);
    const row = (name: string) => screen.getByRole('menuitem', { name });
    // A menu that closes stays a moment while it fades: it is no longer one to go into.
    const menuOpen = () => !!document.querySelector('[role="menu"]:not(.is-leaving)');
    button('Heat').focus();
    settle(() => {
      expect(act('menu')).toBe(true);
    });
    // The menu that opened has the focus (here a moment later, once it is drawn), and the arrows are its own.
    await Promise.resolve();
    expect(focused()).toBe(row('Mark as watched'));
    settle(() => {
      expect(act('down')).toBe(true);
    });
    expect(focused()).toBe(row('Save'));
    settle(() => {
      expect(act('accept')).toBe(true);
    });
    expect(onPick).toHaveBeenCalledWith('save');
    expect(menuOpen()).toBe(false);
    // The row that was picked leaves with the focus: the next move gives it back to the tile.
    expect(act('down')).toBe(true);
    expect(focused()).toBe(button('Heat'));
    expect(act('up')).toBe(true);
    expect(focused()).toBe(button('Settings'));

    // Opened with a pointer, the focus stays on the page: nothing under the menu is moved to or pressed.
    button('Heat').focus();
    fireEvent.click(button('More about Heat'));
    expect(focused()).toBe(button('Heat'));
    expect(act('play')).toBe(false);
    expect(act('menu')).toBe(false);
    expect(act('accept')).toBe(true);
    expect(onOpen).not.toHaveBeenCalled();
    expect(focused()).toBe(row('Mark as watched'));
    settle(() => {
      expect(act('back')).toBe(true);
    });
    expect(menuOpen()).toBe(false);

    // What is picked may take the tile away: the focus goes to what is left of its row, not to the top of the page.
    button('Heat').focus();
    settle(() => {
      expect(act('menu')).toBe(true);
    });
    await Promise.resolve();
    settle(() => {
      expect(act('accept')).toBe(true);
    });
    expect(screen.queryByRole('button', { name: 'Heat' })).toBeNull();
    expect(focused()).toBe(document.body);
    expect(act('down')).toBe(true);
    expect(focused()).toBe(button('Ran'));
    vi.restoreAllMocks();
  });

  it('goes to a dialog’s Close button when Esc does not close it, and presses it from there', () => {
    const onClose = vi.fn();
    const name = () => screen.getByRole('textbox', { name: 'Name' });
    const { rerender } = render(<Modal isOpen title="Rename" onClose={onClose}><input aria-label="Name" /></Modal>);
    name().focus();
    expect(performIntent('back')).toBe(true);
    // Nothing typed is lost by one press.
    expect(onClose).not.toHaveBeenCalled();
    expect(focused()).toBe(button('Close'));
    expect(performIntent('back')).toBe(true);
    expect(onClose).toHaveBeenCalledTimes(1);

    // One that Esc closes is closed at once, and the focus is left alone.
    rerender(<Modal isOpen dismissible title="Rename" onClose={onClose}><input aria-label="Name" /></Modal>);
    name().focus();
    expect(performIntent('back')).toBe(true);
    expect(onClose).toHaveBeenCalledTimes(2);
    expect(focused()).toBe(name());
  });

  it('finds no See all in a row without one, and never another tile’s Play', () => {
    render(
      <MediaRow title="Plain">
        <TitleTile title="Heat" />
        <TitleTile title="Ran" action={<button type="button">Play Ran</button>} />
      </MediaRow>
    );
    expect(intentTarget('options', button('Heat'))).toBeNull();
    expect(intentTarget('play', button('Heat'))).toBeNull();
  });
});

describe('sendKey', () => {
  it('sends a key down and up to what is given, else to the body, and says whether it was used', () => {
    render(<button type="button">One</button>);
    const seen: string[] = [];
    const onKey = (e: KeyboardEvent) => {
      seen.push(`${e.type} ${e.key} ${(e.target as Element).tagName}`);
      if (e.type === 'keydown' && e.key === 'x') e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('keyup', onKey);
    expect(sendKey('x', button('One'))).toBe(true);
    expect(sendKey('y')).toBe(false);
    window.removeEventListener('keydown', onKey);
    window.removeEventListener('keyup', onKey);
    expect(seen).toEqual(['keydown x BUTTON', 'keyup x BUTTON', 'keydown y BODY', 'keyup y BODY']);
  });
});

describe('notePadInput', () => {
  it('marks the document until a pointer or a keyboard is used', () => {
    notePadInput();
    expect(document.documentElement.getAttribute('data-ps-input')).toBe('pad');
    // A key made by `sendKey` is the pad's own: the mark stays.
    sendKey('ArrowDown');
    expect(document.documentElement.getAttribute('data-ps-input')).toBe('pad');
    fireEvent.pointerDown(document.body);
    expect(document.documentElement.hasAttribute('data-ps-input')).toBe(false);
    notePadInput();
    fireEvent.keyDown(document.body, { key: 'a' });
    expect(document.documentElement.hasAttribute('data-ps-input')).toBe(false);
  });
});

describe('scrollFocused', () => {
  it('scrolls the nearest part around the focus that scrolls', () => {
    render(
      <div data-testid="scroller" style={{ overflowY: 'auto' }}>
        <button type="button">Inside</button>
      </div>
    );
    const scroller = screen.getByTestId('scroller');
    Object.defineProperties(scroller, { scrollHeight: { value: 2000 }, clientHeight: { value: 500 } });
    scroller.scrollBy = vi.fn();
    expect(scrollFocused(0, 40)).toBe(false);
    button('Inside').focus();
    expect(scrollFocused(0, 40)).toBe(true);
    expect(scroller.scrollBy).toHaveBeenCalledWith({ left: 0, top: 40 });
    button('Inside').blur();
    expect(scrollFocused(0, -40, { root: () => scroller })).toBe(true);
  });

  it('scrolls the dialog that is open, wherever in it the focus is', () => {
    render(
      <>
        <div data-testid="page" style={{ overflowY: 'auto' }}>
          <button type="button">Under</button>
        </div>
        <div role="dialog" aria-label="Help">
          <button type="button">Close</button>
          <div data-testid="body" style={{ overflowY: 'auto' }}>Long</div>
        </div>
      </>
    );
    const page = screen.getByTestId('page');
    const body = screen.getByTestId('body');
    for (const each of [page, body]) {
      Object.defineProperties(each, { scrollHeight: { value: 2000 }, clientHeight: { value: 500 } });
      each.scrollBy = vi.fn();
    }
    const options = { root: () => page };
    button('Close').focus();
    expect(scrollFocused(0, 40, options)).toBe(true);
    // The focus still on the page under it (a dialog opened with a pointer): the dialog all the same.
    button('Under').focus();
    expect(scrollFocused(0, 40, options)).toBe(true);
    expect(body.scrollBy).toHaveBeenCalledTimes(2);
    expect(page.scrollBy).not.toHaveBeenCalled();
  });

  it('comes out of a slider with accept too, and says that a gamepad is in use', () => {
    show();
    const entered = vi.fn();
    document.addEventListener(SPATIAL_ENTER_EVENT, entered);
    const slider = screen.getByRole('slider', { name: 'Volume' });
    button('Settings').focus();
    act('down');
    expect(act('accept')).toBe(true);
    expect(spatialStateOf(slider)).toBe('entered');
    expect(entered).toHaveBeenCalledTimes(1);
    // A remote with no Back: accept is the way out as well.
    expect(act('accept')).toBe(true);
    expect(spatialStateOf(slider)).toBe('passing');
    expect(slider.getAttribute('aria-valuenow')).toBe('5');
    document.removeEventListener(SPATIAL_ENTER_EVENT, entered);

    expect(padInUse()).toBe(false);
    notePadInput();
    expect(padInUse()).toBe(true);
  });
});
