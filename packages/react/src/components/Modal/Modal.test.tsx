import React, { useState } from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { LabelsProvider } from '../../labels';
import { isBlockingOverlayOpen } from '../../lib/overlays';
import { Modal } from './Modal';

const noop = () => {};
const dialog = () => screen.queryByRole('dialog');

function Opener({ withField = true, autoFocus = false }: { withField?: boolean; autoFocus?: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button onClick={() => setOpen(true)}>Open</button>
      <Modal isOpen={open} title="Rename list" onClose={() => setOpen(false)}>
        {withField && <input aria-label="List name" autoFocus={autoFocus} />}
        <button onClick={() => setOpen(false)}>Save</button>
      </Modal>
    </>
  );
}

describe('Modal', () => {
  it('renders nothing while closed', () => {
    render(<Modal isOpen={false} title="Rename list" onClose={noop}>Body</Modal>);
    expect(dialog()).toBeNull();
  });

  it('is a modal dialog named by its title', () => {
    render(<Modal isOpen title="Rename list" onClose={noop}>Body</Modal>);
    expect(screen.getByRole('dialog', { name: 'Rename list' })).toBe(dialog());
    expect(dialog()?.getAttribute('aria-modal')).toBe('true');
    expect(dialog()?.className).toBe('ps-modal');
    expect(isBlockingOverlayOpen()).toBe(true);
  });

  it('has a close button, named from the shared words', async () => {
    const onClose = vi.fn();
    const user = userEvent.setup();
    const { rerender } = render(<Modal isOpen title="Rename list" onClose={onClose}>Body</Modal>);
    await user.click(screen.getByRole('button', { name: 'Close' }));
    expect(onClose).toHaveBeenCalledTimes(1);
    rerender(<LabelsProvider labels={{ close: 'Cerrar' }}><Modal isOpen title="Rename list" onClose={onClose}>Body</Modal></LabelsProvider>);
    expect(screen.getByRole('button', { name: 'Cerrar' })).toBeTruthy();
    rerender(<Modal isOpen title="Rename list" onClose={onClose} labels={{ close: 'Dismiss' }}>Body</Modal>);
    expect(screen.getByRole('button', { name: 'Dismiss' })).toBeTruthy();
  });

  it('closes on Escape only when dismissible', async () => {
    const onClose = vi.fn();
    const user = userEvent.setup();
    const { rerender } = render(<Modal isOpen title="Rename list" onClose={onClose}>Body</Modal>);
    await user.keyboard('{Escape}');
    expect(onClose).not.toHaveBeenCalled();
    rerender(<Modal isOpen title="Rename list" onClose={onClose} dismissible>Body</Modal>);
    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('is wider when asked', () => {
    render(<Modal isOpen wide title="Rename list" onClose={noop}>Body</Modal>);
    expect(dialog()?.className).toBe('ps-modal ps-modal--wide');
  });

  it('moves focus to its first field when it opens', async () => {
    const user = userEvent.setup();
    render(<Opener />);
    await user.click(screen.getByText('Open'));
    await waitFor(() => expect(document.activeElement).toBe(screen.getByLabelText('List name')));
  });

  it('takes focus itself when it has no field', async () => {
    const user = userEvent.setup();
    render(<Opener withField={false} />);
    await user.click(screen.getByText('Open'));
    await waitFor(() => expect(document.activeElement).toBe(dialog()));
  });

  it('sends first focus where initialFocus says: a function, a ref, or the dialog', async () => {
    const Row = ({ mode }: { mode: 'fn' | 'ref' | 'dialog' }) => {
      const ref = React.useRef<HTMLButtonElement>(null);
      const pick = mode === 'fn' ? () => document.getElementById('row-b') : mode === 'ref' ? ref : 'dialog';
      return (
        <Modal isOpen title="Pick" onClose={noop} initialFocus={pick as never}>
          <input aria-label="Search" />
          <button id="row-a">A</button>
          <button id="row-b" ref={ref}>B</button>
        </Modal>
      );
    };
    const { unmount } = render(<Row mode="fn" />);
    await waitFor(() => expect(document.activeElement?.id).toBe('row-b'));
    unmount();
    const second = render(<Row mode="ref" />);
    await waitFor(() => expect(document.activeElement?.id).toBe('row-b'));
    second.unmount();
    render(<Row mode="dialog" />);
    await waitFor(() => expect(document.activeElement).toBe(dialog()));
  });

  it('falls back to the dialog when initialFocus finds nothing', async () => {
    render(
      <Modal isOpen title="Pick" onClose={noop} initialFocus={() => null}>
        <input aria-label="Search" />
      </Modal>
    );
    await waitFor(() => expect(document.activeElement).toBe(dialog()));
  });

  it('keeps Tab inside the dialog, both ways', async () => {
    const user = userEvent.setup();
    render(<Opener />);
    await user.click(screen.getByText('Open'));
    const close = screen.getByRole('button', { name: 'Close' });
    const save = screen.getByText('Save');
    save.focus();
    await user.tab();
    expect(document.activeElement).toBe(close);
    await user.tab({ shift: true });
    expect(document.activeElement).toBe(save);
  });

  it('gives focus back to what opened it, and leaves the page once its exit has played', async () => {
    const user = userEvent.setup();
    render(<Opener />);
    await user.click(screen.getByText('Open'));
    await user.click(screen.getByText('Save'));
    expect(document.activeElement).toBe(screen.getByText('Open'));
    await waitFor(() => expect(document.querySelector('.ps-modal')).toBeNull());
  });

  it('gives focus back to what opened it when a field of its own took the focus as it opened', async () => {
    const user = userEvent.setup();
    render(<Opener autoFocus />);
    await user.click(screen.getByText('Open'));
    expect(document.activeElement).toBe(screen.getByLabelText('List name'));
    await user.click(screen.getByText('Save'));
    expect(document.activeElement).toBe(screen.getByText('Open'));
  });

  it('keeps its last content on screen while it leaves', () => {
    const { rerender } = render(<Modal isOpen title="Rename list" onClose={noop}>Body</Modal>);
    rerender(<Modal isOpen={false} title="" onClose={noop}>{null}</Modal>);
    expect(document.querySelector('.ps-modal-backdrop')?.classList.contains('is-closing')).toBe(true);
    expect(document.querySelector('.ps-modal-title')?.textContent).toBe('Rename list');
    expect(document.querySelector('.ps-modal-body')?.textContent).toBe('Body');
  });

  it('moves between its controls with the arrows', () => {
    render(
      <Modal isOpen title="Leave?" onClose={() => {}}>
        <button type="button">Leave</button>
        <button type="button">Stay</button>
      </Modal>
    );
    const at = (el: Element, top: number) => {
      el.getBoundingClientRect = () => ({ left: 0, top, width: 200, height: 40, right: 200, bottom: top + 40, x: 0, y: top, toJSON: () => ({}) });
      return el as HTMLElement;
    };
    const leave = at(screen.getByRole('button', { name: 'Leave' }), 100);
    const stay = at(screen.getByRole('button', { name: 'Stay' }), 160);
    Element.prototype.scrollIntoView = () => {};
    leave.focus();
    fireEvent.keyDown(leave, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(stay);
    fireEvent.keyDown(stay, { key: 'ArrowUp' });
    expect(document.activeElement).toBe(leave);
    delete (Element.prototype as { scrollIntoView?: unknown }).scrollIntoView;
  });


  it('is described by its description, under the title', () => {
    render(<Modal isOpen title="Choose pictures" description="Harbour at dusk (2001)" onClose={() => {}}><p>content</p></Modal>);
    const dialog = screen.getByRole('dialog', { name: 'Choose pictures', description: 'Harbour at dusk (2001)' });
    expect(dialog.querySelector('.ps-modal-heading .ps-modal-description')?.textContent).toBe('Harbour at dusk (2001)');
  });

  it('has no description without one', () => {
    render(<Modal isOpen title="Rename list" onClose={() => {}}><p>content</p></Modal>);
    const dialog = screen.getByRole('dialog', { name: 'Rename list' });
    expect(dialog.hasAttribute('aria-describedby')).toBe(false);
    expect(dialog.querySelector('.ps-modal-description')).toBeNull();
  });

  it('comes in three widths; wide is the middle one', () => {
    const { rerender } = render(<Modal isOpen title="a" onClose={() => {}}><p>content</p></Modal>);
    const dialog = screen.getByRole('dialog');
    expect(dialog.className).toBe('ps-modal');
    rerender(<Modal isOpen title="a" wide onClose={() => {}}><p>content</p></Modal>);
    expect(dialog.className).toBe('ps-modal ps-modal--wide');
    rerender(<Modal isOpen title="a" size="lg" onClose={() => {}}><p>content</p></Modal>);
    expect(dialog.className).toBe('ps-modal ps-modal--wide');
    rerender(<Modal isOpen title="a" size="xl" wide onClose={() => {}}><p>content</p></Modal>);
    expect(dialog.className).toBe('ps-modal ps-modal--xl');
  });
});
