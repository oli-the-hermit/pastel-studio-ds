import { useCallback, useMemo, useRef, useState } from 'react';

export interface Selection {
  /** The ids selected, in the order of `ids`. */
  selected: readonly string[];
  has: (id: string) => boolean;
  /**
   * A click on an item: ticks or unticks it. With `range` (Shift held) everything between the item
   * ticked last and this one takes this one's new state.
   */
  toggle: (id: string, range?: boolean) => void;
  /** Everything listed. */
  all: () => void;
  /** Nothing. */
  clear: () => void;
}

/**
 * Which of a list's items are selected, for a grid whose tiles are ticked one by one: a click
 * toggles, Shift-click takes a range, and an item that leaves the list leaves the selection.
 * `ids` is the list as it is shown, in order.
 */
export function useSelection(ids: readonly string[]): Selection {
  const [picked, setPicked] = useState<ReadonlySet<string>>(() => new Set());
  const anchor = useRef<string | null>(null);
  // Only what is still listed counts: a filter that hides an item takes it out of what is acted on.
  const selected = useMemo(() => ids.filter((id) => picked.has(id)), [ids, picked]);
  const has = useCallback((id: string) => picked.has(id), [picked]);

  const toggle = useCallback(
    (id: string, range = false) => {
      // Read now: the change below is worked out later, when this item is the one ticked last.
      const last = anchor.current;
      setPicked((before) => {
        const next = new Set(before);
        const on = !before.has(id);
        const [from, to] = [last === null ? -1 : ids.indexOf(last), ids.indexOf(id)];
        const between = range && from >= 0 && to >= 0 ? ids.slice(Math.min(from, to), Math.max(from, to) + 1) : [id];
        for (const each of between) {
          if (on) next.add(each);
          else next.delete(each);
        }
        return next;
      });
      anchor.current = id;
    },
    [ids],
  );
  const all = useCallback(() => setPicked(new Set(ids)), [ids]);
  const clear = useCallback(() => {
    anchor.current = null;
    setPicked(new Set());
  }, []);

  return { selected, has, toggle, all, clear };
}
