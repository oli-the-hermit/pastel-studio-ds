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
- `--screens=<file.mjs>` — an app's screens too, from a running copy of the app; give it once per app.
  Media Pro's file is `pastel-media-pro/tools/figma-capture/screens.mjs`; it needs the app running through its
  bridge. Studio Pro's is `screens-studio-pro.mjs` here (see below).
- `--shots=<folder>` — also a PNG of each example and screen as the browser drew it, for `check.mjs --preview`.
- `--reuse` — the library from the `code.js` made last time; only the screens are read again.
  With `--missing` too, the screens that `code.js` has are kept and only the ones it lacks are read: the way
  to finish a run that ended with "NOT READ".
- `--since=<an older code.js>` — also what changed after that one, for **Update what changed** (below). Keep the
  `code.js` a Figma file was made from: it is what the next update is compared with.
- `--out=<file>` — written there, and read from there by `--reuse`, in place of `code.js` here. A long run can stop
  half-way (Node itself has quit on this computer, without a message): read an app's screens a few at a time, each run
  with `--reuse --missing`, and what was read is kept.
- `--browser=<chrome.exe>` — another Chromium. By default the newest one Playwright installed in
  `%LOCALAPPDATA%\ms-playwright` is used.

### Pastel Studio Pro's screens

Studio Pro's checkout is never written to: `studio-pro-serve.mjs` runs its backend (port 8010) and its front end
(port 5193) with the database, the thumbnails, the logs and Vite's cache in a scratch workspace, and copies the
app's own sample pictures there for the screens to show.

```
node tools/figma-capture/studio-pro-serve.mjs --workspace=<folder>
PASTEL_STUDIO_FIGMA_WORKSPACE=<folder> node tools/figma-capture/capture.mjs --screens=tools/figma-capture/screens-studio-pro.mjs
```

An app's dev server can stop while its screens are read (seen on 2026-12-11 with both apps, without a message
from the server; why is not known). The capture then waits up to ten minutes for the address to answer again
and reads that screen once more, so the server only has to be started again. A screen that still could not be
read is listed at the end ("NOT READ") and the run ends with exit code 2: such a `code.js` is not complete.

The first capture on a new workspace creates the app's main account there (a sample name and password that exist
only in that workspace) and a collection, two labels and a few favourites, so no page is empty. Stop the serve
script with Ctrl+C when the capture is done.

## Run it in Figma

1. Figma desktop app → open a new design file.
2. Menu → **Plugins → Development → Import plugin from manifest…** → this folder's `manifest.json` (once).
3. Menu → **Plugins → Development → Pastel Studio: build from the code → Build everything**.

To bring a file that an earlier run made up to date, choose **Update what changed** instead (the capture must have
been made with `--since`). It saves a version of the file, then draws again only the examples and screens the code
changed, inside the layers that are there, so instances, comments and prototype links keep pointing at them. New
components, examples and screens are added; examples the code dropped are removed from their set; screens and
components the code dropped are left for the person to delete. A variable is only written when the code changed that
token. Sections and screens are put in order again when nothing else is on their page; otherwise only what is new, or
lies over something, moves below the rest. The page **Changes** lists all of it. What a person drew inside a layer
that is drawn again is lost there (the saved version has it): keep one's own work in frames of one's own.

It takes a few minutes; Figma may look busy meanwhile. The message at the end says how many components and screens
were made, and how many layers Figma put somewhere else, or made another size, than the browser had them: the plugin
measures every layer it made against what was captured. The notes (which layers, a font Figma didn't have, an SVG it
couldn't read) are on a page **Build notes** in the file and in the plugin console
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

The stand-in does what Figma was seen to do, where that was found the hard way: a frame shrinks to what it holds the
moment it becomes auto layout; a text that fills a row gets a set width (a pixel when the row has no room); text of a
set width breaks into lines and is not cut by its box; a fixed text size switches the cutting with "…" off; a frame
that clips what it holds is not masked when it lies straight on the mask. A change to `plugin.js` that leans on
anything else of Figma's is worth trying in Figma itself on a few examples before a whole file is built.

## How it works

- `walk.js` runs in the page: for each element it reads the box as drawn, its fills (colour, gradients, pictures),
  borders, corners, shadows and blur, and for text the words and each run's font and colour. An `<svg>` is kept as SVG
  with its colours written in; a picture by its address, whose bytes `capture.mjs` then fetches (an SVG or WebP
  picture is drawn by the page and kept as PNG, which Figma can read). On an app's screen only what lies on the
  screen is kept, and a box that is fixed to the window (a dialog, a menu) is laid on top of the screen, where the
  browser draws it. A flex box also says how it lays out its children. A `mask-image` of linear gradients (a
  picture that fades out under text) becomes a Figma mask; a picture that fills its box is cropped where its
  `object-position` holds it. An icon turned by CSS (an open row's chevron, a progress ring that starts at the
  top) is turned inside its SVG. A `::before` or `::after` that is a few characters in the line of a text (the
  "·" between an album's facts) is a text of its own.
- `capture.mjs` drives the documentation and the apps, captures each example twice (dark, light) and lays the light
  colours beside the dark ones, so the plugin can tell a token's colour from a lookalike: a colour is bound to the token
  whose dark *and* light values it has.
- `plugin.js` is the Figma side; `code.js` = the captured data + `plugin.js`.
- What the browser draws for no eye is left out: an element kept only for screen readers (clipped away, or a pixel
  wide and clipping its words), and what a box shut to a line holds. A token is a colour only when the browser reads
  its value as one.
