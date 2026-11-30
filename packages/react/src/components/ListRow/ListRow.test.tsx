import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ListRow } from './ListRow';

describe('ListRow', () => {
  it('is a button named by its title and described by its description', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(<ListRow icon={<svg />} title="Keyboard shortcuts" description="Every key the app knows" onClick={onClick} />);
    const row = screen.getByRole('button', { name: 'Keyboard shortcuts', description: 'Every key the app knows' });
    await user.click(row);
    expect(onClick).toHaveBeenCalled();
  });

  it('shows a picture in the icon’s place, and the icon until there is one', () => {
    const { container, rerender } = render(<ListRow icon={<svg data-testid="icon" />} title="Harbour at dusk" picture="poster.jpg" />);
    expect(container.querySelector('.ps-list-row-picture img')?.getAttribute('src')).toBe('poster.jpg');
    expect(container.querySelector('.ps-list-row-icon')).toBeNull();
    expect(screen.queryByTestId('icon')).toBeNull();
    rerender(<ListRow icon={<svg data-testid="icon" />} title="Harbour at dusk" picture={null} />);
    expect(screen.getByTestId('icon').parentElement?.className).toBe('ps-list-row-picture');
  });

  it('marks a row that leaves the app', () => {
    const { container } = render(<ListRow icon={<svg />} title="Report a problem" external />);
    expect(container.querySelectorAll('.ps-list-row-trail svg')).toHaveLength(1);
  });
});
