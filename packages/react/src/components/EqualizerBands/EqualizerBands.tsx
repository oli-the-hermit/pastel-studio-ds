import React, { forwardRef } from 'react';
import { useLabels, type LabelOverrides } from '../../labels';
import { cx } from '../../lib/cx';
import { Slider } from '../Slider';

export interface EqualizerBandsProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'onChange'> {
  /** The bands' frequencies in Hz, low to high. */
  frequencies: readonly number[];
  /** Each band's gain in dB. */
  gains: readonly number[];
  /** Fires while a band is dragged and on each key step. */
  onChange: (index: number, gain: number) => void;
  /** The gain before the bands, in dB. Shown as a column of its own when given with `onPreampChange`. */
  preamp?: number;
  onPreampChange?: (gain: number) => void;
  /** How far a band goes either way, in dB. */
  range?: number;
  /** The smallest change, in dB. */
  step?: number;
  disabled?: boolean;
  labels?: LabelOverrides<'equalizer' | 'preamp' | 'equalizerBand'>;
}

/** "63", "1k", "16k": a frequency as an equalizer writes it. */
const short = (hz: number) => (hz >= 1000 ? `${Math.round(hz / 100) / 10}k` : String(Math.round(hz)));
const spoken = (hz: number) => (hz >= 1000 ? `${Math.round(hz / 100) / 10} kHz` : `${Math.round(hz)} Hz`);
/** "+3", "−4.5", "0": a gain with its sign. */
const signed = (gain: number) => {
  const rounded = Math.round(gain * 10) / 10;
  return rounded > 0 ? `+${rounded}` : rounded < 0 ? `\u2212${-rounded}` : '0';
};

/**
 * An equalizer's bands as standing sliders, each with its gain over it and its frequency under it,
 * and the preamp in front of them. A double click on a band sets it back to 0.
 */
export const EqualizerBands = forwardRef<HTMLDivElement, EqualizerBandsProps>(
  ({ frequencies, gains, onChange, preamp, onPreampChange, range = 12, step = 0.5, disabled = false, labels: ownLabels, className, ...rest }, ref) => {
    const labels = useLabels(ownLabels);
    const column = (key: string, name: string, caption: string, gain: number, set: (gain: number) => void) => (
      <div key={key} className={cx('ps-equalizer-band', key === 'preamp' && 'ps-equalizer-band--preamp')} onDoubleClick={disabled ? undefined : () => set(0)}>
        <span className="ps-equalizer-band-gain" aria-hidden="true">{signed(gain)}</span>
        <div className="ps-equalizer-band-slider">
          <Slider
            orientation="vertical"
            size="sm"
            label={name}
            value={gain}
            min={-range}
            max={range}
            step={step}
            origin={0}
            disabled={disabled}
            valueText={(v) => `${signed(v)} dB`}
            onChange={set}
          />
        </div>
        <span className="ps-equalizer-band-name" aria-hidden="true">{caption}</span>
      </div>
    );
    return (
      <div ref={ref} role="group" aria-label={labels.equalizer} className={cx('ps-equalizer-bands', disabled && 'is-disabled', className)} {...rest}>
        {preamp !== undefined && onPreampChange && column('preamp', labels.preamp, labels.preamp, preamp, onPreampChange)}
        {frequencies.map((hz, i) =>
          column(String(hz), labels.equalizerBand.replace('{frequency}', spoken(hz)), short(hz), gains[i] ?? 0, (gain) => onChange(i, gain))
        )}
      </div>
    );
  }
);
EqualizerBands.displayName = 'EqualizerBands';
