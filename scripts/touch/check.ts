/**
 * Measures the phone and tablet design: opens every screen of apps/docs/touch.html at the sizes of a phone and a
 * tablet, and fails when a button is drawn smaller than --ps-touch-min on any side, when one reaches past the
 * screen's edge, or when the page scrolls sideways.
 *
 *   npm run check:touch                  (needs Chrome installed; CHROME_PATH names another one)
 *   npm run check:touch -- --out <dir>   also writes a picture of each
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { createServer } from 'vite';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const PORT = 5312;
const SCREENS = ['music', 'songs', 'album', 'player', 'search', 'streaming', 'series', 'video', 'library'];
const SIZES = [
  { name: 'phone-small', width: 360, height: 720 },
  { name: 'phone', width: 384, height: 780 },
  { name: 'phone-side', width: 832, height: 360 },
  { name: 'tablet', width: 800, height: 1220 },
  { name: 'tablet-side', width: 1280, height: 740 },
];

const outArg = process.argv.indexOf('--out');
const OUT = outArg > -1 ? path.resolve(process.argv[outArg + 1]) : null;

/** Runs in the page: what can be pressed and is under the minimum, or out of reach. */
function measure() {
  const min = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--ps-touch-min'));
  const cover = [...document.querySelectorAll('.touch-cover')].pop();
  const menu = document.querySelector('.ps-popover');
  const root = menu ?? cover ?? document.body;
  const problems: string[] = [];
  let count = 0;
  for (const el of root.querySelectorAll<HTMLElement>('button, a[href], input, select, [role="slider"], .ps-track-list-row')) {
    // A field and a slider are pressed anywhere on their box, which is larger than the element in it.
    const box = el.closest<HTMLElement>('.ps-search-field-input') ? el.closest<HTMLElement>('.ps-search-field')! : el.closest<HTMLElement>('.ps-slider') ?? el;
    const r = box.getBoundingClientRect();
    const style = getComputedStyle(box);
    if (!r.width || !r.height || style.visibility === 'hidden' || style.pointerEvents === 'none') continue;
    count++;
    const name = `${el.getAttribute('aria-label') ?? el.textContent?.trim().slice(0, 40)} (${box.className.split(' ')[0]})`;
    if (r.width < min - 0.5 || r.height < min - 0.5) problems.push(`${name} is ${Math.round(r.width)} × ${Math.round(r.height)}`);
    if (!el.closest('.ps-media-row-list, .ps-overflow-row-items') && (r.left < -0.5 || r.right > window.innerWidth + 0.5)) problems.push(`${name} reaches past the edge`);
  }
  // Two buttons must not lie on each other, unless one is in the other.
  const buttons = [...root.querySelectorAll<HTMLElement>('button')].filter((b) => b.getBoundingClientRect().width && getComputedStyle(b).visibility !== 'hidden' && !b.closest('.ps-app-shell-main, .ps-media-row-list'));
  buttons.forEach((a, i) => buttons.slice(i + 1).forEach((b) => {
    const [p, q] = [a.getBoundingClientRect(), b.getBoundingClientRect()];
    if (Math.min(p.right, q.right) - Math.max(p.left, q.left) > 1 && Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top) > 1) problems.push(`${a.getAttribute('aria-label') ?? a.textContent} lies on ${b.getAttribute('aria-label') ?? b.textContent}`);
  }));
  for (const box of [document.documentElement, ...document.querySelectorAll('.ps-app-shell-main, .touch-player')]) {
    if (box.scrollWidth > box.clientWidth + 1) problems.push(`${box.className || 'the page'} scrolls sideways (${box.scrollWidth} in ${box.clientWidth})`);
  }
  return { count, problems };
}

const vite = await createServer({ root: path.join(ROOT, 'apps/docs'), logLevel: 'error', server: { port: PORT, strictPort: true, open: false } });
await vite.listen();
const browser = await chromium.launch({ headless: true, ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }) });
const problems: string[] = [];
let count = 0;
try {
  if (OUT) fs.mkdirSync(OUT, { recursive: true });
  const open = async (size: (typeof SIZES)[number]) => {
    const context = await browser.newContext({ viewport: size, deviceScaleFactor: OUT ? 2 : 1, hasTouch: true, reducedMotion: 'reduce' });
    for (const screen of SCREENS) {
      const page = await context.newPage();
      await page.goto(`http://localhost:${PORT}/touch.html#${screen}`, { timeout: 60_000 });
      await page.locator('.touch-app').waitFor({ timeout: 60_000 });
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(150);
      const found = await page.evaluate(measure);
      if (OUT) await page.screenshot({ path: path.join(OUT, `${screen}-${size.name}.png`), animations: 'disabled' });
      // One menu for each size: its rows are buttons too.
      if (screen === 'music') {
        await page.getByRole('button', { name: 'Player 1' }).tap();
        await page.locator('.ps-account-panel-sheet:not(.is-measuring)').waitFor();
        const inMenu = await page.evaluate(measure);
        // On a phone held upright the panel stands on the page's three columns: those of Songs, Albums and Artists.
        if (size.width < 600) {
          const lefts = (selector: string) => page.locator(selector).evaluateAll((all) => all.map((el) => { const r = el.getBoundingClientRect(); return `${Math.round(r.left)} to ${Math.round(r.right)}`; }));
          const [chips, columns] = [await lefts('.touch-chips .ps-filter-chips-option'), (await lefts('.ps-account-panel-grid > button')).slice(0, 3)];
          if (chips.join() !== columns.join()) inMenu.problems.push(`the account panel's columns (${columns.join(', ')}) are not the page's (${chips.join(', ')})`);
        }
        found.count += inMenu.count;
        found.problems.push(...inMenu.problems);
        if (OUT) await page.screenshot({ path: path.join(OUT, `menu-${size.name}.png`), animations: 'disabled' });
      }
      count += found.count;
      problems.push(...found.problems.map((p) => `${size.name}, ${screen}: ${p}`));
      await page.close();
    }
    await context.close();
  };
  // The first page waits for Vite to transform everything; the other sizes then go side by side.
  await open(SIZES[0]);
  await Promise.all(SIZES.slice(1).map(open));
} finally {
  await browser.close();
  await vite.close();
}

if (problems.length) {
  console.error(`Touch: ${problems.length} problem(s)\n  ${problems.join('\n  ')}`);
  process.exit(1);
}
console.log(`Touch: ${count} buttons, fields and rows measured on ${SCREENS.length} screens at ${SIZES.length} sizes. None under the minimum.`);
