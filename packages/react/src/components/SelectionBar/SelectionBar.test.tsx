import React, { createRef } from 'react';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { SelectionBar } from './SelectionBar';

describe('SelectionBar', () => {
  it('is a group named by how many are selected, which it also says as a status', () => {
    render(<SelectionBar label="3 selected" onClear={() => {}} />);
    const bar = screen.getByRole('group', { name: '3 selected' });
    expect(bar.className).toBe('ps-selection-bar');
    expect(within(bar).getByRole('status').textContent).toBe('3 selected');
    expect(bar.querySelector('.ps-selection-bar-actions')).toBeNull();
  });

  it('holds the actions it is given, before the cross that leaves the selection', async () => {
    const user = userEvent.setup();
    const [onLabels, onClear] = [vi.fn(), vi.fn()];
    render(
      <SelectionBar label="2 selected" onClear={onClear}>
        <button type="button" onClick={onLabels}>Labels</button>
        <button type="button">Add to collection</button>
      </SelectionBar>
    );
    const buttons = within(screen.getByRole('group')).getAllByRole('button');
    expect(buttons.map((b) => b.textContent || b.getAttribute('aria-label'))).toEqual(['Labels', 'Add to collection', 'Clear selection']);
    await user.click(buttons[0]);
    expect(onLabels).toHaveBeenCalledTimes(1);
    await user.click(screen.getByRole('button', { name: 'Clear selection' }));
    expect(onClear).toHaveBeenCalledTimes(1);
  });

  it('takes its own word for the cross, a ref, a className and other attributes', () => {
    const ref = createRef<HTMLDivElement>();
    render(<SelectionBar ref={ref} label="1 selected" onClear={() => {}} labels={{ clearSelection: 'Stop selecting' }} className="mine" data-id="7" />);
    expect(screen.getByRole('button', { name: 'Stop selecting' })).toBeTruthy();
    expect(ref.current?.className).toBe('ps-selection-bar mine');
    expect(ref.current?.dataset.id).toBe('7');
  });
});
