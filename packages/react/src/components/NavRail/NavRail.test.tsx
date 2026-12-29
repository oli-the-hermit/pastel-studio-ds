import React from 'react';
import { act, render, renderHook, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { NavRail, type NavRailItem, type NavRailSection } from './NavRail';
import { useDrawer } from './useDrawer';
import { tooltipText } from '../../lib/tooltipTesting';

const items: NavRailItem[] = [
  { key: 'home', label: 'Home', icon: <svg /> },
  { key: 'rewards', label: 'Rewards', icon: <svg />, badge: 2, badgeLabel: '2 ready to claim' },
];
const brand = { mark: <svg />, name: 'Focus Space' };

describe('NavRail', () => {
  it('gives a footer function whether the drawer is expanded', () => {
    const footer = vi.fn(({ expanded }: { expanded: boolean }) => <span>{expanded ? 'Sam Rivera' : 'SR'}</span>);
    const { rerender } = render(<NavRail label="Main" items={items} activeKey="home" onSelect={() => {}} footer={footer} />);
    expect(screen.getByText('SR')).toBeTruthy();
    rerender(<NavRail label="Main" items={items} activeKey="home" onSelect={() => {}} footer={footer} variant="expanded" />);
    expect(screen.getByText('Sam Rivera')).toBeTruthy();
    expect(footer).toHaveBeenLastCalledWith({ expanded: true });
  });

  it('is a named nav with the current page marked, tooltips and a labelled badge', async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(<NavRail label="Main" items={items} activeKey="home" onSelect={onSelect} brand={brand} />);
    expect(screen.getByRole('navigation', { name: 'Main' })).toBeTruthy();
    const home = screen.getByRole('button', { name: 'Home' });
    expect(home.getAttribute('aria-current')).toBe('page');
    expect(tooltipText(home)).toBe('Home');
    expect(home.querySelector('.ps-nav-rail-pill')).toBeTruthy();
    expect(screen.getByLabelText('2 ready to claim').textContent).toBe('2');
    await user.click(screen.getByRole('button', { name: /Rewards/ }));
    expect(onSelect).toHaveBeenCalledWith('rewards');
  });

  it('makes the mark the toggle, worded for what it will do', async () => {
    const user = userEvent.setup();
    const onToggle = vi.fn();
    const { rerender } = render(<NavRail label="Main" items={items} activeKey="home" onSelect={() => {}} brand={brand} onToggle={onToggle} />);
    await user.click(screen.getByRole('button', { name: 'Expand menu' }));
    expect(onToggle).toHaveBeenCalled();
    rerender(<NavRail label="Main" items={items} activeKey="home" onSelect={() => {}} brand={brand} onToggle={onToggle} variant="expanded" labels={{ collapseMenu: 'Contraer' }} />);
    expect(screen.getByRole('button', { name: 'Contraer' }).getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByText('Focus Space')).toBeTruthy();
    expect(tooltipText(screen.getByRole('button', { name: 'Home' }))).toBeNull();
  });

  const newCollection = vi.fn();
  const sections: NavRailSection[] = [
    { key: 'quick', label: 'Quick access', icon: <svg />, places: [{ key: 'pictures', label: 'Pictures', icon: <svg />, active: true }, { key: 'trips', label: 'Trips', icon: <svg /> }] },
    { key: 'collections', label: 'Collections', icon: <svg />, places: [], empty: 'No collections yet', action: { label: 'New collection', icon: <svg />, onClick: newCollection } },
  ];

  it('expanded, folds each section under its heading and opens its places', async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(<NavRail label="Main" items={items} activeKey="home" onSelect={onSelect} sections={sections} variant="expanded" />);
    const quick = screen.getByRole('group', { name: 'Quick access' });
    expect(within(quick).getByRole('button', { name: 'Pictures' }).getAttribute('aria-current')).toBe('page');
    await user.click(within(quick).getByRole('button', { name: 'Trips' }));
    expect(onSelect).toHaveBeenCalledWith('trips');
    await user.click(within(quick).getByRole('button', { name: 'Quick access' }));
    expect(within(quick).queryByRole('button', { name: 'Trips' })).toBeNull();
    const collections = screen.getByRole('group', { name: 'Collections' });
    expect(within(collections).getByText('No collections yet')).toBeTruthy();
    await user.click(within(collections).getByRole('button', { name: 'New collection' }));
    expect(newCollection).toHaveBeenCalled();
  });

  it('as a rail, makes each section one button with a menu of its places', async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(<NavRail label="Main" items={items} activeKey="home" onSelect={onSelect} sections={sections} />);
    await user.click(screen.getByRole('button', { name: 'Quick access' }));
    await user.click(await screen.findByText('Trips'));
    expect(onSelect).toHaveBeenCalledWith('trips');
  });
});

describe('useDrawer', () => {
  it('remembers the choice, and stays a rail where there is no room', () => {
    const matchMedia = vi.fn().mockReturnValue({ matches: true, addEventListener: () => {}, removeEventListener: () => {} });
    vi.stubGlobal('matchMedia', matchMedia);
    const { result } = renderHook(() => useDrawer('test-drawer'));
    expect(result.current).toMatchObject({ canExpand: true, expanded: false });
    act(() => result.current.toggle());
    expect(result.current.expanded).toBe(true);
    expect(window.localStorage.getItem('test-drawer')).toBe('expanded');
    matchMedia.mockReturnValue({ matches: false, addEventListener: () => {}, removeEventListener: () => {} });
    const narrow = renderHook(() => useDrawer('test-drawer'));
    expect(narrow.result.current).toMatchObject({ canExpand: false, expanded: false });
    vi.unstubAllGlobals();
  });

  it('is a bar of icons over their words, with no mark, sections or footer', () => {
    render(<NavRail label="Main" items={items} activeKey="home" onSelect={() => {}} brand={brand} footer={<span>SR</span>} sections={[{ key: 's', label: 'Drives', icon: <svg />, places: [] }]} variant="bar" />);
    expect(screen.getByRole('navigation', { name: 'Main' }).className).toBe('ps-nav-rail ps-nav-rail--bar');
    expect(screen.getAllByRole('button')).toHaveLength(items.length);
    expect(screen.getByRole('button', { name: 'Home' }).getAttribute('aria-current')).toBe('page');
    expect(screen.queryByText('SR')).toBeNull();
  });
});
