// Runs the plugin (code.js) in the stand-in (stub.mjs), as a new file would, and fails on anything
// it stops on. With --preview=<folder> it draws every component example and screen as SVG there,
// beside the browser's own PNG when the capture was made with --shots=<that folder>/shots, and
// writes an index.html to look through them side by side.
//   node tools/figma-capture/check.mjs [--preview=<folder>] [--modes=1]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { run, toSvg, log } from './stub.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const opt = (name) => { const a = process.argv.find((x) => x.startsWith(`--${name}=`)); return a ? a.slice(name.length + 3) : null; };
const code = fs.readFileSync(path.join(HERE, 'code.js'), 'utf8');
const t0 = Date.now();
const { figma, variables, message, errors } = await run(code, { command: 'all', maxModes: Number(opt('modes') || 4) });
console.log(`${message} (${Math.round((Date.now() - t0) / 1000)} s)`);
for (const e of errors) console.error(e);
const notes = log.filter((l) => !l.startsWith('notify'));
if (notes.length) console.log(`Notes:\n  ${notes.join('\n  ').split('\n').slice(0, 40).join('\n  ')}`);
const pages = figma.root.children.map((p) => `${p.name} (${p.children.length})`);
console.log(`Pages: ${pages.join(', ')}; variables: ${variables.length}`);
const sets = figma.root.children.flatMap((p) => p.findAll((n) => n.type === 'COMPONENT_SET'));
const comps = figma.root.children.flatMap((p) => p.findAll((n) => n.type === 'COMPONENT'));
const frames = comps.flatMap((c) => c.findAll((n) => n.type === 'FRAME' || n.type === 'COMPONENT'));
const auto = frames.filter((f) => f.layoutMode !== 'NONE').length;
let bound = 0, unbound = 0;
for (const n of comps.flatMap((c) => [c, ...c.findAll(() => true)])) {
  // A text's colours are on its runs; its own fill is Figma's default until a run sets it
  const paints = n.type === 'TEXT' ? (n._spans || []).filter((x) => x.k === 'fills').flatMap((x) => x.v) : [...(n.fills || []), ...(n.strokes || [])];
  for (const p of paints) if (p.type === 'SOLID') { if (p.boundVariables) bound++; else unbound++; }
}
console.log(`${sets.length} component sets, ${comps.length} components; auto layout kept on ${auto} of ${frames.length} frames; colours bound to a token: ${bound} of ${bound + unbound}`);

const out = opt('preview');
if (out) {
  const dir = path.resolve(out);
  fs.mkdirSync(path.join(dir, 'svg'), { recursive: true });
  const safe = (s) => s.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '');
  let html = '<!doctype html><meta charset="utf-8"><title>figma-capture preview</title><style>body{font:13px system-ui;background:#1c1c20;color:#ddd;margin:24px}h2{margin:40px 0 8px}figure{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin:0 0 24px;align-items:start}figure img,figure svg{max-width:100%;height:auto;background:#101014;outline:1px solid #333}@font-face{font-family:"Geist Variable";src:url(geist.woff2) format("woff2");font-weight:100 900}figcaption{grid-column:1/-1;color:#999}</style><p>Left: the browser. Right: what the plugin built (drawn by the stand-in).</p>';
  for (const set of sets) {
    html += `<h2>${set.name}</h2>`;
    for (const c of set.children) {
      const ex = c.name.replace(/^Example=/, '');
      const file = `${safe(set.name)}--${safe(ex)}`;
      const svg = toSvg(c);
      fs.writeFileSync(path.join(dir, 'svg', `${file}.svg`), svg);
      const shot = fs.existsSync(path.join(dir, 'shots', `${file}.png`)) ? `<img src="shots/${file}.png">` : '<span>(no screenshot)</span>';
      html += `<figure><figcaption>${ex}</figcaption>${shot}${svg}</figure>`;
    }
  }
  for (const p of figma.root.children.filter((p) => p.children.some((n) => n.type === 'FRAME'))) {
    html += `<h2>${p.name}</h2>`;
    for (const f of p.children.filter((n) => n.type === 'FRAME')) {
      const file = `screen--${safe(p.name)}--${safe(f.name)}`;
      const svg = toSvg(f);
      fs.writeFileSync(path.join(dir, 'svg', `${file}.svg`), svg);
      const shot = fs.existsSync(path.join(dir, 'shots', `${file}.png`)) ? `<img src="shots/${file}.png">` : '<span>(no screenshot)</span>';
      html += `<figure><figcaption>${f.name}</figcaption>${shot}${svg}</figure>`;
    }
  }
  fs.copyFileSync(path.join(HERE, '../../node_modules/@fontsource-variable/geist/files/geist-latin-wght-normal.woff2'), path.join(dir, 'geist.woff2'));
  fs.writeFileSync(path.join(dir, 'index.html'), html);
  console.log(`Preview: ${path.join(dir, 'index.html')}`);
}
if (/^Stopped|did not finish/.test(message) || errors.length) process.exit(1);
