import React, { useState } from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Combobox, type ComboboxOption, type ComboboxProps } from './Combobox';

const folders: ComboboxOption[] = [
  { id: 'p', label: 'Photos', detail: 'D:\\Photos', value: 'D:\\Photos', group: 'Folders' },
  { id: 'pr', label: 'Projects', detail: 'D:\\Projects', value: 'D:\\Projects', group: 'Folders' },
  { id: 'm', label: 'Music', detail: 'E:\\Music', value: 'E:\\Music', group: 'Pinned' },
];
const recent = { label: 'Recent', items: [{ id: 'r1', label: 'D:\\Art', value: 'D:\\Art' }] };

function Harness(props: Partial<ComboboxProps> & { initial?: string }) {
  const { initial = '', ...rest } = props;
  const [value, setValue] = useState(initial);
  const suggestions = value ? folders.filter((f) => f.label.toLowerCase().startsWith(value.toLowerCase().replace(/^d:\\?/, ''))) : [];
  return <Combobox value={value} onChange={setValue} suggestions={suggestions} recent={recent} placeholder="e.g. D:\Photos\2026" {...rest} />;
}

const input = () => screen.getByRole('combobox') as HTMLInputElement;
const options = () => screen.queryAllByRole('option').map((o) => o.textContent);

describe('Combobox', () => {
  it('shows its example as a placeholder, gone while there is text and back when it is empty', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    expect(input().placeholder).toBe('e.g. D:\\Photos\\2026');
    expect(input().getAttribute('aria-label')).toBe('e.g. D:\\Photos\\2026');
    await user.type(input(), 'P');
    expect(input().value).toBe('P');
    await user.clear(input());
    expect(input().value).toBe('');
  });

  it('does not open on focus alone; a click, ↓ or typing opens it', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    act(() => input().focus());
    expect(input().getAttribute('aria-expanded')).toBe('false');
    expect(options()).toEqual([]);
    await user.click(input());
    expect(options()).toEqual(['D:\\Art']);
    await user.keyboard('{Escape}');
    expect(input().getAttribute('aria-expanded')).toBe('false');
    await user.keyboard('{ArrowDown}');
    expect(input().getAttribute('aria-expanded')).toBe('true');
    await user.keyboard('{Escape}');
    await user.type(input(), 'p');
    expect(options()).toEqual(['PhotosD:\\Photos', 'ProjectsD:\\Projects']);
  });

  it('stays closed when the text is written from elsewhere, as an on-screen keyboard does', () => {
    render(
      <>
        <Harness />
        <button type="button">A key</button>
      </>,
    );
    screen.getByRole('button', { name: 'A key' }).focus();
    fireEvent.change(input(), { target: { value: 'P' } });
    expect(input().value).toBe('P');
    expect(screen.queryByRole('listbox')).toBeNull();
    // Typed in the field itself, it opens as always.
    input().focus();
    fireEvent.change(input(), { target: { value: 'Ph' } });
    expect(options().length).toBe(1);
  });

  it('Tab into the field leaves the list closed', async () => {
    const user = userEvent.setup();
    render(
      <>
        <button>Before</button>
        <Harness />
      </>
    );
    screen.getByText('Before').focus();
    await user.tab();
    expect(document.activeElement).toBe(input());
    expect(input().getAttribute('aria-expanded')).toBe('false');
  });

  it('openOnFocus opens the list as soon as the field has focus', () => {
    render(<Harness openOnFocus />);
    act(() => input().focus());
    expect(input().getAttribute('aria-expanded')).toBe('true');
    expect(options()).toEqual(['D:\\Art']);
  });

  it('offers recent items while empty, and suggestions in groups as you type', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(input());
    expect(options()).toEqual(['D:\\Art']);
    expect(screen.getByRole('group', { name: 'Recent' })).toBeTruthy();
    await user.type(input(), 'p');
    expect(options()).toEqual(['PhotosD:\\Photos', 'ProjectsD:\\Projects']);
    expect(screen.getByRole('group', { name: 'Folders' })).toBeTruthy();
    expect(input().getAttribute('aria-expanded')).toBe('true');
  });

  it('moves with the arrows, then Enter picks the highlighted suggestion', async () => {
    const user = userEvent.setup();
    const onPick = vi.fn();
    render(<Harness onPick={onPick} />);
    await user.type(input(), 'p');
    await user.keyboard('{ArrowDown}{ArrowDown}');
    const active = screen.getAllByRole('option')[1];
    expect(input().getAttribute('aria-activedescendant')).toBe(active.id);
    expect(active.getAttribute('aria-selected')).toBe('true');
    await user.keyboard('{Enter}');
    expect(onPick).toHaveBeenCalledWith(folders[1]);
    expect(input().getAttribute('aria-expanded')).toBe('false');
  });

  it('without onPick, picking fills the field with the suggestion', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.type(input(), 'ph');
    await user.click(screen.getByRole('option'));
    expect(input().value).toBe('D:\\Photos');
  });

  it('Tab completes the field and stays in it', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.type(input(), 'pr');
    await user.keyboard('{ArrowDown}{Tab}');
    expect(input().value).toBe('D:\\Projects');
    expect(document.activeElement).toBe(input());
  });

  it('Enter with nothing highlighted submits the text as typed', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<Harness onSubmit={onSubmit} />);
    await user.type(input(), 'Z:\\Nowhere{Enter}');
    expect(onSubmit).toHaveBeenCalledWith('Z:\\Nowhere');
  });

  it('Escape closes the list first, then clears, and never reaches what is around it', async () => {
    const user = userEvent.setup();
    const behind = vi.fn();
    window.addEventListener('keydown', behind);
    render(<Harness />);
    await user.type(input(), 'p');
    await user.keyboard('{Escape}');
    expect(input().getAttribute('aria-expanded')).toBe('false');
    expect(input().value).toBe('p');
    await user.keyboard('{Escape}');
    expect(input().value).toBe('');
    window.removeEventListener('keydown', behind);
    expect(behind.mock.calls.filter(([e]) => (e as KeyboardEvent).key === 'Escape')).toHaveLength(0);
  });

  it('fetches suggestions after the typing pauses, and drops a stale answer', async () => {
    vi.useFakeTimers();
    const answers: Record<string, (o: ComboboxOption[]) => void> = {};
    const load = vi.fn((text: string) => new Promise<ComboboxOption[]>((resolve) => (answers[text] = resolve)));
    const { rerender } = render(<Combobox value="" onChange={() => {}} loadSuggestions={load} placeholder="Search folders" variant="search" openOnFocus />);
    act(() => input().focus());
    rerender(<Combobox value="ph" onChange={() => {}} loadSuggestions={load} placeholder="Search folders" variant="search" openOnFocus />);
    act(() => void vi.advanceTimersByTime(150));
    rerender(<Combobox value="pho" onChange={() => {}} loadSuggestions={load} placeholder="Search folders" variant="search" openOnFocus />);
    act(() => void vi.advanceTimersByTime(150));
    expect(load.mock.calls.map(([t]) => t)).toEqual(['ph', 'pho']);
    await act(async () => answers.ph([{ id: 'old', label: 'Old answer' }]));
    expect(options()).toEqual([]);
    await act(async () => answers.pho([{ id: 'p', label: 'Photos' }]));
    expect(options()).toEqual(['Photos']);
    vi.useRealTimers();
  });

  describe('when the suggestions change', () => {
    const field = (props: Partial<ComboboxProps>) => (
      <Combobox value="" onChange={() => {}} placeholder="Folder" onPick={props.onPick} onSubmit={props.onSubmit} {...props} />
    );

    // A dialog that draws again (a clock, a load finishing) passes a new `recent` with the same places.
    it('keeps the highlight when the parent passes the same recent places again', async () => {
      const user = userEvent.setup();
      const onPick = vi.fn();
      const onSubmit = vi.fn();
      const places = () => ({ label: 'Recent', items: [{ id: 'r1', label: 'D:\\Art' }, { id: 'r2', label: 'D:\\Music' }] });
      const { rerender } = render(field({ recent: places(), onPick, onSubmit }));
      await user.click(input());
      await user.keyboard('{ArrowDown}{ArrowDown}');
      rerender(field({ recent: places(), onPick, onSubmit }));
      expect(screen.getAllByRole('option')[1].getAttribute('aria-selected')).toBe('true');
      await user.keyboard('{Enter}');
      expect(onPick.mock.calls.map(([o]) => o.id)).toEqual(['r2']);
      expect(onSubmit).not.toHaveBeenCalled();
    });

    it('keeps the highlight on its suggestion through a new order or a new one above, and drops it when it goes', async () => {
      const user = userEvent.setup();
      const onPick = vi.fn();
      const onSubmit = vi.fn();
      const show = (list: ComboboxOption[]) => field({ value: 'p', suggestions: list, onPick, onSubmit });
      const { rerender } = render(show(folders));
      await user.click(input());
      await user.keyboard('{ArrowDown}{ArrowDown}');
      rerender(show([...folders].reverse()));
      rerender(show([{ id: 'n', label: 'New' }, ...folders]));
      expect(screen.getByRole('option', { selected: true }).textContent).toContain('Projects');
      await user.keyboard('{ArrowDown}');
      expect(screen.getByRole('option', { selected: true }).textContent).toContain('Music');
      await user.keyboard('{ArrowUp}{Enter}');
      expect(onPick.mock.calls.map(([o]) => o.id)).toEqual(['pr']);
      await user.click(input());
      await user.keyboard('{ArrowDown}');
      rerender(show(folders.slice(1)));
      rerender(show([]));
      rerender(show(folders.slice(1)));
      expect(screen.queryByRole('option', { selected: true })).toBeNull();
      await user.keyboard('{Enter}');
      expect(onSubmit).toHaveBeenCalledWith('p');
    });
  });

  it('holds a button at its end, and the search pill clears', async () => {
    const user = userEvent.setup();
    const onBrowse = vi.fn();
    render(
      <Harness
        variant="search"
        initial="photos"
        endAdornment={<button type="button" onClick={onBrowse}>Browse</button>}
      />
    );
    await user.click(screen.getByRole('button', { name: 'Browse' }));
    expect(onBrowse).toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Clear search' }));
    expect(input().value).toBe('');
  });

  it('shows a portrait in the icon\'s place, and keeps the place until there is one', async () => {
    const suggestions = [
      { id: 'a', label: 'Midnight Ferry', picture: 'poster.jpg', icon: <i data-testid="film" /> },
      { id: 'b', label: 'Mara Lind', picture: null, icon: <i data-testid="person" /> },
      { id: 'c', label: 'Plain', icon: <i data-testid="plain" /> },
    ];
    render(<Combobox value="m" onChange={() => {}} suggestions={suggestions} ariaLabel="Search" />);
    await userEvent.click(screen.getByRole('combobox'));
    const [film, person, plain] = screen.getAllByRole('option');
    expect(film.querySelector('.ps-combobox-option-picture img')?.getAttribute('src')).toBe('poster.jpg');
    expect(screen.queryByTestId('film')).toBeNull();
    expect(person.querySelector('.ps-combobox-option-picture')?.contains(screen.getByTestId('person'))).toBe(true);
    expect(plain.querySelector('.ps-combobox-option-picture')).toBeNull();
    expect(film.textContent).toBe('Midnight Ferry');
  });
});
