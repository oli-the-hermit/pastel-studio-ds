/**
 * The element of a list's cell that takes the focus, in a row or a grid with one tab stop: the one
 * the list's `tabIndex` reached. That is the cell's child itself, or a button it wraps (a
 * TitleTile with an `action` sits in a frame).
 */
export const cellItem = (cell: Element): HTMLElement | null => cell.querySelector<HTMLElement>('[tabindex]') ?? (cell.firstElementChild as HTMLElement | null);
