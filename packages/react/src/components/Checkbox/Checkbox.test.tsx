import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Checkbox } from './Checkbox';

describe('Checkbox', () => {
  it('is a native checkbox that reports the new state', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Checkbox checked={false} onChange={onChange} aria-label="Write the draft" />);
    const box = screen.getByRole('checkbox', { name: 'Write the draft' });
    expect(box.classList.contains('ps-checkbox')).toBe(true);
    await user.click(box);
    expect(onChange).toHaveBeenCalledWith(true);
  });

  it('toggles with Space and does nothing while disabled', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const { rerender } = render(<Checkbox checked onChange={onChange} aria-label="Done" />);
    screen.getByRole('checkbox').focus();
    await user.keyboard(' ');
    expect(onChange).toHaveBeenCalledWith(false);
    onChange.mockClear();
    rerender(<Checkbox checked onChange={onChange} aria-label="Done" disabled />);
    await user.click(screen.getByRole('checkbox'));
    expect(onChange).not.toHaveBeenCalled();
  });

  it('forwards the ref and other attributes', () => {
    const ref = React.createRef<HTMLInputElement>();
    render(<Checkbox ref={ref} checked={false} onChange={() => {}} aria-disabled="true" title="Follows its sessions" />);
    expect(ref.current?.getAttribute('aria-disabled')).toBe('true');
    expect(ref.current?.title).toBe('Follows its sessions');
  });
  it('shows a mixed state as the DOM property and checks all when clicked', () => {
    const onChange = vi.fn();
    const { rerender } = render(<Checkbox aria-label="Beach" checked={false} mixed onChange={onChange} />);
    const box = screen.getByRole('checkbox', { name: 'Beach' }) as HTMLInputElement;
    expect(box.indeterminate).toBe(true);
    fireEvent.click(box);
    expect(onChange).toHaveBeenCalledWith(true);
    rerender(<Checkbox aria-label="Beach" checked onChange={onChange} />);
    expect(box.indeterminate).toBe(false);
  });


  it('with a label is one label: a click on the words checks it', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const { container } = render(<Checkbox checked={false} onChange={onChange} label="Skip the extras" className="mine" />);
    const field = container.firstElementChild as HTMLElement;
    expect(field.tagName).toBe('LABEL');
    expect(field.className).toBe('ps-checkbox-field mine');
    const box = screen.getByRole('checkbox', { name: 'Skip the extras' });
    expect(box.className).toBe('ps-checkbox');
    await user.click(screen.getByText('Skip the extras'));
    expect(onChange).toHaveBeenCalledWith(true);
  });

  it('marks a disabled one with its label', () => {
    const { container } = render(<Checkbox checked={false} onChange={() => {}} label="Not available" disabled />);
    expect(container.firstElementChild?.className).toBe('ps-checkbox-field is-disabled');
    expect((screen.getByRole('checkbox', { name: 'Not available' }) as HTMLInputElement).disabled).toBe(true);
  });
});
