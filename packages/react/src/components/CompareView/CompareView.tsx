import React, { useEffect, useMemo, useRef, useState } from 'react';
import { IconArrowUp, IconCheck, IconChevronLeft, IconChevronRight, IconClose, IconExpand, IconLayers, IconLock, IconMinus, IconPlus, IconTrash } from '../../icons';
import { useLabels, type LabelOverrides } from '../../labels';
import { cx } from '../../lib/cx';
import { formatBytes, formatDateTime } from '../../lib/format';
import { mergeRefs } from '../../lib/mergeRefs';
import { useControllable } from '../../lib/useControllable';
import { useZoomPan } from '../../lib/useZoomPan';
import { Button } from '../Button';
import { IconButton } from '../IconButton';
import { Tooltip } from '../Tooltip';

export type CompareSide = 'left' | 'right';
export type CompareMark = 'keep' | 'remove';

/** One file of a group of duplicates. */
export interface CompareItem {
  /** Stable and unique within the group: marks are keyed by it. */
  key: string;
  /** The picture to show. */
  src: string;
  /** The file's name. */
  name: string;
  /** The picture's size in pixels. */
  width: number;
  height: number;
  /** The file's size in bytes. */
  size: number;
  /** The format as the app names it: "JPEG", "PNG", "HEIC". */
  format: string;
  /** When the file last changed, ISO 8601. */
  modified: string;
  /** Where it is, as the app shows a folder. */
  folder: string;
  /** Can't be removed: it shows a lock and its Remove is disabled. */
  protected?: boolean;
}

type CompareViewWord =
  | 'compare' | 'compareGroupOf' | 'previousGroup' | 'nextGroup' | 'compareSwipe' | 'compareDivider' | 'compareMembers'
  | 'compareLeft' | 'compareRight' | 'compareKeep' | 'compareRemove' | 'compareProtected' | 'compareResolution'
  | 'compareFileSize' | 'compareFormat' | 'compareModified' | 'compareFolder' | 'compareHigher' | 'compareLarger'
  | 'compareDifferent' | 'open' | 'close' | 'zoomIn' | 'zoomOut' | 'zoomFit';

export interface CompareViewProps {
  /** The whole group, two files or more. */
  items: readonly CompareItem[];
  /** Which members are compared (indexes into `items`). Pass both to control them; default 0 and 1. */
  leftIndex?: number;
  rightIndex?: number;
  /** A member was picked from the group's strip, or the two sides swapped. */
  onIndicesChange?: (left: number, right: number) => void;
  /** Each member's mark, by its `key`; a member with none is undecided. */
  marked?: Readonly<Record<string, CompareMark | undefined>>;
  /** Keep or Remove was pressed (or K, R, Delete): the new mark, or undefined when the same one was pressed again. */
  onMarkChange?: (key: string, mark: CompareMark | undefined) => void;
  /** Shows each side's Open: hand the file to the app's viewer. */
  onOpen?: (side: CompareSide, item: CompareItem) => void;
  /** Shows the close button and lets Escape close. */
  onClose?: () => void;
  /** Previous and next group; each button is disabled while its handler is absent. */
  onPrevGroup?: () => void;
  onNextGroup?: () => void;
  /** Where this group sits among the results: "Group 3 of 41" (`current` counts from 1). */
  group?: { current: number; total: number };
  /** One picture over the other with a divider to drag, instead of side by side. Controlled when given. */
  swipe?: boolean;
  onSwipeChange?: (swipe: boolean) => void;
  /** Moves focus into the view when it appears, so its keys work at once. Default true. */
  autoFocus?: boolean;
  /** For sizes and dates; the reader's own by default. */
  locale?: string;
  className?: string;
  labels?: LabelOverrides<CompareViewWord>;
}

const ZOOM_STEP = 1.25;
// Controls keep their own presses: a drag that starts on one never pans.
const KEEPS_POINTER = 'button, a, input, [role="slider"]';
const isTyping = (el: EventTarget | null) => el instanceof HTMLElement && el.closest('input, textarea, select, [contenteditable="true"]') !== null;
const clampIndex = (i: number, count: number) => Math.min(Math.max(0, Math.trunc(Number.isFinite(i) ? i : 0)), Math.max(0, count - 1));

interface Fact {
  id: string;
  label: string;
  value: (item: CompareItem) => string;
  /** The exact value, when the shown one is rounded. */
  exact?: (item: CompareItem) => string;
  differs: (a: CompareItem, b: CompareItem) => boolean;
  /** Which side is better, for a quiet marker; undefined when neither. */
  better?: (a: CompareItem, b: CompareItem) => CompareSide | undefined;
  betterLabel?: string;
}

const larger = (a: number, b: number): CompareSide | undefined => (a > b ? 'left' : b > a ? 'right' : undefined);

/**
 * Two files of a group of duplicates side by side, to decide which to keep: the pictures zoom and
 * pan together, or lie one over the other with a divider to drag. Under each, its facts, with what
 * differs highlighted and the larger resolution and size marked, and its Keep, Remove and Open.
 * A group of more than two shows its members in a strip, to pick which two are compared.
 */
export function CompareView({
  items, leftIndex, rightIndex, onIndicesChange, marked, onMarkChange, onOpen, onClose, onPrevGroup, onNextGroup, group,
  swipe: swipeProp, onSwipeChange, autoFocus = true, locale, className, labels: ownLabels,
}: CompareViewProps) {
  const labels = useLabels(ownLabels);
  const rootRef = useRef<HTMLDivElement>(null);
  const count = items.length;

  const [pair, setPair] = useControllable<readonly [number, number]>(
    leftIndex !== undefined && rightIndex !== undefined ? [leftIndex, rightIndex] : undefined,
    [0, 1],
    onIndicesChange ? ([l, r]) => onIndicesChange(l, r) : undefined
  );
  const li = clampIndex(pair[0], count);
  let ri = clampIndex(pair[1], count);
  if (ri === li && count > 1) ri = li === 0 ? 1 : 0;
  const left = items[li];
  const right = items[ri];

  const [swipe, setSwipe] = useControllable(swipeProp, false, onSwipeChange);
  const [active, setActive] = useState<CompareSide>('left');
  const [split, setSplit] = useState(0.5);
  const splitDrag = useRef<number | null>(null);

  // One zoom for both sides: the left stage (or the swipe stage) is the hook's, and the right stage
  // forwards its wheel, drags and double-clicks as if they happened at the same spot on the left.
  // Duplicates share their proportions, so the same transform shows the same part of each picture.
  // The larger picture is the content, so actual size is its real pixels.
  const biggest = left && right && right.width * right.height > left.width * left.height ? right : left;
  const groupKey = useMemo(() => items.map((item) => item.key).join('\n'), [items]);
  const zoom = useZoomPan({ content: biggest && { width: biggest.width, height: biggest.height }, step: ZOOM_STEP, resetKey: groupKey });
  const [mainStage, setMainStage] = useState<HTMLElement | null>(null);
  const [rightStage, setRightStage] = useState<HTMLElement | null>(null);
  const mainStageRef = useMemo(() => mergeRefs<HTMLElement>(zoom.stageRef, setMainStage), [zoom.stageRef]);

  const toMain = (point: { x: number; y: number }, from: HTMLElement | null) => {
    if (!from || !mainStage || from === mainStage) return point;
    const a = from.getBoundingClientRect();
    const b = mainStage.getBoundingClientRect();
    return { x: point.x - a.left + b.left, y: point.y - a.top + b.top };
  };

  // The wheel needs a listener that may cancel scrolling, which React's is not.
  const { zoomBy } = zoom;
  useEffect(() => {
    if (!rightStage) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const a = rightStage.getBoundingClientRect();
      const b = mainStage?.getBoundingClientRect() ?? a;
      zoomBy(e.deltaY < 0 ? ZOOM_STEP : 1 / ZOOM_STEP, { x: e.clientX - a.left + b.left, y: e.clientY - a.top + b.top });
    };
    rightStage.addEventListener('wheel', onWheel, { passive: false });
    return () => rightStage.removeEventListener('wheel', onWheel);
  }, [rightStage, mainStage, zoomBy]);

  // Focus moves in when the view appears, unless something inside already has it.
  useEffect(() => {
    const root = rootRef.current;
    if (autoFocus && root && !root.contains(document.activeElement)) root.focus({ preventScroll: true });
    // Only on appearing.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!left || !right) return null;

  const markOf = (item: CompareItem) => marked?.[item.key];
  const toggleMark = (item: CompareItem, mark: CompareMark) => {
    if (mark === 'remove' && item.protected) return;
    onMarkChange?.(item.key, markOf(item) === mark ? undefined : mark);
  };
  const itemOf = (side: CompareSide) => (side === 'left' ? left : right);

  // A member picked from the strip goes to the active side; the other side's member swaps over.
  const pick = (i: number) => {
    if (active === 'left') setPair(i === ri ? [ri, li] : [i, ri]);
    else setPair(i === li ? [ri, li] : [li, i]);
  };

  const bytes = new Intl.NumberFormat(locale, { style: 'unit', unit: 'byte', unitDisplay: 'long' });
  const facts: Fact[] = [
    {
      id: 'resolution', label: labels.compareResolution, value: (i) => `${i.width} × ${i.height}`,
      differs: (a, b) => a.width !== b.width || a.height !== b.height,
      better: (a, b) => larger(a.width * a.height, b.width * b.height), betterLabel: labels.compareHigher,
    },
    {
      id: 'size', label: labels.compareFileSize, value: (i) => formatBytes(i.size, locale), exact: (i) => bytes.format(i.size),
      differs: (a, b) => a.size !== b.size,
      better: (a, b) => larger(a.size, b.size), betterLabel: labels.compareLarger,
    },
    { id: 'format', label: labels.compareFormat, value: (i) => i.format, differs: (a, b) => a.format.toLowerCase() !== b.format.toLowerCase() },
    // As shown, to the minute: seconds apart reads the same, so it isn't marked as different.
    {
      id: 'modified', label: labels.compareModified, value: (i) => formatDateTime(i.modified, locale),
      differs: (a, b) => formatDateTime(a.modified, locale) !== formatDateTime(b.modified, locale),
    },
    { id: 'folder', label: labels.compareFolder, value: (i) => i.folder, differs: (a, b) => a.folder !== b.folder },
  ];

  const sideLabel = (side: CompareSide) => (side === 'left' ? labels.compareLeft : labels.compareRight);

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    // A menu or dialog opened from inside sits elsewhere in the page: its keys are its own.
    if (!e.currentTarget.contains(e.target as Node) || e.defaultPrevented) return;
    if (e.key === 'Escape') {
      if (!onClose) return;
      e.preventDefault();
      onClose();
      return;
    }
    if (isTyping(e.target) || e.altKey) return;
    const key = e.key.toLowerCase();
    const zoomKey =
      key === '+' || key === '=' ? () => zoom.zoomBy(ZOOM_STEP)
      : key === '-' ? () => zoom.zoomBy(1 / ZOOM_STEP)
      : key === '0' ? zoom.reset
      : undefined;
    if (e.ctrlKey || e.metaKey) {
      if (!zoomKey) return;
      // Without this a browser would zoom the whole page.
      e.preventDefault();
      zoomKey();
      return;
    }
    if (e.shiftKey && key.startsWith('arrow')) return;
    const action =
      key === 'arrowleft' ? () => setActive('left')
      : key === 'arrowright' ? () => setActive('right')
      : key === 'k' ? () => toggleMark(itemOf(active), 'keep')
      : key === 'r' || key === 'delete' ? () => toggleMark(itemOf(active), 'remove')
      : zoomKey;
    if (!action) return;
    e.preventDefault();
    action();
  };

  // A stage's own presses: the side becomes active, and a drag pans (both sides together).
  const stageHandlers = (side: CompareSide) => ({
    ...zoom.panHandlers,
    onPointerDown: (e: React.PointerEvent<HTMLElement>) => {
      const target = e.target as HTMLElement;
      if (!e.currentTarget.contains(target) || target.closest(KEEPS_POINTER)) return;
      if (!swipe) setActive(side);
      zoom.panHandlers.onPointerDown?.(e);
    },
    // The middle button pans: no autoscroll.
    onMouseDown: (e: React.MouseEvent) => e.button === 1 && e.preventDefault(),
    onDoubleClick: (e: React.MouseEvent<HTMLElement>) => {
      if ((e.target as HTMLElement).closest(KEEPS_POINTER)) return;
      zoom.toggle(toMain({ x: e.clientX, y: e.clientY }, e.currentTarget));
    },
  });

  const stageClass = (extra?: string | false) =>
    cx('ps-compare-view-stage', zoom.zoomed && 'is-zoomed', zoom.dragging && 'is-dragging', extra);

  const picture = (item: CompareItem) => (
    <div className="ps-compare-view-canvas" style={zoom.style}>
      <img src={item.src} alt={item.name} draggable={false} />
    </div>
  );

  const splitFrom = (clientX: number) => {
    if (!mainStage) return;
    const r = mainStage.getBoundingClientRect();
    if (r.width > 0) setSplit(Math.min(1, Math.max(0, (clientX - r.left) / r.width)));
  };
  const divider = (
    <div
      className="ps-compare-view-divider"
      role="slider"
      tabIndex={0}
      aria-label={labels.compareDivider}
      aria-orientation="horizontal"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(split * 100)}
      aria-valuetext={`${Math.round(split * 100)}%`}
      onPointerDown={(e) => {
        e.stopPropagation();
        splitDrag.current = e.pointerId;
        e.currentTarget.setPointerCapture?.(e.pointerId);
      }}
      onPointerMove={(e) => splitDrag.current === e.pointerId && splitFrom(e.clientX)}
      onPointerUp={() => { splitDrag.current = null; }}
      onPointerCancel={() => { splitDrag.current = null; }}
      onDoubleClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => {
        const next =
          e.key === 'ArrowLeft' ? split - 0.05
          : e.key === 'ArrowRight' ? split + 0.05
          : e.key === 'Home' ? 0
          : e.key === 'End' ? 1
          : undefined;
        if (next === undefined) return;
        e.preventDefault();
        setSplit(Math.min(1, Math.max(0, next)));
      }}
    >
      <span className="ps-compare-view-divider-grip" aria-hidden="true" />
    </div>
  );

  const zoomPercent = zoom.pixelRatio !== undefined ? `${Math.round(zoom.pixelRatio * 100)}%` : `${Math.round(zoom.state.scale * 100)}%`;

  const info = (side: CompareSide) => {
    const item = itemOf(side);
    const other = itemOf(side === 'left' ? 'right' : 'left');
    const mark = markOf(item);
    const [a, b] = side === 'left' ? [item, other] : [other, item];
    return (
      <section
        className={cx('ps-compare-view-info', active === side && 'is-active', mark && `is-${mark}`)}
        aria-label={`${sideLabel(side)}: ${item.name}`}
        onPointerDown={() => setActive(side)}
      >
        <div className="ps-compare-view-info-head">
          {item.protected && (
            <span className="ps-compare-view-lock" title={labels.compareProtected}>
              <IconLock size={14} />
              <span className="ps-visually-hidden">{labels.compareProtected}</span>
            </span>
          )}
          <Tooltip label={item.name} onlyWhenClipped>
            <h3 className="ps-compare-view-name">{item.name}</h3>
          </Tooltip>
        </div>
        <dl className="ps-compare-view-facts">
          {facts.map((fact) => {
            const differs = fact.differs(a, b);
            const better = fact.better?.(a, b) === side;
            return (
              <div key={fact.id} className={cx('ps-compare-view-fact', differs && 'is-different')} data-fact={fact.id}>
                <dt>{fact.label}</dt>
                <dd title={fact.exact?.(item)}>
                  <span className="ps-compare-view-value">{fact.value(item)}</span>
                  {better && (
                    <span className="ps-compare-view-better" title={fact.betterLabel}>
                      <IconArrowUp size={12} />
                      <span className="ps-visually-hidden">{fact.betterLabel}</span>
                    </span>
                  )}
                  {differs && <span className="ps-visually-hidden"> ({labels.compareDifferent})</span>}
                </dd>
              </div>
            );
          })}
        </dl>
        <div className="ps-compare-view-actions">
          <Button size="sm" variant={mark === 'keep' ? 'primary' : 'secondary'} aria-pressed={mark === 'keep'} icon={<IconCheck size={14} />} onClick={() => toggleMark(item, 'keep')}>
            {labels.compareKeep}
          </Button>
          <Button size="sm" variant={mark === 'remove' ? 'danger' : 'secondary'} aria-pressed={mark === 'remove'} disabled={item.protected} icon={<IconTrash size={14} />} onClick={() => toggleMark(item, 'remove')}>
            {labels.compareRemove}
          </Button>
          {onOpen && (
            <Button size="sm" variant="tonal" className="ps-compare-view-open" icon={<IconExpand size={14} />} onClick={() => onOpen(side, item)}>
              {labels.open}
            </Button>
          )}
        </div>
      </section>
    );
  };

  return (
    <div
      ref={rootRef}
      role="region"
      aria-label={labels.compare}
      tabIndex={-1}
      className={cx('ps-compare-view', swipe && 'is-swipe', className)}
      onKeyDown={onKeyDown}
    >
      <header className="ps-compare-view-bar">
        <div className="ps-compare-view-group">
          <IconButton label={labels.previousGroup} size="sm" disabled={!onPrevGroup} onClick={onPrevGroup}>
            <IconChevronLeft size={16} />
          </IconButton>
          <IconButton label={labels.nextGroup} size="sm" disabled={!onNextGroup} onClick={onNextGroup}>
            <IconChevronRight size={16} />
          </IconButton>
        </div>
        {group && (
          <span className="ps-compare-view-position">
            {labels.compareGroupOf.replace('{current}', String(group.current)).replace('{total}', String(group.total))}
          </span>
        )}
        <span className="ps-compare-view-spacer" />
        <div className="ps-compare-view-group">
          <IconButton label={labels.compareSwipe} size="sm" pressed={swipe} onClick={() => setSwipe(!swipe)}>
            <IconLayers size={16} />
          </IconButton>
          {onClose && (
            <IconButton label={labels.close} size="sm" onClick={onClose}>
              <IconClose size={16} strokeWidth={2.2} />
            </IconButton>
          )}
        </div>
      </header>

      {count > 2 && (
        <div className="ps-compare-view-members" role="group" aria-label={labels.compareMembers}>
          {items.map((item, i) => {
            const side: CompareSide | undefined = i === li ? 'left' : i === ri ? 'right' : undefined;
            const mark = markOf(item);
            return (
              <Tooltip key={item.key} label={item.name}>
                <button
                  type="button"
                  className={cx('ps-compare-view-member', side && `is-${side}`, mark && `is-${mark}`)}
                  aria-pressed={side !== undefined}
                  onClick={() => pick(i)}
                >
                  <img src={item.src} alt="" draggable={false} />
                  <span className="ps-visually-hidden">{item.name}</span>
                  {side && <span className="ps-compare-view-member-side">{sideLabel(side)}</span>}
                  {(mark || item.protected) && (
                    <span className="ps-compare-view-member-mark" aria-hidden="true">
                      {item.protected ? <IconLock size={12} /> : mark === 'keep' ? <IconCheck size={12} /> : <IconTrash size={12} />}
                    </span>
                  )}
                </button>
              </Tooltip>
            );
          })}
        </div>
      )}

      <div className="ps-compare-view-stages">
        {swipe ? (
          <div ref={mainStageRef} className={stageClass('is-swipe')} style={{ '--ps-compare-view-split': `${split * 100}%` } as React.CSSProperties} {...stageHandlers('left')}>
            <div className="ps-compare-view-layer">{picture(left)}</div>
            <div className="ps-compare-view-layer is-over">{picture(right)}</div>
            <span className="ps-compare-view-side">{labels.compareLeft}</span>
            <span className="ps-compare-view-side is-end">{labels.compareRight}</span>
            {divider}
          </div>
        ) : (
          <>
            <div ref={mainStageRef} className={stageClass(active === 'left' && 'is-active')} data-side="left" {...stageHandlers('left')}>
              {picture(left)}
              <span className="ps-compare-view-side">{labels.compareLeft}</span>
            </div>
            <div ref={setRightStage} className={stageClass(active === 'right' && 'is-active')} data-side="right" {...stageHandlers('right')}>
              {picture(right)}
              <span className="ps-compare-view-side">{labels.compareRight}</span>
            </div>
          </>
        )}
        <div className="ps-compare-view-zoom">
          <IconButton label={labels.zoomOut} size="sm" surface="overlay" onClick={() => zoom.zoomBy(1 / ZOOM_STEP)} disabled={!zoom.zoomed}>
            <IconMinus size={16} />
          </IconButton>
          <button type="button" className="ps-compare-view-percent" title={labels.zoomFit} aria-label={`${labels.zoomFit} (${zoomPercent})`} onClick={zoom.reset}>
            {zoomPercent}
          </button>
          <IconButton label={labels.zoomIn} size="sm" surface="overlay" onClick={() => zoom.zoomBy(ZOOM_STEP)}>
            <IconPlus size={16} />
          </IconButton>
        </div>
      </div>

      <div className="ps-compare-view-infos">
        {info('left')}
        {info('right')}
      </div>
    </div>
  );
}
