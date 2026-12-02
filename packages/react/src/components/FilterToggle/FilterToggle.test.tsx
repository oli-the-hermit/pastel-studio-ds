import React, { createRef, useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { FilterToggle } from './FilterToggle';

function Held({ onChange }: { onChange?: (on: boolean) => void }) {
  const [on, setOn] = useState(false);
  return (
    <FilterToggle
      label="Saved"
      pressed={on}
      onChange={(next) => {
        setOn(next);
        onChange?.(next);
      }}
    />
  );
}

describe('FilterToggle', () => {
  it('is a toggle button named by its label, off until it is pressed', () => {
    render(<FilterToggle label="Saved" pressed={false} onChange={() => {}} />);
    const chip = screen.getByRole('button', { name: 'Saved' });
    expect(chip.className).toBe('ps-filter-toggle');
    expect(chip.getAttribute('aria-pressed')).toBe('false');
    expect(chip.getAttribute('type')).toBe('button');
  });

  it('turns on and off with a click and with the keyboard', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Held onChange={onChange} />);
    const chip = screen.getByRole('button', { name: 'Saved' });
    await user.click(chip);
    expect(onChange).toHaveBeenLastCalledWith(true);
    expect(chip.getAttribute('aria-pressed')).toBe('true');
    expect(chip.className).toBe('ps-filter-toggle is-pressed');
    await user.keyboard(' ');
    expect(onChange).toHaveBeenLastCalledWith(false);
    await user.keyboard('{Enter}');
    expect(onChange).toHaveBeenLastCalledWith(true);
    expect(onChange).toHaveBeenCalledTimes(3);
  });

  it('shows its count and its icon', () => {
    render(<FilterToggle label="Saved" count={12} icon={<svg data-testid="icon" />} pressed onChange={() => {}} />);
    const chip = screen.getByRole('button', { name: 'Saved 12' });
    expect(chip.querySelector('.ps-filter-toggle-count')?.textContent).toBe('12');
    expect(chip.firstElementChild).toBe(screen.getByTestId('icon'));
  });

  it('takes a size, a ref, a className and other attributes, and an own click that can stop the change', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const ref = createRef<HTMLButtonElement>();
    render(<FilterToggle ref={ref} label="Saved" size="lg" className="mine" data-id="7" pressed={false} onChange={onChange} onClick={(e) => e.preventDefault()} />);
    expect(ref.current?.className).toBe('ps-filter-toggle ps-filter-toggle--lg mine');
    expect(ref.current?.dataset.id).toBe('7');
    await user.click(ref.current!);
    expect(onChange).not.toHaveBeenCalled();
  });
});
