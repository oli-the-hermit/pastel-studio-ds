import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { useSelection } from './useSelection';

const IDS = ['a', 'b', 'c', 'd', 'e'];

describe('useSelection', () => {
  it('ticks and unticks one item at a time, and keeps the list\'s order', () => {
    const { result } = renderHook(() => useSelection(IDS));
    expect(result.current.selected).toEqual([]);
    act(() => result.current.toggle('d'));
    act(() => result.current.toggle('b'));
    expect(result.current.selected).toEqual(['b', 'd']);
    expect([result.current.has('b'), result.current.has('c')]).toEqual([true, false]);
    act(() => result.current.toggle('d'));
    expect(result.current.selected).toEqual(['b']);
  });

  it('takes a range from the item ticked last, in either direction, with that item\'s new state', () => {
    const { result } = renderHook(() => useSelection(IDS));
    act(() => result.current.toggle('b'));
    act(() => result.current.toggle('d', true));
    expect(result.current.selected).toEqual(['b', 'c', 'd']);
    // Back from d to a: a is ticked now, so all between are
    act(() => result.current.toggle('a', true));
    expect(result.current.selected).toEqual(['a', 'b', 'c', 'd']);
    // Unticking with a range unticks what is between
    act(() => result.current.toggle('c', true));
    expect(result.current.selected).toEqual(['d']);
    // With nothing ticked before, a range is the one item
    act(() => result.current.clear());
    act(() => result.current.toggle('c', true));
    expect(result.current.selected).toEqual(['c']);
  });

  it('selects everything listed, or nothing', () => {
    const { result } = renderHook(() => useSelection(IDS));
    act(() => result.current.all());
    expect(result.current.selected).toEqual(IDS);
    act(() => result.current.clear());
    expect(result.current.selected).toEqual([]);
  });

  it('counts only what is still listed', () => {
    const { result, rerender } = renderHook(({ ids }) => useSelection(ids), { initialProps: { ids: IDS } });
    act(() => result.current.all());
    rerender({ ids: ['e', 'a', 'x'] });
    expect(result.current.selected).toEqual(['e', 'a']);
    // The item comes back with the list, still ticked
    rerender({ ids: IDS });
    expect(result.current.selected).toEqual(IDS);
  });
});
