import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Field, TextInput } from '../Field';
import { FieldLock } from './FieldLock';

describe('FieldLock', () => {
  it('says a value is the person\'s own, and gives the way back', async () => {
    const user = userEvent.setup();
    const onReset = vi.fn();
    render(<FieldLock own onReset={onReset} />);
    expect(screen.getByRole('status').textContent).toBe('Edited by you');
    await user.click(screen.getByRole('button', { name: 'Use automatic' }));
    expect(onReset).toHaveBeenCalledTimes(1);
  });

  it('draws nothing for an automatic value, and keeps its place', () => {
    const { container } = render(<FieldLock own={false} onReset={() => {}} />);
    expect(screen.getByRole('status').textContent).toBe('');
    expect(screen.queryByRole('button')).toBeNull();
    expect((container.firstChild as HTMLElement).className).toBe('ps-field-lock');
  });

  it('keeps the way back from being taken while disabled', async () => {
    const user = userEvent.setup();
    const onReset = vi.fn();
    render(<FieldLock own disabled onReset={onReset} />);
    await user.click(screen.getByRole('button', { name: 'Use automatic' }));
    expect(onReset).not.toHaveBeenCalled();
  });

  it('takes other words, and sits at the end of a field\'s label row', () => {
    render(
      <Field label="Title" action={<FieldLock own onReset={() => {}} labels={{ editedByYou: 'Yours', useAutomatic: 'Undo' }} />}>
        <TextInput defaultValue="Alien" />
      </Field>
    );
    expect(screen.getByRole('status').textContent).toBe('Yours');
    expect(screen.getByRole('button', { name: 'Undo' }).closest('.ps-field-action')).toBeTruthy();
    // The field is still named by its label alone.
    expect(screen.getByLabelText('Title')).toBeTruthy();
  });

  it('forwards the ref and other attributes', () => {
    const ref = React.createRef<HTMLSpanElement>();
    render(<FieldLock ref={ref} own onReset={() => {}} className="mine" data-field="title" />);
    expect(ref.current?.className).toBe('ps-field-lock is-own mine');
    expect(ref.current?.getAttribute('data-field')).toBe('title');
  });
});
