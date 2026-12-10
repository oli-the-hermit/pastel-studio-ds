import React, { forwardRef } from 'react';
import { IconChevronRight } from '../../icons';
import { cx } from '../../lib/cx';

export interface BreadcrumbItem {
  id: string;
  label: string;
}

export interface BreadcrumbProps extends Omit<React.HTMLAttributes<HTMLElement>, 'children'> {
  /** The places something belongs to, the widest first: a section, a category in it, a group in that. */
  items: BreadcrumbItem[];
  onNavigate: (id: string) => void;
  /** What the links are, for a screen reader ("Where it belongs"). */
  label: string;
}

/**
 * Where a page belongs, as a line of quiet links with a chevron between them: each opens that place. The page
 * itself is not among them: its own title says it. A file browser's location is an `AddressBar`.
 */
export const Breadcrumb = forwardRef<HTMLElement, BreadcrumbProps>(({ items, onNavigate, label, className, ...rest }, ref) => {
  if (items.length === 0) return null;
  return (
    <nav ref={ref} className={cx('ps-breadcrumb', className)} aria-label={label} {...rest}>
      <ol className="ps-breadcrumb-list">
        {items.map((item, i) => (
          <li key={item.id} className="ps-breadcrumb-item">
            {i > 0 && (
              <span className="ps-breadcrumb-separator" aria-hidden="true">
                <IconChevronRight size={14} />
              </span>
            )}
            <button type="button" className="ps-breadcrumb-link" onClick={() => onNavigate(item.id)}>
              {item.label}
            </button>
          </li>
        ))}
      </ol>
    </nav>
  );
});
Breadcrumb.displayName = 'Breadcrumb';
