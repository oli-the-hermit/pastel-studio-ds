import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { UpNextCard } from './UpNextCard';

describe('UpNextCard', () => {
  it('says what plays next and when, and plays it or leaves it', async () => {
    const onPlay = vi.fn();
    const onCancel = vi.fn();
    const { container } = render(<UpNextCard title="Secrets" overline="Season 1 · Episode 4" seconds={5} onPlay={onPlay} onCancel={onCancel} />);
    expect(screen.getByRole('region', { name: 'Secrets' })).toBeTruthy();
    expect(screen.getByText('Plays in 5 s')).toBeTruthy();
    expect(container.querySelector<HTMLElement>('.ps-up-next-card-bar-fill')!.style.width).toBe('50%');
    await userEvent.click(screen.getByRole('button', { name: 'Play now' }));
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onPlay).toHaveBeenCalledTimes(1);
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('does not read the seconds out: they are outside the status', () => {
    render(<UpNextCard title="Secrets" seconds={5} onPlay={() => {}} />);
    expect(screen.getByRole('status').textContent).toBe('Up nextSecrets');
  });

  it('asks in place of counting', () => {
    const { container } = render(<UpNextCard title="Secrets" seconds={5} question="Are you still watching?" onPlay={() => {}} labels={{ playNow: 'Keep watching' }} />);
    expect(screen.getByText('Are you still watching?')).toBeTruthy();
    expect(screen.queryByText(/Plays in/)).toBeNull();
    expect(container.querySelector('.ps-up-next-card-bar')).toBeNull();
    expect(screen.getByRole('button', { name: 'Keep watching' })).toBeTruthy();
  });
});
