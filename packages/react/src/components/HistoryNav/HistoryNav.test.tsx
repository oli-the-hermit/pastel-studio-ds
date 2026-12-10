import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { HistoryNav } from './HistoryNav';

describe('HistoryNav', () => {
  it('names Back by where it goes and goes there', () => {
    const onBack = vi.fn();
    const ref = React.createRef<HTMLDivElement>();
    render(<HistoryNav ref={ref} className="mine" backLabel="Home" onBack={onBack} backShortcut="Alt+←" backProps={{ 'data-back': true }} />);
    expect(ref.current?.className).toBe('ps-history-nav mine');
    const back = screen.getByRole('button', { name: 'Home' });
    expect(back.hasAttribute('data-back')).toBe(true);
    expect(back.getAttribute('aria-keyshortcuts')).toBe('Alt+←');
    fireEvent.click(back);
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('keeps Forward in its place, pressable only with something ahead', () => {
    const onForward = vi.fn();
    const { rerender } = render(<HistoryNav backLabel="Home" onBack={() => {}} />);
    expect((screen.getByRole('button', { name: 'Forward' }) as HTMLButtonElement).disabled).toBe(true);
    rerender(<HistoryNav backLabel="Home" onBack={() => {}} onForward={onForward} forwardProps={{ 'data-forward': true }} />);
    const forward = screen.getByRole('button', { name: 'Forward' }) as HTMLButtonElement;
    expect(forward.disabled).toBe(false);
    expect(forward.hasAttribute('data-forward')).toBe(true);
    fireEvent.click(forward);
    expect(onForward).toHaveBeenCalledTimes(1);
  });

  it('is two bare chevrons without a name, and Back alone when asked', () => {
    const { rerender } = render(<HistoryNav onForward={() => {}} />);
    expect((screen.getByRole('button', { name: 'Back' }) as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByRole('button', { name: 'Forward' }) as HTMLButtonElement).disabled).toBe(false);
    rerender(<HistoryNav backLabel="All albums" onBack={() => {}} forward={false} labels={{ forward: 'Adelante' }} />);
    expect(screen.queryByRole('button', { name: 'Adelante' })).toBeNull();
    expect(screen.getByRole('button', { name: 'All albums' })).toBeTruthy();
  });

  it('has smaller chevrons when asked', () => {
    const { container } = render(<HistoryNav size="sm" onBack={() => {}} onForward={() => {}} />);
    expect(container.firstElementChild?.className).toBe('ps-history-nav ps-history-nav--sm');
    expect(screen.getByRole('button', { name: 'Back' }).className).toContain('ps-icon-button--sm');
    expect(screen.getByRole('button', { name: 'Forward' }).className).toContain('ps-icon-button--sm');
  });
});
