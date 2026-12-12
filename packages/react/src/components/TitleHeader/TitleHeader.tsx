import React, { forwardRef, useState } from 'react';
import { IconStar } from '../../icons';
import { cx } from '../../lib/cx';
import { Chip } from '../Chip';
import { MediaBadge } from '../MediaBadge';

export interface TitleHeaderProps extends Omit<React.HTMLAttributes<HTMLElement>, 'title'> {
  /** The title's name: the header's heading. */
  title: string;
  /**
   * The title as it is drawn, see-through, in place of its name in type (which stays the heading's text). Only one
   * that shows on the page's surface: a white one needs the dark theme. When it fails to load, the name.
   */
  logo?: string;
  /**
   * The logo drawn with its light and dark turned over, its colours kept: a dark one on the dark theme, a white one
   * on the light. For a logo the person picked themselves that does not read on the page's surface as it is.
   */
  logoInverted?: boolean;
  /** A short line above the title, in capitals: the kind of title, e.g. "Film", "Series". */
  overline?: string;
  /** Right under the title, before the facts: where it belongs, as a `Breadcrumb` (its section, its category, its saga). */
  path?: React.ReactNode;
  /** Short facts under the title, joined with a middle dot: "2001", "1 h 52 min", "Drama, Mystery". */
  facts?: string[];
  /** After the facts, each in an outline: "PG-13", "4K", "HDR10", "5.1". */
  badges?: string[];
  /**
   * A score as a chip beside the facts: `value` "7.8" after `source` "IMDb". `label` is what a
   * screen reader says in place of the two: "IMDb rating 7.8 out of 10". With `stars` (0 to 5,
   * fractions too) it is a line of its own instead: five stars filled that far, then the value
   * and the source.
   */
  rating?: { value: string; source?: string; label?: string; stars?: number };
  /** The overview: the whole text, at a readable measure. */
  summary?: string;
  /** A long `summary` (someone's life) set in two columns where the header is wide enough for two readable ones. */
  summaryColumns?: boolean;
  /**
   * A wide picture behind the header. It shows above the text and beside it, has faded out
   * where the text is and fades toward the lower edge, so the text stays on the page's own
   * surface. Without one, or when it fails to load, nothing is behind.
   */
  backdrop?: string;
  /**
   * What of the backdrop matters most (a face), from its top left corner, 0 to 1 each way: it stays
   * in view whatever the header's shape. Without it, the upper part, where heads usually are.
   */
  backdropFocus?: { x: number; y: number };
  /** A 2:3 picture beside the text. */
  poster?: string;
  /** The picture's shape: a 2:3 poster, or `round` for someone's face (an artist, an actor): smaller, and a circle. */
  posterShape?: 'poster' | 'round';
  /** Shown in the poster's place when there is no poster or it fails: the kind of title, e.g. `<IconFileVideo />`. */
  icon?: React.ReactNode;
  /** Its buttons: Play, Resume, Start over. */
  actions?: React.ReactNode;
  /**
   * What can be done about the title itself, in a dock at the top right corner: a few
   * `IconButton`s with `surface="overlay"` (details, find it online, edit).
   */
  tools?: React.ReactNode;
  /** What the dock of tools is, to a screen reader: "About this title". */
  toolsLabel?: string;
  /** The level of the title on the page (default 2). */
  headingLevel?: 1 | 2 | 3;
  /**
   * A second column beside the text, its last line level with the text's: who made the title, a
   * tagline. Under the text when there is no room beside it.
   */
  aside?: React.ReactNode;
  /** A last line under the actions: a quiet link, a note. */
  children?: React.ReactNode;
}

const NONE: ReadonlySet<string> = new Set();
const STARS = [0, 1, 2, 3, 4];

/** Five stars, filled as far as the score goes: the same five twice, the filled ones cut off at it. */
function Stars({ of }: { of: number }) {
  const row = STARS.map((n) => <IconStar key={n} size={18} />);
  return (
    <span className="ps-title-header-stars" aria-hidden="true">
      <span className="ps-title-header-stars-row">{row}</span>
      <span className="ps-title-header-stars-row ps-title-header-stars-row--filled" style={{ width: `${(Math.min(5, Math.max(0, of)) / 5) * 100}%` }}>
        {row}
      </span>
    </span>
  );
}

/** A part of the picture as a place in it. */
const percent = (n: number) => `${Math.round(Math.min(1, Math.max(0, n)) * 1000) / 10}%`;

const given = (node: React.ReactNode) => node !== undefined && node !== null && node !== false && node !== '';

/**
 * The head of a film or series page: a poster beside the kind, the title, a few facts with a
 * rating, the overview and the buttons, over a wide picture that fades into the page.
 */
export const TitleHeader = forwardRef<HTMLElement, TitleHeaderProps>(
  ({ title, logo, logoInverted, overline, path, facts, badges, rating, summary, summaryColumns = false, backdrop, backdropFocus, poster, posterShape = 'poster', icon, actions, aside, tools, toolsLabel, headingLevel = 2, className, children, ...rest }, ref) => {
    // A picture that failed is not asked for again; another address is.
    const [failed, setFailed] = useState(NONE);
    const fail = (address: string) => setFailed((now) => (now.has(address) ? now : new Set(now).add(address)));
    const behind = backdrop && !failed.has(backdrop) ? backdrop : undefined;
    const drawn = logo && !failed.has(logo) ? logo : undefined;
    const beside = poster && !failed.has(poster) ? poster : undefined;
    const hasPoster = beside !== undefined || given(icon);
    const Title = `h${headingLevel}` as const;
    const score = rating && (
      <>
        {rating.source && <span className="ps-title-header-rating-source">{rating.source}</span>}
        {/* The space keeps the two apart when they are read; a flex container draws none of it. */}
        {rating.source && ' '}
        <span className="ps-title-header-rating-value">{rating.value}</span>
      </>
    );
    const chip = rating && rating.stars === undefined;
    return (
      <header ref={ref} className={cx('ps-title-header', hasPoster && 'ps-title-header--poster', hasPoster && posterShape === 'round' && 'ps-title-header--round', given(aside) && 'ps-title-header--aside', summaryColumns && !!summary && 'ps-title-header--columns', behind && 'is-backdropped', className)} {...rest}>
        {behind && (
          <div className="ps-title-header-backdrop">
            <img
              src={behind}
              alt=""
              draggable={false}
              style={backdropFocus && { objectPosition: `${percent(backdropFocus.x)} ${percent(backdropFocus.y)}` }}
              onError={() => fail(behind)}
            />
          </div>
        )}
        <div className="ps-title-header-body">
          {hasPoster && (
            <div className="ps-title-header-poster">
              {beside ? <img src={beside} alt="" draggable={false} onError={() => fail(beside)} /> : <span className="ps-title-header-icon">{icon}</span>}
            </div>
          )}
          <div className="ps-title-header-text">
            {overline && <p className="ps-title-header-overline">{overline}</p>}
            <Title className={cx('ps-title-header-title', drawn && 'is-drawn', drawn && logoInverted && 'is-inverted')}>
              {drawn ? <img src={drawn} alt={title} draggable={false} onError={() => fail(drawn)} /> : title}
            </Title>
            {given(path) && <div className="ps-title-header-path">{path}</div>}
            {(!!facts?.length || !!badges?.length || chip) && (
              <div className="ps-title-header-facts">
                {!!facts?.length && <span>{facts.join(' · ')}</span>}
                {!!badges?.length && (
                  <span className="ps-title-header-badges">
                    {badges.map((b) => <MediaBadge key={b}>{b}</MediaBadge>)}
                  </span>
                )}
                {chip && (
                  <Chip className="ps-title-header-rating" role={rating.label ? 'img' : undefined} aria-label={rating.label}>
                    {score}
                  </Chip>
                )}
              </div>
            )}
            {rating?.stars !== undefined && (
              <div className="ps-title-header-score" role={rating.label ? 'img' : undefined} aria-label={rating.label}>
                <Stars of={rating.stars} />
                {score}
              </div>
            )}
            {summary && <p className="ps-title-header-summary">{summary}</p>}
            {given(actions) && <div className="ps-title-header-actions">{actions}</div>}
            {given(children) && <div className="ps-title-header-note">{children}</div>}
          </div>
          {given(aside) && <div className="ps-title-header-aside">{aside}</div>}
        </div>
        {given(tools) && (
          <div className="ps-title-header-tools" role="group" aria-label={toolsLabel}>
            {tools}
          </div>
        )}
      </header>
    );
  }
);
TitleHeader.displayName = 'TitleHeader';
