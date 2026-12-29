import React, { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { useSpatialFocus } from '../../lib/useSpatialFocus';
import { SectionBar, type SectionBarProps } from './SectionBar';

const items = [
  { key: 'player', label: 'Player' },
  { key: 'streaming', label: 'Streaming', icon: <svg data-testid="icon" /> },
  { key: 'music', label: 'Music' },
];

function Bar({ onSelect = () => {}, ...rest }: Partial<SectionBarProps>) {
  const [active, setActive] = useState('streaming');
  return <SectionBar label="Main" items={items} activeKey={active} onSelect={(key) => { setActive(key); onSelect(key); }} {...rest} />;
}

const section = (name: string) => screen.getByRole('button', { name });

describe('SectionBar', () => {
  it('is a named navigation with the current section marked, and one tab stop', () => {
    render(<Bar />);
    expect(screen.getByRole('navigation', { name: 'Main' }).className).toBe('ps-section-bar');
    expect(section('Streaming').getAttribute('aria-current')).toBe('page');
    expect(section('Streaming').className).toBe('ps-section-bar-item is-active');
    expect(section('Music').getAttribute('aria-current')).toBeNull();
    expect(['Player', 'Streaming', 'Music'].map((n) => section(n).tabIndex)).toEqual([-1, 0, -1]);
    expect(screen.getByTestId('icon').parentElement!.getAttribute('aria-hidden')).toBe('true');
  });

  it('walks the sections with the arrows without opening one, and opens with Enter or a click', async () => {
    const onSelect = vi.fn();
    const user = userEvent.setup();
    render(<Bar onSelect={onSelect} />);
    section('Streaming').focus();
    await user.keyboard('{ArrowRight}');
    expect(document.activeElement).toBe(section('Music'));
    expect(onSelect).not.toHaveBeenCalled();
    await user.keyboard('{Home}');
    expect(document.activeElement).toBe(section('Player'));
    await user.keyboard('{End}');
    expect(document.activeElement).toBe(section('Music'));
    await user.keyboard('{Enter}');
    expect(onSelect).toHaveBeenCalledWith('music');
    expect(section('Music').getAttribute('aria-current')).toBe('page');
    await user.click(section('Player'));
    expect(onSelect).toHaveBeenLastCalledWith('player');
  });

  it('leaves an arrow past its ends to the page', () => {
    render(<Bar />);
    section('Music').focus();
    expect(fireEvent.keyDown(section('Music'), { key: 'ArrowRight' })).toBe(true);
    expect(fireEvent.keyDown(section('Music'), { key: 'ArrowLeft' })).toBe(false);
    section('Player').focus();
    expect(fireEvent.keyDown(section('Player'), { key: 'ArrowLeft' })).toBe(true);
    expect(fireEvent.keyDown(section('Player'), { key: 'ArrowRight', shiftKey: true })).toBe(true);
  });

  it('gives the first section the tab stop when none is current', () => {
    render(<SectionBar label="Main" items={items} activeKey="settings" onSelect={() => {}} />);
    expect(screen.getAllByRole('button').map((b) => b.tabIndex)).toEqual([0, -1, -1]);
    expect(screen.getAllByRole('button').every((b) => !b.getAttribute('aria-current'))).toBe(true);
  });

  it('is one stop for the arrows of a page: the focus arrives on the current section, and goes on to what stands beside them', () => {
    const place = (el: Element, left: number, top: number, width: number, height: number) => {
      el.getBoundingClientRect = () => ({ left, top, width, height, right: left + width, bottom: top + height, x: left, y: top, toJSON: () => ({}) });
      return el as HTMLElement;
    };
    function Shell() {
      const keys = useSpatialFocus();
      return (
        <div {...keys}>
          <Bar start={<button type="button">Back</button>} end={<button type="button">Leave</button>} />
          <button type="button">Tile</button>
        </div>
      );
    }
    Element.prototype.scrollIntoView = () => {};
    const { container } = render(<Shell />);
    place(container.querySelector('.ps-section-bar-items')!, 80, 8, 420, 56);
    place(screen.getByRole('button', { name: 'Back' }), 16, 12, 48, 48);
    place(section('Player'), 80, 8, 120, 56);
    place(section('Streaming'), 208, 8, 150, 56);
    place(section('Music'), 366, 8, 120, 56);
    place(screen.getByRole('button', { name: 'Leave' }), 900, 12, 48, 48);
    const tile = place(screen.getByRole('button', { name: 'Tile' }), 400, 200, 200, 300);
    tile.focus();
    fireEvent.keyDown(tile, { key: 'ArrowUp' });
    expect(document.activeElement).toBe(section('Streaming'));
    fireEvent.keyDown(section('Streaming'), { key: 'ArrowLeft' });
    fireEvent.keyDown(section('Player'), { key: 'ArrowLeft' });
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Back' }));
    section('Music').focus();
    fireEvent.keyDown(section('Music'), { key: 'ArrowRight' });
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Leave' }));
    delete (Element.prototype as { scrollIntoView?: unknown }).scrollIntoView;
  });

  it('forwards its ref, class and attributes', () => {
    const ref = React.createRef<HTMLElement>();
    render(<SectionBar ref={ref} label="Main" items={items} activeKey="music" onSelect={() => {}} className="mine" data-testid="bar" />);
    expect(ref.current).toBe(screen.getByTestId('bar'));
    expect(ref.current!.className).toBe('ps-section-bar mine');
  });

  it('keeps the words for a screen reader when only the icons are drawn', () => {
    render(<Bar iconOnly />);
    expect(section('Streaming').querySelector('.ps-section-bar-label')!.className).toContain('ps-visually-hidden');
    // An item without an icon keeps its word on screen.
    expect(section('Music').querySelector('.ps-section-bar-label')!.className).not.toContain('ps-visually-hidden');
  });
});
