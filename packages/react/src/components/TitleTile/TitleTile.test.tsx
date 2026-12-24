import React, { createRef } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { TitleGrid, TitleTile } from './TitleTile';

const tile = () => screen.getByRole('button');
const picture = () => tile().querySelector('.ps-title-tile-picture')!;

describe('TitleTile', () => {
  it('is a button named by its title and subtitle', () => {
    render(<TitleTile title="Polar Nights" subtitle="Aurora Collective · 9 songs" />);
    expect(screen.getByRole('button', { name: 'Polar Nights Aurora Collective · 9 songs' })).toBe(tile());
    expect(tile().getAttribute('type')).toBe('button');
    expect(tile().className).toBe('ps-title-tile ps-title-tile--cover');
    expect(screen.getByText('Polar Nights').className).toBe('ps-title-tile-title');
    expect(screen.getByText('Aurora Collective · 9 songs').className).toBe('ps-title-tile-subtitle');
    expect(tile().hasAttribute('title')).toBe(false);
    expect(tile().hasAttribute('aria-current')).toBe(false);
  });

  it('puts the name inside the picture with captions="inside", and keeps the button\'s name', () => {
    const { rerender } = render(<TitleTile shape="wide" captions="inside" title="A walk in the dunes" subtitle="12:04 · Low Sun" />);
    expect(tile().className).toBe('ps-title-tile ps-title-tile--wide ps-title-tile--inside');
    const caption = tile().querySelector('.ps-title-tile-caption')!;
    expect(caption.querySelector('.ps-title-tile-title')!.textContent).toBe('A walk in the dunes');
    expect(caption.querySelector('.ps-title-tile-subtitle')!.textContent).toBe('12:04 · Low Sun');
    expect(screen.getByRole('button', { name: 'A walk in the dunes 12:04 · Low Sun' })).toBe(tile());
    // The reason it can't be played takes the second line there too.
    rerender(<TitleTile shape="wide" captions="inside" title="A walk in the dunes" subtitle="12:04" unavailable="Can't find this file" />);
    expect(tile().querySelector('.ps-title-tile-caption .ps-title-tile-subtitle')!.textContent).toBe("Can't find this file");
    // Under the picture, the words are the button's own children, as always.
    rerender(<TitleTile shape="wide" title="A walk in the dunes" subtitle="12:04" />);
    expect(tile().querySelector('.ps-title-tile-caption')).toBeNull();
    expect(tile().className).toBe('ps-title-tile ps-title-tile--wide');
  });

  it('shows a badge at the picture\'s corner as decoration', () => {
    const { rerender } = render(<TitleTile shape="wide" title="A walk in the dunes" subtitle="12:04" badge="12:04" />);
    const badge = picture().querySelector('.ps-title-tile-badge')!;
    expect(badge.textContent).toBe('12:04');
    expect(badge.getAttribute('aria-hidden')).toBe('true');
    expect(screen.getByRole('button', { name: 'A walk in the dunes 12:04' })).toBe(tile());
    rerender(<TitleTile shape="wide" title="A walk in the dunes" />);
    expect(picture().querySelector('.ps-title-tile-badge')).toBeNull();
  });

  it('leaves the second line out without a subtitle', () => {
    render(<TitleTile title="Polar Nights" />);
    expect(tile().querySelector('.ps-title-tile-subtitle')).toBeNull();
  });

  it('puts a tag after the quieter line, part of the button\'s name', () => {
    const { rerender } = render(<TitleTile title="Orchard" subtitle="Velvet Orchard" tag="2019" />);
    const line = tile().querySelector('.ps-title-tile-line')!;
    expect(Array.from(line.children, (el) => el.textContent)).toEqual(['Velvet Orchard', '2019']);
    expect(screen.getByRole('button', { name: 'Orchard Velvet Orchard 2019' })).toBe(tile());
    // With no quieter line it stands alone.
    rerender(<TitleTile title="Orchard" tag="2019" />);
    expect(screen.getByRole('button', { name: 'Orchard 2019' })).toBe(tile());
    // The reason a title can't be played has the line to itself; a circle and a name inside the picture have none.
    for (const more of [{ unavailable: "Can't find this file" }, { shape: 'round' }, { captions: 'inside' }] as const) {
      rerender(<TitleTile title="Orchard" subtitle="Velvet Orchard" tag="2019" {...more} />);
      expect(tile().querySelector('.ps-title-tile-tag')).toBeNull();
    }
  });

  it('turns its shape into a class', () => {
    const { rerender } = render(<TitleTile title="a" shape="cover" />);
    expect(tile().className).toBe('ps-title-tile ps-title-tile--cover');
    for (const shape of ['poster', 'wide', 'tall', 'round'] as const) {
      rerender(<TitleTile title="a" shape={shape} />);
      expect(tile().className).toBe(`ps-title-tile ps-title-tile--${shape}`);
    }
  });

  it('shows the image as decoration, and the icon without one or when it fails', () => {
    const { rerender } = render(<TitleTile title="a" image="cover.jpg" icon={<svg data-testid="icon" />} />);
    const img = picture().querySelector('img')!;
    expect(img.getAttribute('src')).toBe('cover.jpg');
    expect(img.getAttribute('alt')).toBe('');
    expect(screen.queryByTestId('icon')).toBeNull();
    fireEvent.error(img);
    expect(picture().querySelector('img')).toBeNull();
    expect(screen.getByTestId('icon').parentElement?.className).toBe('ps-title-tile-icon');
    rerender(<TitleTile title="a" image="other.jpg" icon={<svg data-testid="icon" />} />);
    expect(picture().querySelector('img')?.getAttribute('src')).toBe('other.jpg');
    rerender(<TitleTile title="a" icon={<svg data-testid="icon" />} />);
    expect(picture().querySelector('img')).toBeNull();
    expect(screen.getByTestId('icon')).toBeTruthy();
  });

  it('makes a mosaic of the first four distinct images, and shows the first alone when there are fewer', () => {
    const sources = () => Array.from(picture().querySelectorAll('img'), (img) => img.getAttribute('src'));
    const { rerender } = render(<TitleTile title="a" images={['1.jpg', '2.jpg', '2.jpg', '3.jpg', '4.jpg', '5.jpg']} icon={<svg data-testid="icon" />} />);
    const mosaic = picture().querySelector('.ps-title-tile-mosaic')!;
    expect(Array.from(mosaic.children, (img) => img.getAttribute('src'))).toEqual(['1.jpg', '2.jpg', '3.jpg', '4.jpg']);
    expect(Array.from(mosaic.children).every((img) => img.getAttribute('alt') === '')).toBe(true);
    rerender(<TitleTile title="a" images={['1.jpg', '2.jpg', '1.jpg', '3.jpg', '2.jpg']} />);
    expect(picture().querySelector('.ps-title-tile-mosaic')).toBeNull();
    expect(sources()).toEqual(['1.jpg']);
    rerender(<TitleTile title="a" images={[]} icon={<svg data-testid="icon" />} />);
    expect(sources()).toEqual([]);
    expect(screen.getByTestId('icon')).toBeTruthy();
    // `image` comes first: the others are not looked at.
    rerender(<TitleTile title="a" image="own.jpg" images={['1.jpg', '2.jpg', '3.jpg', '4.jpg']} />);
    expect(sources()).toEqual(['own.jpg']);
  });

  it('is a toggle with a check box while titles are being chosen', () => {
    const { rerender } = render(<TitleTile title="Heat" />);
    const tile = () => screen.getByRole('button', { name: 'Heat' });
    expect(tile().getAttribute('aria-pressed')).toBeNull();
    expect(tile().querySelector('.ps-title-tile-select')).toBeNull();

    rerender(<TitleTile title="Heat" selected={false} />);
    expect(tile().getAttribute('aria-pressed')).toBe('false');
    expect(tile().className).toBe('ps-title-tile ps-title-tile--cover is-selectable');
    const box = tile().querySelector('.ps-title-tile-select')!;
    expect(box.getAttribute('aria-hidden')).toBe('true');
    expect(box.querySelector('svg')).toBeNull();

    rerender(<TitleTile title="Heat" selected />);
    expect(tile().getAttribute('aria-pressed')).toBe('true');
    expect(tile().className).toBe('ps-title-tile ps-title-tile--cover is-selectable is-selected');
    expect(tile().querySelector('.ps-title-tile-select svg')).toBeTruthy();
  });

  it('leaves out an image that fails, so a mosaic never shows a hole', () => {
    const sources = () => Array.from(picture().querySelectorAll('img'), (img) => img.getAttribute('src'));
    const fail = (src: string) => fireEvent.error(picture().querySelector(`img[src="${src}"]`)!);
    const { rerender } = render(<TitleTile title="a" images={['1.jpg', '2.jpg', '3.jpg', '4.jpg', '5.jpg']} icon={<svg data-testid="icon" />} progress={0.5} watched current />);
    // A fifth takes the place of the one that failed...
    fail('2.jpg');
    expect(sources()).toEqual(['1.jpg', '3.jpg', '4.jpg', '5.jpg']);
    expect(picture().querySelector('.ps-title-tile-mosaic')).toBeTruthy();
    // ...and with only three left, the first is shown alone.
    fail('4.jpg');
    expect(picture().querySelector('.ps-title-tile-mosaic')).toBeNull();
    expect(sources()).toEqual(['1.jpg']);
    fail('1.jpg');
    expect(sources()).toEqual(['3.jpg']);
    fail('3.jpg');
    expect(sources()).toEqual(['5.jpg']);
    fail('5.jpg');
    expect(sources()).toEqual([]);
    expect(screen.getByTestId('icon')).toBeTruthy();
    // What lies over the picture is there whatever the picture is.
    expect(picture().querySelector<HTMLElement>('.ps-title-tile-progress-fill')?.style.width).toBe('50%');
    expect(screen.getByRole('img', { name: 'Watched' })).toBeTruthy();
    expect(tile().getAttribute('aria-current')).toBe('true');
    rerender(<TitleTile title="a" images={['1.jpg', '6.jpg']} />);
    expect(sources()).toEqual(['6.jpg']);
  });

  it('draws the progress only above 0, and never past the ends', () => {
    const fill = () => picture().querySelector<HTMLElement>('.ps-title-tile-progress-fill');
    const { rerender } = render(<TitleTile title="a" />);
    expect(fill()).toBeNull();
    rerender(<TitleTile title="a" progress={0} />);
    expect(fill()).toBeNull();
    rerender(<TitleTile title="a" progress={0.4} />);
    expect(fill()?.style.width).toBe('40%');
    expect(picture().querySelector('.ps-title-tile-progress')?.getAttribute('aria-hidden')).toBe('true');
    rerender(<TitleTile title="a" progress={3} />);
    expect(fill()?.style.width).toBe('100%');
    rerender(<TitleTile title="a" progress={-1} />);
    expect(fill()).toBeNull();
    rerender(<TitleTile title="a" progress={Number.NaN} />);
    expect(fill()).toBeNull();
  });

  it('names the watched check, so it is part of the name', () => {
    const { rerender } = render(<TitleTile title="Pilot" watched />);
    expect(screen.getByRole('img', { name: 'Watched' }).className).toBe('ps-title-tile-watched');
    expect(screen.getByRole('button', { name: 'Watched Pilot' })).toBe(tile());
    rerender(<TitleTile title="Pilot" watched labels={{ watched: 'Visto' }} />);
    expect(screen.getByRole('img', { name: 'Visto' })).toBeTruthy();
    rerender(<TitleTile title="Pilot" />);
    expect(screen.queryByRole('img')).toBeNull();
  });

  it('marks the title that is playing', () => {
    render(<TitleTile title="a" current shape="poster" />);
    expect(tile().getAttribute('aria-current')).toBe('true');
    expect(tile().className).toBe('ps-title-tile ps-title-tile--poster is-current');
  });

  it('says why it is unavailable in place of the subtitle, under a warning mark, and stays a button', async () => {
    const onClick = vi.fn();
    const user = userEvent.setup();
    const { rerender } = render(<TitleTile title="Tidal" subtitle="Harbour Moss" image="cover.jpg" unavailable="Can't find this file" onClick={onClick} />);
    expect(screen.getByRole('button', { name: "Tidal Can't find this file" })).toBe(tile());
    expect(tile().className).toBe('ps-title-tile ps-title-tile--cover is-unavailable');
    expect(screen.getByText("Can't find this file").className).toBe('ps-title-tile-subtitle');
    expect(screen.queryByText('Harbour Moss')).toBeNull();
    expect(picture().querySelector('.ps-title-tile-warning')?.getAttribute('aria-hidden')).toBe('true');
    expect(picture().querySelector('img')?.getAttribute('src')).toBe('cover.jpg');
    expect((tile() as HTMLButtonElement).disabled).toBe(false);
    await user.click(tile());
    expect(onClick).toHaveBeenCalledTimes(1);
    rerender(<TitleTile title="Tidal" subtitle="Harbour Moss" image="cover.jpg" />);
    expect(tile().className).toBe('ps-title-tile ps-title-tile--cover');
    expect(picture().querySelector('.ps-title-tile-warning')).toBeNull();
    expect(screen.getByText('Harbour Moss')).toBeTruthy();
  });

  it('forwards its ref, className and other attributes, and is pressed with a click and the keyboard', async () => {
    const ref = createRef<HTMLButtonElement>();
    const onClick = vi.fn();
    const user = userEvent.setup();
    render(<TitleTile ref={ref} title="a" className="mine" data-tile-id="a1" onClick={onClick} />);
    expect(ref.current).toBe(tile());
    expect(tile().className).toBe('ps-title-tile ps-title-tile--cover mine');
    expect(tile().dataset.tileId).toBe('a1');
    await user.click(tile());
    await user.keyboard('{Enter}');
    await user.keyboard(' ');
    expect(onClick).toHaveBeenCalledTimes(3);
  });
});

describe('TitleTile with actions', () => {
  it('holds an action and a menu beside its button, over the picture, and stays the button', async () => {
    const user = userEvent.setup();
    const onOpen = vi.fn();
    const onPlay = vi.fn();
    const ref = createRef<HTMLButtonElement>();
    const { container } = render(
      <TitleTile
        ref={ref}
        shape="poster"
        title="Heat"
        subtitle="1995"
        className="mine"
        data-tile-id="v1"
        onClick={onOpen}
        action={<button type="button" onClick={onPlay}>Play Heat</button>}
        menu={<button type="button">More for Heat</button>}
      />
    );
    const frame = container.firstChild as HTMLElement;
    expect(frame.className).toBe('ps-title-tile-frame ps-title-tile-frame--poster');
    const tile = screen.getByRole('button', { name: 'Heat 1995' });
    // The ref, the class and other attributes are the tile's own
    expect(ref.current).toBe(tile);
    expect(tile.className).toBe('ps-title-tile ps-title-tile--poster mine');
    expect(tile.getAttribute('data-tile-id')).toBe('v1');
    // The buttons are not inside the tile's button
    const play = screen.getByRole('button', { name: 'Play Heat' });
    expect(tile.contains(play)).toBe(false);
    expect(play.closest('.ps-title-tile-action')?.parentElement?.className).toBe('ps-title-tile-over');
    expect(screen.getByRole('button', { name: 'More for Heat' }).closest('.ps-title-tile-menu')).toBeTruthy();
    await user.click(play);
    expect([onPlay.mock.calls.length, onOpen.mock.calls.length]).toEqual([1, 0]);
    await user.click(tile);
    expect(onOpen).toHaveBeenCalledTimes(1);
  });

  it('is the button alone without them, and takes one without the other', () => {
    const { container, rerender } = render(<TitleTile title="Heat" />);
    expect((container.firstChild as HTMLElement).tagName).toBe('BUTTON');
    rerender(<TitleTile title="Heat" menu={<button type="button">More</button>} />);
    expect((container.firstChild as HTMLElement).className).toBe('ps-title-tile-frame');
    expect(container.querySelector('.ps-title-tile-action')).toBeNull();
    expect(container.querySelector('.ps-title-tile-menu')).toBeTruthy();
  });

  it('fills its cell in a grid as a tile without them does', () => {
    render(
      <TitleGrid aria-label="Films">
        <TitleTile title="Heat" action={<button type="button">Play Heat</button>} />
      </TitleGrid>
    );
    expect(screen.getByRole('listitem').firstElementChild?.className).toBe('ps-title-tile-frame');
  });
});

describe('TitleGrid', () => {
  it('is a named list with one item around each tile', () => {
    render(
      <TitleGrid aria-label="Albums">
        <TitleTile title="One" />
        {false}
        {null}
        <TitleTile title="Two" />
      </TitleGrid>
    );
    const list = screen.getByRole('list', { name: 'Albums' });
    expect(list.className).toBe('ps-title-grid ps-title-grid--cover');
    const items = screen.getAllByRole('listitem');
    expect(items).toHaveLength(2);
    expect(items.every((item) => item.parentElement === list && item.className === 'ps-title-grid-item')).toBe(true);
    expect(items.map((item) => item.firstElementChild)).toEqual(screen.getAllByRole('button'));
  });

  it('keeps its tiles in place by their keys', () => {
    const tiles = (ids: string[]) => ids.map((id) => <TitleTile key={id} title={id} />);
    const { rerender } = render(<TitleGrid>{tiles(['a', 'b', 'c'])}</TitleGrid>);
    const b = screen.getByRole('button', { name: 'b' });
    rerender(<TitleGrid>{tiles(['c', 'b'])}</TitleGrid>);
    expect(screen.getByRole('button', { name: 'b' })).toBe(b);
    expect(screen.getAllByRole('button').map((el) => el.textContent?.trim())).toEqual(['c', 'b']);
  });

  it('is wider for wide tiles, and forwards its ref, className and other attributes', () => {
    const ref = createRef<HTMLUListElement>();
    const { rerender } = render(<TitleGrid ref={ref} shape="wide" className="mine" data-id="7" />);
    expect(ref.current?.className).toBe('ps-title-grid ps-title-grid--wide mine');
    expect(ref.current?.dataset.id).toBe('7');
    // Covers stand closer together.
    rerender(<TitleGrid ref={ref} />);
    expect(ref.current?.className).toBe('ps-title-grid ps-title-grid--cover');
    for (const shape of ['poster', 'round'] as const) {
      rerender(<TitleGrid ref={ref} shape={shape} />);
      expect(ref.current?.className).toBe('ps-title-grid');
    }
  });

  describe('keyboard', () => {
    const names = (count: number) => Array.from({ length: count }, (_, i) => `Film ${i + 1}`);
    const film = (n: number) => screen.getByRole('button', { name: `Film ${n}` });
    const stops = () => screen.getAllByRole('listitem').map((cell) => (cell.querySelector('.ps-title-tile') as HTMLElement).tabIndex);
    /** jsdom lays nothing out: puts the cells in rows of `columns`, 160 by 260, 24 between rows. */
    const layOut = (columns: number) => {
      screen.getAllByRole('listitem').forEach((cell, i) => {
        const left = (i % columns) * 176;
        const top = 100 + Math.floor(i / columns) * 284;
        cell.getBoundingClientRect = () => ({ left, top, width: 160, height: 260, right: left + 160, bottom: top + 260, x: left, y: top, toJSON: () => ({}) });
      });
    };
    const grid = (count: number, columns = 4) => {
      render(<TitleGrid aria-label="Films">{names(count).map((name) => <TitleTile key={name} title={name} />)}</TitleGrid>);
      layOut(columns);
    };
    /** Presses a key on the focused tile; false when the grid used it. */
    const press = (key: string, more: KeyboardEventInit = {}) => fireEvent.keyDown(document.activeElement!, { key, ...more });

    it('has one tab stop, the first tile until another takes the focus', async () => {
      const user = userEvent.setup();
      render(
        <>
          <TitleGrid aria-label="Films">{names(3).map((name) => <TitleTile key={name} title={name} />)}</TitleGrid>
          <button type="button">After</button>
        </>
      );
      expect(stops()).toEqual([0, -1, -1]);
      await user.tab();
      expect(document.activeElement).toBe(film(1));
      await user.tab();
      expect(document.activeElement).toBe(screen.getByRole('button', { name: 'After' }));
      // A click on a tile makes it the stop.
      await user.click(film(3));
      expect(stops()).toEqual([-1, -1, 0]);
    });

    it('moves by its columns with the arrow keys and brings the tile into view', () => {
      const scrolled = vi.fn();
      Element.prototype.scrollIntoView = scrolled;
      try {
        grid(10);
        film(2).focus();
        expect(press('ArrowRight')).toBe(false);
        expect(document.activeElement).toBe(film(3));
        expect(press('ArrowDown')).toBe(false);
        expect(document.activeElement).toBe(film(7));
        // Over a last row that ends early: its last tile.
        expect(press('ArrowDown')).toBe(false);
        expect(document.activeElement).toBe(film(10));
        expect(press('ArrowUp')).toBe(false);
        expect(document.activeElement).toBe(film(6));
        expect(press('ArrowLeft')).toBe(false);
        expect(press('ArrowLeft')).toBe(false);
        // On to the row before.
        expect(document.activeElement).toBe(film(4));
        expect(stops().indexOf(0)).toBe(3);
        expect(scrolled).toHaveBeenLastCalledWith({ block: 'nearest', inline: 'nearest' });
        expect(scrolled.mock.instances.at(-1)).toBe(film(4).parentElement);
      } finally {
        delete (Element.prototype as { scrollIntoView?: unknown }).scrollIntoView;
      }
    });

    it('jumps with Home, End, Page Up and Page Down', () => {
      // 768px of window over rows 284px apart: two rows to a screen.
      grid(18);
      film(2).focus();
      press('PageDown');
      expect(document.activeElement).toBe(film(10));
      press('PageDown');
      expect(document.activeElement).toBe(film(18));
      press('PageUp');
      expect(document.activeElement).toBe(film(10));
      press('Home');
      expect(document.activeElement).toBe(film(1));
      press('End');
      expect(document.activeElement).toBe(film(18));
    });

    it('leaves ↑ on its first row and ↓ on its last to the page, and every key with a modifier', () => {
      grid(10);
      film(3).focus();
      expect(press('ArrowUp')).toBe(true);
      expect(document.activeElement).toBe(film(3));
      film(9).focus();
      expect(press('ArrowDown')).toBe(true);
      expect(document.activeElement).toBe(film(9));
      for (const more of [{ altKey: true }, { ctrlKey: true }, { metaKey: true }, { shiftKey: true }]) expect(press('ArrowRight', more)).toBe(true);
      expect(press('Enter')).toBe(true);
      expect(document.activeElement).toBe(film(9));
      // At either end a sideways key is still the grid's: the focus does not leave it.
      film(10).focus();
      expect(press('ArrowRight')).toBe(false);
      expect(document.activeElement).toBe(film(10));
    });

    it('moves between tiles that sit in a frame, and leaves the keys of a button over one alone', () => {
      render(
        <TitleGrid aria-label="Films">
          {names(4).map((name) => <TitleTile key={name} title={name} action={<button type="button">{`Play ${name}`}</button>} />)}
        </TitleGrid>
      );
      layOut(2);
      expect(stops()).toEqual([0, -1, -1, -1]);
      film(1).focus();
      press('ArrowDown');
      expect(document.activeElement).toBe(film(3));
      const play = screen.getByRole('button', { name: 'Play Film 3' });
      play.focus();
      expect(press('ArrowRight')).toBe(true);
      expect(document.activeElement).toBe(play);
    });

    it('gives the tab stop to the last tile when the one that had it leaves, and is one stop for a page\'s arrows', () => {
      const tiles = (count: number) => names(count).map((name) => <TitleTile key={name} title={name} />);
      const { rerender } = render(<TitleGrid aria-label="Films">{tiles(4)}</TitleGrid>);
      fireEvent.focus(film(4));
      expect(stops()).toEqual([-1, -1, -1, 0]);
      rerender(<TitleGrid aria-label="Films">{tiles(2)}</TitleGrid>);
      expect(stops()).toEqual([-1, 0]);
      expect(screen.getByRole('list').getAttribute('data-ps-spatial')).toBe('group');
    });

    it('does not hand a tab stop to a fragment or to text', () => {
      const error = vi.spyOn(console, 'error').mockImplementation(() => {});
      render(
        <TitleGrid aria-label="Mixed">
          <>
            <TitleTile title="In a fragment" />
          </>
          plain words
        </TitleGrid>
      );
      expect(screen.getAllByRole('listitem')).toHaveLength(2);
      expect(error).not.toHaveBeenCalled();
      error.mockRestore();
    });
  });
});
