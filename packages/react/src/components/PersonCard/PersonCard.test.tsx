import React, { createRef } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { PersonCard } from './PersonCard';

describe('PersonCard', () => {
  it('is a button named by the person and described by their part', async () => {
    const onClick = vi.fn();
    render(<PersonCard name="Mara Lind" part="The lighthouse keeper" onClick={onClick} />);
    await userEvent.click(screen.getByRole('button', { name: 'Mara Lind', description: 'The lighthouse keeper' }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('has no description without a part', () => {
    render(<PersonCard name="Mara Lind" />);
    expect(screen.getByRole('button', { name: 'Mara Lind' }).hasAttribute('aria-describedby')).toBe(false);
  });

  it('shows the portrait, and initials without one or when it fails', () => {
    const { container, rerender } = render(<PersonCard name="Mara Elisabet Lind" image="mara.jpg" />);
    const face = () => container.querySelector('.ps-person-card-face')!;
    const img = face().querySelector('img')!;
    expect(img.getAttribute('src')).toBe('mara.jpg');
    expect(img.getAttribute('alt')).toBe('');
    fireEvent.error(img);
    expect(face().textContent).toBe('ML');
    rerender(<PersonCard name="Mara Elisabet Lind" image="other.jpg" />);
    expect(face().querySelector('img')?.getAttribute('src')).toBe('other.jpg');
    rerender(<PersonCard name="cher" />);
    expect(face().textContent).toBe('C');
  });

  it('forwards its ref, className and attributes, so a MediaRow can give it the tab stop', () => {
    const ref = createRef<HTMLButtonElement>();
    render(<PersonCard ref={ref} name="Mara Lind" className="mine" tabIndex={-1} data-person="1" />);
    expect(ref.current?.className).toBe('ps-person-card mine');
    expect(ref.current?.tabIndex).toBe(-1);
    expect(ref.current?.dataset.person).toBe('1');
    expect(ref.current?.type).toBe('button');
  });
});
