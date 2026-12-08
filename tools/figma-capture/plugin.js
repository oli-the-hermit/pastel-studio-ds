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

const TODAY = DATA.made.slice(0, 10);
const COLLECTION = 'Pastel Studio';
const SIZES = 'Pastel Studio sizes';
const warnings = [];
const warn = (m) => { if (warnings.length < 200) warnings.push(m); };
const tick = () => new Promise((r) => setTimeout(r, 0));

// ── Fonts ──
const fontCache = new Map();
async function font(family, style) {
  const key = `${family}|${style}`;
  if (fontCache.has(key)) return fontCache.get(key);
  const tries = [{ family, style }, { family, style: style.replace(' Italic', '') }, { family, style: 'Regular' }, { family: 'Inter', style }, { family: 'Inter', style: 'Regular' }];
  for (const f of tries) {
    try { await figma.loadFontAsync(f); fontCache.set(key, f); if (f.family !== family || f.style !== style) warn(`Font ${family} ${style} is not in Figma here: ${f.family} ${f.style} used instead.`); return f; } catch (e) { /* next */ }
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

async function variables() {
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
    const v = existing.get(name) || figma.variables.createVariable(name, colorCollection, 'COLOR');
    v.setVariableCodeSyntax('WEB', `var(${n})`);
    for (const app of DATA.apps) {
      const values = { dark: DATA.tokens.dark[n].color, light: DATA.tokens.light[n].color };
      // The capture is in Studio Pro's accent; another app's accent tokens come from its palette
      if (accent.has(n) && app.id !== 'studio') {
        for (const theme of ['dark', 'light']) values[theme] = parseHex(app.values[theme][n]) || values[theme];
      }
      for (const theme of ['dark', 'light']) {
        const m = modes[`${app.id}-${theme}`];
        if (m) v.setValueForMode(m, { r: values[theme][0], g: values[theme][1], b: values[theme][2], a: values[theme][3] });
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
    const v = existingSizes.get(name) || figma.variables.createVariable(name, sizeCollection, 'FLOAT');
    v.setVariableCodeSyntax('WEB', `var(${n})`);
    v.setValueForMode(sm, parseFloat(t.raw));
    v.scopes = m[1] === 'space' ? ['GAP'] : ['CORNER_RADIUS'];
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
  try { return figma.variables.setBoundVariableForPaint(p, 'color', v); } catch (e) { return paint(c); }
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
    else if (f.k === 'image') { const h = imageHash(f.id); if (h) out.push({ type: 'IMAGE', imageHash: h, scaleMode: f.fit === 'FIT' ? 'FIT' : 'FILL' }); }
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
  catch (e) {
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
  if (n.resize === 'HEIGHT') { t.textAutoResize = 'HEIGHT'; t.resize(size(n.w + 0.5), size(lines * lh)); }
  else t.textAutoResize = 'WIDTH_AND_HEIGHT';
  if (n.truncate) { try { t.textTruncation = 'ENDING'; t.maxLines = n.truncate.lines; t.textAutoResize = 'NONE'; t.resize(size(n.w), size(n.truncate.lines * lh)); } catch (e) { /* older Figma */ } }
  t.x = n.x - px; t.y = y - py;
  if (n.o !== undefined) t.opacity = n.o;
  // The browser's size, for checks outside Figma (Figma measures its text itself)
  t.setPluginData('browserSize', `${n.w} ${lines * lh}`);
  return t;
}

async function buildSvg(n, px, py) {
  let node;
  try { node = figma.createNodeFromSvg(n.svg); }
  catch (e) { warn(`An SVG could not be read in ${n.n}: ${e.message}`); node = figma.createFrame(); node.fills = []; }
  node.name = n.n || 'svg';
  node.resizeWithoutConstraints(size(n.w), size(n.h));
  node.x = n.x - px; node.y = n.y - py;
  if (n.o !== undefined) node.opacity = n.o;
  return node;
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
      if (v) { try { for (const c of ['topLeftRadius', 'topRightRadius', 'bottomLeftRadius', 'bottomRightRadius']) f.setBoundVariable(c, v); } catch (e) { /* kept as a number */ } }
    } else { f.topLeftRadius = tl; f.topRightRadius = tr; f.bottomRightRadius = br; f.bottomLeftRadius = bl; }
  }
  setEffects(f, effectsOf(n));
  if (n.o !== undefined) f.opacity = n.o;
  if (n.blend) { try { f.blendMode = n.blend; } catch (e) { /* not a Figma blend */ } }
  for (const k of n.kids || []) {
    const child = await build(k, n.x, n.y, app);
    if (child) f.appendChild(child);
  }
  if (n.flex) tryAutoLayout(f, n);
  return f;
}

async function build(n, px, py, app, make) {
  if (n.t === 'text') return buildText(n, px, py, app);
  if (n.t === 'svg') return buildSvg(n, px, py);
  return buildFrame(n, px, py, app, make);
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
  const expect = f.children.map((c, i) => ({ c, k: kids[i], x: c.x, y: c.y, w: c.width, h: c.height }));
  const fl = n.flex;
  try {
    f.layoutMode = fl.dir;
    f.primaryAxisSizingMode = 'FIXED';
    f.counterAxisSizingMode = 'FIXED';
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
      if (g && fl.gap > 0) { try { f.setBoundVariable('itemSpacing', g); } catch (e) { /* kept as a number */ } }
      return;
    }
  } catch (e) { /* fall through: drawn by hand */ }
  f.layoutMode = 'NONE';
  for (const e of expect) { e.c.x = e.x; e.c.y = e.y; if (e.c.type !== 'TEXT') e.c.resizeWithoutConstraints(size(e.w), size(e.h)); }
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
    if (modes['studio-dark']) { try { section.setExplicitVariableModeForCollection(colorCollection, modes['studio-dark']); } catch (e) { /* default mode */ } }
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
        f.x = x; f.y = 0; x += f.width + 160;
        p.appendChild(f);
        if (modes[`${id}-dark`]) { try { f.setExplicitVariableModeForCollection(colorCollection, modes[`${id}-dark`]); } catch (e) { /* default mode */ } }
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

async function main() {
  const command = figma.command || 'all';
  figma.notify('Building… this takes a while for the whole library.', { timeout: 4000 });
  await variables();
  let nC = 0, nS = 0;
  if (command === 'all' || command === 'components') { await foundations(); nC = await components(null); }
  if (command === 'all' || command === 'screens') nS = await screens();
  const msg = `Made ${nC} components and ${nS} screens from the code of ${TODAY}.` + (warnings.length ? ` ${warnings.length} notes: see the console.` : '');
  if (warnings.length) console.log(warnings.join('\n'));
  figma.closePlugin(msg);
}

main().catch((e) => { console.error(e); figma.closePlugin(`Stopped: ${e && e.message ? e.message : e}`); });
