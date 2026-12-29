import React, { forwardRef, useEffect, useRef, useState } from 'react';
import { IconClose } from '../../icons';
import { cx } from '../../lib/cx';
import type { AccountProfile } from '../AccountMenu';
import { Popover } from '../Popover';

/** One button of the panel: Appearance, Settings, Help. */
export interface AccountPanelItem {
  key: string;
  label: string;
  icon: React.ReactNode;
  onSelect: () => void;
}

export interface AccountPanelProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'children'> {
  profile: AccountProfile;
  /** What the badge in the panel opens: the profile itself. */
  onProfile: () => void;
  /** The other buttons, two to a row beside the badge. Four fill the panel. */
  items: AccountPanelItem[];
}

const initialsOf = (name: string) => name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase() ?? '').join('');

/**
 * The signed-in profile in the top bar of a phone: its avatar opens a panel that slides down from the bar, on the
 * page's own three columns: the badge and its name in the first, the other buttons in the two that are left.
 */
export const AccountPanel = forwardRef<HTMLDivElement, AccountPanelProps>(({ profile, onProfile, items, className, ...rest }, ref) => {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const badge = useRef<HTMLButtonElement>(null);

  // The panel is drawn at the end of the document, so the focus is taken to it, once it is placed and can be seen.
  useEffect(() => {
    if (!open) return;
    const frame = requestAnimationFrame(() => badge.current?.focus({ preventScroll: true }));
    return () => cancelAnimationFrame(frame);
  }, [open]);

  const leave = () => {
    setOpen(false);
    trigger.current?.focus({ preventScroll: true });
  };
  const pick = (action: () => void) => () => {
    leave();
    action();
  };
  const avatar = (
    <span className="ps-account-panel-avatar" aria-hidden="true">
      {profile.avatar ? <img src={profile.avatar} alt="" className="ps-account-panel-picture" /> : initialsOf(profile.name)}
    </span>
  );

  return (
    <div ref={ref} className={cx('ps-account-panel', className)} {...rest}>
      <button
        ref={trigger}
        type="button"
        className={cx('ps-account-panel-trigger', open && 'is-active')}
        aria-label={profile.name}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen((now) => !now)}
      >
        {open ? <span className="ps-account-panel-avatar" aria-hidden="true"><IconClose size={28} /></span> : avatar}
      </button>
      <Popover open={open} anchorRef={trigger} onClose={() => setOpen(false)} onEscape={leave} align="end" offset={4} role="dialog" ariaLabel={profile.name} className="ps-account-panel-sheet">
        <div className="ps-account-panel-grid">
          <button ref={badge} type="button" className="ps-account-panel-badge" onClick={pick(onProfile)}>
            {avatar}
            <span className="ps-account-panel-name">{profile.name}</span>
            {profile.handle && <span className="ps-account-panel-handle">{profile.handle}</span>}
          </button>
          {items.map((item) => (
            <button key={item.key} type="button" className="ps-account-panel-item" onClick={pick(item.onSelect)}>
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </div>
      </Popover>
    </div>
  );
});
AccountPanel.displayName = 'AccountPanel';
