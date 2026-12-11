import React, { forwardRef, useId } from 'react';
import { IconChevronRight, IconExternal } from '../../icons';
import { cx } from '../../lib/cx';

export interface ListRowProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'title'> {
  icon: React.ReactNode;
  title: string;
  description?: string;
  /**
   * The address of a picture in the icon's place: a poster. While it is `null` the place is kept, with the icon
   * in it; leave it out for a row with an icon only.
   */
  picture?: string | null;
  /** The picture's shape: a 2:3 poster, or a square for an album's cover. */
  pictureShape?: 'poster' | 'square';
  /** Opens something outside the app: an external-link mark instead of the chevron. */
  external?: boolean;
  /**
   * What can be done about the row, at its end: a ⋮ `Menu`, one or two small buttons. They stand beside the row's
   * button, not in it, and take the chevron's place.
   */
  actions?: React.ReactNode;
  /**
   * `'div'` for a row that says something and opens nothing: no chevron, no hover, and its `actions` are its only
   * controls. Give it a `role` (`listitem`) where it stands in a list.
   */
  as?: 'button' | 'div';
  /** More under the description: a line of chips. */
  children?: React.ReactNode;
}

const given = (node: React.ReactNode) => node !== undefined && node !== null && node !== false && node !== '';

/**
 * A row in a list: icon or picture, title, description. As a button it is a destination, such as a Help page, with a
 * chevron; with `actions` it has its own controls at the end; as a `div` it only shows. From Pastel Espresso.
 */
export const ListRow = forwardRef<HTMLButtonElement, ListRowProps>(
  ({ icon, title, description, picture, pictureShape = 'poster', external = false, actions, as = 'button', className, type = 'button', children, ...rest }, ref) => {
    const id = useId();
    const lead =
      picture === undefined ? (
        <span className="ps-list-row-icon" aria-hidden="true">{icon}</span>
      ) : (
        <span className={cx('ps-list-row-picture', pictureShape === 'square' && 'ps-list-row-picture--square')} aria-hidden="true">
          {picture ? <img src={picture} alt="" draggable={false} /> : icon}
        </span>
      );
    const text = (
      <span className="ps-list-row-text">
        <span id={`${id}-title`} className="ps-list-row-title">{title}</span>
        {description && <span id={`${id}-description`} className="ps-list-row-description">{description}</span>}
        {given(children) && <span className="ps-list-row-more">{children}</span>}
      </span>
    );
    const end = given(actions) ? <span className="ps-list-row-actions">{actions}</span> : null;

    if (as === 'div') {
      return (
        <div ref={ref as unknown as React.Ref<HTMLDivElement>} className={cx('ps-list-row', 'ps-list-row--static', className)} {...(rest as React.HTMLAttributes<HTMLDivElement>)}>
          {lead}
          {text}
          {end}
        </div>
      );
    }

    // The title names the row; the description describes it, read after the name.
    const named = { 'aria-labelledby': `${id}-title`, 'aria-describedby': description ? `${id}-description` : undefined };
    if (end) {
      // Its own controls are beside the button: a button can hold no other button.
      return (
        <div className={cx('ps-list-row', 'ps-list-row--split', className)}>
          <button ref={ref} type={type} className="ps-list-row-main" {...named} {...rest}>
            {lead}
            {text}
            {external && <span className="ps-list-row-trail" aria-hidden="true"><IconExternal size={16} /></span>}
          </button>
          {end}
        </div>
      );
    }
    return (
      <button ref={ref} type={type} className={cx('ps-list-row', className)} {...named} {...rest}>
        {lead}
        {text}
        <span className="ps-list-row-trail" aria-hidden="true">{external ? <IconExternal size={16} /> : <IconChevronRight size={18} />}</span>
      </button>
    );
  }
);
ListRow.displayName = 'ListRow';
