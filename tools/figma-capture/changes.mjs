// What is different between two captures (the DATA of two code.js files): the examples, screens and
// tokens that are new, changed or gone. The plugin's "Update what changed" rebuilds only those.
import crypto from 'node:crypto';

const sha = (s) => crypto.createHash('sha1').update(s).digest('hex').slice(0, 16);

/** A tree as text: places to half a pixel (the browser's rounding moves by less), pictures by their contents. */
function print(node, images) {
  return sha(JSON.stringify(node, (k, v) => {
    if (typeof v === 'number') return Math.round(v * 2) / 2 === 0 && Math.abs(v) < 1 ? Math.round(v * 100) / 100 : Math.abs(v) < 2 ? Math.round(v * 100) / 100 : Math.round(v * 2) / 2;
    if (v && v.k === 'image') return { ...v, id: sha(images[v.id] || '') };
    return v;
  }));
}

/** { since, components: { name: { made: [examples new or changed], gone: [] } }, screens: { app: {…} }, tokens: [names] } */
export function changesSince(before, now) {
  const compare = (was, is) => {
    const old = new Map((was || []).map((e) => [e.name, print(e.node, before.images)]));
    return {
      isNew: !was,
      made: is.filter((e) => old.get(e.name) !== print(e.node, now.images)).map((e) => ({ name: e.name, isNew: !old.has(e.name) })),
      gone: (was || []).filter((e) => !is.some((x) => x.name === e.name)).map((e) => e.name),
    };
  };
  const some = (c) => c.made.length || c.gone.length;
  const out = { since: before.made.slice(0, 10), components: {}, screens: {}, tokens: [] };
  for (const c of now.components) {
    if (!c.examples.length) continue;
    const was = before.components.find((x) => x.name === c.name);
    const d = compare(was && was.examples, c.examples);
    if (some(d)) out.components[c.name] = d;
  }
  out.goneComponents = before.components.filter((c) => c.examples.length && !now.components.some((x) => x.name === c.name && x.examples.length)).map((c) => c.name);
  for (const a of now.screens) {
    const was = before.screens.find((x) => x.app === a.app);
    out.screens[a.app] = compare(was && was.screens, a.screens);
  }
  for (const n of Object.keys(now.tokens.dark)) {
    // Only what the plugin makes a variable of: a colour in both themes, a space, a radius
    const colour = now.tokens.dark[n].color && now.tokens.light[n] && now.tokens.light[n].color;
    if (!colour && !/^--ps-(space|radius)-/.test(n)) continue;
    if (['dark', 'light'].some((t) => JSON.stringify(now.tokens[t][n]) !== JSON.stringify((before.tokens[t] || {})[n]))) out.tokens.push(n);
  }
  return out;
}
