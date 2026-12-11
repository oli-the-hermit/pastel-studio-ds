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

  it('puts its own controls beside its button, in the chevron’s place', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    const onMore = vi.fn();
    const { container } = render(
      <ListRow icon={<svg />} title="Harbour at dusk" description="2001" className="mine" data-row="r1" onClick={onClick} actions={<button type="button" onClick={onMore}>More about Harbour at dusk</button>} />,
    );
    const row = container.firstElementChild as HTMLElement;
    expect(row.tagName).toBe('DIV');
    expect(row.className).toBe('ps-list-row ps-list-row--split mine');
    const main = screen.getByRole('button', { name: 'Harbour at dusk', description: '2001' });
    expect(main.dataset.row).toBe('r1');
    expect(main.querySelector('button')).toBeNull();
    expect(container.querySelector('.ps-list-row-trail')).toBeNull();
    await user.click(screen.getByRole('button', { name: 'More about Harbour at dusk' }));
    expect(onMore).toHaveBeenCalled();
    expect(onClick).not.toHaveBeenCalled();
    await user.click(main);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('keeps the mark of a row that leaves the app beside its controls', () => {
    const { container } = render(<ListRow icon={<svg />} title="Report a problem" external actions={<button type="button">Copy the link</button>} />);
    expect(container.querySelectorAll('.ps-list-row-main .ps-list-row-trail svg')).toHaveLength(1);
  });

  it('only shows, as a div: no button of its own, no chevron', () => {
    const { container } = render(
      <ListRow as="div" role="listitem" icon={<svg />} picture="cover.jpg" pictureShape="square" title="Night ferry" description="night-ferry.flac" actions={<button type="button">Looks right</button>}>
        <span>Two albums share this name</span>
      </ListRow>,
    );
    const row = screen.getByRole('listitem');
    expect(row.tagName).toBe('DIV');
    expect(row.className).toBe('ps-list-row ps-list-row--static');
    expect(screen.getAllByRole('button')).toHaveLength(1);
    expect(container.querySelector('.ps-list-row-trail')).toBeNull();
    expect(container.querySelector('.ps-list-row-picture')?.className).toBe('ps-list-row-picture ps-list-row-picture--square');
    expect(container.querySelector('.ps-list-row-more')?.textContent).toBe('Two albums share this name');
  });
});
