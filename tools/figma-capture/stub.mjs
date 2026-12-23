// A stand-in for Figma's plugin API, enough to run this folder's plugin in Node, and a drawing of
// what it built as SVG (text through HTML, so it wraps). It refuses what Figma refuses where that
// is cheap to know: a size below 0.01, a number that isn't one, a font used before it is loaded,
// a layer placed by hand inside auto layout. It lays out auto layout roughly as Figma does, so the
// plugin's test of its auto layout means something. What passes here can still differ in Figma.
import vm from 'node:vm';

let nextId = 1;
const num = (v, what) => { if (typeof v !== 'number' || !Number.isFinite(v)) throw new Error(`${what} is not a number (${v})`); return v; };
const loadedFonts = new Set();
const KNOWN_FONTS = { Geist: ['Thin', 'Light', 'Regular', 'Medium', 'SemiBold', 'Bold', 'ExtraBold', 'Black'], 'Geist Mono': ['Regular', 'Medium', 'SemiBold', 'Bold'], Inter: ['Regular', 'Medium', 'SemiBold', 'Bold', 'Italic'] };
const fontKey = (f) => `${f.family}|${f.style}`;
const images = new Map();
export const log = [];

class Node {
  constructor(type) {
    this.id = `${nextId++}:1`; this.type = type; this.name = type; this.parent = null; this.visible = true;
    this._x = 0; this._y = 0; this._w = 100; this._h = 100;
    this.fills = []; this.strokes = []; this.effects = []; this.opacity = 1; this.clipsContent = false;
    this.strokeWeight = 1; this.strokeAlign = 'INSIDE'; this.cornerRadius = 0;
    this.topLeftRadius = this.topRightRadius = this.bottomLeftRadius = this.bottomRightRadius = 0;
    this._layoutMode = 'NONE'; this.itemSpacing = 0; this.paddingTop = this.paddingRight = this.paddingBottom = this.paddingLeft = 0;
    this.primaryAxisAlignItems = 'MIN'; this.counterAxisAlignItems = 'MIN'; this.primaryAxisSizingMode = 'AUTO'; this.counterAxisSizingMode = 'FIXED';
    this.layoutGrow = 0; this.layoutAlign = 'INHERIT'; this._positioning = 'AUTO'; this.boundVariables = {}; this.explicitModes = {};
    this._mask = false; this.maskType = 'ALPHA';
    if (type === 'TEXT') { this._auto = 'WIDTH_AND_HEIGHT'; this.textTruncation = 'DISABLED'; this.maxLines = null; }
    if (['PAGE', 'FRAME', 'GROUP', 'COMPONENT', 'COMPONENT_SET', 'SECTION'].includes(type)) this.children = [];
  }
  get x() { this.parent?._relayout(); return this._x; }
  set x(v) { this._x = num(v, `${this.name}.x`); }
  get y() { this.parent?._relayout(); return this._y; }
  set y(v) { this._y = num(v, `${this.name}.y`); }
  get width() { this._hug(); this.parent?._relayout(); return this._w; }
  get height() { this._hug(); this.parent?._relayout(); return this._h; }
  get absoluteTransform() {
    // A page is where counting starts; a group has no place of its own
    if (this.type === 'PAGE') return [[1, 0, 0], [0, 1, 0]];
    const [x, y] = this.type === 'GROUP' ? [0, 0] : [this.x, this.y];
    const up = this.parent ? this.parent.absoluteTransform : [[1, 0, 0], [0, 1, 0]];
    return [[1, 0, x + up[0][2]], [0, 1, y + up[1][2]]];
  }
  get removed() { return false; }
  setPluginData(k, v) { (this._pd || (this._pd = {}))[k] = v; if (k === 'browserSize' && this.type === 'TEXT') { const [w, h] = v.split(' ').map(Number); if (this._auto === 'WIDTH_AND_HEIGHT') this._w = w; if (this._auto !== 'NONE') this._h = h; } }
  getPluginData(k) { return (this._pd || {})[k] || ''; }
  // As Figma does: a fixed size (NONE) switches cutting with "…" off; the old TRUNCATE is NONE with it on
  get textAutoResize() { return this._auto === 'NONE' && this.textTruncation === 'ENDING' ? 'TRUNCATE' : this._auto; }
  set textAutoResize(v) {
    if (!['NONE', 'WIDTH_AND_HEIGHT', 'HEIGHT', 'TRUNCATE'].includes(v)) throw new Error(`textAutoResize cannot be ${v}`);
    this._auto = v === 'TRUNCATE' ? 'NONE' : v;
    if (v === 'NONE') { this.textTruncation = 'DISABLED'; this.maxLines = null; }
    if (v === 'TRUNCATE') this.textTruncation = 'ENDING';
  }
  get isMask() { return this._mask; }
  set isMask(v) { if (v && (!this.parent || this.parent.type === 'PAGE')) throw new Error('A mask needs a frame around it'); this._mask = !!v; }
  get layoutMode() { return this._layoutMode; }
  // As Figma: a frame that becomes auto layout shrinks at once to what it holds, along its direction
  set layoutMode(v) { const was = this._layoutMode; this._layoutMode = v; if (was === 'NONE' && v !== 'NONE') this._hug(); }
  /** An auto layout frame whose size follows what it holds (sizing mode AUTO). */
  _hug() {
    if (this._layoutMode === 'NONE' || !this.children || this._hugging) return;
    const H = this._layoutMode === 'HORIZONTAL';
    const flow = this.children.filter((c) => c._positioning !== 'ABSOLUTE' && c.visible);
    this._hugging = true;
    for (const c of flow) c._hug?.();
    this._hugging = false;
    if (this.primaryAxisSizingMode === 'AUTO') {
      const main = flow.reduce((s, c) => s + (H ? c._w : c._h), 0) + this.itemSpacing * Math.max(0, flow.length - 1) + (H ? this.paddingLeft + this.paddingRight : this.paddingTop + this.paddingBottom);
      if (H) this._w = Math.max(0.01, main); else this._h = Math.max(0.01, main);
    }
    if (this.counterAxisSizingMode === 'AUTO') {
      const cross = Math.max(0, ...flow.map((c) => (H ? c._h : c._w))) + (H ? this.paddingTop + this.paddingBottom : this.paddingLeft + this.paddingRight);
      if (H) this._h = Math.max(0.01, cross); else this._w = Math.max(0.01, cross);
    }
  }
  get layoutPositioning() { return this._positioning; }
  set layoutPositioning(v) { if (v === 'ABSOLUTE' && (!this.parent || this.parent._layoutMode === 'NONE')) throw new Error('layoutPositioning ABSOLUTE needs an auto layout parent'); this._positioning = v; }
  resize(w, h) { this.resizeWithoutConstraints(w, h); }
  resizeWithoutConstraints(w, h) {
    num(w, `${this.name} width`); num(h, `${this.name} height`);
    if (w < 0.01 || h < 0.01) throw new Error(`${this.name}: a size below 0.01 (${w} × ${h})`);
    this._w = w; this._h = h;
  }
  appendChild(c) {
    if (!this.children) throw new Error(`${this.type} cannot hold children`);
    if (c.parent) c.parent.children.splice(c.parent.children.indexOf(c), 1);
    c.parent = this; this.children.push(c);
  }
  insertChild(i, c) { this.appendChild(c); this.children.splice(this.children.indexOf(c), 1); this.children.splice(i, 0, c); }
  remove() { if (this.parent) this.parent.children.splice(this.parent.children.indexOf(this), 1); this.parent = null; }
  setBoundVariable(field, v) { if (!v) { delete this.boundVariables[field]; return; } this.boundVariables[field] = { type: 'VARIABLE_ALIAS', id: v.id }; }
  setExplicitVariableModeForCollection(c, modeId) { if (!c.modes.some((m) => m.modeId === modeId)) throw new Error('No such mode'); this.explicitModes[c.id] = modeId; }
  findAll(fn) { const out = []; const walk = (n) => { for (const c of n.children || []) { if (fn(c)) out.push(c); walk(c); } }; walk(this); return out; }
  set fontName(f) { if (this.type !== 'TEXT') return; if (!loadedFonts.has(fontKey(f))) throw new Error(`Font ${f.family} ${f.style} used before it was loaded`); this._font = f; }
  get fontName() { return this._font; }
  set characters(s) { if (!this._font) throw new Error('characters set before fontName'); this._chars = s; this._runs = [{ s: 0, e: s.length, font: this._font, size: this.fontSize || 12, fills: [], lh: { unit: 'AUTO' } }]; }
  get characters() { return this._chars; }
  _range(s, e) { if (s < 0 || e > this._chars.length || s >= e) throw new Error(`Range ${s}–${e} outside "${this._chars}"`); }
  _set(s, e, k, v) { this._range(s, e); (this._spans || (this._spans = [])).push({ s, e, k, v }); }
  setRangeFontName(s, e, f) { if (!loadedFonts.has(fontKey(f))) throw new Error(`Font ${f.family} ${f.style} not loaded`); this._set(s, e, 'font', f); }
  setRangeFontSize(s, e, v) { this._set(s, e, 'size', num(v, 'font size')); }
  setRangeFills(s, e, v) { this._set(s, e, 'fills', v); }
  setRangeLineHeight(s, e, v) { this._set(s, e, 'lh', v); }
  setRangeLetterSpacing(s, e, v) { this._set(s, e, 'ls', v); }
  setRangeTextDecoration(s, e, v) { this._set(s, e, 'deco', v); }
  setRangeTextCase(s, e, v) { this._set(s, e, 'case', v); }

  /** Auto layout, roughly as Figma does it: padding, spacing, alignment, grow and stretch. */
  _relayout() {
    if (this._layoutMode === 'NONE' || !this.children || this._laying) return;
    this._laying = true;
    const H = this._layoutMode === 'HORIZONTAL';
    const flow = this.children.filter((c) => c._positioning !== 'ABSOLUTE' && c.visible);
    const main0 = H ? this.paddingLeft : this.paddingTop;
    const innerMain = (H ? this._w - this.paddingLeft - this.paddingRight : this._h - this.paddingTop - this.paddingBottom);
    const innerCross = (H ? this._h - this.paddingTop - this.paddingBottom : this._w - this.paddingLeft - this.paddingRight);
    const cross0 = H ? this.paddingTop : this.paddingLeft;
    const mainOf = (c) => (H ? c._w : c._h);
    const growers = flow.filter((c) => c.layoutGrow > 0);
    const fixed = flow.filter((c) => !c.layoutGrow).reduce((s, c) => s + mainOf(c), 0);
    const spacing = this.primaryAxisAlignItems === 'SPACE_BETWEEN' ? 0 : this.itemSpacing;
    const gaps = spacing * Math.max(0, flow.length - 1);
    if (growers.length) {
      // As Figma: what fills gets the room that is left, a pixel when there is none; a text that
      // fills a row becomes one of a set width
      const share = Math.max(1, (innerMain - fixed - gaps) / growers.length);
      for (const g of growers) { if (H) { g._w = share; if (g.type === 'TEXT' && g._auto === 'WIDTH_AND_HEIGHT') g._auto = 'HEIGHT'; } else g._h = share; }
    }
    const total = flow.reduce((s, c) => s + mainOf(c), 0) + gaps;
    const free = innerMain - total;
    let at = main0, gap = spacing;
    if (this.primaryAxisAlignItems === 'CENTER') at += free / 2;
    else if (this.primaryAxisAlignItems === 'MAX') at += free;
    else if (this.primaryAxisAlignItems === 'SPACE_BETWEEN' && flow.length > 1) gap = (innerMain - flow.reduce((s, c) => s + mainOf(c), 0)) / (flow.length - 1);
    for (const c of flow) {
      if (c.layoutAlign === 'STRETCH') { if (H) c._h = innerCross; else { c._w = innerCross; if (c.type === 'TEXT' && c._auto === 'WIDTH_AND_HEIGHT') c._auto = 'HEIGHT'; } }
      const cs = H ? c._h : c._w;
      let cross = cross0;
      const align = this.counterAxisAlignItems;
      if (align === 'CENTER') cross += (innerCross - cs) / 2;
      else if (align === 'MAX') cross += innerCross - cs;
      if (H) { c._x = at; c._y = cross; } else { c._y = at; c._x = cross; }
      at += mainOf(c) + gap;
    }
    this._laying = false;
  }
}

function makeCollection(name, maxModes) {
  const c = { id: `VC:${nextId++}`, name, modes: [{ modeId: `M:${nextId++}`, name: 'Mode 1' }],
    renameMode(id, n) { const m = this.modes.find((x) => x.modeId === id); if (!m) throw new Error('No such mode'); m.name = n; },
    addMode(n) { if (this.modes.length >= maxModes) throw new Error(`Limited to ${maxModes} modes`); const m = { modeId: `M:${nextId++}`, name: n }; this.modes.push(m); return m.modeId; } };
  return c;
}

export function makeFigma({ command = 'all', maxModes = 4 } = {}) {
  const collections = [], variables = [];
  const root = { children: [] };
  const page1 = new Node('PAGE'); page1.name = 'Page 1'; root.children.push(page1);
  const figma = {
    command, root, currentPage: page1,
    notify(m) { log.push(`notify: ${m}`); },
    closePlugin(m) { figma._closed = m; },
    createPage() { const p = new Node('PAGE'); root.children.push(p); return p; },
    async setCurrentPageAsync(p) { figma.currentPage = p; },
    _add(n) { figma.currentPage.appendChild(n); return n; },
    createFrame() { return figma._add(new Node('FRAME')); },
    createRectangle() { return figma._add(new Node('RECTANGLE')); },
    createComponent() { return figma._add(new Node('COMPONENT')); },
    createText() { const t = figma._add(new Node('TEXT')); t.fills = [{ type: 'SOLID', color: { r: 0, g: 0, b: 0 } }]; return t; },
    createSection() { return figma._add(new Node('SECTION')); },
    // A group draws nothing and has no place of its own: what it holds stays where it was in the parent
    group(nodes, parent) {
      if (!nodes.length) throw new Error('A group needs something in it');
      const g = new Node('GROUP'); g.fills = []; parent.appendChild(g);
      for (const n of nodes) g.appendChild(n);
      g._x = 0; g._y = 0; g._w = parent._w; g._h = parent._h;
      return g;
    },
    createNodeFromSvg(svg) {
      if (!/^<svg[\s>]/.test(svg)) throw new Error('Not an SVG');
      const n = figma._add(new Node('FRAME')); n._svg = svg; n.children = []; n.fills = [];
      const w = /width="([\d.]+)"/.exec(svg), h = /height="([\d.]+)"/.exec(svg);
      n._w = w ? +w[1] : 24; n._h = h ? +h[1] : 24; return n;
    },
    createImage(bytes) { const hash = `h${nextId++}`; images.set(hash, Buffer.from(bytes).toString('base64')); return { hash }; },
    base64Decode(s) { return new Uint8Array(Buffer.from(s, 'base64')); },
    async loadFontAsync(f) { if (!(KNOWN_FONTS[f.family] || []).includes(f.style)) throw new Error(`No font ${f.family} ${f.style}`); loadedFonts.add(fontKey(f)); },
    combineAsVariants(nodes, parent) {
      if (!nodes.length || nodes.some((n) => n.type !== 'COMPONENT')) throw new Error('combineAsVariants needs components');
      const names = nodes.map((n) => n.name);
      if (new Set(names).size !== names.length) throw new Error(`Two variants have one name: ${names.join(', ')}`);
      if (names.some((n) => !/^[^=,]+=[^=,]+$/.test(n))) throw new Error(`A variant name is not "Property=Value": ${names.join(', ')}`);
      const set = new Node('COMPONENT_SET'); parent.appendChild(set);
      for (const n of nodes) set.appendChild(n);
      set._w = Math.max(...nodes.map((n) => n._x + n._w)); set._h = Math.max(...nodes.map((n) => n._y + n._h));
      return set;
    },
    variables: {
      async getLocalVariableCollectionsAsync() { return collections.slice(); },
      createVariableCollection(name) { const c = makeCollection(name, maxModes); collections.push(c); return c; },
      async getLocalVariablesAsync() { return variables.slice(); },
      createVariable(name, coll, type) {
        if (variables.some((v) => v.name === name && v.variableCollectionId === coll.id)) throw new Error(`A variable "${name}" exists already`);
        const v = { id: `V:${nextId++}`, name, resolvedType: type, variableCollectionId: coll.id, valuesByMode: {}, scopes: [],
          setValueForMode(m, val) { if (!coll.modes.some((x) => x.modeId === m)) throw new Error('No such mode'); if (type === 'COLOR' && (typeof val.r !== 'number' || typeof val.a !== 'number')) throw new Error(`Bad colour for ${name}`); this.valuesByMode[m] = val; },
          setVariableCodeSyntax() {} };
        variables.push(v); return v;
      },
      // _alpha: the variable's own transparency (Figma applies it), for the preview to draw
      setBoundVariableForPaint(p, field, v) {
        if (p.type !== 'SOLID') throw new Error('Only solid paints');
        const near = (x) => Math.abs(x.r - p.color.r) + Math.abs(x.g - p.color.g) + Math.abs(x.b - p.color.b) < 0.01;
        const value = Object.values(v.valuesByMode).find((x) => x && typeof x.a === 'number' && near(x));
        return { ...p, _alpha: value ? value.a : 1, boundVariables: { [field]: { type: 'VARIABLE_ALIAS', id: v.id } } };
      },
    },
  };
  return { figma, variables, collections };
}

export async function run(code, opts) {
  const made = makeFigma(opts);
  const errors = [];
  const ctx = vm.createContext({ figma: made.figma, console: { log: (...a) => log.push(a.join(' ')), error: (...a) => errors.push(a.join(' ')) }, setTimeout, Promise, Math, JSON, Uint8Array, Object, Array, Map, Set, Number, String, Error });
  vm.runInContext(code, ctx);
  for (let i = 0; i < 6000 && !made.figma._closed; i++) await new Promise((r) => setTimeout(r, 5));
  return { ...made, message: made.figma._closed || 'did not finish', errors };
}

// ── Drawing ──
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const rgba = (c, o = 1) => `rgba(${Math.round(c.r * 255)},${Math.round(c.g * 255)},${Math.round(c.b * 255)},${((c.a ?? 1) * o).toFixed(3)})`;

let drawing = 0;
export function toSvg(node) {
  // Ids differ between drawings, so several can sit in one page
  let defs = '', id = 0;
  const pre = `d${++drawing}`;
  const draw = (n) => {
    if (!n.visible) return '';
    const x = n._x, y = n._y, w = n._w, h = n._h;
    n.parent?._relayout?.();
    if (n.type === 'TEXT') {
      const spans = (n._spans || []);
      const at = (i, k) => { let v; for (const s of spans) if (s.k === k && s.s <= i && i < s.e) v = s.v; return v; };
      let html = '';
      for (let i = 0; i < n._chars.length;) {
        let j = i + 1;
        const sig = (k) => JSON.stringify(['font', 'size', 'fills', 'lh', 'ls', 'deco', 'case'].map((q) => at(k, q)));
        while (j < n._chars.length && sig(j) === sig(i)) j++;
        const f = at(i, 'font') || n._font, size = at(i, 'size') || 12, fill = (at(i, 'fills') || [])[0], lh = at(i, 'lh'), ls = at(i, 'ls'), deco = at(i, 'deco'), cs = at(i, 'case');
        const weight = { Thin: 100, Light: 300, Regular: 400, Medium: 500, SemiBold: 600, Bold: 700, ExtraBold: 800, Black: 900 }[f.style.replace(' Italic', '')] || 400;
        html += `<span style="font-family:'${f.family} Variable','${f.family}',sans-serif;font-weight:${weight};font-size:${size}px;${lh && lh.unit === 'PIXELS' ? `line-height:${lh.value}px;` : ''}${ls ? `letter-spacing:${ls.value}px;` : ''}color:${fill ? rgba(fill.color, (fill.opacity ?? 1) * (fill._alpha ?? 1)) : '#000'};${deco === 'UNDERLINE' ? 'text-decoration:underline;' : deco === 'STRIKETHROUGH' ? 'text-decoration:line-through;' : ''}${cs === 'UPPER' ? 'text-transform:uppercase;' : ''}">${esc(n._chars.slice(i, j)).replace(/\n/g, '<br/>')}</span>`;
        i = j;
      }
      // As Figma: text of a set width breaks into lines there (inside a word when it must) and is
      // not cut by its box; it ends in "…" only with truncation on and a number of lines, or a fixed size.
      const fixed = n._auto !== 'WIDTH_AND_HEIGHT';
      const trunc = n.textTruncation === 'ENDING' && (n.maxLines >= 1 || n._auto === 'NONE');
      const lh0 = (spans.find((s) => s.k === 'lh') || {}).v;
      return `<foreignObject x="${x}" y="${y}" width="${fixed ? w : w + 40}" height="${h + 4}" opacity="${n.opacity}" style="overflow:visible"><div xmlns="http://www.w3.org/1999/xhtml" style="width:${fixed ? `${w}px;overflow-wrap:anywhere` : 'max-content'};text-align:${(n.textAlignHorizontal || 'LEFT').toLowerCase().replace('justified', 'justify')};${lh0 && lh0.unit === 'PIXELS' ? `line-height:${lh0.value}px;` : 'line-height:1.2;'}${fixed ? '' : 'white-space:pre;'}${trunc ? (n.maxLines > 1 ? `display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:${n.maxLines};overflow:hidden;` : 'overflow:hidden;text-overflow:ellipsis;white-space:nowrap;') : ''}">${html}</div></foreignObject>`;
    }
    if (n._svg) return `<g transform="translate(${x},${y})" opacity="${n.opacity}">${n._svg}</g>`;
    let out = '';
    const r = n.cornerRadius || Math.max(n.topLeftRadius, n.topRightRadius, n.bottomLeftRadius, n.bottomRightRadius) || 0;
    for (const p of n.fills || []) {
      if (p.type === 'SOLID') out += `<rect width="${w}" height="${h}" rx="${r}" fill="${rgba({ ...p.color, a: 1 }, (p.opacity ?? 1) * (p._alpha ?? 1))}"/>`;
      else if (p.type === 'IMAGE') { const cid = `${pre}c${++id}`; defs += `<clipPath id="${cid}"><rect width="${w}" height="${h}" rx="${r}"/></clipPath>`; const t = p.scaleMode === 'CROP' && p.imageTransform; out += t
        ? `<image clip-path="url(#${cid})" x="${-t[0][2] / t[0][0] * w}" y="${-t[1][2] / t[1][1] * h}" width="${w / t[0][0]}" height="${h / t[1][1]}" preserveAspectRatio="none" href="data:image/jpeg;base64,${images.get(p.imageHash)}"/>`
        : `<image clip-path="url(#${cid})" width="${w}" height="${h}" preserveAspectRatio="${p.scaleMode === 'FIT' ? 'xMidYMid meet' : 'xMidYMid slice'}" href="data:image/jpeg;base64,${images.get(p.imageHash)}"/>`; }
      else if (p.type === 'GRADIENT_LINEAR') {
        const gid = `${pre}g${++id}`;
        const [[a, b, c], [d, e, f]] = p.gradientTransform;
        // Invert the transform to find where the gradient's 0 and 1 are on the box
        const det = a * e - b * d;
        const inv = (u, v) => [((u - c) * e - (v - f) * b) / det * w, ((v - f) * a - (u - c) * d) / det * h];
        const [x1, y1] = inv(0, 0.5), [x2, y2] = inv(1, 0.5);
        defs += `<linearGradient id="${gid}" gradientUnits="userSpaceOnUse" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${p.gradientStops.map((s) => `<stop offset="${s.position}" stop-color="${rgba({ ...s.color, a: 1 })}" stop-opacity="${s.color.a}"/>`).join('')}</linearGradient>`;
        out += `<rect width="${w}" height="${h}" rx="${r}" fill="url(#${gid})"/>`;
      }
    }
    const sh = (n.effects || []).find((e) => e.type === 'DROP_SHADOW');
    let filter = '';
    if (sh) { const fid = `${pre}f${++id}`; defs += `<filter id="${fid}" x="-50%" y="-50%" width="200%" height="200%"><feDropShadow dx="${sh.offset.x}" dy="${sh.offset.y}" stdDeviation="${sh.radius / 2}" flood-color="${rgba({ ...sh.color, a: 1 })}" flood-opacity="${sh.color.a}"/></filter>`; filter = ` filter="url(#${fid})"`; }
    if (n.strokes && n.strokes.length) {
      const s = n.strokes[0];
      const col = rgba({ ...s.color, a: 1 }, (s.opacity ?? 1) * (s._alpha ?? 1));
      const t = n.strokeTopWeight ?? n.strokeWeight, rr = n.strokeRightWeight ?? n.strokeWeight, b = n.strokeBottomWeight ?? n.strokeWeight, l = n.strokeLeftWeight ?? n.strokeWeight;
      if (t === rr && rr === b && b === l) out += `<rect x="${t / 2}" y="${t / 2}" width="${Math.max(0, w - t)}" height="${Math.max(0, h - t)}" rx="${Math.max(0, r - t / 2)}" fill="none" stroke="${col}" stroke-width="${t}"${n.dashPattern ? ` stroke-dasharray="${n.dashPattern.join(' ')}"` : ''}/>`;
      else {
        if (t) out += `<rect width="${w}" height="${t}" fill="${col}"/>`;
        if (b) out += `<rect y="${h - b}" width="${w}" height="${b}" fill="${col}"/>`;
        if (l) out += `<rect width="${l}" height="${h}" fill="${col}"/>`;
        if (rr) out += `<rect x="${w - rr}" width="${rr}" height="${h}" fill="${col}"/>`;
      }
    }
    // A mask hides, of the layers above it in its frame, what its own opacity leaves out
    // Figma leaves out of the mask a frame that clips what it holds and lies straight on the mask.
    let kids = '';
    const open = [];
    for (const c of n.children || []) {
      if (c._mask) { const mid = `${pre}m${++id}`; const shape = draw(c); defs += `<mask id="${mid}" style="mask-type:alpha">${shape}</mask>`; kids += `<g mask="url(#${mid})">`; open.push(mid); continue; }
      const unmasked = open.length && (c.type === 'FRAME' || c.type === 'COMPONENT') && c.clipsContent && !c._svg;
      kids += unmasked ? '</g>'.repeat(open.length) + draw(c) + open.map((m) => `<g mask="url(#${m})">`).join('') : draw(c);
    }
    kids += '</g>'.repeat(open.length);
    if (n.clipsContent) { const cid = `${pre}c${++id}`; defs += `<clipPath id="${cid}"><rect width="${w}" height="${h}" rx="${r}"/></clipPath>`; kids = `<g clip-path="url(#${cid})">${kids}</g>`; }
    return `<g transform="translate(${x},${y})" opacity="${n.opacity}"${filter}>${out}${kids}</g>`;
  };
  const body = draw(Object.assign(Object.create(Object.getPrototypeOf(node)), node, { _x: 0, _y: 0, parent: null }));
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.ceil(node._w)}" height="${Math.ceil(node._h)}" viewBox="0 0 ${Math.ceil(node._w)} ${Math.ceil(node._h)}"><defs>${defs}</defs>${body}</svg>`;
}
