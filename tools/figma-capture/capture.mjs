// Captures the design system as the browser draws it, and writes the Figma plugin that rebuilds it.
//
// It starts the documentation site (Vite), opens it in a headless Chromium (no window), and reads
// every example of every component page (each state and variant) in the dark and in the light
// theme, in Pastel Studio Pro's accent. It also reads every token. Then it writes `code.js`:
// the plugin with everything it read inside. An app's screens can be captured the same way from a
// running copy of the app (`--screens`), each screen as the app shows it.
//
//   node tools/figma-capture/capture.mjs
//   node tools/figma-capture/capture.mjs --only=Button,Modal        (a few components, to try a change)
//   node tools/figma-capture/capture.mjs --screens=<file.mjs>       (also an app's screens; see README)
//   node tools/figma-capture/capture.mjs --browser=<chrome.exe>     (another Chromium)
//
// Nothing here goes on the network: the site and the app run on this computer.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { changesSince } from './changes.mjs';
import { createServer } from 'vite';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..', '..');
const DOCS = path.join(ROOT, 'apps/docs');
const PORT = 5312;
const BASE = `http://localhost:${PORT}`;
const THEMES = ['dark', 'light'];
const opt = (name) => { const a = process.argv.find((x) => x.startsWith(`--${name}=`)); return a ? a.slice(name.length + 3) : null; };
const ONLY = opt('only') ? new Set(opt('only').split(',')) : null;
/** --out=<file>: written there (and read from there by --reuse) in place of code.js here. */
const OUT = opt('out') ? path.resolve(opt('out')) : path.join(HERE, 'code.js');
const WALK = fs.readFileSync(path.join(HERE, 'walk.js'), 'utf8');
/** --shots=<folder>: also a PNG of each example as the browser drew it (dark), to compare with what the plugin builds. */
const SHOTS = opt('shots') ? path.resolve(opt('shots')) : null;
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const fileSafe = (s) => s.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '');

// ── The accents: each app's, from palette.json in the order presets.ts lists the tokens ──
const palette = JSON.parse(fs.readFileSync(path.join(ROOT, 'packages/react/src/theme/palette.json'), 'utf8'));
const ACCENT_TOKENS = [...fs.readFileSync(path.join(ROOT, 'packages/react/src/theme/presets.ts'), 'utf8')
  .match(/ACCENT_TOKENS = \[([\s\S]*?)\]/)[1].matchAll(/'(--ps-[a-z0-9-]+)'/g)].map((m) => m[1]);
export const APPS = [
  { id: 'studio', name: 'Pastel Studio Pro', accent: 'sky' },
  { id: 'media', name: 'Pastel Media Pro', accent: 'solar-lime' },
];
const accentValues = (accent, theme) => Object.fromEntries(ACCENT_TOKENS.map((t, i) => [t, palette[accent][theme][i]]));
/** A stylesheet that puts an accent over whatever the page applied (an inline value loses to !important). */
const accentCss = (accent, theme) => `:root{${Object.entries(accentValues(accent, theme)).map(([k, v]) => `${k}:${v} !important`).join(';')}}`;

/** The newest Chromium that Playwright installed on this computer, or the one asked for. */
function browserPath() {
  if (opt('browser')) return opt('browser');
  const dir = path.join(process.env.LOCALAPPDATA || '', 'ms-playwright');
  const found = fs.existsSync(dir) ? fs.readdirSync(dir).filter((d) => /^chromium(_headless_shell)?-\d+$/.test(d)) : [];
  found.sort((a, b) => Number(b.split('-').pop()) - Number(a.split('-').pop()) || (a.includes('headless') ? -1 : 1));
  for (const d of found) {
    for (const exe of ['chrome-headless-shell-win64/chrome-headless-shell.exe', 'chrome-win64/chrome.exe', 'chrome-win/chrome.exe']) {
      const p = path.join(dir, d, exe);
      if (fs.existsSync(p)) return p;
    }
  }
  return undefined;   // Playwright's own choice; it says what is missing
}

/** Moves a tree so its content starts at 0,0 and the root is as big as what it holds. */
function tighten(node) {
  if (!node.kids || !node.kids.length) return node;
  const minX = Math.min(...node.kids.map((k) => k.x)), minY = Math.min(...node.kids.map((k) => k.y));
  const maxX = Math.max(...node.kids.map((k) => k.x + k.w)), maxY = Math.max(...node.kids.map((k) => k.y + k.h));
  const shift = (n) => { n.x -= minX; n.y -= minY; for (const k of n.kids || []) shift(k); };
  for (const k of node.kids) shift(k);
  node.x = 0; node.y = 0; node.w = Math.ceil(maxX - minX); node.h = Math.ceil(maxY - minY);
  delete node.flex;
  return node;
}

/**
 * Lays the light theme's colours beside the dark one's (`cl`), where both drew the same thing, so
 * the plugin can tell which token a colour is. Where the two trees differ, the light side is left out.
 */
function zip(dark, light) {
  if (!light || dark.t !== light.t || (dark.kids || []).length !== (light.kids || []).length) return false;
  (dark.fill || []).forEach((f, i) => { const g = light.fill && light.fill[i]; if (f.k === 'solid' && g && g.k === 'solid') f.cl = g.c; });
  if (dark.stroke && light.stroke) dark.stroke.cl = light.stroke.c;
  (dark.fx || []).forEach((f, i) => { const g = light.fx && light.fx[i]; if (f.color && g && g.color) f.cl = g.color; });
  if (dark.t === 'text' && light.t === 'text' && dark.runs.length === light.runs.length) dark.runs.forEach((r, i) => { r.cl = light.runs[i].color; });
  if (dark.t === 'svg' && light.t === 'svg') dark.svgLight = light.svg;
  (dark.kids || []).forEach((k, i) => zip(k, light.kids[i]));
  return true;
}

/**
 * A picture Figma can't read as it is (SVG, WebP, AVIF), drawn by the page and kept as PNG, at most
 * 1280 pixels on its longer side; an SVG, which has no pixels of its own (a sample picture is 150
 * wide), is drawn 1024 on its longer side so it stays sharp when it fills a banner.
 * One at a time: many canvases at once crash the page.
 */
async function asPng(page, url, vector) {
  return page.evaluate(async ({ src, vector }) => {
    const img = new Image();
    img.src = src;
    await img.decode();
    const w = img.naturalWidth || 512, h = img.naturalHeight || 512;
    const k = vector ? 1024 / Math.max(w, h) : Math.min(1, 1280 / Math.max(w, h));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(w * k));
    canvas.height = Math.max(1, Math.round(h * k));
    canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
    const png = canvas.toDataURL('image/png');
    canvas.width = canvas.height = 0;
    return png;
  }, { src: url, vector: !!vector }).then((png) => (/^data:image\/png;base64,.{100}/.test(png) ? png : null), () => null);
}
const pngs = new Map();
async function asPngOnce(page, url, vector) {
  if (!pngs.has(url)) pngs.set(url, await asPng(page, url, vector));
  return pngs.get(url);
}

/**
 * The pictures a walk named by address, fetched here and kept as data: URLs Figma can read (PNG,
 * JPEG, GIF). Anything else (WebP, SVG) is drawn by the page and kept as PNG; what the page can't
 * draw either is left out with a note.
 */
async function fetchImages(page, images) {
  const out = {};
  for (const [id, url] of Object.entries(images || {})) {
    try {
      if (url.startsWith('data:')) {
        if (/^data:image\/(png|jpe?g|gif)/.test(url)) { out[id] = url; continue; }
        const png = await asPngOnce(page, url, /^data:image\/svg/.test(url));
        if (png) out[id] = png; else notes.add(`A picture Figma can't read was left out: ${url.slice(0, 60)}`);
        continue;
      }
      const res = await page.request.get(url, { timeout: 15000 });
      if (!res.ok()) continue;
      const type = (res.headers()['content-type'] || '').split(';')[0];
      const body = await res.body();
      const kind = type.match(/image\/(png|jpe?g|gif)/) ? type : body[0] === 0x89 ? 'image/png' : body[0] === 0xff ? 'image/jpeg' : body.slice(0, 3).toString() === 'GIF' ? 'image/gif' : null;
      if (!kind) {
        const png = await asPngOnce(page, url, /svg/.test(type) || body.slice(0, 256).toString().includes('<svg'));
        if (png) out[id] = png; else notes.add(`A picture Figma can't read (${type || 'unknown'}) was left out: ${url.slice(0, 80)}`);
        continue;
      }
      out[id] = `data:${kind};base64,${body.toString('base64')}`;
    } catch (err) {
      notes.add(`A picture could not be fetched (${err.message}): ${url.slice(0, 80)}`);
    }
  }
  return out;
}
const notes = new Set();

async function settle(page) {
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(250);
}

async function captureLibrary(browser) {
  const byTheme = {};
  const tokens = {};
  for (const theme of THEMES) {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
    context.setDefaultTimeout(10000);
    await context.addInitScript((choice) => {
      window.localStorage.setItem('ps-docs-theme', choice);
      window.localStorage.setItem('ps-docs-compare', 'false');
    }, theme);
    const page = await context.newPage();
    const styleAccent = async () => page.addStyleTag({ content: accentCss('sky', theme) });
    await page.goto(BASE, { timeout: 90_000 });
    await page.locator('.docs-nav-link').first().waitFor({ timeout: 90_000 });
    await page.addScriptTag({ content: WALK });
    await styleAccent();
    tokens[theme] = await page.evaluate(() => {
      const raw = window.__figmaTokens();
      const out = {};
      for (const [k, v] of Object.entries(raw)) out[k] = { raw: v, color: window.__figmaColor(v) };
      return out;
    });
    const links = await page.locator('.docs-nav-link').evaluateAll((as) => as.map((a) => ({ href: a.getAttribute('href') || '', title: a.textContent.trim() })));
    const pages = links.filter((l) => l.href.startsWith('/components/') && (!ONLY || ONLY.has(l.title)));
    byTheme[theme] = [];
    for (const { href, title } of pages) {
      try {
        await page.goto(BASE + href);
        await page.locator('.docs-page-title').waitFor();
        await page.addScriptTag({ content: WALK });
        await styleAccent();
        await settle(page);
        const items = await page.locator('.docs-gallery-item').all();
        const examples = [];
        const seen = new Map();
        for (const item of items) {
          let name = (await item.locator('.docs-gallery-name').textContent() || '').trim();
          if (await item.locator('.docs-gallery-missing').count()) continue;
          const n = (seen.get(name) || 0) + 1; seen.set(name, n);
          if (n > 1) name = `${name} ${n}`;
          const stage = item.locator('.docs-gallery-stage');
          await stage.scrollIntoViewIfNeeded();
          const shot = await stage.evaluateHandle((el) => el);
          const got = await page.evaluate(async (el) => window.__figmaWalk(el, { skipRootBox: true }), shot);
          if (!got.node || !got.node.kids || !got.node.kids.length) continue;
          const node = tighten(got.node);
          if (SHOTS && theme === 'dark') {
            const box = await page.evaluate((el) => { const kids = [...el.children].map((k) => k.getBoundingClientRect()).filter((r) => r.width && r.height); const x = Math.min(...kids.map((r) => r.left)), y = Math.min(...kids.map((r) => r.top)); return { x: x + scrollX, y: y + scrollY, width: Math.max(...kids.map((r) => r.right)) - x, height: Math.max(...kids.map((r) => r.bottom)) - y }; }, shot);
            if (box.width > 0 && box.height > 0) await page.screenshot({ path: path.join(SHOTS, `${fileSafe(title)}--${fileSafe(name)}.png`), clip: box, fullPage: true, animations: 'disabled' }).catch(() => {});
          }
          examples.push({ name, node, images: await fetchImages(page, got.images) });
        }
        const summary = await page.locator('.docs-page-title + p, .docs-page-lead').first().textContent().catch(() => '');
        byTheme[theme].push({ name: title, summary: (summary || '').trim(), examples });
        process.stdout.write(`\r${theme}: ${byTheme[theme].length}/${pages.length} ${title.padEnd(28)}`);
      } catch (err) {
        console.warn(`\n${theme} ${title}: ${err.message.split('\n')[0]}`);
      }
    }
    process.stdout.write('\n');
    await context.close();
  }
  // The dark capture is what is drawn; the light one only names the colours.
  const light = new Map(byTheme.light.map((c) => [c.name, c]));
  for (const c of byTheme.dark) {
    const l = light.get(c.name);
    for (const ex of c.examples) {
      const le = l && l.examples.find((e) => e.name === ex.name);
      ex.zipped = zip(ex.node, le && le.node);
    }
  }
  return { components: byTheme.dark, tokens };
}

/**
 * An app's screens, from a running copy of it. The file names the app, where it runs, how to put it
 * in a theme, and each screen: a path to open and, if needed, steps to get there (see README).
 */
/** Whether the app's own server answers. */
async function answers(url) {
  try { const r = await fetch(url, { signal: AbortSignal.timeout(4000) }); return r.ok; } catch { return false; }
}

/** Waits for the app's server to answer again (it is started again by hand or by its script); false when it stays away. */
async function comesBack(url, app) {
  const until = Date.now() + 10 * 60_000;
  process.stdout.write(`\n${app}: its server at ${url} does not answer; waiting for it (up to 10 minutes)…\n`);
  while (Date.now() < until) {
    if (await answers(url)) { await new Promise((r) => setTimeout(r, 1500)); return true; }
    await new Promise((r) => setTimeout(r, 2000));
  }
  return false;
}

async function captureScreens(browser, file, kept) {
  const spec = (await import(pathToFileURL(path.resolve(file)).href)).default;
  const out = { app: spec.app, screens: [], missing: [] };
  // --missing: the screens the last code.js has are kept as they are; only the others are read
  const have = new Map(((kept || []).find((a) => a.app === spec.app) || { screens: [] }).screens.map((x) => [x.name, x]));
  const byTheme = {};
  for (const theme of THEMES) {
    byTheme[theme] = [];
    for (const screen of spec.screens) {
     if (have.has(screen.name)) continue;
     for (let attempt = 1; attempt <= 4; attempt++) {
      const size = screen.size || spec.size || { width: 1440, height: 920 };
      const context = await browser.newContext({ viewport: size, deviceScaleFactor: 1, reducedMotion: 'reduce' });
      context.setDefaultTimeout(15000);
      if (spec.prepare) await context.addInitScript(spec.prepare, { theme, page: screen.page || null, accent: spec.accent || null });
      const page = await context.newPage();
      let again = false;
      try {
        await page.goto(spec.url + (screen.path || ''), { timeout: 90_000 });
        if (spec.ready) await spec.ready(page);
        if (screen.steps) await screen.steps(page);
        await page.addScriptTag({ content: WALK });
        await settle(page);
        await page.waitForTimeout(screen.wait || 400);
        const got = await page.evaluate(async () => window.__figmaWalk(document.body, { box: { left: 0, top: 0, width: innerWidth, height: innerHeight } }));
        const node = got.node;
        if (SHOTS && theme === 'dark') await page.screenshot({ path: path.join(SHOTS, `screen--${fileSafe(spec.app)}--${fileSafe(screen.name)}.png`), animations: 'disabled' }).catch(() => {});
        node.x = 0; node.y = 0; node.w = size.width; node.h = size.height; node.clip = true; delete node.flex;
        // The server may have gone while the page was being read: what was read then is not kept
        if (!(await answers(spec.url))) throw new Error('the app\'s server stopped answering while this screen was read');
        byTheme[theme].push({ name: screen.name, node, images: theme === 'dark' ? await fetchImages(page, got.images) : {} });
        process.stdout.write(`\r${spec.app} ${theme}: ${byTheme[theme].length}/${spec.screens.length} ${screen.name.slice(0, 30).padEnd(30)}`);
      } catch (err) {
        console.warn(`\n${spec.app} ${theme} ${screen.name}: ${err.message.split('\n')[0]}`);
        // A server that went away is waited for and the screen read again; any other fault gets one
        // more try (the server may have come back by itself in the middle of the screen's steps)
        if (attempt < 4 && !(await answers(spec.url))) again = await comesBack(spec.url, spec.app);
        else if (attempt === 1) again = true;
        if (!again && !out.missing.includes(`${spec.app} / ${screen.name} (${theme})`)) out.missing.push(`${spec.app} / ${screen.name} (${theme})`);
      }
      // The page leaves the app before it is closed, so its connections to the app's server end in order
      await page.goto('about:blank').catch(() => {});
      await page.waitForTimeout(250).catch(() => {});
      await context.close();
      if (!again) break;
     }
    }
    process.stdout.write('\n');
  }
  const light = new Map(byTheme.light.map((s) => [s.name, s]));
  const fresh = new Map();
  for (const s of byTheme.dark) { s.zipped = zip(s.node, light.get(s.name) && light.get(s.name).node); fresh.set(s.name, s); }
  for (const screen of spec.screens) { const s = have.get(screen.name) || fresh.get(screen.name); if (s) out.screens.push(s); }
  return out;
}

/** The data inside the code.js made last time. */
function readCode(file = OUT) {
  const code = fs.readFileSync(file, 'utf8');
  return JSON.parse(code.slice('const DATA = '.length, code.indexOf(';' + String.fromCharCode(10))));
}

async function main() {
  const t0 = Date.now();
  // --reuse: the library from the code.js made last time; only the screens are read again
  const reuse = process.argv.includes('--reuse') ? readCode() : null;
  const vite = reuse ? null : await createServer({ root: DOCS, logLevel: 'error', server: { port: PORT, strictPort: true, open: false } });
  if (vite) await vite.listen();
  const browser = await chromium.launch({ headless: true, executablePath: browserPath() });
  let library, apps = [];
  try {
    library = reuse ? { components: reuse.components, tokens: reuse.tokens } : await captureLibrary(browser);
    for (const file of process.argv.filter((a) => a.startsWith('--screens=')).map((a) => a.slice(10))) apps.push(await captureScreens(browser, file, reuse && process.argv.includes('--missing') ? reuse.screens : null));
  } finally {
    await browser.close();
    if (vite) await vite.close();
  }
  // Pictures are kept once, by their contents (a reused library brings its own)
  const images = reuse ? { ...reuse.images } : {};
  const keep = (list) => {
    for (const ex of list) {
      const rename = {};
      for (const [id, data] of Object.entries(ex.images || {})) {
        let key = Object.keys(images).find((k) => images[k] === data);
        if (!key) { key = `i${Object.keys(images).length + 1}`; images[key] = data; }
        rename[id] = key;
      }
      const visit = (n) => { for (const f of n.fill || []) if (f.k === 'image') f.id = rename[f.id] || f.id; for (const k of n.kids || []) visit(k); };
      visit(ex.node);
      delete ex.images;
    }
  };
  for (const c of library.components) keep(c.examples);
  for (const a of apps) keep(a.screens);
  const data = {
    made: new Date().toISOString(),
    apps: APPS.map((a) => ({ ...a, values: { dark: accentValues(a.accent, 'dark'), light: accentValues(a.accent, 'light') } })),
    accentTokens: ACCENT_TOKENS,
    tokens: library.tokens,
    components: library.components,
    screens: apps.map(({ app, screens }) => ({ app, screens })),
    images,
  };
  // --since=<an older code.js>: what changed after it, for the plugin's "Update what changed"
  if (opt('since')) {
    data.changes = changesSince(readCode(path.resolve(opt('since'))), data);
    const c = Object.entries(data.changes.components), s = Object.values(data.changes.screens);
    console.log(`Since ${data.changes.since}: ${c.filter(([, x]) => x.isNew).length} new components (${c.filter(([, x]) => x.isNew).map(([n]) => n).join(', ')}), ${c.filter(([, x]) => !x.isNew).length} changed (${c.filter(([, x]) => !x.isNew).map(([n]) => n).join(', ')}), ${s.reduce((n, x) => n + x.made.length, 0)} screens, ${data.changes.tokens.length} tokens`);
  }
  const plugin = fs.readFileSync(path.join(HERE, 'plugin.js'), 'utf8');
  const code = `const DATA = ${JSON.stringify(data)};\n${plugin}`;
  fs.writeFileSync(OUT, code);
  const examples = library.components.reduce((n, c) => n + c.examples.length, 0);
  for (const n of notes) console.warn(n);
  // A screen that could not be read is said out loud, and the run does not end as a good one
  const missing = apps.flatMap((a) => a.missing);
  if (missing.length) { console.warn(`\nNOT READ (${missing.length}): ${missing.join('; ')}`); process.exitCode = 2; }
  console.log(`${library.components.length} components, ${examples} examples, ${apps.reduce((n, a) => n + a.screens.length, 0)} screens, ${Object.keys(images).length} pictures → tools/figma-capture/code.js (${(code.length / 1e6).toFixed(1)} MB) in ${Math.round((Date.now() - t0) / 1000)} s`);
}

main().catch((err) => { console.error(err); process.exit(1); });
