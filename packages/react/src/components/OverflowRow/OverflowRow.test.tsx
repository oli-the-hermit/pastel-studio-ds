import React, { useState } from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FilterChips } from '../FilterChips';
import { SectionBar } from '../SectionBar';
import { SegmentedControl } from '../SegmentedControl';
import { Tabs } from '../Tabs';
import { OverflowRow } from './OverflowRow';

// jsdom lays nothing out: every tab is 100 wide, and the row as wide as `room`.
const TAB = 100;
let room = 300;
const names = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const rect = (left: number, width: number) => ({ left, width, right: left + width, top: 0, bottom: 40, height: 40, x: left, y: 0, toJSON: () => ({}) });
const isRow = (el: Element) => el.classList.contains('ps-overflow-row-items');
const proto = HTMLElement.prototype;

beforeEach(() => {
  room = 300;
  vi.spyOn(proto, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
    if (isRow(this)) return rect(0, room);
    const row = this.parentElement;
    if (!row || !isRow(row)) return rect(0, 0);
    return rect([...row.children].indexOf(this) * TAB - row.scrollLeft, TAB);
  });
  vi.spyOn(proto, 'clientWidth', 'get').mockImplementation(function (this: HTMLElement) { return isRow(this) ? room : 0; });
  vi.spyOn(proto, 'scrollWidth', 'get').mockImplementation(function (this: HTMLElement) { return isRow(this) ? Math.max(room, this.children.length * TAB) : 0; });
  proto.scrollTo = function (this: HTMLElement, to?: ScrollToOptions | number) {
    const max = this.scrollWidth - this.clientWidth;
    this.scrollLeft = Math.max(0, Math.min(max, (to as ScrollToOptions).left ?? 0));
    fireEvent.scroll(this);
  } as typeof proto.scrollTo;
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
  delete (proto as { scrollTo?: unknown }).scrollTo;
});

function Row({ onChoose = () => {}, start = 'a', tabs = names }: { onChoose?: (name: string) => void; start?: string; tabs?: string[] }) {
  const [chosen, setChosen] = useState(start);
  return (
    <OverflowRow data-testid="row">
      {tabs.map((name) => <button key={name} type="button" aria-pressed={name === chosen} onClick={() => { setChosen(name); onChoose(name); }}>{name}</button>)}
    </OverflowRow>
  );
}
const row = () => document.querySelector<HTMLElement>('.ps-overflow-row-items')!;
const arrows = () => [...document.querySelectorAll<HTMLElement>('.ps-overflow-row-arrow')];
const said = () => arrows().map((a) => `${a.classList.contains('is-before') ? '<' : '>'}${a.textContent}`);
const tab = (name: string) => screen.getByRole('button', { name });

describe('OverflowRow', () => {
  it('adds nothing while everything fits', () => {
    render(<Row tabs={['a', 'b', 'c']} />);
    expect(arrows()).toEqual([]);
    expect(screen.getByTestId('row').className).toBe('ps-overflow-row');
  });

  it('says how many are hidden on each side, and its arrows are nobody\'s stop', () => {
    render(<Row />);
    expect(said()).toEqual(['>5']);
    expect(arrows()[0].tabIndex).toBe(-1);
    expect(screen.getAllByRole('button').map((b) => b.textContent)).toEqual(names);
    fireEvent.click(arrows()[0]);
    expect(row().scrollLeft).toBe(210);
    expect(said()).toEqual(['<3', '>3']);
    expect(screen.getByTestId('row').className).toBe('ps-overflow-row is-cut-before is-cut-after');
    fireEvent.click(arrows()[1]);
    fireEvent.click(arrows()[1]);
    expect(row().scrollLeft).toBe(500);
    expect(said()).toEqual(['<5']);
  });

  it('shows the chosen tab from the start, and brings a newly chosen one out from behind an arrow', () => {
    render(<Row start="e" />);
    // "e" ends at 500: with room for an arrow after it.
    expect(row().scrollLeft).toBe(256);
    fireEvent.click(tab('f'));
    expect(row().scrollLeft).toBe(356);
    fireEvent.click(tab('a'));
    expect(row().scrollLeft).toBe(0);
    fireEvent.click(tab('h'));
    expect(row().scrollLeft).toBe(500);
  });

  it('brings the tab the keyboard is on into view, but does not move under a press', () => {
    render(<Row />);
    act(() => tab('d').focus());
    expect(row().scrollLeft).toBe(156);
    act(() => tab('a').focus());
    expect(row().scrollLeft).toBe(0);
    fireEvent.pointerDown(tab('d'), { pointerType: 'mouse', button: 0, clientX: 310 });
    act(() => tab('d').focus());
    expect(row().scrollLeft).toBe(0);
  });

  it('moves with a drag, and the click that ends it chooses nothing', () => {
    vi.useFakeTimers();
    const onChoose = vi.fn();
    render(<Row onChoose={onChoose} />);
    fireEvent(tab('c'), new MouseEvent('pointerdown', { bubbles: true, clientX: 250 }));
    // jsdom's events carry no pointerType: a press it can't name is not taken for a mouse's.
    fireEvent(window, new MouseEvent('pointermove', { clientX: 100 }));
    expect(row().scrollLeft).toBe(0);
    const mouse = (type: string, clientX: number) => Object.assign(new MouseEvent(type, { bubbles: true, clientX }), { pointerType: 'mouse' });
    fireEvent(tab('c'), mouse('pointerdown', 250));
    fireEvent(window, mouse('pointermove', 247));
    expect(row().scrollLeft).toBe(0);
    fireEvent(window, mouse('pointermove', 100));
    expect(row().scrollLeft).toBe(150);
    expect(screen.getByTestId('row').classList.contains('is-dragging')).toBe(true);
    fireEvent(window, mouse('pointerup', 100));
    fireEvent.click(tab('c'));
    expect(onChoose).not.toHaveBeenCalled();
    act(() => { vi.runAllTimers(); });
    expect(screen.getByTestId('row').classList.contains('is-dragging')).toBe(false);
    fireEvent.click(tab('c'));
    expect(onChoose).toHaveBeenCalledWith('c');
  });

  it('takes the wheel only while there is somewhere to go', () => {
    render(<Row />);
    expect(fireEvent.wheel(row(), { deltaY: -50 })).toBe(true);
    expect(fireEvent.wheel(row(), { deltaY: 120 })).toBe(false);
    expect(row().scrollLeft).toBe(120);
    expect(fireEvent.wheel(row(), { deltaY: 120, ctrlKey: true })).toBe(true);
    row().scrollLeft = 500;
    expect(fireEvent.wheel(row(), { deltaY: 120 })).toBe(true);
  });

  it('is how Tabs, SegmentedControl, FilterChips and SectionBar draw their row', () => {
    const options = names.map((value) => ({ value, label: value }));
    const items = names.map((key) => ({ key, label: key }));
    const all = [
      <Tabs key="1" tabs={items} value="e" onChange={() => {}} ariaLabel="Parts"><p /></Tabs>,
      <SegmentedControl key="2" options={options} value="e" onChange={() => {}} ariaLabel="Parts" />,
      <FilterChips key="3" options={options} value="e" onChange={() => {}} ariaLabel="Parts" />,
      <SectionBar key="4" items={items} activeKey="e" onSelect={() => {}} label="Parts" />,
    ];
    for (const widget of all) {
      const { unmount } = render(widget);
      expect(row().scrollLeft).toBe(256);
      expect(said()).toEqual(['<3', '>3']);
      unmount();
    }
  });
});
