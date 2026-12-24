// Pastel Studio Pro's screens for the Figma capture. The app must be running through
// `node tools/figma-capture/studio-pro-serve.mjs` (its window on http://localhost:5193, a workspace of
// its own with the checkout's sample pictures). The list lives here, not in the app's repository.
//
//   node tools/figma-capture/capture.mjs --screens=tools/figma-capture/screens-studio-pro.mjs
//
// Each screen opens the app in a fresh headless page, in the dark and then the light theme, signs in
// with the capture's own account and clicks its way to the screen. The first run makes that account
// (the workspace is new and has none). What the screens show is made up: the sample pictures, a
// collection and two labels the first run makes, and this computer's drive letters.
import os from 'node:os';
import path from 'node:path';

/* global document, window, innerWidth, innerHeight -- prepare() and pictures() run in the page */

/** The folder studio-pro-serve.mjs was given (its --workspace), when not its default. */
const WORKSPACE = process.env.PASTEL_STUDIO_FIGMA_WORKSPACE || path.join(os.tmpdir(), 'pastel-studio-figma');
/** With forward slashes: typed with backslashes, the app shows the whole path as the folder's name. */
const PICTURES = path.join(WORKSPACE, 'Pictures').replace(/\\/g, '/');
/** The capture's own account, of a workspace that holds sample pictures only. Not anyone's password. */
const ACCOUNT = { username: 'studio', password: 'figma-capture-sample' };

const pause = (page, ms = 900) => page.waitForTimeout(ms);
const then = (...steps) => async (page) => { for (const step of steps) await step(page); };
const nav = (label) => async (page) => {
  await page.getByRole('navigation', { name: 'Main' }).getByRole('button', { name: label, exact: true }).first().click();
  await pause(page);
};
const account = (item) => async (page) => {
  await page.getByRole('navigation', { name: 'Main' }).getByRole('button', { name: ACCOUNT.username, exact: true }).click();
  await page.getByRole('menuitem', { name: item, exact: true }).click();
  await pause(page);
};
const tiles = (page) => page.getByRole('listbox', { name: 'Folders and media' }).getByRole('option');
const command = (page, name) => page.getByRole('toolbar', { name: 'Commands' }).getByRole('button', { name, exact: true });
/** The folder with the sample pictures and two folders inside. */
const pictures = async (page) => {
  await nav('Files')(page); // only Files has the address field
  await page.getByRole('button', { name: 'Edit path' }).click();
  await page.keyboard.press('Control+a');
  await page.keyboard.type(PICTURES);
  await page.keyboard.press('Enter');
  await tiles(page).filter({ hasText: 'mountain_sunset' }).waitFor();
  await page.getByRole('banner').getByRole('heading').click(); // out of the address field, which shows the folders again
  await pause(page);
};
const picture = (name) => (page) => tiles(page).filter({ hasText: name });
/** Selected without opening it (a plain click opens the viewer). */
const select = (name) => async (page) => {
  await picture(name)(page).click({ modifiers: ['Control'] });
  await pause(page, 500);
};
const open = (name) => async (page) => {
  await picture(name)(page).click();
  await page.getByRole('dialog', { name }).waitFor();
  await pause(page, 1200);
};
/** An entry of the menu a right click on that picture opens. */
const menu = (name, item) => async (page) => {
  await picture(name)(page).first().click({ button: 'right' });
  await page.getByRole('menuitem', { name: item }).first().click();
  await pause(page);
};
/** Ticks one name in the dialog "Labels for…" or "Collections for…" and closes it. */
const tick = (name) => async (page) => {
  const dialog = page.getByRole('dialog');
  const box = (checked) => dialog.getByRole('checkbox', { name: new RegExp(`^${name}\\b`), checked });
  await box().waitFor();
  if (!await box(true).count()) await box().click();
  await box(true).waitFor(); // the tick comes once the workspace has answered
  await dialog.getByRole('button', { name: 'Done', exact: true }).click();
  await pause(page, 500);
};
const create = (button, name) => async (page) => {
  await page.getByRole('main').getByRole('button', { name: button, exact: true }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('textbox', { name: 'Name' }).fill(name);
  await dialog.getByRole('button', { name: 'Create', exact: true }).click();
  await pause(page);
};
const COLLECTION = 'Moodboard';
const LABELS = ['Warm', 'Cool'];
/** The pictures the first run puts in Favorites, the collection and a label each. */
const CHOSEN = [['mountain_sunset', 'Warm'], ['editorial_portrait', 'Warm'], ['ultrawide_panorama', 'Cool'], ['neon_cyber', 'Cool']];
/**
 * On a new workspace: a collection, two labels, and four pictures in them and in Favorites, so those pages have
 * something to show. Each part is skipped when it is already there, so a later run changes nothing.
 */
const seed = async (page) => {
  const main = page.getByRole('main');
  await nav('Collections')(page);
  if (!await main.getByRole('option', { name: new RegExp(`^${COLLECTION}\\b`) }).count()) await create('Create a collection', COLLECTION)(page);
  await nav('Labels')(page);
  for (const label of LABELS) if (!await main.getByRole('option', { name: new RegExp(`^${label}\\b`) }).count()) await create('New label', label)(page);
  await nav('Favorites')(page);
  if (!await main.getByText('Nothing in favorites yet').count()) return;
  await pictures(page);
  for (const [name, label] of CHOSEN) {
    await then(menu(name, /^Edit labels/), tick(label), menu(name, /^Add to collection/), tick(COLLECTION), menu(name, /^Add to favorites/))(page);
  }
};
/** One of a page's own tiles (a collection, a label). */
const entry = (name) => async (page) => {
  await page.getByRole('main').getByRole('option', { name: new RegExp(`^${name}\\b`) }).click();
  await pause(page, 1200);
};

/** Takes the pointer off what it last pressed, then waits for the pictures on the screen. */
const settle = async (page) => {
  await page.mouse.move(1, 1);
  await page.waitForFunction(() => [...document.querySelectorAll('img')].every((img) => {
    const r = img.getBoundingClientRect();
    const shown = r.width > 0 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth;
    return !shown || img.complete;
  }), null, { timeout: 12_000 }).catch(() => {});
};

const SCREENS = [
  // The first screen also fills a new workspace (seed), before going where it shows
  { name: 'Files · This computer', steps: then(seed, nav('Files')) },
  { name: 'Files · a folder', steps: pictures },
  { name: 'Files · menu open', steps: then(pictures, nav('Expand menu')) },
  { name: 'Files · one selected, details', steps: then(pictures, select('mountain_sunset'), async (page) => { await command(page, 'Details pane').click(); await pause(page); }) },
  { name: 'Files · Move to…', steps: then(pictures, select('mountain_sunset'), menu('mountain_sunset', /^Move to…/)) },
  { name: 'Viewer', steps: then(pictures, open('mountain_sunset_4k.jpg')) },
  { name: 'Feed', steps: nav('Feed') },
  { name: 'Favorites', steps: nav('Favorites') },
  { name: 'Collections', steps: nav('Collections') },
  { name: 'Collections · a collection', steps: then(nav('Collections'), entry(COLLECTION)) },
  { name: 'Collections · create', steps: then(nav('Collections'), async (page) => { await page.getByRole('main').getByRole('button', { name: 'Create a collection', exact: true }).click(); await pause(page); }) },
  { name: 'Labels', steps: nav('Labels') },
  { name: 'Labels · a label', steps: then(nav('Labels'), entry(LABELS[0])) },
  { name: 'Trash', steps: nav('Trash') },
  { name: 'Profile', steps: account('Profile') },
  { name: 'Appearance', steps: account('Appearance') },
  { name: 'Player', steps: account('Player') },
  { name: 'Troubleshooting', steps: account('Troubleshooting') },
  { name: 'Help', steps: async (page) => { await page.getByRole('button', { name: 'Help', exact: true }).click(); await pause(page); } },
  // Last, so the account exists by now: the page as it is before anyone signs in
  { name: 'Sign in', page: 'sign-in' },
];

export default {
  app: 'Pastel Studio Pro',
  url: 'http://localhost:5193/',
  size: { width: 1440, height: 920 },
  /** Runs in the page before the app: the theme it paints in, in its own accent. */
  prepare: ({ theme, page }) => {
    localStorage.setItem('pastelstudio_theme_cache', theme);
    localStorage.setItem('pastelstudio_accent_cache', 'sky');
    window.__figmaSignedOut = page === 'sign-in';
  },
  /** Signs in; on a new workspace it makes the account first and passes the recovery code's page. */
  ready: async (page) => {
    await page.getByRole('heading', { level: 1 }).waitFor({ timeout: 60_000 });
    if (await page.evaluate(() => window.__figmaSignedOut)) { await pause(page); return; }
    const setup = await page.getByRole('button', { name: 'Create account', exact: true }).count();
    await page.getByRole('textbox', { name: 'Username' }).fill(ACCOUNT.username);
    await page.getByRole('textbox', { name: 'Password', exact: true }).fill(ACCOUNT.password);
    if (setup) await page.getByRole('textbox', { name: 'Confirm password' }).fill(ACCOUNT.password);
    await page.getByRole('button', { name: setup ? 'Create account' : 'Sign in', exact: true }).click();
    const shell = page.locator('.ps-app-shell');
    const code = page.getByRole('heading', { name: 'Save your recovery code' });
    await shell.or(code).first().waitFor({ timeout: 60_000 });
    if (await code.count()) {
      await page.getByRole('checkbox').check();
      await page.getByRole('button', { name: 'Continue', exact: true }).click();
      await shell.waitFor({ timeout: 60_000 });
    }
    await pause(page, 1500);
  },
  screens: SCREENS.map((screen) => ({ ...screen, steps: then(...(screen.steps ? [screen.steps] : []), settle) })),
};
