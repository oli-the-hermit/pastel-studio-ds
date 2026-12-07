import React, { forwardRef, useId, useState } from 'react';
import { cx } from '../../lib/cx';
import { Picture } from '../Picture';

export interface PersonCardProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'title' | 'role'> {
  /** The person's name. */
  name: string;
  /** Who they play, or what they did: "Captain Willard", "Director". */
  part?: string;
  /** A portrait, cropped to a circle. Without one, or when it fails, their initials. */
  image?: string;
}

/** The first letters of the first and the last word of a name. */
function initialsOf(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const letters = words.length > 1 ? [words[0], words[words.length - 1]] : words;
  return letters.map((w) => Array.from(w)[0] ?? '').join('').toLocaleUpperCase();
}

/**
 * Someone of a film's or series' cast, for a MediaRow: a round portrait over the name and the part.
 * One button, which opens what the app has of that person.
 */
export const PersonCard = forwardRef<HTMLButtonElement, PersonCardProps>(({ name, part, image, className, type = 'button', ...rest }, ref) => {
  const [failed, setFailed] = useState<string | null>(null);
  const id = useId();
  const shown = image && image !== failed ? image : undefined;
  return (
    <button
      ref={ref}
      type={type}
      className={cx('ps-person-card', className)}
      aria-labelledby={`${id}-name`}
      aria-describedby={part ? `${id}-part` : undefined}
      {...rest}
    >
      <span className="ps-person-card-face" aria-hidden="true">
        {shown ? <Picture src={shown} onError={() => setFailed(shown)} /> : initialsOf(name)}
      </span>
      <span id={`${id}-name`} className="ps-person-card-name">{name}</span>
      {part && <span id={`${id}-part`} className="ps-person-card-part">{part}</span>}
    </button>
  );
});
PersonCard.displayName = 'PersonCard';
