import React, { createRef } from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Notice } from './Notice';

describe('Notice', () => {
  it('is a note with its sentence and the tone’s own mark', () => {
    const { container } = render(<Notice tone="warning">This match is not sure.</Notice>);
    const note = screen.getByRole('note');
    expect(note.className).toBe('ps-notice ps-notice--warning');
    expect(note.textContent).toBe('This match is not sure.');
    expect(container.querySelectorAll('.ps-notice-icon svg')).toHaveLength(1);
    expect(container.querySelector('.ps-notice-icon')?.getAttribute('aria-hidden')).toBe('true');
  });

  it('has what to do about it at its end', () => {
    render(<Notice actions={<button type="button">Looks right</button>}>This match is not sure.</Notice>);
    expect(screen.getByRole('button', { name: 'Looks right' }).parentElement?.className).toBe('ps-notice-actions');
  });

  it('takes another mark, or none', () => {
    const { container, rerender } = render(<Notice icon={<svg data-testid="mine" />}>a</Notice>);
    expect(screen.getByTestId('mine')).toBeTruthy();
    rerender(<Notice icon={false}>a</Notice>);
    expect(container.querySelector('.ps-notice-icon')).toBeNull();
  });

  it('can be a status, and forwards its ref, className and other attributes', () => {
    const ref = createRef<HTMLDivElement>();
    render(<Notice ref={ref} role="status" tone="success" className="mine" data-note="n1">Saved.</Notice>);
    expect(screen.getByRole('status')).toBe(ref.current);
    expect(ref.current?.className).toBe('ps-notice ps-notice--success mine');
    expect(ref.current?.dataset.note).toBe('n1');
  });
});
