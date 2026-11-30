import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { EqualizerBands } from './EqualizerBands';

const FREQUENCIES = [31, 250, 1000, 16000];

describe('EqualizerBands', () => {
  it('names each band by its frequency and says its gain', () => {
    render(<EqualizerBands frequencies={FREQUENCIES} gains={[3, -4.5, 0]} onChange={() => {}} />);
    expect(screen.getByRole('group', { name: 'Equalizer' })).toBeTruthy();
    const said = screen.getAllByRole('slider').map((s) => [s.getAttribute('aria-label'), s.getAttribute('aria-valuetext')]);
    expect(said).toEqual([['31 Hz', '+3 dB'], ['250 Hz', '\u22124.5 dB'], ['1 kHz', '0 dB'], ['16 kHz', '0 dB']]);
    expect(screen.getByText('16k')).toBeTruthy();
  });

  it('changes a band by half a decibel with the keys, and back to 0 with a double click', () => {
    const onChange = vi.fn();
    render(<EqualizerBands frequencies={FREQUENCIES} gains={[0, 2, 0, 0]} onChange={onChange} />);
    const band = screen.getByRole('slider', { name: '250 Hz' });
    fireEvent.keyDown(band, { key: 'ArrowUp' });
    expect(onChange).toHaveBeenLastCalledWith(1, 2.5);
    fireEvent.doubleClick(band);
    expect(onChange).toHaveBeenLastCalledWith(1, 0);
  });

  it('shows the preamp when it can be changed', () => {
    const onPreampChange = vi.fn();
    const { rerender } = render(<EqualizerBands frequencies={FREQUENCIES} gains={[]} onChange={() => {}} preamp={-6} />);
    expect(screen.queryByRole('slider', { name: 'Preamp' })).toBeNull();
    rerender(<EqualizerBands frequencies={FREQUENCIES} gains={[]} onChange={() => {}} preamp={-6} onPreampChange={onPreampChange} />);
    fireEvent.keyDown(screen.getByRole('slider', { name: 'Preamp' }), { key: 'End' });
    expect(onPreampChange).toHaveBeenLastCalledWith(12);
  });

  it('changes nothing while disabled', () => {
    const onChange = vi.fn();
    render(<EqualizerBands frequencies={FREQUENCIES} gains={[1]} onChange={onChange} disabled />);
    const band = screen.getByRole('slider', { name: '31 Hz' });
    fireEvent.keyDown(band, { key: 'ArrowUp' });
    fireEvent.doubleClick(band);
    expect(onChange).not.toHaveBeenCalled();
  });
});
