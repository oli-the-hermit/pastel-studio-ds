import React, { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { FilterMenu } from './FilterMenu';

type Decade = '1980' | '1990' | '2000';
const decades: { value: Decade; label: string; count?: number }[] = [
  { value: '1980', label: '1980s' },
  { value: '1990', label: '1990s' },
  { value: '2000', label: '2000s' },
];

function Held({ start = [], onChange }: { start?: Decade[]; onChange?: (v: Decade[]) => void }) {
  const [value, setValue] = useState<Decade[]>(start);
  return (
    <FilterMenu
      label="Decade"
      options={decades}
      value={value}
      onChange={(v) => {
        setValue(v);
        onChange?.(v);
      }}
    />
  );
}

describe('FilterMenu', () => {
  it('says what it filters by while nothing is chosen', () => {
    render(<FilterMenu label="Decade" options={decades} value={[]} onChange={() => {}} />);
    const chip = screen.getByRole('button', { name: 'Decade' });
    expect(chip.textContent).toBe('Decade');
    expect(chip.className).toBe('ps-filter-menu');
    expect(chip.getAttribute('aria-expanded')).toBe('false');
  });

  it('opens a ticked list that stays open, and names what is chosen in the options\' order', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Held onChange={onChange} />);
    await user.click(screen.getByRole('button', { name: 'Decade' }));
    const rows = () => screen.getAllByRole('menuitemcheckbox');
    expect(rows().map((r) => [r.textContent, r.getAttribute('aria-checked')])).toEqual([['1980s', 'false'], ['1990s', 'false'], ['2000s', 'false']]);
    await user.click(rows()[2]);
    await user.click(rows()[0]);
    expect(onChange.mock.calls).toEqual([[['2000']], [['1980', '2000']]]);
    // Still open, with the ticks, and the chip says both
    expect(rows().map((r) => r.getAttribute('aria-checked'))).toEqual(['true', 'false', 'true']);
    const chip = screen.getByRole('button', { name: 'Decade: 1980s, 2000s' });
    expect(chip.textContent).toBe('1980s, 2000s');
    expect(chip.className).toContain('is-chosen');
    // A tick taken back
    await user.click(rows()[0]);
    expect(onChange).toHaveBeenLastCalledWith(['2000']);
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('menuitemcheckbox')).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Decade: 2000s' }));
  });

  it('shows how many each value would leave', async () => {
    const user = userEvent.setup();
    render(<FilterMenu label="Decade" options={[{ value: '1990', label: '1990s', count: 12 }, { value: '2000', label: '2000s', count: 0 }]} value={['1990']} onChange={() => {}} />);
    await user.click(screen.getByRole('button', { name: 'Decade: 1990s' }));
    expect(screen.getAllByRole('menuitemcheckbox').map((r) => r.textContent)).toEqual(['1990s12', '2000s0']);
  });

  it('leaves out a chosen value that is no option, and takes a size and a class', () => {
    render(<FilterMenu label="Decade" options={decades} value={['1990', '1890' as Decade]} onChange={() => {}} size="lg" className="mine" />);
    const chip = screen.getByRole('button', { name: 'Decade: 1990s' });
    expect(chip.className).toBe('ps-filter-menu ps-filter-menu--lg is-chosen mine');
  });

  it('puts an option\'s icon before its words and keeps the tick', async () => {
    const user = userEvent.setup();
    const options = [
      { value: 'uhd', label: 'Ultra HD', icon: <b>4K</b> },
      { value: 'hd', label: 'HD', icon: <b>720p</b> },
    ];
    render(<FilterMenu label="Resolution" options={options} value={['uhd']} onChange={() => {}} />);
    await user.click(screen.getByRole('button', { name: 'Resolution: Ultra HD' }));
    const rows = screen.getAllByRole('menuitemcheckbox');
    expect(rows.map((r) => r.querySelector('.ps-menu-item-icon')?.textContent)).toEqual(['4K', '720p']);
    expect(rows.map((r) => r.getAttribute('aria-checked'))).toEqual(['true', 'false']);
    expect(rows[0].querySelector('.ps-menu-item-check')).not.toBeNull();
  });
});
