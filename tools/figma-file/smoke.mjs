// Runs the whole-file plugin in a stand-in for Figma (figma-stub.mjs), as a new file would:
// "Build everything", then again (the second run must add nothing). It fails on anything the
// plugin stops on. With --preview=<folder> it also draws every screen and block as SVG there,
// with an index.html to look through them.
// With --from=<an older code.js> the file is built by that one first, then this one's "Update the
// components" runs twice (the second must change nothing, and nothing may use what was put aside).
//   node tools/figma-file/smoke.mjs [--from=<file>] [--only=library|pro|media|espresso] [--preview=<folder>] [--code=<file>]
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { figma, newFile, run, toSvg, warnings } from './figma-stub.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const opt = name => { const a = process.argv.find(x => x.startsWith(`--${name}=`)); return a ? a.slice(name.length + 3) : null; };
const code = readFileSync(opt('code') ? resolve(opt('code')) : join(here, 'code.js'), 'utf8');
const only = opt('only');

newFile();
const steps = only && only !== 'library' ? ['library', only, only] : only ? ['library', 'library'] : ['all', 'all'];
let failed = false;
if (opt('from')) {
  const built = await run(readFileSync(resolve(opt('from')), 'utf8'), 'all'); console.log(`the older one: all → ${built.msg}`);
  const uses = () => figma.root.children.flatMap(p => p.findAllWithCriteria({ types: ['INSTANCE'] })).length;
  const topBefore = new Map(figma.root.children.flatMap(p => p.findAllWithCriteria({ types: ['INSTANCE'] })).filter(i => !i._inInstance).map(i => [i.id, i.mainComponent]));
  const words = () => new Map(figma.root.children.filter(p => p.name === 'Mockups').flatMap(p => p.children).flatMap(s => s.children).filter(f => f.type === 'FRAME').map(f => [`${f.parent.name} / ${f.name}`, f.findAll(n => n.type === 'TEXT' && n.visible).map(n => n.characters)]));
  const before = words();
  // A use keeps the layers hidden on it, its size, and the colours pointed at an app's own accent
  const names = new Map((await figma.variables.getLocalVariablesAsync()).map(x => [x.id, x.name]));
  const colours = i => new Set([i, ...i.findAll(() => true)].filter(n => n.visible).flatMap(n => [...(Array.isArray(n.fills) ? n.fills : []), ...(Array.isArray(n.strokes) ? n.strokes : [])]).map(p => p && p.boundVariables && p.boundVariables.color && names.get(p.boundVariables.color.id)).filter(Boolean));
  const own = i => ({ hidden: i.findAll(n => !n.visible && !(n.componentPropertyReferences && n.componentPropertyReferences.visible)).map(n => n.name), size: `${i.layoutSizingHorizontal} ${i.layoutSizingVertical} ${i.layoutSizingHorizontal === 'FIXED' ? Math.round(i.width) : ''}`, colours: [...colours(i)].filter(n => /^(media|espresso)\//.test(n) && !/^media\/(on-|overlay|track|buffer|backdrop)/.test(n)) });
  const kept = figma.root.children.flatMap(p => p.findAllWithCriteria({ types: ['INSTANCE'] })).filter(i => !i._inInstance).map(i => [i, i.mainComponent, own(i)]);
  for (let k = 0; k < 2; k++) {
    const { msg, errors } = await run(code, 'components'); console.log(`components → ${msg}`);
    if (/^Stopped/.test(msg)) { for (const e of errors) console.error(e && e.stack ? e.stack.split('\n').slice(0, 6).join('\n') : e); process.exit(1); }
    if (k === 1 && /added|updated/.test(msg)) { failed = true; console.error('The second update changed something.'); }
  }
  let checked = 0;
  for (const [i, was, b] of kept) {
    if (i.mainComponent === was) continue;
    checked++; const a = own(i), where = `${i.name} in ${i.parent.name}`;
    const miss = b.hidden.filter(n => !a.hidden.includes(n)), gone = b.colours.filter(n => !a.colours.includes(n));
    if (miss.length) { failed = true; console.error(`${where}: shows again ${miss.join(', ')}`); }
    if (gone.length) { failed = true; console.error(`${where}: lost the app's ${gone.join(', ')}`); }
    if (a.size !== b.size) { failed = true; console.error(`${where}: size ${b.size} → ${a.size}`); }
  }
  console.log(`${checked} uses swapped: hidden layers, sizes and accents compared`);
  const aside = figma.root.children.flatMap(p => p.children).find(n => n.name === 'Replaced components');
  const under = n => { for (let x = n; x; x = x.parent) if (x === aside) return true; return false; };
  const left = figma.root.children.flatMap(p => p.findAllWithCriteria({ types: ['INSTANCE'] })).filter(i => !i._inInstance && !under(i) && under(i.mainComponent));   // in Figma a use inside a use follows its component; the stand-in doesn't
  if (left.length) { failed = true; console.error(`${left.length} uses of what was put aside: ${[...new Set(left.map(i => `${i.name} in ${i.parent.name}`))].slice(0, 8).join('; ')}`); }
  const gone = [...topBefore.keys()].filter(id => !figma.root.children.some(p => p.findOne(n => n.id === id)));
  console.log(`${uses()} instances; ${gone.length} of the ones before are gone`);
  const after = words(); let lost = 0;
  for (const [name, list] of before) { const now = after.get(name) || []; const miss = list.filter(w => !now.includes(w)); if (miss.length) { lost += miss.length; console.log(`  ${name}: no longer says ${[...new Set(miss)].map(w => `“${w}”`).join(', ')}`); } }
  console.log(lost ? `${lost} words of the screens are gone (see above: they should be the components' own)` : 'every word of the screens is still there');
  for (const p of figma.root.children) { const b = p.children; for (let i = 0; i < b.length; i++) for (let j = 0; j < i; j++) if (b[i].x < b[j].x + b[j].width && b[j].x < b[i].x + b[i].width && b[i].y < b[j].y + b[j].height && b[j].y < b[i].y + b[i].height) { failed = true; console.error(`On ${p.name}, “${b[i].name}” lies over “${b[j].name}”`); } }
}
for (const [i, cmd] of (opt('from') ? [] : steps).entries()) {
  const { msg, errors } = await run(code, cmd);
  console.log(`${cmd} → ${msg}`);
  if (/^Stopped/.test(msg)) { failed = true; for (const e of errors) console.error(e && e.stack ? e.stack.split('\n').slice(0, 6).join('\n') : e); break; }
  if (i === steps.length - 1 && /added/.test(msg)) { failed = true; console.error('The second run added something: a screen or section is not found again by its name.'); }
}

console.log('');
for (const p of figma.root.children) {
  console.log(`Page ${p.name}`);
  for (const n of p.children) {
    const inside = n.children ? n.children.filter(c => c.name !== 'Heading') : [];
    console.log(`  ${n.type.toLowerCase()} ${n.name}  ${Math.round(n.width)} × ${Math.round(n.height)} at ${Math.round(n.x)}, ${Math.round(n.y)}${inside.length ? `  (${inside.length})` : ''}`);
    if (p.name !== 'Library') for (const c of inside) console.log(`      ${c.type === 'SECTION' ? '§ ' : ''}${c.name}  ${Math.round(c.width)} × ${Math.round(c.height)}`);
  }
}
const uniq = [...new Set(warnings)];
if (uniq.length) { console.log(`\n${uniq.length} things Figma may refuse (each is tried softly in the scripts):`); for (const w of uniq.slice(0, 40)) console.log(`  ${w}`); }

const out = opt('preview');
if (out && !failed) {
  const dir = resolve(out); mkdirSync(dir, { recursive: true });
  const items = [];
  const slug = s => s.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase();
  const save = (group, n) => { const file = `${slug(group)}--${slug(n.name)}.svg`; writeFileSync(join(dir, file), toSvg(n)); items.push([group, n.name, file, Math.round(n.width), Math.round(n.height)]); };
  for (const p of figma.root.children.filter(x => x.name === 'Mockups' || x.name === 'Blocks')) {
    for (const s of p.children) {
      if (s.type !== 'SECTION') { if (s.type === 'FRAME') save(p.name, s); continue; }
      for (const c of s.children) {
        if (c.name === 'Heading') continue;
        if (c.type === 'SECTION') { for (const k of c.children) for (const v of (k.type === 'COMPONENT_SET' ? k.children : [k])) if (v.type !== 'TEXT') save(`${p.name} · ${s.name} · ${c.name}`, k.type === 'COMPONENT_SET' ? Object.assign(v, { name: `${k.name} — ${v.name}` }) : v); }
        else for (const v of (c.type === 'COMPONENT_SET' ? c.children : [c])) if (v.type !== 'TEXT') save(`${p.name} · ${s.name}`, c.type === 'COMPONENT_SET' ? Object.assign(v, { name: `${c.name} — ${v.name}` }) : v);
      }
    }
  }
  const groups = [...new Set(items.map(i => i[0]))];
  const html = `<!doctype html><meta charset="utf-8"><title>Figma file preview</title>
<style>body{margin:0;background:#0d0f12;color:#ddd;font:14px/1.4 Segoe UI,sans-serif}nav{position:sticky;top:0;background:#16191d;padding:10px 16px;display:flex;gap:12px;flex-wrap:wrap;z-index:2}
nav a{color:#9cc;text-decoration:none}h2{margin:32px 16px 8px;font-size:18px}figure{margin:16px;display:inline-block;vertical-align:top}figcaption{margin-bottom:6px;color:#aaa}
img{max-width:min(1200px,calc(100vw - 32px));height:auto;background:#000;outline:1px solid #333}p.note{margin:8px 16px;color:#999}</style>
<nav>${groups.map((g, i) => `<a href="#g${i}">${g}</a>`).join('')}</nav>
<p class="note">Drawn by the stand-in for Figma: boxes, text and layout only (an icon is an outlined square, a picture a grey box). Sizes and spacing are close, not exact.</p>
${groups.map((g, i) => `<h2 id="g${i}">${g}</h2>${items.filter(x => x[0] === g).map(x => `<figure><figcaption>${x[1]} · ${x[3]} × ${x[4]}</figcaption><img loading="lazy" src="${x[2]}" width="${x[3]}" height="${x[4]}"></figure>`).join('')}`).join('')}`;
  writeFileSync(join(dir, 'index.html'), html);
  console.log(`\nDrew ${items.length} previews in ${dir}`);
}
process.exit(failed ? 1 : 0);
