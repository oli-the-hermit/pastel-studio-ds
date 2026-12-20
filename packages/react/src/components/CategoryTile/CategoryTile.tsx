import React, { forwardRef } from 'react';
import { cx } from '../../lib/cx';

export interface CategoryTileProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'color'> {
  /** What it opens: "Drama". */
  label: string;
  /** How much is in it, under the label: "24 films". */
  count?: React.ReactNode;
  /** The tile's own color, the same in both themes. The words on it are white: it has to be dark enough for them. */
  color: string;
  /** One large shape at the right edge, as the path data of a 90x104 drawing. It is drawn in white, see-through. */
  shape?: string;
}

/**
 * A category as a small picture: a color of its own, one large quiet shape, its name and how much is in it. A button
 * that opens the category. In a MediaRow, or in a grid with every category.
 */
export const CategoryTile = forwardRef<HTMLButtonElement, CategoryTileProps>(
  ({ label, count, color, shape, className, style, type = 'button', ...rest }, ref) => (
    <button ref={ref} type={type} className={cx('ps-category-tile', className)} style={{ '--ps-category-tile-bg': color, ...style } as React.CSSProperties} {...rest}>
      {shape && (
        <svg className="ps-category-tile-shape" viewBox="0 0 90 104" aria-hidden="true">
          <path d={shape} />
        </svg>
      )}
      <span className="ps-category-tile-label">{label}</span>
      {/* The space keeps the words apart in the button's name; a flex container draws none of it. */}
      {count !== undefined && <>{' '}<span className="ps-category-tile-count">{count}</span></>}
    </button>
  )
);
CategoryTile.displayName = 'CategoryTile';
