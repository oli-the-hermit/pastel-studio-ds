import React, { forwardRef, useRef } from 'react';
import { IconCheck, IconFileImage } from '../../icons';
import { cx } from '../../lib/cx';
import { radioKeyTarget } from '../../lib/radioKeys';

/** A 2:3 poster, a 16:9 frame, a 16:9 box that holds a see-through logo whole, or an album's square cover. */
export type PictureShape = 'poster' | 'wide' | 'logo' | 'square';

export interface PictureOption {
  value: string;
  /** Its accessible name and tooltip: what tells it from the others ("TMDB, English, 2000 × 3000"). */
  label: string;
  /** The picture's address. Leave it out while it is being fetched; `null` when there is none to show. */
  image?: string | null;
  /** A short line under the picture: where it is from. */
  caption?: string;
  /** A word or two over the picture's corner: "Now", "Automatic". */
  badge?: string;
  /** For a `logo`: the surface it reads on, the same in both themes. Without it, the theme's own. */
  on?: 'light' | 'dark';
}

export interface PicturePickerAction {
  label: string;
  /** Shown over the label; a picture file by default. */
  icon?: React.ReactNode;
  onClick: () => void;
  disabled?: boolean;
}

export interface PicturePickerProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'onChange' | 'role'> {
  options: PictureOption[];
  /** The chosen value; null (or a value not among the options) chooses none. */
  value: string | null;
  onChange: (value: string) => void;
  /** The group's accessible name, e.g. "Poster". */
  ariaLabel: string;
  shape?: PictureShape;
  /** A tile of the same shape after the pictures that is a button, not a choice: "Choose an image…". */
  action?: PicturePickerAction;
}

/** How many tiles share the first one's row, as they are laid out now. */
function columnsOf(tiles: (HTMLElement | null)[]): number {
  const top = tiles[0]?.offsetTop;
  const first = tiles.findIndex((t) => t !== null && t.offsetTop !== top);
  return first > 0 ? first : Math.max(1, tiles.length);
}

/**
 * Pictures to choose one from: a radio group in a grid that fills its width. One tab stop; the
 * arrow keys move through the grid and choose, Home and End jump to the ends. `action` adds a
 * button after the group, for bringing in a picture that isn't among them.
 */
export const PicturePicker = forwardRef<HTMLDivElement, PicturePickerProps>(
  ({ options, value, onChange, ariaLabel, shape = 'poster', action, className, ...rest }, ref) => {
    const tiles = useRef<(HTMLButtonElement | null)[]>([]);
    tiles.current.length = options.length;
    const chosen = options.findIndex((o) => o.value === value);
    const tabStop = chosen >= 0 ? chosen : 0;

    const onKeyDown = (e: React.KeyboardEvent, i: number) => {
      const target = radioKeyTarget(e.key, i, options.length, columnsOf(tiles.current));
      if (target === null) return;
      e.preventDefault();
      if (target === i) return;
      tiles.current[target]?.focus();
      onChange(options[target].value);
    };

    return (
      <div ref={ref} className={cx('ps-picture-picker', `ps-picture-picker--${shape}`, className)} {...rest}>
        <div className="ps-picture-picker-group" role="radiogroup" aria-label={ariaLabel}>
          {options.map((o, i) => {
            const checked = i === chosen;
            const loading = o.image === undefined;
            return (
              <button
                key={o.value}
                ref={(el) => { tiles.current[i] = el; }}
                type="button"
                role="radio"
                aria-checked={checked}
                aria-label={o.label}
                aria-busy={loading || undefined}
                title={o.label}
                tabIndex={i === tabStop ? 0 : -1}
                className={cx('ps-picture-option', checked && 'is-selected', loading && 'is-loading', o.on && `is-on-${o.on}`)}
                onClick={() => onChange(o.value)}
                onKeyDown={(e) => onKeyDown(e, i)}
              >
                <span className="ps-picture-option-picture">
                  {o.image ? (
                    <img src={o.image} alt="" loading="lazy" decoding="async" draggable={false} />
                  ) : loading ? null : (
                    <span className="ps-picture-option-icon"><IconFileImage size={24} /></span>
                  )}
                  {o.badge && <span className="ps-picture-option-badge">{o.badge}</span>}
                  {checked && <span className="ps-picture-option-check"><IconCheck size={12} strokeWidth={3} /></span>}
                </span>
                {o.caption && <span className="ps-picture-option-caption">{o.caption}</span>}
              </button>
            );
          })}
        </div>
        {action && (
          <button type="button" className="ps-picture-option ps-picture-option--action" disabled={action.disabled} onClick={action.onClick}>
            <span className="ps-picture-option-picture">
              <span className="ps-picture-option-icon">{action.icon ?? <IconFileImage size={24} />}</span>
            </span>
            <span className="ps-picture-option-caption">{action.label}</span>
          </button>
        )}
      </div>
    );
  }
);
PicturePicker.displayName = 'PicturePicker';
