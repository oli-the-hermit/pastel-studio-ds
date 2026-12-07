import React, { forwardRef, useLayoutEffect, useRef, useState } from 'react';
import { cx } from '../../lib/cx';
import { mergeRefs } from '../../lib/mergeRefs';

export interface PictureProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  src: string;
  /** What it shows, for one that says something; empty (the default) beside its own title. */
  alt?: string;
  /**
   * Loaded only when it comes near the screen, nearest first (the default): a grid of thousands
   * asks for the ones in sight. `false` for what is on screen from the start, like a page's head.
   */
  lazy?: boolean;
}

/**
 * A picture that arrives softly: an `<img>` that fades in once it is loaded, over whatever its
 * frame shows meanwhile (a surface, an icon). One the browser already holds is there at once,
 * without the fade, so a page that is drawn again does not flicker. It is the image alone: its
 * size, shape and fit come from the frame it stands in.
 */
export const Picture = forwardRef<HTMLImageElement, PictureProps>(({ src, alt = '', lazy = true, className, onLoad, ...rest }, ref) => {
  const own = useRef<HTMLImageElement>(null);
  // waiting: not loaded yet · in: just arrived, fading in · there: was held already
  const [state, setState] = useState<'waiting' | 'in' | 'there'>('waiting');
  useLayoutEffect(() => {
    const img = own.current;
    setState(img?.complete && img.naturalWidth > 0 ? 'there' : 'waiting');
  }, [src]);
  return (
    <img
      draggable={false}
      {...rest}
      ref={mergeRefs(own, ref)}
      src={src}
      alt={alt}
      className={cx('ps-picture', state === 'waiting' && 'is-waiting', state === 'there' && 'is-there', className)}
      loading={lazy ? 'lazy' : undefined}
      decoding="async"
      onLoad={(e) => {
        setState((now) => (now === 'waiting' ? 'in' : now));
        onLoad?.(e);
      }}
    />
  );
});
Picture.displayName = 'Picture';
