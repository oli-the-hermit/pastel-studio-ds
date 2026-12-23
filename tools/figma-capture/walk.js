// Runs in the page (headless Chromium): reads what the browser drew under an element into a tree
// the Figma plugin can rebuild. Every box keeps its place and size as drawn (relative to the root),
// its fills, borders, corners, shadows and blur; text keeps its words and each run's font and
// colour; an <svg> is kept as SVG with its colours written in; a picture is kept as a JPEG or
// PNG. A flex row or column also says how it is laid out, so the plugin can try auto layout and
// keep it only when it puts everything where the browser did.
//
// Exposed as window.__figmaWalk(root, { skipRootBox }) → { node, images }.
(() => {
  const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'TEMPLATE', 'NOSCRIPT', 'LINK', 'META', 'HEAD', 'TITLE']);
  const INLINE = new Set(['inline', 'contents']);
  const round = (v) => Math.round(v * 100) / 100;

  // ── Colours ──
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1;
  const ctx2d = canvas.getContext('2d', { willReadFrequently: true });
  /** Any CSS colour → [r, g, b, a] (0–1), or null when it draws nothing. */
  function rgba(css) {
    if (!css || css === 'transparent' || css === 'none') return null;
    let m = css.match(/^rgba?\(([^)]+)\)$/);
    if (!m) {
      // What is no colour at all (a size, a time, a font: the tokens are asked too) is none: the
      // canvas would keep its black for it.
      if (!CSS.supports('color', css)) return null;
      // color(srgb …), oklch(…), color-mix(…): let the canvas resolve it.
      const read = (c) => {
        ctx2d.clearRect(0, 0, 1, 1);
        ctx2d.fillStyle = '#000';
        ctx2d.fillStyle = c;
        ctx2d.fillRect(0, 0, 1, 1);
        return ctx2d.getImageData(0, 0, 1, 1).data;
      };
      let d = read(css);
      if (d[3] === 0) return null;
      const alpha = round(d[3] / 255);
      // A see-through colour comes back from the canvas a shade or two off (it keeps colour × alpha
      // in whole numbers), so its colour is read once more with the alpha taken out.
      if (d[3] < 255) {
        const solid = `rgb(from ${css} r g b / 1)`;
        if (CSS.supports('color', solid)) { const o = read(solid); if (o[3] === 255) d = o; }
      }
      return [d[0] / 255, d[1] / 255, d[2] / 255, alpha];
    }
    const p = m[1].split(/[\s,/]+/).filter(Boolean).map((v, i) => (v.endsWith('%') ? (parseFloat(v) / 100) * (i < 3 ? 255 : 1) : Number(v)));
    if (p.some((v) => Number.isNaN(v))) return null;
    const a = p.length > 3 ? p[3] : 1;
    if (a === 0) return null;
    return [p[0] / 255, p[1] / 255, p[2] / 255, round(a)];
  }

  /** Splits a comma list at the top level (not inside parentheses). */
  function splitTop(s) {
    const out = []; let depth = 0, start = 0;
    for (let i = 0; i < s.length; i++) {
      const c = s[i];
      if (c === '(') depth++;
      else if (c === ')') depth--;
      else if (c === ',' && depth === 0) { out.push(s.slice(start, i).trim()); start = i + 1; }
    }
    out.push(s.slice(start).trim());
    return out.filter(Boolean);
  }

  function shadows(css) {
    if (!css || css === 'none') return [];
    return splitTop(css).map((one) => {
      const color = one.match(/(rgba?\([^)]*\)|#[0-9a-f]+|color\([^)]*\))/i);
      const rest = one.replace(color ? color[0] : '', '').trim();
      const inset = /\binset\b/.test(rest);
      const n = rest.replace('inset', '').trim().split(/\s+/).map(parseFloat).filter((v) => !Number.isNaN(v));
      const c = rgba(color ? color[0] : 'rgba(0,0,0,1)');
      if (!c) return null;
      return { inset, x: n[0] || 0, y: n[1] || 0, blur: n[2] || 0, spread: n[3] || 0, color: c };
    }).filter(Boolean);
  }

  /** Where a stop is on a gradient line of that length: "40%", "48px" or "calc(-9% + 652px)" → 0–1, or null. */
  function stopAt(text, length) {
    let at = 0, any = false;
    for (const m of text.matchAll(/([+-]?)\s*([\d.]+)(%|px)/g)) {
      const v = parseFloat(m[2]) * (m[1] === '-' ? -1 : 1);
      if (m[3] === 'px' && !length) return null;
      at += m[3] === '%' ? v / 100 : v / length;
      any = true;
    }
    return any ? at : null;
  }

  /**
   * linear-gradient(…) → { angle (CSS degrees), stops: [{ at: 0–1, color }] }, or null. With the box's
   * size, stops given in pixels are placed too.
   */
  function linearGradient(css, w, h) {
    const m = css.match(/^linear-gradient\((.*)\)$/);
    if (!m) return null;
    const parts = splitTop(m[1]);
    let angle = 180;
    const first = parts[0];
    if (/^-?[\d.]+(deg|turn|rad)$/.test(first)) {
      const v = parseFloat(first);
      angle = first.endsWith('turn') ? v * 360 : first.endsWith('rad') ? (v * 180) / Math.PI : v;
      parts.shift();
    } else if (first.startsWith('to ')) {
      const dir = first.slice(3).trim();
      angle = { top: 0, right: 90, bottom: 180, left: 270, 'top right': 45, 'right top': 45, 'bottom right': 135, 'right bottom': 135, 'bottom left': 225, 'left bottom': 225, 'top left': 315, 'left top': 315 }[dir] ?? 180;
      parts.shift();
    }
    const rad = (angle * Math.PI) / 180;
    const length = w && h ? Math.abs(w * Math.sin(rad)) + Math.abs(h * Math.cos(rad)) : 0;
    const stops = parts.map((p) => {
      const col = p.match(/(rgba?\([^)]*\)|#[0-9a-f]+|color\([^)]*\)|transparent)/i);
      const at = p.replace(col ? col[0] : '', '').trim();
      const c = col && col[0] === 'transparent' ? [0, 0, 0, 0] : rgba(col ? col[0] : '') || [0, 0, 0, 0];
      return { at: stopAt(at, length), color: c };
    });
    stops.forEach((s, i) => { if (s.at === null) s.at = i === 0 ? 0 : i === stops.length - 1 ? 1 : null; });
    // Stops without a place are spread evenly between their neighbours.
    for (let i = 1; i < stops.length - 1; i++) {
      if (stops[i].at !== null) continue;
      let j = i; while (stops[j].at === null) j++;
      const a = stops[i - 1].at, b = stops[j].at;
      for (let k = i; k < j; k++) stops[k].at = a + ((b - a) * (k - i + 1)) / (j - i + 1);
    }
    // A stop before the start or past the end: the gradient is cut there, at the colour it has there
    const mix = (a, b, t) => a.color.map((v, i) => v + (b.color[i] - v) * t);
    const cut = (edge) => {
      for (let i = 1; i < stops.length; i++) {
        const a = stops[i - 1], b = stops[i];
        if (a.at < edge && b.at > edge) { stops.splice(i, 0, { at: edge, color: mix(a, b, (edge - a.at) / (b.at - a.at)) }); return; }
      }
    };
    if (stops.some((s) => s.at < 0)) { cut(0); while (stops.length > 1 && stops[1].at <= 0) stops.shift(); stops[0].at = Math.max(0, stops[0].at); }
    if (stops.some((s) => s.at > 1)) { cut(1); while (stops.length > 1 && stops[stops.length - 2].at >= 1) stops.pop(); stops[stops.length - 1].at = Math.min(1, stops[stops.length - 1].at); }
    return { angle, stops };
  }

  /**
   * mask-image → { how: 'add' | 'intersect', layers: [{ angle, stops }] }: what of the box shows, as
   * gradients whose colours' opacity is what counts. Only linear gradients are read; another layer
   * (a radial one) is left out, so the box shows a little more or less there.
   */
  function maskOf(cs, w, h) {
    const css = cs.maskImage || cs.webkitMaskImage;
    if (!css || css === 'none' || !(w > 0 && h > 0)) return null;
    const layers = splitTop(css).map((layer) => linearGradient(layer.trim(), w, h)).filter(Boolean);
    if (!layers.length) return null;
    const how = String(cs.maskComposite || '').split(',')[0].trim() === 'intersect' ? 'intersect' : 'add';
    return { how, layers };
  }

  // ── Pictures ──
  const images = {};
  let imageCount = 0;
  const imageKeys = new Map();
  /**
   * A picture, by its address: the capture fetches its bytes outside the page (drawing many pictures
   * into canvases here crashes the page). Each address is kept once.
   */
  function picture(src) {
    if (!src) return null;
    if (imageKeys.has(src)) return imageKeys.get(src);
    const id = `img${++imageCount}`;
    images[id] = new URL(src, location.href).href;
    imageKeys.set(src, id);
    return id;
  }
  function urlOf(bg) {
    const m = bg.match(/url\(["']?([^"')]+)["']?\)/);
    return m ? m[1] : null;
  }

  // ── Text ──
  const FONT_STYLE = (w, italic) => {
    const name = w >= 800 ? 'ExtraBold' : w >= 700 ? 'Bold' : w >= 600 ? 'SemiBold' : w >= 500 ? 'Medium' : w >= 400 ? 'Regular' : w >= 300 ? 'Light' : 'Thin';
    return italic ? (name === 'Regular' ? 'Italic' : `${name} Italic`) : name;
  };
  function fontFamily(css) {
    const first = css.split(',')[0].trim().replace(/^["']|["']$/g, '');
    return first.replace(/ Variable$/, '');
  }
  function runStyle(cs) {
    const size = parseFloat(cs.fontSize);
    const lh = cs.lineHeight === 'normal' ? null : parseFloat(cs.lineHeight);
    const ls = cs.letterSpacing === 'normal' ? 0 : parseFloat(cs.letterSpacing);
    return {
      family: fontFamily(cs.fontFamily),
      style: FONT_STYLE(parseInt(cs.fontWeight, 10) || 400, cs.fontStyle === 'italic'),
      size,
      lh,
      ls,
      color: rgba(cs.color) || [0, 0, 0, 0],
      deco: cs.textDecorationLine.includes('underline') ? 'UNDERLINE' : cs.textDecorationLine.includes('line-through') ? 'STRIKETHROUGH' : null,
      tcase: { uppercase: 'UPPER', lowercase: 'LOWER', capitalize: 'TITLE' }[cs.textTransform] || null,
    };
  }

  const visibleStyle = (cs) => cs.display !== 'none' && cs.visibility !== 'hidden' && cs.visibility !== 'collapse';
  const clips = (cs) => cs.overflow !== 'visible' || cs.overflowX !== 'visible' || cs.overflowY !== 'visible';
  /**
   * Kept for screen readers only: clipped away whole (clip-path: inset(50%), clip: rect(0 0 0 0)).
   * The browser draws nothing of it; Figma knows no such thing and would draw its words.
   */
  const clippedAway = (cs) => /^inset\(\s*(50|100)%/.test(cs.clipPath || '')
    || (cs.position !== 'static' && /^rect\(\s*0(px)?[\s,]+0(px)?[\s,]+0(px)?[\s,]+0(px)?\s*\)$/.test(cs.clip || ''));

  /** An element that only holds words (and inline elements without boxes of their own). */
  function isTextOnly(el, _cs) {
    if (el.tagName === 'svg' || el.tagName === 'IMG' || el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT') return false;
    let hasText = false;
    for (const child of el.childNodes) {
      if (child.nodeType === 3) { if (child.textContent.trim()) hasText = true; continue; }
      if (child.nodeType !== 1) continue;
      const ccs = getComputedStyle(child);
      if (!visibleStyle(ccs) || clippedAway(ccs)) continue;
      if (!INLINE.has(ccs.display) || child.tagName === 'svg' || child.tagName === 'IMG' || hasBox(ccs)) return false;
      if (!isTextOnly(child, ccs) && child.textContent.trim()) return false;
      if (child.textContent.trim()) hasText = true;
    }
    return hasText;
  }

  /** Text runs of an element made only of words: each with its own style. */
  function runsOf(el, out = []) {
    for (const child of el.childNodes) {
      if (child.nodeType === 3) {
        const t = child.textContent.replace(/\s+/g, ' ');
        if (t) out.push({ text: t, style: runStyle(getComputedStyle(child.parentElement)) });
      } else if (child.nodeType === 1) {
        const ccs = getComputedStyle(child);
        if (!visibleStyle(ccs) || clippedAway(ccs)) continue;
        if (child.tagName === 'BR') { out.push({ text: '\n', style: runStyle(ccs) }); continue; }
        runsOf(child, out);
      }
    }
    return out;
  }

  function lineCount(range) {
    const tops = new Set();
    for (const r of range.getClientRects()) if (r.width > 0) tops.add(Math.round(r.top));
    return tops.size;
  }

  function textNode(el, cs, rootBox, name) {
    const parts = runsOf(el);
    // White space at the ends is dropped, as the browser does
    while (parts.length && !parts[0].text.trim()) parts.shift();
    while (parts.length && !parts[parts.length - 1].text.trim()) parts.pop();
    if (!parts.length) return null;
    parts[0].text = parts[0].text.replace(/^\s+/, '');
    parts[parts.length - 1].text = parts[parts.length - 1].text.replace(/\s+$/, '');
    const range = document.createRange();
    range.selectNodeContents(el);
    const r = range.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) return null;
    const lines = lineCount(range);
    const box = el.getBoundingClientRect();
    const pad = { l: parseFloat(cs.paddingLeft) + parseFloat(cs.borderLeftWidth), r: parseFloat(cs.paddingRight) + parseFloat(cs.borderRightWidth) };
    const ellipsis = cs.textOverflow === 'ellipsis' && el.scrollWidth > el.clientWidth + 1;
    const clamp = parseInt(cs.webkitLineClamp, 10);
    const contentW = box.width - pad.l - pad.r;
    // Text keeps its box's width when it has several lines, is cut ("…") or may be, or is one line
    // set in the middle or at the end of a wider box. One line as wide as its box, or wider (it runs
    // out of it), is drawn at its own width: at the box's width Figma would break it into lines.
    const aligned = cs.textAlign !== 'start' && cs.textAlign !== 'left' && cs.display !== 'inline';
    const fixed = lines > 1 || ellipsis || clamp > 0 || (aligned && contentW > r.width + 1);
    let x = r.left, w = r.width;
    if (fixed) { x = box.left + pad.l; w = contentW; }
    let chars = '', runs = [];
    for (const p of parts) { runs.push({ s: chars.length, e: chars.length + p.text.length, ...p.style }); chars += p.text; }
    return {
      t: 'text', n: name, chars, runs,
      x: round(x - rootBox.left), y: round(r.top - rootBox.top), w: round(Math.max(1, w)), h: round(r.height),
      align: { center: 'CENTER', right: 'RIGHT', end: 'RIGHT', justify: 'JUSTIFIED' }[cs.textAlign] || 'LEFT',
      resize: fixed ? 'HEIGHT' : 'WIDTH_AND_HEIGHT', lines,
      truncate: ellipsis || clamp > 0 ? { lines: clamp > 0 ? clamp : 1 } : null,
      o: parseFloat(cs.opacity) < 1 ? parseFloat(cs.opacity) : undefined,
    };
  }

  // ── Boxes ──
  function hasBox(cs) {
    if (rgba(cs.backgroundColor)) return true;
    if (cs.backgroundImage && cs.backgroundImage !== 'none') return true;
    if (cs.boxShadow && cs.boxShadow !== 'none') return true;
    for (const s of ['Top', 'Right', 'Bottom', 'Left']) if (parseFloat(cs[`border${s}Width`]) > 0 && cs[`border${s}Style`] !== 'none') return true;
    if (parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom) + parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight) > 0) return true;
    return false;
  }

  function boxStyle(el, cs, w, h) {
    const out = {};
    const fills = [];
    const bg = rgba(cs.backgroundColor);
    // background-image layers are drawn over the colour; Figma lists the bottom first.
    const layers = cs.backgroundImage && cs.backgroundImage !== 'none' ? splitTop(cs.backgroundImage).reverse() : [];
    if (bg) fills.push({ k: 'solid', c: bg });
    for (const layer of layers) {
      const g = linearGradient(layer, w, h);
      if (g) { fills.push({ k: 'linear', ...g }); continue; }
      const url = urlOf(layer);
      if (url) {
        const id = picture(url);
        if (id) fills.push({ k: 'image', id, fit: cs.backgroundSize === 'contain' ? 'FIT' : 'FILL' });
      }
    }
    if (fills.length) out.fill = fills;
    const sides = ['Top', 'Right', 'Bottom', 'Left'].map((s) => (cs[`border${s}Style`] !== 'none' ? parseFloat(cs[`border${s}Width`]) : 0));
    if (sides.some((v) => v > 0)) {
      const i = sides.findIndex((v) => v > 0);
      const c = rgba(cs[`border${['Top', 'Right', 'Bottom', 'Left'][i]}Color`]);
      if (c) out.stroke = { c, w: sides, dash: /dash|dot/.test(cs.borderTopStyle) ? [4, 3] : null };
    }
    // A radius in percent (a round picture) is of the box's own size
    const radius = ['TopLeft', 'TopRight', 'BottomRight', 'BottomLeft'].map((k) => {
      const v = String(cs[`border${k}Radius`] || '').split(' ')[0];
      const px = v.endsWith('%') ? (parseFloat(v) || 0) / 100 * Math.min(w, h) : parseFloat(v) || 0;
      return Math.min(px, w / 2, h / 2);
    });
    if (radius.some((v) => v > 0)) out.r = radius.map(round);
    const fx = shadows(cs.boxShadow);
    const blur = cs.backdropFilter && cs.backdropFilter.match(/blur\(([\d.]+)px\)/);
    if (blur) fx.push({ blurBg: parseFloat(blur[1]) });
    const lblur = cs.filter && cs.filter.match(/blur\(([\d.]+)px\)/);
    if (lblur) fx.push({ blurLayer: parseFloat(lblur[1]) });
    // A hairline drawn as an inset shadow (inset 0 0 0 1px) is a border on the inside. As an inner
    // shadow Figma would draw it inside the text of a box that has no fill.
    const line = fx.findIndex((f) => f.inset && !f.x && !f.y && !f.blur && f.spread > 0 && f.color);
    if (line >= 0 && !out.stroke) {
      const f = fx.splice(line, 1)[0];
      out.stroke = { c: f.color, w: [f.spread, f.spread, f.spread, f.spread], dash: null };
    }
    if (fx.length) out.fx = fx;
    const o = parseFloat(cs.opacity);
    if (o < 1) out.o = o;
    if (clips(cs)) out.clip = true;
    if (cs.mixBlendMode && cs.mixBlendMode !== 'normal') out.blend = cs.mixBlendMode.toUpperCase().replace('-', '_');
    const mask = maskOf(cs, w, h);
    if (mask) out.mask = mask;
    return out;
  }

  /** A text node's words line by line, each line with the box it stands in. */
  function linesOf(textNode) {
    const out = [];
    const range = document.createRange();
    for (const m of textNode.data.matchAll(/\S+/g)) {
      range.setStart(textNode, m.index); range.setEnd(textNode, m.index + m[0].length);
      const box = range.getClientRects()[0];
      if (!box) continue;
      const last = out[out.length - 1];
      if (last && Math.abs(last.box.top - box.top) < box.height / 2) { last.text += ` ${m[0]}`; last.end = m.index + m[0].length; }
      else out.push({ text: m[0], start: m.index, end: m.index + m[0].length, box });
    }
    for (const line of out) { range.setStart(textNode, line.start); range.setEnd(textNode, line.end); line.box = range.getBoundingClientRect(); }
    return out;
  }

  /** Figma draws in the order of the layers alone: a child with a z-index goes after the ones that would cover it. */
  function raise(node) {
    const meet = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
    const lifted = node.kids.filter((k, i) => k.z && node.kids.slice(i + 1).some((o) => (o.z || 0) < k.z && meet(k, o)));
    if (lifted.length) node.kids = [...node.kids.filter((k) => !lifted.includes(k)), ...lifted.sort((a, b) => a.z - b.z)];
    for (const k of node.kids) delete k.z;
  }

  /** An outline that shows (what is chosen, what has the focus): a ring of its own over the box, inside it or around it. */
  function outlineOf(cs, node) {
    const wide = parseFloat(cs.outlineWidth) || 0;
    const c = cs.outlineStyle === 'solid' && wide > 0 ? rgba(cs.outlineColor) : null;
    if (!c || c[3] === 0) return null;
    const off = (parseFloat(cs.outlineOffset) || 0) + wide;
    // Around a box that cuts what it holds, the ring would be cut too: it lies on the box's edge instead
    const by = node.clip ? Math.min(0, off) : off;
    const w = node.w + 2 * by, h = node.h + 2 * by;
    if (w <= 2 * wide || h <= 2 * wide) return null;
    return { t: 'frame', n: 'outline', x: round(node.x - by), y: round(node.y - by), w: round(w), h: round(h), abs: true,
      stroke: { c, w: [wide, wide, wide, wide], dash: null }, r: (node.r || [0, 0, 0, 0]).map((v) => (v > 0 ? round(Math.max(0, v + by)) : 0)), kids: [] };
  }

  /** How a flex box lays out its children, for the plugin to try as auto layout. */
  function flexOf(cs) {
    if (cs.display !== 'flex' && cs.display !== 'inline-flex') return null;
    if (cs.flexWrap !== 'nowrap') return null;
    const row = cs.flexDirection === 'row';
    if (cs.flexDirection !== 'row' && cs.flexDirection !== 'column') return null;
    const gap = parseFloat(row ? cs.columnGap : cs.rowGap) || 0;
    const just = { 'flex-start': 'MIN', start: 'MIN', normal: 'MIN', left: 'MIN', center: 'CENTER', 'flex-end': 'MAX', end: 'MAX', right: 'MAX', 'space-between': 'SPACE_BETWEEN' }[cs.justifyContent];
    const align = { 'flex-start': 'MIN', start: 'MIN', center: 'CENTER', 'flex-end': 'MAX', end: 'MAX', baseline: 'BASELINE', normal: 'STRETCH', stretch: 'STRETCH' }[cs.alignItems];
    if (!just || !align) return null;
    return {
      dir: row ? 'HORIZONTAL' : 'VERTICAL', gap: round(gap), main: just, cross: align,
      pad: [cs.paddingTop, cs.paddingRight, cs.paddingBottom, cs.paddingLeft].map((v) => round(parseFloat(v))),
      border: ['Top', 'Right', 'Bottom', 'Left'].map((s) => (cs[`border${s}Style`] !== 'none' ? round(parseFloat(cs[`border${s}Width`])) : 0)),
    };
  }

  function svgNode(el, rootBox, name) {
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) return null;
    const clone = el.cloneNode(true);
    const src = [el, ...el.querySelectorAll('*')];
    const dst = [clone, ...clone.querySelectorAll('*')];
    src.forEach((s, i) => {
      const cs = getComputedStyle(s);
      const d = dst[i];
      if (cs.display === 'none') { d.remove(); return; }
      for (const prop of ['fill', 'stroke']) {
        const v = cs[prop];
        if (v && v !== 'none' && !v.startsWith('url(')) { const c = rgba(v); d.setAttribute(prop, c ? `rgb(${Math.round(c[0] * 255)},${Math.round(c[1] * 255)},${Math.round(c[2] * 255)})` : 'none'); const a = (c ? c[3] : 1) * (parseFloat(cs[`${prop}Opacity`]) || 0); if (c && a < 1) d.setAttribute(`${prop}-opacity`, String(round(a * 100) / 100)); }
        else if (v === 'none') d.setAttribute(prop, 'none');
      }
      if (cs.strokeWidth && s.tagName !== 'svg') d.setAttribute('stroke-width', cs.strokeWidth.replace('px', ''));
      for (const a of ['stroke-linecap', 'stroke-linejoin']) { const v = cs.getPropertyValue(a); if (v) d.setAttribute(a, v); }
      if (parseFloat(cs.opacity) < 1 && s !== el) d.setAttribute('opacity', cs.opacity);
      d.removeAttribute('class');
      d.removeAttribute('style');
    });
    // An icon turned by CSS (transform: rotate on it or on what holds it: an open row's chevron, a
    // progress ring that starts at the top) is turned inside its SVG, about its middle, and keeps
    // the box it has when it is not turned.
    let x = r.left, y = r.top, w = r.width, h = r.height;
    const m = el.getScreenCTM && el.getScreenCTM();
    const vb = el.viewBox && el.viewBox.baseVal && el.viewBox.baseVal.width > 0 ? el.viewBox.baseVal : null;
    if (m) {
      const sx = Math.hypot(m.a, m.b), sy = Math.hypot(m.c, m.d);
      if (sx > 0 && sy > 0 && (Math.abs(m.b) > 0.01 * sx || Math.abs(m.c) > 0.01 * sy || m.a < 0 || m.d < 0)) {
        const f = (v) => Math.round(v * 10000) / 10000;
        const cx = vb ? vb.x + vb.width / 2 : r.width / 2, cy = vb ? vb.y + vb.height / 2 : r.height / 2;
        const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        g.setAttribute('transform', `translate(${f(cx)} ${f(cy)}) matrix(${f(m.a / sx)} ${f(m.b / sx)} ${f(m.c / sy)} ${f(m.d / sy)} 0 0) translate(${f(-cx)} ${f(-cy)})`);
        while (clone.firstChild) g.appendChild(clone.firstChild);
        clone.appendChild(g);
        if (vb) { w = sx * vb.width; h = sy * vb.height; x = r.left + r.width / 2 - w / 2; y = r.top + r.height / 2 - h / 2; }
      }
    }
    clone.setAttribute('width', String(round(w)));
    clone.setAttribute('height', String(round(h)));
    if (!clone.getAttribute('xmlns')) clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    const cs = getComputedStyle(el);
    return { t: 'svg', n: name, svg: clone.outerHTML, x: round(x - rootBox.left), y: round(y - rootBox.top), w: round(w), h: round(h), o: parseFloat(cs.opacity) < 1 ? parseFloat(cs.opacity) : undefined };
  }

  function nameOf(el) {
    const cls = [...el.classList].find((c) => c.startsWith('ps-')) || el.classList[0];
    const label = el.getAttribute('aria-label');
    return cls ? cls : label ? `${el.tagName.toLowerCase()} "${label}"` : el.tagName.toLowerCase();
  }

  /** ::before and ::after that draw something: a box with a colour or a border, or a few characters. */
  function pseudo(el, which, box, rootBox) {
    const cs = getComputedStyle(el, which);
    if (!cs || cs.content === 'none' || cs.content === 'normal' || !visibleStyle(cs)) return null;
    const text = cs.content.startsWith('"') ? cs.content.slice(1, -1) : '';
    const w = parseFloat(cs.width), h = parseFloat(cs.height);
    const style = boxStyle(el, cs, w || 0, h || 0);
    if (cs.position !== 'absolute' && cs.position !== 'fixed') return null;   // in-flow ones are rare here; skipped
    if (!(w > 0 && h > 0)) return null;
    const ecs = getComputedStyle(el);
    const bl = parseFloat(ecs.borderLeftWidth), bt = parseFloat(ecs.borderTopWidth);
    let left = parseFloat(cs.left), top = parseFloat(cs.top);
    if (Number.isNaN(left)) left = box.width - bl - parseFloat(ecs.borderRightWidth) - parseFloat(cs.right) - w;
    if (Number.isNaN(top)) top = box.height - bt - parseFloat(ecs.borderBottomWidth) - parseFloat(cs.bottom) - h;
    if (Number.isNaN(left) || Number.isNaN(top)) return null;
    if (!style.fill && !style.stroke && !text) return null;
    return { t: 'frame', n: which, x: round(box.left - rootBox.left + bl + left), y: round(box.top - rootBox.top + bt + top), w: round(w), h: round(h), ...style, kids: [], abs: true };
  }

  /**
   * A ::before or ::after that stands in the line of a one-line text and is a few characters (the "·"
   * between an album's facts): a text of its own, right before or after the element's words.
   */
  function pseudoText(el, which, t) {
    const cs = getComputedStyle(el, which);
    if (!cs || !cs.content || !cs.content.startsWith('"') || !visibleStyle(cs)) return null;
    if (cs.position === 'absolute' || cs.position === 'fixed' || t.lines !== 1) return null;
    const chars = cs.content.slice(1, -1);
    if (!chars.trim()) return null;
    ctx2d.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    const w = ctx2d.measureText(chars).width;
    if (!(w > 0)) return null;
    const x = which === '::before' ? t.x - (parseFloat(cs.marginRight) || 0) - w : t.x + t.w + (parseFloat(cs.marginLeft) || 0);
    return {
      t: 'text', n: which, chars, runs: [{ s: 0, e: chars.length, ...runStyle(cs) }],
      x: round(x), y: t.y, w: round(Math.max(1, w)), h: t.h, align: 'LEFT', resize: 'WIDTH_AND_HEIGHT', lines: 1, truncate: null,
      margin: true,   // it stands in its element's own box: the row is not made auto layout around it
    };
  }

  function walk(el, rootBox, isRoot, opts) {
    const cs = getComputedStyle(el);
    if (!visibleStyle(cs) || SKIP_TAGS.has(el.tagName)) return null;
    if (cs.display === 'contents') {
      const kids = [];
      for (const c of el.children) { const k = walk(c, rootBox, false, opts); if (k) kids.push(...(Array.isArray(k) ? k : [k])); }
      return kids;
    }
    if (parseFloat(cs.opacity) === 0 && !isRoot) return null;
    if (!isRoot && clippedAway(cs)) return null;
    const name = nameOf(el);
    const box = el.getBoundingClientRect();
    // A screen keeps only what lies on it: a box wholly outside is left out (a library's long grid).
    if (opts.box && !isRoot && box.width > 0 && box.height > 0 && outside(box, opts.box)) return null;
    if (el.tagName === 'svg') return svgNode(el, rootBox, name);
    if (el.tagName === 'IMG') {
      if (box.width === 0 || box.height === 0) return null;
      const id = el.naturalWidth ? picture(el.currentSrc || el.src) : null;
      const style = boxStyle(el, cs, box.width, box.height);
      const fit = cs.objectFit === 'contain' ? 'FIT' : 'FILL';
      const image = { k: 'image', id, fit };
      // A picture that fills its box and is not held by its middle (object-position: 50% 22%) says where
      const at = /^([\d.]+)% ([\d.]+)%$/.exec(cs.objectPosition || '');
      if (fit === 'FILL' && cs.objectFit === 'cover' && at && el.naturalHeight && (Math.abs(at[1] - 50) > 0.5 || Math.abs(at[2] - 50) > 0.5)) {
        image.pos = [at[1] / 100, at[2] / 100];
        image.nat = [el.naturalWidth, el.naturalHeight];
      }
      return { t: 'frame', n: name, x: round(box.left - rootBox.left), y: round(box.top - rootBox.top), w: round(box.width), h: round(box.height), ...style, fill: [...(style.fill || []), ...(id ? [image] : [])], kids: [] };
    }
    if (el.tagName === 'VIDEO' || el.tagName === 'CANVAS' || el.tagName === 'IFRAME') {
      return { t: 'frame', n: name, x: round(box.left - rootBox.left), y: round(box.top - rootBox.top), w: round(box.width), h: round(box.height), fill: [{ k: 'solid', c: [0, 0, 0, 1] }], kids: [] };
    }
    const style = isRoot && opts.skipRootBox ? {} : boxStyle(el, cs, box.width, box.height);
    // A box shut to a line or less that clips what it holds (a closed panel, words for screen
    // readers) shows none of it: only the box itself, when it draws anything.
    if (!isRoot && clips(cs) && (box.width <= 1 || box.height <= 1)) {
      return style.fill || style.stroke ? { t: 'frame', n: name, x: round(box.left - rootBox.left), y: round(box.top - rootBox.top), w: round(box.width), h: round(box.height), ...style, kids: [] } : null;
    }
    const drawsPseudo = !!(pseudo(el, '::before', box, rootBox) || pseudo(el, '::after', box, rootBox));
    if (isTextOnly(el, cs) && !hasBox(cs) && !(style.fx && style.fx.length) && !drawsPseudo) {
      const t = textNode(el, cs, rootBox, name);
      if (t) {
        const before = pseudoText(el, '::before', t), after = pseudoText(el, '::after', t);
        return before || after ? [before, t, after].filter(Boolean) : t;
      }
    }
    const node = { t: 'frame', n: name, x: round(box.left - rootBox.left), y: round(box.top - rootBox.top), w: round(box.width), h: round(box.height), ...style, kids: [] };
    const flex = flexOf(cs);
    if (flex && !(isRoot && opts.skipRootBox)) node.flex = flex;
    const before = pseudo(el, '::before', box, rootBox);
    if (before) node.kids.push(before);
    // Form fields: what they show (their value or placeholder) as text
    if ((el.tagName === 'INPUT' && !['checkbox', 'radio', 'range', 'color', 'file', 'hidden'].includes(el.type)) || el.tagName === 'TEXTAREA') {
      const shown = el.value || el.placeholder;
      if (shown) {
        const pcs = el.value ? cs : getComputedStyle(el, '::placeholder');
        const st = runStyle(pcs);
        const pl = parseFloat(cs.paddingLeft) + parseFloat(cs.borderLeftWidth);
        const lh = st.lh || st.size * 1.25;
        node.kids.push({ t: 'text', n: el.value ? 'value' : 'placeholder', chars: el.type === 'password' ? '•'.repeat(shown.length) : shown, runs: [{ s: 0, e: shown.length, ...st }],
          x: round(box.left - rootBox.left + pl), y: round(box.top - rootBox.top + (box.height - lh) / 2), w: round(box.width - pl - parseFloat(cs.paddingRight)), h: round(lh), align: 'LEFT', resize: 'HEIGHT', truncate: { lines: 1 } });
      }
      delete node.flex;
    }
    for (const child of el.childNodes) {
      if (child.nodeType === 3) {
        // Words beside boxes: each piece of text is its own layer
        const text = child.textContent.replace(/\s+/g, ' ').trim();
        if (!text) continue;
        const range = document.createRange();
        range.selectNodeContents(child);
        const r = range.getBoundingClientRect();
        if (r.width === 0) continue;
        const st = runStyle(cs);
        // Words that go on where others ended and wrap: a layer per line, or they would start at the left edge, over the others
        const lines = linesOf(child);
        if (lines.length > 1 && lines[0].box.left > r.left + 1) {
          for (const { text: words, box: b } of lines) node.kids.push({ t: 'text', n: 'text', chars: words, runs: [{ s: 0, e: words.length, ...st }], x: round(b.left - rootBox.left), y: round(b.top - rootBox.top), w: round(b.width), h: round(b.height), align: 'LEFT', resize: 'WIDTH_AND_HEIGHT', lines: 1, margin: true });
          continue;
        }
        node.kids.push({ t: 'text', n: 'text', chars: text, runs: [{ s: 0, e: text.length, ...st }], x: round(r.left - rootBox.left), y: round(r.top - rootBox.top), w: round(r.width), h: round(r.height), align: 'LEFT', resize: lineCount(range) > 1 ? 'HEIGHT' : 'WIDTH_AND_HEIGHT', lines: lineCount(range) });
        // In a flex box loose words are a flex item of their own, so auto layout can still hold them
        continue;
      }
      if (child.nodeType !== 1) continue;
      // On a screen, what is fixed to the window (a dialog opened from a button in the rail) is not
      // cut by the boxes around it: it goes on top of the screen, not inside a box that would clip it.
      // What is inside it stays inside it.
      const fixed = !!opts.fixed && !opts.inFixed && getComputedStyle(child).position === 'fixed';
      if (fixed) opts.inFixed = true;
      const k = walk(child, rootBox, false, opts);
      if (fixed) opts.inFixed = false;
      if (!k) continue;
      for (const one of Array.isArray(k) ? k : [k]) {
        const ccs = child.nodeType === 1 ? getComputedStyle(child) : null;
        // Children taken out of the flow, or with margins, are placed by hand
        if (ccs && (ccs.position === 'absolute' || ccs.position === 'fixed' || ccs.position === 'sticky')) one.abs = true;
        if (ccs && ['Top', 'Right', 'Bottom', 'Left'].some((s) => parseFloat(ccs[`margin${s}`]) !== 0)) one.margin = true;
        if (ccs && ccs.position === 'relative' && (parseFloat(ccs.top) || parseFloat(ccs.left))) one.margin = true;
        // What CSS lifts over its neighbours (a bar that stays at the top while the page rolls under it)
        if (ccs && ccs.position !== 'static' && parseInt(ccs.zIndex, 10) > 0 && (one.abs || !node.flex)) one.z = parseInt(ccs.zIndex, 10);
        if (ccs) { one.grow = parseFloat(ccs.flexGrow) > 0 ? 1 : 0; one.self = ccs.alignSelf; }
        if (fixed) { opts.fixed.push(one); continue; }
        node.kids.push(one);
      }
    }
    const after = pseudo(el, '::after', box, rootBox);
    if (after) node.kids.push(after);
    raise(node);
    const ring = outlineOf(cs, node);
    if (ring) node.kids.push(ring);
    // A box that draws nothing and holds one thing of its own size is that thing
    if (!isRoot && !node.fill && !node.stroke && !node.fx && !node.clip && !node.mask && node.o === undefined && node.kids.length === 1) {
      const only = node.kids[0];
      if (Math.abs(only.x - node.x) < 0.5 && Math.abs(only.y - node.y) < 0.5 && Math.abs(only.w - node.w) < 0.5 && Math.abs(only.h - node.h) < 0.5) {
        if (only.t === 'frame' && !only.n.startsWith('ps-') && node.n.startsWith('ps-')) only.n = node.n;
        return only;
      }
    }
    if (!isRoot && node.kids.length === 0 && !node.fill && !node.stroke && !node.fx) return null;
    return node;
  }

  const outside = (b, area) => b.right <= area.left || b.bottom <= area.top || b.left >= area.left + area.width || b.top >= area.top + area.height;

  window.__figmaWalk = async (root, opts = {}) => {
    // Wait for the pictures that are shown (at most 8 s): a lazy picture off screen never loads, and
    // waiting on hundreds of them at once crashes the page.
    const shown = [...root.querySelectorAll('img')].filter((img) => !img.complete && !(opts.box && outside(img.getBoundingClientRect(), opts.box)));
    await Promise.race([
      Promise.all(shown.map((img) => img.decode().catch(() => null))),
      new Promise((r) => setTimeout(r, 8000)),
    ]);
    for (const k of Object.keys(images)) delete images[k];
    imageKeys.clear();
    const rootBox = opts.box || root.getBoundingClientRect();
    if (opts.box) opts.fixed = [];
    const walked = walk(root, rootBox, true, opts);
    const node = Array.isArray(walked) ? { t: 'frame', n: 'root', x: 0, y: 0, w: rootBox.width, h: rootBox.height, kids: walked } : walked;
    if (opts.fixed && opts.fixed.length) { node.kids.push(...opts.fixed); delete node.flex; }
    return { node, images: { ...images } };
  };

  /** Every --ps-* custom property that the stylesheets declare, with its value on the root now. */
  window.__figmaTokens = () => {
    const names = new Set();
    const visit = (rules) => {
      for (const rule of rules) {
        if (rule.style) for (const p of rule.style) if (p.startsWith('--ps-')) names.add(p);
        if (rule.cssRules) visit(rule.cssRules);
      }
    };
    for (const sheet of document.styleSheets) { try { visit(sheet.cssRules); } catch { /* another origin */ } }
    const cs = getComputedStyle(document.documentElement);
    const out = {};
    for (const n of names) out[n] = cs.getPropertyValue(n).trim();
    return out;
  };
  window.__figmaColor = rgba;
})();
