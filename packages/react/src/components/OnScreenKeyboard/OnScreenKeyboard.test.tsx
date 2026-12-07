import React, { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { isBlockingOverlayOpen } from '../../lib/overlays';
import { OnScreenKeyboard, type OnScreenKeyboardProps } from './OnScreenKeyboard';

function Typing({ start = '', onDone = () => {}, ...rest }: Partial<OnScreenKeyboardProps> & { start?: string }) {
  const [value, setValue] = useState(start);
  return (
    <>
      <output data-testid="typed">{value}</output>
      <OnScreenKeyboard value={value} onChange={setValue} onDone={onDone} {...rest} />
    </>
  );
}

const key = (name: string) => screen.getByRole('button', { name });
const typed = () => screen.getByTestId('typed').textContent;
const focused = () => document.activeElement as HTMLElement;
const press = (name: string, more: KeyboardEventInit = {}) => fireEvent.keyDown(focused(), { key: name, ...more });

describe('OnScreenKeyboard', () => {
  it('is a dialog named Keyboard that takes the focus on its first letter, and pauses the app\'s shortcuts', () => {
    const { unmount } = render(<Typing placeholder="Search films" />);
    expect(screen.getByRole('dialog', { name: 'Keyboard' }).className).toBe('ps-on-screen-keyboard');
    expect(focused()).toBe(key('q'));
    expect(screen.getAllByRole('button').filter((b) => b.tabIndex === 0)).toEqual([key('q')]);
    expect(screen.getByText('Search films').parentElement!.className).toBe('ps-on-screen-keyboard-value is-empty');
    expect(isBlockingOverlayOpen()).toBe(true);
    unmount();
    expect(isBlockingOverlayOpen()).toBe(false);
  });

  it('types what its keys say, with Space and Backspace', async () => {
    const user = userEvent.setup();
    render(<Typing />);
    await user.click(key('h'));
    await user.click(key('i'));
    await user.click(key('Space'));
    await user.click(key('5'));
    expect(typed()).toBe('hi 5');
    await user.click(key('Delete the last character'));
    expect(typed()).toBe('hi ');
  });

  it('shifts the next key only: a capital, or a digit\'s sign', async () => {
    const user = userEvent.setup();
    render(<Typing />);
    const shift = key('Capital letter or sign');
    expect(shift.getAttribute('aria-pressed')).toBe('false');
    await user.click(shift);
    expect(shift.getAttribute('aria-pressed')).toBe('true');
    await user.click(key('H'));
    expect(shift.getAttribute('aria-pressed')).toBe('false');
    await user.click(key('i'));
    await user.click(shift);
    await user.click(key('!'));
    expect(typed()).toBe('Hi!');
  });

  it('walks the keys with the arrows and keeps its column across a wide key', () => {
    render(<Typing />);
    press('ArrowRight');
    press('ArrowRight');
    press('ArrowRight');
    expect(focused()).toBe(key('r'));
    press('ArrowDown');
    expect(focused()).toBe(key('f'));
    press('ArrowDown');
    press('ArrowDown');
    expect(focused()).toBe(key('Space'));
    press('ArrowUp');
    expect(focused()).toBe(key('v'));
    press('ArrowUp');
    press('ArrowUp');
    press('ArrowUp');
    expect(focused()).toBe(key('4'));
    // At an edge the arrow is still the keyboard's: nothing behind it moves.
    expect(press('ArrowUp')).toBe(false);
    expect(focused()).toBe(key('4'));
    expect(focused().tabIndex).toBe(0);
  });

  it('takes a real keyboard\'s keys into the text, and Esc or Done puts it away', async () => {
    const onDone = vi.fn();
    const user = userEvent.setup();
    render(<Typing start="ra" onDone={onDone} />);
    expect(press('n')).toBe(false);
    expect(press(' ')).toBe(false);
    expect(press('X')).toBe(false);
    expect(typed()).toBe('ran X');
    press('Backspace');
    expect(typed()).toBe('ran ');
    // A shortcut is not text, and Tab stays on the keyboard.
    expect(press('a', { ctrlKey: true })).toBe(true);
    expect(press('Tab')).toBe(false);
    expect(typed()).toBe('ran ');
    press('Escape');
    await user.click(key('Done'));
    expect(onDone).toHaveBeenCalledTimes(2);
  });

  it('shows dots when masked, and lets no more through than maxLength', async () => {
    const user = userEvent.setup();
    render(<Typing start="123" masked maxLength={4} />);
    expect(screen.getByText('•••')).toBeTruthy();
    await user.click(key('4'));
    await user.click(key('5'));
    expect(typed()).toBe('1234');
  });

  it('inline is a part of the page: one stop, no focus of its own, and an arrow past its edge goes on', () => {
    const onPage = vi.fn();
    render(
      <div onKeyDown={(e) => onPage(e.key)}>
        <button type="button">Before</button>
        <Typing inline />
      </div>
    );
    const board = screen.getByRole('group', { name: 'Keyboard' });
    expect(board.className).toBe('ps-on-screen-keyboard ps-on-screen-keyboard--inline');
    expect(board.getAttribute('data-ps-spatial')).toBe('group');
    expect(focused()).toBe(document.body);
    expect(isBlockingOverlayOpen()).toBe(false);
    key('q').focus();
    expect(press('ArrowLeft')).toBe(true);
    expect(press('ArrowUp')).toBe(false);
    expect(focused()).toBe(key('1'));
    expect(press('ArrowUp')).toBe(true);
    expect(press('Tab')).toBe(true);
    expect(onPage.mock.calls.map(([k]) => k)).toEqual(['ArrowLeft', 'ArrowUp', 'Tab']);
  });
});
