import React, { forwardRef } from 'react';
import { cx } from '../../lib/cx';

export interface SheetFrameProps extends Omit<React.HTMLAttributes<HTMLSpanElement>, 'children'> {
  /** The sheet: one picture that holds many frames of the same size, row after row. */
  src: string;
  /** How many frames the sheet holds across. */
  columns: number;
  /** How many rows this sheet has (a last sheet may have fewer than the others). */
  rows: number;
  /** Which frame, counted along the rows from 0. */
  index: number;
  /** A frame's shape: its width divided by its height. */
  aspectRatio: number;
  /** How wide it is drawn, in pixels (default 160). An upright frame is drawn this tall instead. */
  size?: number;
  /** What the frame shows, for a frame that says something by itself. Left out, it is decoration. */
  alt?: string;
}

/**
 * One frame out of a sheet of frames: a single picture that holds many small ones in rows, so a
 * hundred of them cost one request. For the picture over a seek bar (`VideoPlayer seekPreview`) or
 * a strip of moments. The sheet is drawn behind a window one frame large; nothing is cut or scaled
 * ahead of time.
 */
export const SheetFrame = forwardRef<HTMLSpanElement, SheetFrameProps>(
  ({ src, columns, rows, index, aspectRatio, size = 160, alt, className, style, ...rest }, ref) => {
    const across = Math.max(1, Math.floor(columns));
    const down = Math.max(1, Math.floor(rows));
    const at = Math.min(Math.max(0, Math.floor(index)), across * down - 1);
    // Where the frame sits, as a share of the way the sheet can move behind the window.
    const share = (n: number, of: number) => (of > 1 ? (n / (of - 1)) * 100 : 0);
    const upright = aspectRatio < 1;
    return (
      <span
        ref={ref}
        className={cx('ps-sheet-frame', className)}
        {...(alt ? { role: 'img', 'aria-label': alt } : { 'aria-hidden': true })}
        {...rest}
        style={{
          ...style,
          width: upright ? Math.round(size * aspectRatio) : size,
          aspectRatio: String(aspectRatio),
          backgroundImage: `url("${src}")`,
          backgroundSize: `${across * 100}% ${down * 100}%`,
          backgroundPosition: `${share(at % across, across)}% ${share(Math.floor(at / across), down)}%`,
        }}
      />
    );
  }
);
SheetFrame.displayName = 'SheetFrame';
