import React from 'react';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { AccountPanel } from './AccountPanel';

const setup = () => {
  const onProfile = vi.fn();
  const onSettings = vi.fn();
  render(<AccountPanel profile={{ name: 'Sam Rivera' }} onProfile={onProfile} items={[{ key: 'settings', label: 'Settings', icon: <svg />, onSelect: onSettings }]} />);
  return { onProfile, onSettings, user: userEvent.setup(), avatar: screen.getByRole('button', { name: 'Sam Rivera' }) };
};

describe('AccountPanel', () => {
  it('opens a panel named by the profile, with the focus on its badge, and Esc gives the focus back', async () => {
    const { user, avatar } = setup();
    expect(screen.queryByRole('dialog')).toBeNull();
    await user.click(avatar);
    expect(avatar.getAttribute('aria-expanded')).toBe('true');
    const badge = within(screen.getByRole('dialog', { name: 'Sam Rivera' })).getByRole('button', { name: 'Sam Rivera' });
    await waitFor(() => expect(document.activeElement).toBe(badge));
    await user.keyboard('{Escape}');
    expect(avatar.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(avatar);
  });

  it('closes when one of its buttons is pressed, and does what it says', async () => {
    const { user, avatar, onProfile, onSettings } = setup();
    await user.click(avatar);
    await user.click(screen.getByRole('button', { name: 'Settings' }));
    expect(onSettings).toHaveBeenCalledTimes(1);
    expect(avatar.getAttribute('aria-expanded')).toBe('false');
    await user.click(avatar);
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Sam Rivera' }));
    expect(onProfile).toHaveBeenCalledTimes(1);
  });
});
