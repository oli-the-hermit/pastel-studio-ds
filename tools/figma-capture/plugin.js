// The Figma side of tools/figma-capture: rebuilds what capture.mjs read from the browser.
// `DATA` is written above this file by capture.mjs (code.js = DATA + this file).
//
// It makes, in the open file:
//   - the variables: one "Pastel Studio" colour collection with a mode for each app and theme
//     (Studio Pro · Dark, Studio Pro · Light, Media Pro · Dark, Media Pro · Light), and the sizes;
//   - a "Components" page: one component set per design-system component, a variant per example;
//   - a page per app whose screens were captured.
// Colours that are a token are bound to its variable, so a frame's mode switches app and theme.
// Nothing already in the file is changed or removed: a page that exists gets a dated twin.
//
// "Update what changed" is the other way: it works in the pages an earlier run made. Only what the
// code changed since that run is drawn again, inside the same layers, so what points at them stays;
// what is new is added, and the page "Changes" lists all of it. A version of the file is saved first.

const TODAY = DATA.made.slice(0, 10);
const COLLECTION = 'Pastel Studio';
const SIZES = 'Pastel Studio sizes';
const warnings = [];
const warn = (m) => { if (warnings.length < 200) warnings.push(m); };
const tick = () => new Promise((r) => setTimeout(r, 0));

// ── Checking itself ──
// Every layer made is kept beside what the browser had. Once an example or a screen is built, each
// is measured where Figma put it; what is somewhere else or another size is counted and named in
// the notes. So a run in Figma says by itself where it is not like the app.
let made = [];
let checked = 0, differ = 0;
const track = (node, n) => { made.push({ node, n }); return node; };
function verify(root, rootData, label) {
  const list = made; made = [];
  let rx, ry;
  try { const t = root.absoluteTransform; rx = t[0][2]; ry = t[1][2]; } catch { return; }
  const off = [];
  for (const { node, n } of list) {
    try {
      if (node.removed) continue;
      const t = node.absoluteTransform;
      const dx = t[0][2] - rx - (n.x - rootData.x);
      let dy = t[1][2] - ry - (n.y - rootData.y), dw = node.width - n.w, dh = node.height - n.h, slack = 2, tall = 2;
      if (n.t === 'text') {
        // Text is measured by Figma itself: a little is its own, a line more or less is a fault
        const lh = n.runs[0].lh || n.runs[0].size * 1.2;
        const lines = Math.max(1, n.lines || 1);
        dy = t[1][2] - ry - (n.y - (lh - (n.h - (lines - 1) * lh)) / 2 - rootData.y);
        dh = node.height - lines * lh;
        slack = Math.max(2, n.w * 0.04); tall = lh * 0.6;
      }
      // A text that fills its row in auto layout is as wide as the room it has: wider is right
      const fills = n.t === 'text' && dw > 0 && (node.layoutGrow === 1 || node.layoutAlign === 'STRETCH');
      if (Math.abs(dx) > slack || Math.abs(dy) > Math.max(2, tall / 2) || (Math.abs(dw) > slack && !fills) || Math.abs(dh) > tall) {
        off.push(`${n.n || n.t}${n.t === 'text' ? ` "${n.chars.slice(0, 24)}"` : ''} (${Math.round(dx)}, ${Math.round(dy)}; ${Math.round(dw)} × ${Math.round(dh)})`);
      }
    } catch { /* a layer that is gone */ }
  }
  checked += list.length; differ += off.length;
  if (off.length) warn(`${label}: ${off.length} of ${list.length} layers are not as in the browser (moved right, down; wider × taller): ${off.slice(0, 4).join('; ')}${off.length > 4 ? '…' : ''}`);
}

// ── Fonts ──
const fontCache = new Map();
async function font(family, style) {
  const key = `${family}|${style}`;
  if (fontCache.has(key)) return fontCache.get(key);
  const tries = [{ family, style }, { family, style: style.replace(' Italic', '') }, { family, style: 'Regular' }, { family: 'Inter', style }, { family: 'Inter', style: 'Regular' }];
  for (const f of tries) {
    try { await figma.loadFontAsync(f); fontCache.set(key, f); if (f.family !== family || f.style !== style) warn(`Font ${family} ${style} is not in Figma here: ${f.family} ${f.style} used instead.`); return f; } catch { /* next */ }
  }
  throw new Error(`No font could be loaded for ${family} ${style}`);
}

// ── Colours ──
const paint = (c, a = 1) => ({ type: 'SOLID', color: { r: c[0], g: c[1], b: c[2] }, opacity: (c[3] === undefined ? 1 : c[3]) * a });
const key = (c) => c ? c.map((v) => Math.round(v * 255)).join(',') : '';
const groupName = (token) => {
  const n = token.replace(/^--ps-/, '');
  const i = n.indexOf('-');
  return i < 0 ? n : `${n.slice(0, i)}/${n.slice(i + 1)}`;
};

let colorCollection = null, sizeCollection = null;
const modes = {};                // "studio-dark" → modeId
const byPair = { studio: new Map(), media: new Map() };   // "dark|light" colours → variable, per app accent
const byDark = { studio: new Map(), media: new Map() };   // dark colour → [variables], when the light side is unknown
const sizeVars = { space: new Map(), radius: new Map() };

async function variables(update) {
  const cols = await figma.variables.getLocalVariableCollectionsAsync();
  colorCollection = cols.find((c) => c.name === COLLECTION) || figma.variables.createVariableCollection(COLLECTION);
  const wanted = [];
  for (const app of DATA.apps) for (const theme of ['dark', 'light']) wanted.push({ id: `${app.id}-${theme}`, name: `${app.name.replace('Pastel ', '')} · ${theme === 'dark' ? 'Dark' : 'Light'}` });
  colorCollection.renameMode(colorCollection.modes[0].modeId, colorCollection.modes.find((m) => wanted.some((w) => w.name === m.name)) ? colorCollection.modes[0].name : wanted[0].name);
  for (const w of wanted) {
    const m = colorCollection.modes.find((x) => x.name === w.name);
    if (m) { modes[w.id] = m.modeId; continue; }
    try { modes[w.id] = colorCollection.addMode(w.name); } catch (e) { warn(`The mode "${w.name}" could not be added (${e.message}); this plan allows fewer modes.`); }
  }
  const existing = new Map((await figma.variables.getLocalVariablesAsync()).filter((v) => v.variableCollectionId === colorCollection.id).map((v) => [v.name, v]));
  const primitive = (n) => /^--ps-[a-z]+-\d{2,3}$/.test(n);
  const names = Object.keys(DATA.tokens.dark).filter((n) => DATA.tokens.dark[n].color && DATA.tokens.light[n] && DATA.tokens.light[n].color);
  // Roles first, then the palette; shorter names first: the first variable with a colour is the one bound
  names.sort((a, b) => (primitive(a) - primitive(b)) || a.length - b.length || a.localeCompare(b));
  const accent = new Set(DATA.accentTokens);
  for (const n of names) {
    const name = groupName(n);
    const had = existing.get(name);
    const v = had || figma.variables.createVariable(name, colorCollection, 'COLOR');
    // An update leaves a variable as it stands in the file, unless the code changed that token
    const write = !update || !had || DATA.changes.tokens.includes(n);
    if (write) v.setVariableCodeSyntax('WEB', `var(${n})`);
    for (const app of DATA.apps) {
      const values = { dark: DATA.tokens.dark[n].color, light: DATA.tokens.light[n].color };
      // The capture is in Studio Pro's accent; another app's accent tokens come from its palette
      if (accent.has(n) && app.id !== 'studio') {
        for (const theme of ['dark', 'light']) values[theme] = parseHex(app.values[theme][n]) || values[theme];
      }
      for (const theme of ['dark', 'light']) {
        const m = modes[`${app.id}-${theme}`];
        if (m && write) v.setValueForMode(m, { r: values[theme][0], g: values[theme][1], b: values[theme][2], a: values[theme][3] });
      }
      const pair = `${key(values.dark)}|${key(values.light)}`;
      if (!byPair[app.id].has(pair)) byPair[app.id].set(pair, v);
      const list = byDark[app.id].get(key(values.dark)) || [];
      list.push(v); byDark[app.id].set(key(values.dark), list);
    }
  }
  // Sizes: spacing and radii, one mode
  sizeCollection = cols.find((c) => c.name === SIZES) || figma.variables.createVariableCollection(SIZES);
  const sm = sizeCollection.modes[0].modeId;
  const existingSizes = new Map((await figma.variables.getLocalVariablesAsync()).filter((v) => v.variableCollectionId === sizeCollection.id).map((v) => [v.name, v]));
  for (const [n, t] of Object.entries(DATA.tokens.dark)) {
    const m = /^--ps-(space|radius)-([a-z0-9-]+)$/.exec(n);
    if (!m || !/^-?[\d.]+px$/.test(t.raw)) continue;
    const name = `${m[1]}/${m[2]}`;
    const had = existingSizes.get(name);
    const v = had || figma.variables.createVariable(name, sizeCollection, 'FLOAT');
    if (!update || !had || DATA.changes.tokens.includes(n)) {
      v.setVariableCodeSyntax('WEB', `var(${n})`);
      v.setValueForMode(sm, parseFloat(t.raw));
      v.scopes = m[1] === 'space' ? ['GAP'] : ['CORNER_RADIUS'];
    }
    const val = parseFloat(t.raw);
    if (!sizeVars[m[1]].has(val)) sizeVars[m[1]].set(val, v);
  }
}

function parseHex(h) {
  if (!h || !/^#[0-9a-f]{6}([0-9a-f]{2})?$/i.test(h)) return null;
  return [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255, h.length > 7 ? parseInt(h.slice(7, 9), 16) / 255 : 1];
}

/** A paint for a captured colour, bound to its token's variable when the colour is one. */
function colorPaint(c, cl, app) {
  const p = paint(c);
  let v = null;
  if (cl) v = byPair[app].get(`${key(c)}|${key(cl)}`);
  else { const list = byDark[app].get(key(c)); if (list && list.length === 1) v = list[0]; }
  if (!v) return p;
  p.opacity = 1;
  try { return figma.variables.setBoundVariableForPaint(p, 'color', v); } catch { return paint(c); }
}

// ── Pictures ──
const hashes = new Map();
function imageHash(id) {
  if (hashes.has(id)) return hashes.get(id);
  const data = DATA.images[id];
  if (!data) return null;
  try {
    const bytes = figma.base64Decode(data.slice(data.indexOf(',') + 1));
    const h = figma.createImage(bytes).hash;
    hashes.set(id, h);
    return h;
  } catch (e) { warn(`A picture could not be read: ${e.message}`); hashes.set(id, null); return null; }
}

/** CSS linear-gradient angle over a w × h box → Figma's gradient transform. */
function gradientTransform(angle, w, h) {
  const a = (angle * Math.PI) / 180;
  const dx = Math.sin(a), dy = -Math.cos(a);
  const L = Math.abs(w * dx) + Math.abs(h * dy) || 1;
  const cx = w / 2, cy = h / 2;
  const p0x = cx - (dx * L) / 2, p0y = cy - (dy * L) / 2;
  return [
    [(w * dx) / L, (h * dy) / L, -(p0x * dx + p0y * dy) / L],
    [(-w * dy) / L, (h * dx) / L, (cx * dy - cy * dx) / L + 0.5],
  ];
}

function fillsOf(n, app) {
  const out = [];
  for (const f of n.fill || []) {
    if (f.k === 'solid') out.push(colorPaint(f.c, f.cl, app));
    else if (f.k === 'linear') out.push({ type: 'GRADIENT_LINEAR', gradientTransform: gradientTransform(f.angle, n.w, n.h), gradientStops: f.stops.map((s) => ({ position: Math.min(1, Math.max(0, s.at)), color: { r: s.color[0], g: s.color[1], b: s.color[2], a: s.color[3] } })) });
    else if (f.k === 'image') {
      const h = imageHash(f.id);
      if (!h) continue;
      // A picture held somewhere else than by its middle is cropped there (CSS object-position)
      if (f.pos && f.nat && f.fit !== 'FIT') {
        const [iw, ih] = f.nat;
        const s = Math.max(n.w / iw, n.h / ih);
        const ox = (n.w - iw * s) * f.pos[0], oy = (n.h - ih * s) * f.pos[1];
        out.push({ type: 'IMAGE', imageHash: h, scaleMode: 'CROP', imageTransform: [[n.w / (iw * s), 0, -ox / (iw * s)], [0, n.h / (ih * s), -oy / (ih * s)]] });
      } else out.push({ type: 'IMAGE', imageHash: h, scaleMode: f.fit === 'FIT' ? 'FIT' : 'FILL' });
    }
  }
  return out;
}

function effectsOf(n) {
  const out = [];
  for (const f of n.fx || []) {
    if (f.blurBg) out.push({ type: 'BACKGROUND_BLUR', radius: f.blurBg / 2, visible: true });
    else if (f.blurLayer) out.push({ type: 'LAYER_BLUR', radius: f.blurLayer, visible: true });
    else out.push({ type: f.inset ? 'INNER_SHADOW' : 'DROP_SHADOW', color: { r: f.color[0], g: f.color[1], b: f.color[2], a: f.color[3] }, offset: { x: f.x, y: f.y }, radius: f.blur, spread: f.spread, visible: true, blendMode: 'NORMAL' });
  }
  return out;
}

function setEffects(node, list) {
  if (!list.length) return;
  try { node.effects = list; }
  catch {
    // Newer Figma wants blurType on blurs, older refuses it
    try { node.effects = list.map((x) => (x.type.endsWith('BLUR') ? Object.assign({}, x, { blurType: 'NORMAL' }) : x)); } catch (e2) { warn(`Effects left out on ${node.name}: ${e2.message}`); }
  }
}

const size = (v) => Math.max(0.01, v);

// ── Building ──
async function buildText(n, px, py, app) {
  const t = figma.createText();
  t.name = n.n || 'text';
  const runs = n.runs;
  const first = await font(runs[0].family, runs[0].style);
  t.fontName = first;
  for (const r of runs) await font(r.family, r.style);
  t.characters = n.chars;
  for (const r of runs) {
    if (r.e <= r.s) continue;
    t.setRangeFontName(r.s, r.e, await font(r.family, r.style));
    t.setRangeFontSize(r.s, r.e, r.size);
    t.setRangeFills(r.s, r.e, [colorPaint(r.color, r.cl, app)]);
    t.setRangeLineHeight(r.s, r.e, r.lh ? { value: r.lh, unit: 'PIXELS' } : { unit: 'AUTO' });
    if (r.ls) t.setRangeLetterSpacing(r.s, r.e, { value: r.ls, unit: 'PIXELS' });
    if (r.deco) t.setRangeTextDecoration(r.s, r.e, r.deco);
    if (r.tcase) t.setRangeTextCase(r.s, r.e, r.tcase);
  }
  t.textAlignHorizontal = n.align || 'LEFT';
  // The browser measures a line's glyphs; Figma's box is the line height: centre the one on the other
  const lh = runs[0].lh || runs[0].size * 1.2;
  const lines = Math.max(1, n.lines || 1);
  const content = n.h - (lines - 1) * lh;
  const y = n.y - (lh - content) / 2;
  if (n.truncate) {
    // Cut with "…" after so many lines: the box keeps its width and grows to that many lines at
    // most. (A fixed size, textAutoResize NONE, switches the cutting off again in Figma.)
    try { t.resize(size(n.w), size(lines * lh)); t.textAutoResize = 'HEIGHT'; t.textTruncation = 'ENDING'; t.maxLines = Math.max(1, n.truncate.lines); }
    catch (e) { warn(`Text is not cut with "…" on ${t.name}: ${e.message}`); }
  } else if (n.resize === 'HEIGHT') { t.textAutoResize = 'HEIGHT'; t.resize(size(n.w + 0.5), size(lines * lh)); }
  else t.textAutoResize = 'WIDTH_AND_HEIGHT';
  t.x = n.x - px; t.y = y - py;
  if (n.o !== undefined) t.opacity = n.o;
  // The browser's size, for checks outside Figma (Figma measures its text itself)
  t.setPluginData('browserSize', `${n.w} ${lines * lh}`);
  return track(t, n);
}

async function buildSvg(n, px, py) {
  let node;
  try { node = figma.createNodeFromSvg(n.svg); }
  catch (e) { warn(`An SVG could not be read in ${n.n}: ${e.message}`); node = figma.createFrame(); node.fills = []; }
  node.name = n.n || 'svg';
  node.resizeWithoutConstraints(size(n.w), size(n.h));
  node.x = n.x - px; node.y = n.y - py;
  if (n.o !== undefined) node.opacity = n.o;
  return track(node, n);
}

async function buildFrame(n, px, py, app, make) {
  const f = make ? make() : figma.createFrame();
  f.name = n.n || 'frame';
  f.resizeWithoutConstraints(size(n.w), size(n.h));
  f.x = n.x - px; f.y = n.y - py;
  f.fills = fillsOf(n, app);
  f.clipsContent = !!n.clip;
  if (n.stroke) {
    f.strokes = [colorPaint(n.stroke.c, n.stroke.cl, app)];
    f.strokeAlign = 'INSIDE';
    const [t, r, b, l] = n.stroke.w;
    if (t === r && r === b && b === l) f.strokeWeight = t;
    else { f.strokeTopWeight = t; f.strokeRightWeight = r; f.strokeBottomWeight = b; f.strokeLeftWeight = l; }
    if (n.stroke.dash) f.dashPattern = n.stroke.dash;
  }
  if (n.r) {
    const [tl, tr, br, bl] = n.r;
    if (tl === tr && tr === br && br === bl) {
      f.cornerRadius = tl;
      const v = sizeVars.radius.get(tl);
      if (v) { try { for (const c of ['topLeftRadius', 'topRightRadius', 'bottomLeftRadius', 'bottomRightRadius']) f.setBoundVariable(c, v); } catch { /* kept as a number */ } }
    } else { f.topLeftRadius = tl; f.topRightRadius = tr; f.bottomRightRadius = br; f.bottomLeftRadius = bl; }
  }
  setEffects(f, effectsOf(n));
  if (n.o !== undefined) f.opacity = n.o;
  if (n.blend) { try { f.blendMode = n.blend; } catch { /* not a Figma blend */ } }
  for (const k of n.kids || []) {
    const child = await build(k, n.x, n.y, app);
    if (child) f.appendChild(child);
  }
  if (n.flex) tryAutoLayout(f, n);
  return track(f, n);
}

async function build(n, px, py, app, make) {
  if (n.t === 'text') return buildText(n, px, py, app);
  if (n.t === 'svg') return buildSvg(n, px, py);
  const frame = await buildFrame(n, px, py, app, make);
  return n.mask && !make ? masked(frame, n, app) : frame;
}

/** A frame that draws nothing, of a captured box's size. */
function holder(name, n) {
  const f = figma.createFrame();
  f.name = name;
  f.fills = [];
  f.clipsContent = false;
  f.resizeWithoutConstraints(size(n.w), size(n.h));
  return f;
}

/** Inside a new frame, under a mask: a rectangle whose gradient's opacity is how much shows. */
function under(inner, layer, n, name) {
  const f = holder(name, n);
  const m = figma.createRectangle();
  m.name = 'mask';
  m.resizeWithoutConstraints(size(n.w), size(n.h));
  m.fills = [{ type: 'GRADIENT_LINEAR', gradientTransform: gradientTransform(layer.angle, n.w, n.h), gradientStops: layer.stops.map((s) => ({ position: Math.min(1, Math.max(0, s.at)), color: { r: 0, g: 0, b: 0, a: s.color[3] } })) }];
  f.appendChild(m);
  m.x = 0; m.y = 0;
  m.isMask = true;
  try { m.maskType = 'ALPHA'; } catch { /* older Figma: alpha is what it does */ }
  f.appendChild(inner);
  inner.x = 0; inner.y = 0;
  // Figma does not mask a frame that clips what it holds when it lies straight on the mask; in a
  // group it does.
  figma.group([inner], f).name = 'masked';
  return f;
}

/**
 * A box with a CSS mask (a picture that fades out under the text). Layers that must all let it show
 * are masks one inside the other; layers of which any may let it show are a copy of the box under
 * each. If Figma refuses, the box is kept whole and a note says so.
 */
async function masked(frame, n, app) {
  const x = frame.x, y = frame.y;
  const made = [];
  try {
    const layers = n.mask.layers;
    let out;
    if (n.mask.how === 'intersect' || layers.length === 1) {
      out = frame;
      for (const layer of layers) { out = under(out, layer, n, frame.name); made.push(out); }
    } else {
      out = holder(frame.name, n);
      made.push(out);
      for (let i = 0; i < layers.length; i++) {
        const copy = i === 0 ? frame : await buildFrame(n, n.x, n.y, app);
        const part = under(copy, layers[i], n, `${frame.name} · mask ${i + 1}`);
        made.push(part);
        out.appendChild(part);
        part.x = 0; part.y = 0;
      }
    }
    out.x = x; out.y = y;
    return out;
  } catch (e) {
    warn(`A mask was left out on ${n.n}: ${e.message}`);
    try { figma.currentPage.appendChild(frame); for (const m of made) m.remove(); } catch { /* left as it is */ }
    frame.x = x; frame.y = y;
    return frame;
  }
}

/**
 * Turns a frame into auto layout as the browser's flex box was, and keeps it only when every child
 * lands where the browser put it (within a pixel or two). Otherwise the frame stays as drawn.
 */
function tryAutoLayout(f, n) {
  const kids = n.kids || [];
  if (!kids.length || kids.some((k) => k.margin)) return;
  const flowing = kids.filter((k) => !k.abs);
  if (!flowing.length) return;
  const expect = f.children.map((c, i) => ({ c, k: kids[i], x: c.x, y: c.y, w: c.width, h: c.height, auto: c.type === 'TEXT' ? c.textAutoResize : null }));
  const fl = n.flex;
  try {
    f.layoutMode = fl.dir;
    f.primaryAxisSizingMode = 'FIXED';
    f.counterAxisSizingMode = 'FIXED';
    // Figma shrinks a frame to what it holds the moment it becomes auto layout: back to its size
    f.resizeWithoutConstraints(size(n.w), size(n.h));
    f.paddingTop = fl.pad[0] + fl.border[0]; f.paddingRight = fl.pad[1] + fl.border[1];
    f.paddingBottom = fl.pad[2] + fl.border[2]; f.paddingLeft = fl.pad[3] + fl.border[3];
    f.itemSpacing = fl.gap;
    f.primaryAxisAlignItems = fl.main;
    f.counterAxisAlignItems = fl.cross === 'STRETCH' ? 'MIN' : fl.cross === 'BASELINE' && fl.dir !== 'HORIZONTAL' ? 'MIN' : fl.cross;
    const inner = fl.dir === 'HORIZONTAL' ? n.h - f.paddingTop - f.paddingBottom : n.w - f.paddingLeft - f.paddingRight;
    for (const e of expect) {
      if (e.k.abs) { e.c.layoutPositioning = 'ABSOLUTE'; e.c.x = e.x; e.c.y = e.y; continue; }
      if (e.k.grow) e.c.layoutGrow = 1;
      const cross = fl.dir === 'HORIZONTAL' ? e.h : e.w;
      if ((fl.cross === 'STRETCH' || e.k.self === 'stretch') && Math.abs(cross - inner) < 1) e.c.layoutAlign = 'STRETCH';
    }
    const off = expect.some((e) => Math.abs(e.c.x - e.x) > 1.5 || Math.abs(e.c.y - e.y) > 1.5 || Math.abs(e.c.width - e.w) > 1.5 || Math.abs(e.c.height - e.h) > 1.5);
    if (!off) {
      const g = sizeVars.space.get(fl.gap);
      if (g && fl.gap > 0) { try { f.setBoundVariable('itemSpacing', g); } catch { /* kept as a number */ } }
      return;
    }
  } catch { /* fall through: drawn by hand */ }
  // Not kept: the frame and everything in it as they were (a text that was to fill the row has
  // become one of a set width, a pixel wide when the row had no room)
  f.layoutMode = 'NONE';
  f.resizeWithoutConstraints(size(n.w), size(n.h));
  for (const e of expect) {
    try {
      if (e.c.type !== 'TEXT') e.c.resizeWithoutConstraints(size(e.w), size(e.h));
      else if (e.c.textAutoResize !== e.auto) { if (e.auto === 'WIDTH_AND_HEIGHT') e.c.textAutoResize = e.auto; else e.c.resize(size(e.w), size(e.h)); }
      else if (e.auto !== 'WIDTH_AND_HEIGHT') e.c.resize(size(e.w), size(e.h));
    } catch { /* left as it is */ }
    e.c.x = e.x; e.c.y = e.y;
  }
}

// ── Pages ──
function page(name) {
  const taken = figma.root.children.some((p) => p.name === name);
  const p = figma.createPage();
  p.name = taken ? `${name} (${TODAY})` : name;
  return p;
}

function label(text, x, y, sizePx, f) {
  const t = figma.createText();
  t.fontName = f; t.fontSize = sizePx; t.characters = text; t.x = x; t.y = y;
  t.fills = [{ type: 'SOLID', color: { r: 0.6, g: 0.6, b: 0.65 } }];
  return t;
}

async function components(only) {
  const p = page('Components');
  await figma.setCurrentPageAsync(p);
  const heading = await font('Geist', 'SemiBold');
  const body = await font('Geist', 'Regular');
  let x = 0, y = 0, rowH = 0;
  const ROW = 4200, GAP = 120;
  let done = 0;
  for (const c of DATA.components) {
    if (only && !only.has(c.name)) continue;
    if (!c.examples.length) continue;
    const made = [];
    let cy = 0;
    for (const ex of c.examples) {
      try {
        const comp = await build(ex.node, 0, 0, 'studio', () => figma.createComponent());
        comp.name = `Example=${ex.name.replace(/[=,]/g, ' ')}`;
        verify(comp, ex.node, `${c.name} / ${ex.name}`);
        comp.x = 0; comp.y = cy;
        cy += comp.height + 48;
        made.push(comp);
      } catch (e) { warn(`${c.name} / ${ex.name}: ${e.message}`); }
    }
    if (!made.length) continue;
    const section = figma.createSection();
    section.name = c.name;
    p.appendChild(section);
    for (const m of made) section.appendChild(m);
    let set;
    try { set = figma.combineAsVariants(made, section); set.name = c.name; if (c.summary) set.description = c.summary; }
    catch (e) { warn(`${c.name}: kept as separate components (${e.message})`); }
    if (set) {
      set.layoutMode = 'VERTICAL'; set.itemSpacing = 48; set.paddingTop = set.paddingBottom = set.paddingLeft = set.paddingRight = 48;
      set.primaryAxisSizingMode = 'AUTO'; set.counterAxisSizingMode = 'AUTO';
      set.fills = []; set.x = 40; set.y = 96;
    }
    const title = label(c.name, 40, 32, 28, heading);
    section.appendChild(title);
    if (c.summary) section.appendChild(label(c.summary, 40, 70, 14, body));
    const inner = set ? { w: set.width, h: set.height } : { w: Math.max(...made.map((m) => m.width)), h: cy };
    section.resizeWithoutConstraints(Math.max(480, inner.w + 80), inner.h + 140);
    if (x > 0 && x + section.width > ROW) { x = 0; y += rowH + GAP; rowH = 0; }
    section.x = x; section.y = y;
    x += section.width + GAP; rowH = Math.max(rowH, section.height);
    if (modes['studio-dark']) { try { section.setExplicitVariableModeForCollection(colorCollection, modes['studio-dark']); } catch { /* default mode */ } }
    if (++done % 4 === 0) { figma.notify(`Components: ${done}…`, { timeout: 800 }); await tick(); }
  }
  return done;
}

async function screens() {
  let count = 0;
  for (const app of DATA.screens) {
    const id = (DATA.apps.find((a) => a.name === app.app) || DATA.apps[0]).id;
    const p = page(app.app);
    await figma.setCurrentPageAsync(p);
    let x = 0;
    for (const s of app.screens) {
      try {
        const f = await build(s.node, 0, 0, id);
        f.name = s.name;
        verify(f, s.node, `${app.app} / ${s.name}`);
        f.x = x; f.y = 0; x += f.width + 160;
        p.appendChild(f);
        if (modes[`${id}-dark`]) { try { f.setExplicitVariableModeForCollection(colorCollection, modes[`${id}-dark`]); } catch { /* default mode */ } }
        count++;
        await tick();
      } catch (e) { warn(`${app.app} / ${s.name}: ${e.message}`); }
    }
  }
  return count;
}

async function foundations() {
  const p = page('Colours');
  await figma.setCurrentPageAsync(p);
  const body = await font('Geist', 'Regular');
  const vars = (await figma.variables.getLocalVariablesAsync()).filter((v) => v.variableCollectionId === colorCollection.id);
  const groups = new Map();
  for (const v of vars) { const g = v.name.split('/')[0]; if (!groups.has(g)) groups.set(g, []); groups.get(g).push(v); }
  let y = 0;
  for (const [g, list] of groups) {
    p.appendChild(label(g, 0, y, 18, body));
    y += 32;
    list.forEach((v, i) => {
      const s = figma.createFrame();
      s.name = v.name; s.resizeWithoutConstraints(120, 64); s.cornerRadius = 8;
      s.x = (i % 10) * 140; s.y = y + Math.floor(i / 10) * 100;
      s.fills = [figma.variables.setBoundVariableForPaint({ type: 'SOLID', color: { r: 0, g: 0, b: 0 } }, 'color', v)];
      s.strokes = [{ type: 'SOLID', color: { r: 0.5, g: 0.5, b: 0.5 }, opacity: 0.3 }];
      p.appendChild(s);
      const t = label(v.name.split('/').slice(1).join('/') || v.name, s.x, s.y + 70, 11, body);
      p.appendChild(t);
    });
    y += Math.ceil(list.length / 10) * 100 + 40;
  }
}

/** The notes, on a page of their own: what was left out or differs, to read in the file itself. */
async function notesPage() {
  if (!warnings.length) return;
  try {
    const p = page('Build notes');
    await figma.setCurrentPageAsync(p);
    const body = await font('Geist', 'Regular');
    const t = figma.createText();
    t.fontName = body; t.fontSize = 13;
    t.characters = `Built from the code of ${TODAY}. ${differ} of ${checked} layers differ from the browser.\n\n${warnings.join('\n')}`;
    t.textAutoResize = 'HEIGHT'; t.resize(1400, t.height);
    t.x = 0; t.y = 0;
  } catch { /* the console has them */ }
}

// ── Update what changed ──
/** Draws a tree again inside a frame or component that is there: the layer stays, what it holds is new. */
async function buildInto(target, data, app) {
  const name = target.name;
  for (const c of target.children.slice()) c.remove();
  target.layoutMode = 'NONE';
  target.strokes = []; target.effects = []; target.opacity = 1; target.dashPattern = [];
  for (const c of ['topLeftRadius', 'topRightRadius', 'bottomLeftRadius', 'bottomRightRadius']) {
    try { target.setBoundVariable(c, null); } catch { /* was not bound */ }
    target[c] = 0;
  }
  await build(data, 0, 0, app, () => target);
  target.name = name;
  return target;
}

const pageNamed = (name) => figma.root.children.find((p) => p.name === name);
const box = (n) => ({ x: n.x, y: n.y, r: n.x + n.width, b: n.y + n.height });

/**
 * Puts the layers in their places again. When everything on the page is ours, as `lay` says; when the
 * person has put things of their own there, only what is new or now lies over something else moves,
 * to below it all.
 */
function settlePage(p, ours, fresh, lay) {
  const all = p.children.slice();
  if (all.every((n) => ours.includes(n))) { lay(); return; }
  let y = Math.max(0, ...all.filter((n) => !fresh.includes(n)).map((n) => n.y + n.height)) + 240;
  let x = 0, h = 0;
  for (const n of ours) {
    const a = box(n);
    const over = all.some((m) => { if (m === n || fresh.includes(m)) return false; const b = box(m); return a.x < b.r && b.x < a.r && a.y < b.b && b.y < a.b; });
    if (!fresh.includes(n) && !over) continue;
    if (x > 0 && x + n.width > 8000) { x = 0; y += h + 160; h = 0; }
    n.x = x; n.y = y; x += n.width + 160; h = Math.max(h, n.height);
  }
}

async function updateComponents() {
  const p = pageNamed('Components');
  if (!p) { warn('There is no page "Components" here: run "Build everything" first.'); return 0; }
  await figma.setCurrentPageAsync(p);
  const heading = await font('Geist', 'SemiBold');
  const body = await font('Geist', 'Regular');
  const fresh = [];
  let done = 0;
  const dark = modes['studio-dark'];
  for (const c of DATA.components) {
    const change = DATA.changes.components[c.name];
    if (!change) continue;
    let section = p.children.find((n) => n.type === 'SECTION' && n.name === c.name);
    let set = section && section.children.find((n) => n.type === 'COMPONENT_SET' && n.name === c.name);
    if (section && !set) { warn(`${c.name}: its set is no longer in its section; left alone.`); continue; }
    const comps = [];
    for (let i = 0; i < c.examples.length; i++) {
      const ex = c.examples[i];
      const name = `Example=${ex.name.replace(/[=,]/g, ' ')}`;
      const have = set && set.children.find((k) => k.name === name);
      if (have && !change.made.some((m) => m.name === ex.name)) continue;
      try {
        const comp = have ? await buildInto(have, ex.node, 'studio') : await build(ex.node, 0, 0, 'studio', () => figma.createComponent());
        comp.name = name;
        if (!have && set) set.insertChild(Math.min(i, set.children.length), comp);
        if (!set) { comp.x = 0; comp.y = comps.reduce((h, k) => h + k.height + 48, 0); comps.push(comp); }
        verify(comp, ex.node, `${c.name} / ${ex.name}`);
        done++;
      } catch (e) { warn(`${c.name} / ${ex.name}: ${e.message}`); }
      await tick();
    }
    if (!section) {
      if (!comps.length) continue;
      section = figma.createSection();
      section.name = c.name;
      p.appendChild(section);
      for (const m of comps) section.appendChild(m);
      set = figma.combineAsVariants(comps, section);
      set.name = c.name;
      set.layoutMode = 'VERTICAL'; set.itemSpacing = 48; set.paddingTop = set.paddingBottom = set.paddingLeft = set.paddingRight = 48;
      set.primaryAxisSizingMode = 'AUTO'; set.counterAxisSizingMode = 'AUTO';
      set.fills = []; set.x = 40; set.y = 96;
      section.appendChild(label(c.name, 40, 32, 28, heading));
      if (c.summary) section.appendChild(label(c.summary, 40, 70, 14, body));
      if (dark) { try { section.setExplicitVariableModeForCollection(colorCollection, dark); } catch { /* default mode */ } }
      fresh.push(section);
    }
    for (const gone of change.gone) {
      const old = set.children.find((k) => k.name === `Example=${gone.replace(/[=,]/g, ' ')}`);
      if (old && set.children.length > 1) old.remove();
    }
    if (c.summary) set.description = c.summary;
    section.resizeWithoutConstraints(Math.max(480, set.x + set.width + 40), set.y + set.height + 44);
    figma.notify(`Updated ${c.name}…`, { timeout: 600 });
  }
  const names = DATA.components.map((c) => c.name);
  const ours = p.children.filter((n) => n.type === 'SECTION' && (names.includes(n.name) || DATA.changes.goneComponents.includes(n.name)));
  settlePage(p, ours, fresh, () => {
    const at = (n) => { const i = names.indexOf(n.name); return i < 0 ? names.length : i; };
    let x = 0, y = 0, h = 0;
    for (const s of ours.slice().sort((a, b) => at(a) - at(b))) {
      if (x > 0 && x + s.width > 4200) { x = 0; y += h + 120; h = 0; }
      s.x = x; s.y = y; x += s.width + 120; h = Math.max(h, s.height);
    }
  });
  return done;
}

/** A row for each part of the app ("Music · …"); the screens that are alone in theirs share the last one. */
function layScreens(list) {
  const part = (n) => (n.name.includes(' · ') ? n.name.split(' · ')[0] : '');
  const count = {};
  for (const n of list) count[part(n)] = (count[part(n)] || 0) + 1;
  const rows = new Map();
  for (const n of list) { const k = part(n) && count[part(n)] > 1 ? part(n) : 'zz'; if (!rows.has(k)) rows.set(k, []); rows.get(k).push(n); }
  let y = 0;
  for (const k of [...rows.keys()].sort((a, b) => (a === 'zz') - (b === 'zz'))) {
    let x = 0;
    for (const n of rows.get(k)) { n.x = x; n.y = y; x += n.width + 160; }
    y += Math.max(...rows.get(k).map((n) => n.height)) + 320;
  }
}

async function updateScreens() {
  let count = 0;
  for (const app of DATA.screens) {
    const id = (DATA.apps.find((a) => a.name === app.app) || DATA.apps[0]).id;
    const change = DATA.changes.screens[app.app];
    const p = pageNamed(app.app) || page(app.app);
    await figma.setCurrentPageAsync(p);
    const fresh = [], ours = [];
    for (const s of app.screens) {
      let f = p.children.find((n) => n.type === 'FRAME' && n.name === s.name);
      if (!f || change.made.some((m) => m.name === s.name)) {
        try {
          if (f) await buildInto(f, s.node, id);
          else {
            f = await build(s.node, 0, 0, id);
            f.name = s.name;
            p.appendChild(f);
            if (modes[`${id}-dark`]) { try { f.setExplicitVariableModeForCollection(colorCollection, modes[`${id}-dark`]); } catch { /* default mode */ } }
            fresh.push(f);
          }
          verify(f, s.node, `${app.app} / ${s.name}`);
          count++;
          figma.notify(`Updated ${s.name}…`, { timeout: 600 });
        } catch (e) { warn(`${app.app} / ${s.name}: ${e.message}`); }
        await tick();
      }
      if (f) ours.push(f);
    }
    // A screen the code no longer has is kept, after the others: it is the person's to delete
    for (const name of change.gone) { const f = p.children.find((n) => n.name === name); if (f) ours.push(f); }
    settlePage(p, ours, fresh, () => layScreens(ours));
  }
  return count;
}

/** The page "Changes": what this update made anew, changed and left, by name. */
async function changesPage() {
  const ch = DATA.changes;
  const names = (list) => list.map((m) => m.name).join(', ');
  const lines = [`Updated from the code of ${TODAY}, over what was made on ${ch.since}.`, ''];
  const add = (title, list) => { if (list.length) lines.push(title, ...list.map((l) => `•  ${l}`), ''); };
  const comps = Object.entries(ch.components);
  add('New components', comps.filter(([, c]) => c.isNew).map(([n]) => n));
  add('Changed components', comps.filter(([, c]) => !c.isNew).map(([n, c]) => {
    const fresh = c.made.filter((m) => m.isNew), again = c.made.filter((m) => !m.isNew);
    return `${n}: ${[fresh.length && `new ${names(fresh)}`, again.length && `drawn again ${names(again)}`, c.gone.length && `gone ${c.gone.join(', ')}`].filter(Boolean).join('; ')}`;
  }));
  add('Components the code no longer has (left in the file)', ch.goneComponents);
  for (const [app, s] of Object.entries(ch.screens)) {
    add(`${app}: new screens`, s.made.filter((m) => m.isNew).map((m) => m.name));
    add(`${app}: screens drawn again`, s.made.filter((m) => !m.isNew).map((m) => m.name));
    add(`${app}: screens the code no longer has (left in the file)`, s.gone);
  }
  add('Tokens with a new value', ch.tokens);
  const p = page('Changes');
  await figma.setCurrentPageAsync(p);
  const t = figma.createText();
  t.fontName = await font('Geist', 'Regular'); t.fontSize = 14;
  t.characters = lines.join('\n');
  t.textAutoResize = 'HEIGHT'; t.resize(1200, t.height);
  t.x = 0; t.y = 0;
}

async function updateFile() {
  if (!DATA.changes) return 'This code.js does not know what changed: make it with --since=<the code.js the file was made from>.';
  try { await figma.saveVersionHistoryAsync(`Before the update from the code of ${TODAY}`); } catch (e) { warn(`No version was saved first: ${e.message}`); }
  await variables(true);
  const nC = await updateComponents();
  const nS = await updateScreens();
  await changesPage();
  return `Updated ${nC} component examples and ${nS} screens: see the page "Changes".`;
}

async function main() {
  const command = figma.command || 'all';
  figma.notify(command === 'update' ? 'Updating what changed…' : 'Building… this takes a while for the whole library.', { timeout: 4000 });
  if (command === 'update') {
    const said = await updateFile();
    if (warnings.length) { console.log(warnings.join('\n')); await notesPage(); }
    figma.closePlugin(`${said} ${differ} of ${checked} layers differ from the browser.`);
    return;
  }
  await variables();
  let nC = 0, nS = 0;
  if (command === 'all' || command === 'components') { await foundations(); nC = await components(null); }
  if (command === 'all' || command === 'screens') nS = await screens();
  const msg = `Made ${nC} components and ${nS} screens from the code of ${TODAY}. ${differ} of ${checked} layers differ from the browser.` + (warnings.length ? ` ${warnings.length} notes: see the page "Build notes".` : '');
  if (warnings.length) console.log(warnings.join('\n'));
  await notesPage();
  figma.closePlugin(msg);
}

main().catch((e) => { console.error(e); figma.closePlugin(`Stopped: ${e && e.message ? e.message : e}`); });
