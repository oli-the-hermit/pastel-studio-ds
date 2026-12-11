import React, { forwardRef, useId } from 'react';
import { cx } from '../../lib/cx';

export interface Shortcut {
  /** The key or the combination, as it is said: "Space", "Alt + ←". Several in an array are other ways to the same. */
  keys: string | string[];
  /** What it does: "Play or pause". */
  label: string;
}

export interface ShortcutGroup {
  /** What the keys of the group are for: "Playing", "Moving about". */
  title: string;
  shortcuts: Shortcut[];
}

export interface ShortcutListProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'children'> {
  groups: ShortcutGroup[];
  /** The level of each group's title on the page (default 3). */
  headingLevel?: 2 | 3 | 4;
}

/** Every key an app knows, in groups: what each does at the left, its keys at the right. For a Help page. */
export const ShortcutList = forwardRef<HTMLDivElement, ShortcutListProps>(({ groups, headingLevel = 3, className, ...rest }, ref) => {
  const id = useId();
  const Title = `h${headingLevel}` as const;
  return (
    <div ref={ref} className={cx('ps-shortcut-list', className)} {...rest}>
      {groups.map((group, g) => (
        <section key={group.title} className="ps-shortcut-list-group" aria-labelledby={`${id}-${g}`}>
          <Title id={`${id}-${g}`} className="ps-shortcut-list-title">{group.title}</Title>
          <dl className="ps-shortcut-list-rows">
            {group.shortcuts.map((shortcut) => (
              <div key={shortcut.label} className="ps-shortcut-list-row">
                <dt>{shortcut.label}</dt>
                <dd>
                  {(Array.isArray(shortcut.keys) ? shortcut.keys : [shortcut.keys]).map((keys) => (
                    <kbd key={keys} className="ps-shortcut-list-keys">{keys}</kbd>
                  ))}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
    </div>
  );
});
ShortcutList.displayName = 'ShortcutList';
