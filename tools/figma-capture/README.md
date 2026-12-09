# Figma from the code

A Figma development plugin that builds the design system — and the apps' screens — **from what the browser actually
draws**, so the Figma file can never drift from the code. It replaces drawing each component by hand in a plugin
(`tools/figma-library`, `tools/figma-file`): those drawings fell behind the components every time one changed.

## What it builds

In the open Figma file (a new, empty one is best):

- **Variables.** One `Pastel Studio` colour collection with a mode per app and theme — *Studio Pro · Dark*,
  *Studio Pro · Light*, *Media Pro · Dark*, *Media Pro · Light* — holding every colour token (`surface/1`, `text/2`,
  `accent/hover`, …), each with its CSS name as its code syntax (`var(--ps-surface-1)`). A `Pastel Studio sizes`
  collection holds the spacing and radius tokens.
- **Colours** page: every colour variable as a swatch.
- **Components** page: a section per component of the design system, with a component set whose variants are the
  component's examples from the documentation (`Example=Disabled`, `Example=With icon`, …). Colours that are tokens are
  bound to their variables, so switching a frame's mode switches app and theme; radii and gaps that are tokens are
  bound too. A flex box becomes auto layout when Figma then puts everything where the browser did; otherwise it is
  kept as drawn.
- **A page per app** whose screens were captured (e.g. *Pastel Media Pro*), each screen a 1440 × 920 frame in that
  app's dark mode.

Nothing already in the file is changed or removed: a page that exists gets a dated twin ("Components (2026-12-08)").

## Make it (on this computer, no network)

```
node tools/figma-capture/capture.mjs
```

It starts the documentation site, opens it in a headless Chromium (no window), reads every example of every component
in the dark and the light theme in Pastel Studio Pro's accent, reads every token, and writes `code.js` (git-ignored:
it is made again on every run). About 10–15 minutes for the whole library.

- `--only=Button,Modal` — a few components, to try a change.
- `--screens=<file.mjs>` — an app's screens too, from a running copy of the app (Media Pro's file is
  `pastel-media-pro/tools/figma-capture/screens.mjs`; it needs the app running through its bridge).
- `--shots=<folder>` — also a PNG of each example and screen as the browser drew it, for `check.mjs --preview`.
- `--browser=<chrome.exe>` — another Chromium. By default the newest one Playwright installed in
  `%LOCALAPPDATA%\ms-playwright` is used.

## Run it in Figma

1. Figma desktop app → open a new design file.
2. Menu → **Plugins → Development → Import plugin from manifest…** → this folder's `manifest.json` (once).
3. Menu → **Plugins → Development → Pastel Studio: build from the code → Build everything**.

It takes a few minutes; Figma may look busy meanwhile. The message at the end says how many components and screens
were made; notes (a font Figma didn't have, an SVG it couldn't read) are in the plugin console
(**Plugins → Development → Show/Hide console**).

The text is set in **Geist** (and Geist Mono), as in the apps. If Figma doesn't have it, the plugin uses Inter and says so
in its notes; install Geist on the computer (or enable it in Figma) to get the real look.

## Check it without Figma

```
node tools/figma-capture/check.mjs --preview=<folder>
```

runs the plugin in a stand-in for Figma (`stub.mjs`) and fails on anything it stops on. With `--preview` it draws every
example and screen there as SVG beside the browser's PNG (made with `capture.mjs --shots=<folder>/shots`), in an
`index.html` to look through. The stand-in lays out auto layout roughly and draws text through HTML: what passes there
can still look a little different in Figma.

## How it works

- `walk.js` runs in the page: for each element it reads the box as drawn, its fills (colour, gradients, pictures),
  borders, corners, shadows and blur, and for text the words and each run's font and colour. An `<svg>` is kept as SVG
  with its colours written in; a picture by its address, whose bytes `capture.mjs` then fetches. On an app's
  screen only what lies on the screen is kept. A flex box also says how it
  lays out its children.
- `capture.mjs` drives the documentation and the apps, captures each example twice (dark, light) and lays the light
  colours beside the dark ones, so the plugin can tell a token's colour from a lookalike: a colour is bound to the token
  whose dark *and* light values it has.
- `plugin.js` is the Figma side; `code.js` = the captured data + `plugin.js`.
