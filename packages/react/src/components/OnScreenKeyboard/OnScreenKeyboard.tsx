import React, { forwardRef, useEffect, useRef, useState } from 'react';
import { useLabels, type LabelOverrides } from '../../labels';
import { cx } from '../../lib/cx';
import { useBlockingOverlay } from '../../lib/overlays';

type KeyAction = 'shift' | 'space' | 'backspace' | 'done';

interface Key {
  /** What it types, and with Shift. */
  char?: string;
  shifted?: string;
  action?: KeyAction;
  /** The first of the ten columns it stands in, and how many it takes. */
  start: number;
  span: number;
}

/** Each row's keys, and beside them what Shift makes of them (a letter's capital when not given). */
const ROWS: [string, string?][] = [
  ['1234567890', '!@#$%^&*()'],
  ['qwertyuiop'],
  ['asdfghjkl-', 'ASDFGHJKL_'],
  ["zxcvbnm'.&", 'ZXCVBNM",?'],
];
const LAST: { action: KeyAction; span: number }[] = [
  { action: 'shift', span: 2 },
  { action: 'space', span: 4 },
  { action: 'backspace', span: 2 },
  { action: 'done', span: 2 },
];

const KEYS: Key[][] = [
  ...ROWS.map(([plain, shifted]) => Array.from(plain, (char, i): Key => ({ char, shifted: shifted?.[i] ?? char.toUpperCase(), start: i, span: 1 }))),
  LAST.reduce<Key[]>((row, { action, span }) => [...row, { action, span, start: row.reduce((sum, key) => sum + key.span, 0) }], []),
];
/** Where the focus starts: the first letter. */
const FIRST: [number, number] = [1, 0];

/** The key of a row that stands in a column. */
const keyAt = (row: number, column: number) => KEYS[row].findIndex((key) => column >= key.start && column < key.start + key.span);

export interface OnScreenKeyboardProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'onChange'> {
  /** What has been typed so far. */
  value: string;
  onChange: (value: string) => void;
  /** The Done key, or Esc: the keyboard is put away. */
  onDone: () => void;
  /** Said in the line over the keys while nothing is typed: what the field is for. */
  placeholder?: string;
  /** Shows a dot for each character: a password. */
  masked?: boolean;
  /** The longest text it lets through. */
  maxLength?: number;
  /**
   * Stands in the page where it is put, instead of lying over the window: a search page with its keyboard
   * beside the results. It takes the focus only when the arrows or Tab bring it, as one stop of the page
   * (`useSpatialFocus`), and an arrow past its edge goes on to what is beside it.
   */
  inline?: boolean;
  labels?: LabelOverrides<'keyboard' | 'keySpace' | 'keyBackspace' | 'keyShift' | 'keyDone'>;
}

/**
 * A keyboard on the screen, for a field where there are no keys to type with: a TV worked with a
 * remote or a gamepad. Letters, digits and a few marks in ten columns; Shift is for the next key
 * only. The arrows walk the keys and Enter presses one; Esc, or Done, puts it away. Keys typed on
 * a real keyboard go into the text all the same. It lies over the bottom of the window and keeps
 * the focus until it is put away: show it while a field is being typed in (`SPATIAL_ENTER_EVENT`
 * says when one was gone into), and give the focus back to the field afterwards. Put it after
 * everything else of the window, a dialog too: what is open on top is what comes last, for a
 * gamepad as for the eye. `inline` it is a part of the page instead.
 */
export const OnScreenKeyboard = forwardRef<HTMLDivElement, OnScreenKeyboardProps>(
  ({ value, onChange, onDone, placeholder, masked = false, maxLength, inline = false, labels: ownLabels, className, onKeyDown: ownKeyDown, ...rest }, ref) => {
    const labels = useLabels(ownLabels);
    const [at, setAt] = useState(FIRST);
    const [shift, setShift] = useState(false);
    // The column the focus is in, kept across a wide key: down to Space and up again comes back to the same letter.
    const column = useRef(KEYS[FIRST[0]][FIRST[1]].start);
    const refs = useRef(new Map<string, HTMLButtonElement>());
    useBlockingOverlay(!inline);

    useEffect(() => {
      if (!inline) refs.current.get(FIRST.join(':'))?.focus({ preventScroll: true, focusVisible: true } as FocusOptions);
    }, [inline]);

    const type = (text: string) => {
      setShift(false);
      if (maxLength === undefined || value.length + text.length <= maxLength) onChange(value + text);
    };
    const press = (key: Key) => {
      if (key.action === 'shift') setShift((on) => !on);
      else if (key.action === 'space') type(' ');
      else if (key.action === 'backspace') onChange(value.slice(0, -1));
      else if (key.action === 'done') onDone();
      else if (key.char) type(shift ? (key.shifted ?? key.char) : key.char);
    };
    const go = (row: number, index: number) => {
      setAt([row, index]);
      refs.current.get(`${row}:${index}`)?.focus({ preventScroll: true, focusVisible: true } as FocusOptions);
    };

    const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
      ownKeyDown?.(e);
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
      const [row, index] = at;
      const taken = () => {
        e.preventDefault();
        e.stopPropagation();
      };
      // Over the window every arrow is the keyboard's; in a page one past its edge is the page's.
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        const to = index + (e.key === 'ArrowRight' ? 1 : -1);
        const key = KEYS[row][to];
        if (key || !inline) taken();
        if (!key) return;
        column.current = key.start + Math.floor((key.span - 1) / 2);
        go(row, to);
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        const to = row + (e.key === 'ArrowDown' ? 1 : -1);
        if (KEYS[to] || !inline) taken();
        if (KEYS[to]) go(to, keyAt(to, column.current));
      } else if (e.key === 'Escape') {
        taken();
        onDone();
      } else if (e.key === 'Tab') {
        // Over the window the keyboard keeps the focus until it is put away.
        if (!inline) taken();
      } else if (e.key === 'Backspace') {
        taken();
        onChange(value.slice(0, -1));
      } else if (e.key.length === 1 && !(e.key === ' ' && e.repeat)) {
        // A real keyboard's keys are typed as they are (a space too: it does not press the key the focus is on).
        taken();
        type(e.key);
      }
    };

    const face = (key: Key): React.ReactNode =>
      key.action === 'shift' ? '⇧' : key.action === 'space' ? labels.keySpace : key.action === 'backspace' ? '⌫' : key.action === 'done' ? labels.keyDone : shift ? key.shifted : key.char;
    const name = (key: Key) => (key.action === 'shift' ? labels.keyShift : key.action === 'backspace' ? labels.keyBackspace : undefined);

    return (
      <div
        ref={ref}
        className={cx('ps-on-screen-keyboard', inline && 'ps-on-screen-keyboard--inline', className)}
        role={inline ? 'group' : 'dialog'}
        aria-label={labels.keyboard}
        data-ps-spatial={inline ? 'group' : undefined}
        onKeyDown={onKeyDown}
        {...rest}
      >
        <div className={cx('ps-on-screen-keyboard-value', !value && 'is-empty')} aria-live="polite">
          <span className="ps-on-screen-keyboard-text">{value ? (masked ? '•'.repeat(value.length) : value) : placeholder}</span>
          <span className="ps-on-screen-keyboard-caret" aria-hidden="true" />
        </div>
        {KEYS.map((keys, row) => (
          <div key={row} className="ps-on-screen-keyboard-row">
            {keys.map((key, index) => (
              <button
                key={index}
                ref={(el) => {
                  if (el) refs.current.set(`${row}:${index}`, el);
                  else refs.current.delete(`${row}:${index}`);
                }}
                type="button"
                className={cx(
                  'ps-on-screen-keyboard-key',
                  key.span === 2 && 'ps-on-screen-keyboard-key--wide',
                  key.span === 4 && 'ps-on-screen-keyboard-key--space',
                  key.action === 'done' && 'ps-on-screen-keyboard-key--done',
                  key.action === 'shift' && shift && 'is-on'
                )}
                data-key={key.action ?? key.char}
                aria-label={name(key)}
                aria-pressed={key.action === 'shift' ? shift : undefined}
                tabIndex={row === at[0] && index === at[1] ? 0 : -1}
                onClick={() => {
                  column.current = key.start + Math.floor((key.span - 1) / 2);
                  setAt([row, index]);
                  press(key);
                }}
              >
                {face(key)}
              </button>
            ))}
          </div>
        ))}
      </div>
    );
  }
);
OnScreenKeyboard.displayName = 'OnScreenKeyboard';
