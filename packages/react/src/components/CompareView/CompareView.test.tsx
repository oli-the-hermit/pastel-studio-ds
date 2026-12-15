import React, { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { Modal } from '../Modal';
import { CompareView, type CompareItem, type CompareMark, type CompareViewProps } from './CompareView';

const base = { format: 'JPEG', modified: '2026-03-14T10:20:00Z', folder: 'Pictures/Coast' };
const items: CompareItem[] = [
  { key: 'a', src: 'a.jpg', name: 'Harbour.jpg', width: 4000, height: 3000, size: 4_404_019, ...base },
  { key: 'b', src: 'b.jpg', name: 'Harbour (1).jpg', width: 2000, height: 1500, size: 1_200_000, ...base, format: 'jpeg', folder: 'Downloads' },
  { key: 'c', src: 'c.jpg', name: 'Harbour copy.jpg', width: 4000, height: 3000, size: 4_404_019, ...base, protected: true },
];

function setup(props: Partial<CompareViewProps> = {}) {
  const handlers = { onMarkChange: vi.fn(), onOpen: vi.fn(), onClose: vi.fn(), onIndicesChange: vi.fn() };
  const utils = render(<CompareView items={items.slice(0, 2)} {...handlers} {...props} />);
  const root = screen.getByRole('region', { name: props.labels?.compare ?? 'Compare' });
  const canvases = () => Array.from(root.querySelectorAll<HTMLElement>('.ps-compare-view-canvas'));
  const side = (name: 'Left' | 'Right') => screen.getByRole('region', { name: new RegExp(`^${name}: `) });
  return { ...utils, ...handlers, root, canvases, side };
}

const fact = (section: HTMLElement, id: string) => section.querySelector<HTMLElement>(`[data-fact="${id}"]`)!;

afterEach(() => vi.restoreAllMocks());

describe('CompareView', () => {
  it('shows both files with their facts and takes focus', () => {
    const { root, side } = setup();
    expect(document.activeElement).toBe(root);
    expect(screen.getByRole('img', { name: 'Harbour.jpg' })).toBeTruthy();
    expect(screen.getByRole('img', { name: 'Harbour (1).jpg' })).toBeTruthy();
    expect(within(side('Left')).getByText('4000 × 3000')).toBeTruthy();
    expect(within(side('Right')).getByText('2000 × 1500')).toBeTruthy();
    expect(within(side('Right')).getByText('Downloads')).toBeTruthy();
    // The exact size is a hover away.
    expect(fact(side('Left'), 'size').querySelector('dd')!.title).toMatch(/4,404,019|4\.404\.019|4 404 019/);
  });

  describe('marking', () => {
    it('keeps and removes from the buttons, and the same button again clears the mark', () => {
      const { side, onMarkChange, rerender } = setup();
      fireEvent.click(within(side('Left')).getByRole('button', { name: 'Keep' }));
      expect(onMarkChange).toHaveBeenLastCalledWith('a', 'keep');
      fireEvent.click(within(side('Right')).getByRole('button', { name: 'Remove' }));
      expect(onMarkChange).toHaveBeenLastCalledWith('b', 'remove');

      rerender(<CompareView items={items.slice(0, 2)} marked={{ a: 'keep', b: 'remove' }} onMarkChange={onMarkChange} />);
      const keep = within(side('Left')).getByRole('button', { name: 'Keep' });
      expect(keep.getAttribute('aria-pressed')).toBe('true');
      expect(side('Left').classList.contains('is-keep')).toBe(true);
      expect(side('Right').classList.contains('is-remove')).toBe(true);
      fireEvent.click(keep);
      expect(onMarkChange).toHaveBeenLastCalledWith('a', undefined);
    });

    it('works as a controlled pair with the app holding the marks', () => {
      function App() {
        const [marked, setMarked] = useState<Record<string, CompareMark | undefined>>({});
        return <CompareView items={items.slice(0, 2)} marked={marked} onMarkChange={(key, mark) => setMarked((m) => ({ ...m, [key]: mark }))} />;
      }
      render(<App />);
      const root = screen.getByRole('region', { name: 'Compare' });
      fireEvent.keyDown(root, { key: 'k' });
      expect(screen.getByRole('region', { name: /^Left: / }).classList.contains('is-keep')).toBe(true);
      fireEvent.keyDown(root, { key: 'ArrowRight' });
      fireEvent.keyDown(root, { key: 'Delete' });
      expect(screen.getByRole('region', { name: /^Right: / }).classList.contains('is-remove')).toBe(true);
    });

    it('hands a side\'s file to the viewer with Open', () => {
      const { side, onOpen } = setup();
      fireEvent.click(within(side('Right')).getByRole('button', { name: 'Open' }));
      expect(onOpen).toHaveBeenCalledWith('right', items[1]);
    });

    it('leaves Open out without onOpen', () => {
      setup({ onOpen: undefined });
      expect(screen.queryByRole('button', { name: 'Open' })).toBeNull();
    });
  });

  describe('protected files', () => {
    it('show a lock, and their Remove can\'t be pressed, by click or by key', () => {
      const { root, side, onMarkChange } = setup({ items, leftIndex: 2, rightIndex: 0 });
      const left = side('Left');
      expect(within(left).getByText('Protected')).toBeTruthy();
      const remove = within(left).getByRole('button', { name: 'Remove' }) as HTMLButtonElement;
      expect(remove.disabled).toBe(true);
      fireEvent.click(remove);
      fireEvent.keyDown(root, { key: 'r' });
      fireEvent.keyDown(root, { key: 'Delete' });
      expect(onMarkChange).not.toHaveBeenCalled();
      // Keep still works.
      fireEvent.keyDown(root, { key: 'k' });
      expect(onMarkChange).toHaveBeenCalledWith('c', 'keep');
    });
  });

  describe('differences', () => {
    it('highlights what differs on both sides and leaves what matches alone', () => {
      const { side } = setup();
      for (const s of [side('Left'), side('Right')]) {
        expect(fact(s, 'resolution').classList.contains('is-different')).toBe(true);
        expect(fact(s, 'size').classList.contains('is-different')).toBe(true);
        expect(fact(s, 'folder').classList.contains('is-different')).toBe(true);
        // JPEG and jpeg are the same format.
        expect(fact(s, 'format').classList.contains('is-different')).toBe(false);
        expect(fact(s, 'modified').classList.contains('is-different')).toBe(false);
      }
      expect(within(fact(side('Left'), 'resolution')).getByText('(Different)', { exact: false })).toBeTruthy();
    });

    it('marks the higher resolution and the larger file, on that side only', () => {
      const { side } = setup();
      expect(within(fact(side('Left'), 'resolution')).getByText('Higher resolution')).toBeTruthy();
      expect(within(fact(side('Left'), 'size')).getByText('Larger file')).toBeTruthy();
      expect(within(side('Right')).queryByText('Higher resolution')).toBeNull();
      expect(within(side('Right')).queryByText('Larger file')).toBeNull();
    });

    it('marks nothing when the two match', () => {
      const { side } = setup({ items, leftIndex: 0, rightIndex: 2 });
      expect(side('Left').querySelectorAll('.is-different')).toHaveLength(0);
      expect(screen.queryByText('Higher resolution')).toBeNull();
    });
  });

  describe('synced zoom', () => {
    it('zooms both pictures together from the keys, the zoom box and the wheel on either side', () => {
      const { root, canvases } = setup();
      const scales = () => canvases().map((c) => /scale\(([\d.]+)\)/.exec(c.style.transform)![1]);
      expect(scales()).toEqual(['1', '1']);
      fireEvent.keyDown(root, { key: '=', ctrlKey: true });
      expect(scales()).toEqual(['1.25', '1.25']);
      fireEvent.click(screen.getByRole('button', { name: 'Zoom in' }));
      expect(scales()).toEqual(['1.5625', '1.5625']);
      // The right stage forwards its wheel to the shared zoom.
      fireEvent.wheel(root.querySelector('[data-side="right"]')!, { deltaY: 100 });
      expect(scales()).toEqual(['1.25', '1.25']);
      fireEvent.keyDown(root, { key: '0', ctrlKey: true });
      expect(scales()).toEqual(['1', '1']);
    });

    it('pans both pictures together from a drag on either side', () => {
      // Two 400 × 300 stages, side by side: the 4000 × 3000 picture fits at a tenth.
      vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
        const left = this.dataset.side === 'right' ? 410 : 0;
        return { x: left, y: 0, left, top: 0, width: 400, height: 300, right: left + 400, bottom: 300, toJSON: () => ({}) } as DOMRect;
      });
      const { root, canvases } = setup();
      fireEvent.keyDown(root, { key: '=', ctrlKey: true });
      fireEvent.keyDown(root, { key: '=', ctrlKey: true });
      const stage = root.querySelector<HTMLElement>('[data-side="right"]')!;
      fireEvent.pointerDown(stage, { pointerId: 1, button: 0, clientX: 600, clientY: 150 });
      fireEvent.pointerMove(stage, { pointerId: 1, clientX: 640, clientY: 170 });
      fireEvent.pointerUp(stage, { pointerId: 1 });
      const [a, b] = canvases().map((c) => c.style.transform);
      expect(a).toContain('translate(40px, 20px)');
      expect(b).toBe(a);
    });

    it('goes back to fitted when the group changes', () => {
      const { root, canvases, rerender } = setup();
      fireEvent.keyDown(root, { key: '+' });
      expect(canvases()[0].style.transform).toContain('scale(1.25)');
      rerender(<CompareView items={[items[2], items[0]]} />);
      expect(canvases()[0].style.transform).toContain('scale(1)');
    });
  });

  describe('keyboard', () => {
    it('switches the active side with the arrows, and K and R act on it', () => {
      const { root, side, onMarkChange } = setup();
      expect(side('Left').classList.contains('is-active')).toBe(true);
      fireEvent.keyDown(root, { key: 'ArrowRight' });
      expect(side('Right').classList.contains('is-active')).toBe(true);
      expect(side('Left').classList.contains('is-active')).toBe(false);
      fireEvent.keyDown(root, { key: 'K' });
      expect(onMarkChange).toHaveBeenLastCalledWith('b', 'keep');
      fireEvent.keyDown(root, { key: 'ArrowLeft' });
      fireEvent.keyDown(root, { key: 'r' });
      expect(onMarkChange).toHaveBeenLastCalledWith('a', 'remove');
    });

    it('closes on Escape and the close button', () => {
      const { root, onClose } = setup();
      fireEvent.keyDown(root, { key: 'Escape' });
      fireEvent.click(screen.getByRole('button', { name: 'Close' }));
      expect(onClose).toHaveBeenCalledTimes(2);
    });

    it('leaves alone keys already taken, typed, or with Alt', () => {
      const { root, onMarkChange, onClose } = setup();
      const taken = new KeyboardEvent('keydown', { key: 'k', bubbles: true, cancelable: true });
      taken.preventDefault();
      root.dispatchEvent(taken);
      fireEvent.keyDown(root, { key: 'k', altKey: true });
      expect(onMarkChange).not.toHaveBeenCalled();
      expect(onClose).not.toHaveBeenCalled();
    });

    it('doesn\'t swallow keys while a modal is open over it', () => {
      const onModalClose = vi.fn();
      const { onMarkChange, onClose } = setup();
      render(<Modal isOpen title="Remove 3 files?" onClose={onModalClose} dismissible><input aria-label="Reason" /></Modal>);
      const field = screen.getByRole('textbox', { name: 'Reason' });
      fireEvent.keyDown(field, { key: 'k' });
      fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Delete' });
      fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
      expect(onMarkChange).not.toHaveBeenCalled();
      expect(onClose).not.toHaveBeenCalled();
      expect(onModalClose).toHaveBeenCalledTimes(1);
    });
  });

  describe('groups', () => {
    it('shows the group\'s place, and previous and next group, disabled without handlers', () => {
      const onNextGroup = vi.fn();
      setup({ group: { current: 3, total: 41 }, onNextGroup });
      expect(screen.getByText('Group 3 of 41')).toBeTruthy();
      expect((screen.getByRole('button', { name: 'Previous group' }) as HTMLButtonElement).disabled).toBe(true);
      fireEvent.click(screen.getByRole('button', { name: 'Next group' }));
      expect(onNextGroup).toHaveBeenCalledTimes(1);
    });

    it('has no member strip for a pair', () => {
      setup();
      expect(screen.queryByRole('group', { name: 'Files in this group' })).toBeNull();
    });

    it('picks a member for the active side from the strip, and swaps when it is the other side\'s', () => {
      const { root, onIndicesChange } = setup({ items });
      const strip = screen.getByRole('group', { name: 'Files in this group' });
      const members = within(strip).getAllByRole('button');
      expect(members.map((m) => m.getAttribute('aria-pressed'))).toEqual(['true', 'true', 'false']);
      fireEvent.click(members[2]);
      expect(onIndicesChange).toHaveBeenLastCalledWith(2, 1);
      expect(screen.getByRole('region', { name: 'Left: Harbour copy.jpg' })).toBeTruthy();
      fireEvent.keyDown(root, { key: 'ArrowRight' });
      fireEvent.click(within(strip).getByRole('button', { name: /^Harbour copy\.jpg/ }));
      expect(onIndicesChange).toHaveBeenLastCalledWith(1, 2);
      expect(screen.getByRole('region', { name: 'Right: Harbour copy.jpg' })).toBeTruthy();
    });

    it('follows leftIndex and rightIndex when they are given', () => {
      const { onIndicesChange } = setup({ items, leftIndex: 1, rightIndex: 2 });
      expect(screen.getByRole('region', { name: 'Left: Harbour (1).jpg' })).toBeTruthy();
      fireEvent.click(within(screen.getByRole('group', { name: 'Files in this group' })).getByRole('button', { name: /^Harbour\.jpg/ }));
      expect(onIndicesChange).toHaveBeenCalledWith(0, 2);
      // Controlled: unchanged until the app passes the new indexes.
      expect(screen.getByRole('region', { name: 'Left: Harbour (1).jpg' })).toBeTruthy();
    });
  });

  describe('swipe', () => {
    it('lays one picture over the other with a divider moved by its keys, which keep their arrows', () => {
      const { root, side } = setup();
      fireEvent.click(screen.getByRole('button', { name: 'Swipe' }));
      expect(root.classList.contains('is-swipe')).toBe(true);
      const divider = screen.getByRole('slider', { name: 'Divider' });
      expect(divider.getAttribute('aria-valuenow')).toBe('50');
      fireEvent.keyDown(divider, { key: 'ArrowRight' });
      expect(divider.getAttribute('aria-valuenow')).toBe('55');
      // The arrow moved the divider, not the active side.
      expect(side('Left').classList.contains('is-active')).toBe(true);
      fireEvent.keyDown(divider, { key: 'Home' });
      expect(divider.getAttribute('aria-valuenow')).toBe('0');
      const stage = root.querySelector<HTMLElement>('.ps-compare-view-stage')!;
      expect(stage.style.getPropertyValue('--ps-compare-view-split')).toBe('0%');
      // Both pictures still zoom together.
      fireEvent.keyDown(root, { key: '+' });
      expect(root.querySelectorAll('.ps-compare-view-canvas')).toHaveLength(2);
      for (const c of root.querySelectorAll<HTMLElement>('.ps-compare-view-canvas')) expect(c.style.transform).toContain('scale(1.25)');
    });
  });

  it('takes its words from labels', () => {
    setup({ labels: { compare: 'Comparer', compareKeep: 'Garder', compareGroupOf: 'Groupe {current} sur {total}' }, group: { current: 1, total: 2 } });
    expect(screen.getByRole('region', { name: 'Comparer' })).toBeTruthy();
    expect(screen.getAllByRole('button', { name: 'Garder' })).toHaveLength(2);
    expect(screen.getByText('Groupe 1 sur 2')).toBeTruthy();
  });
});
