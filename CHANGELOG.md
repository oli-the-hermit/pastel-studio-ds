# Changelog

All notable changes to the Pastel Studio Design System. Versions follow
[semantic versioning](https://semver.org): renaming or removing a token or a component prop
is a breaking change.

## 0.1.0 (unreleased)

- Monorepo with `@pastel-studio/tokens` and `@pastel-studio/react`.
- Tokens ported from Focus Space 1.2.0 in three tiers: a reference palette named by tone,
  dark and light semantic themes, and scales. Every token is `--ps-*`. Colors, spacing, radius,
  sizes and durations keep their values. See [MIGRATING.md](packages/tokens/MIGRATING.md).
- Type scale reduced from 13 sizes to 8 (`xs` 11.25px to `4xl` 39px).
- Two distinct curves: `--ps-ease-standard` and `--ps-ease-emphasized`, now the real
  Material 3 emphasized curve (`linear()`). `--ps-transition` uses standard instead of `ease`.
- Nested themes: `data-theme="dark"` or `"light"` on any element switches that subtree.
- Foundation styles (reset, document defaults, focus ring, scrollbars, reduced motion,
  utilities) inside the `ps` cascade layer.
- Guardrails: Stylelint (tokens only, no reference colors outside themes) and
  `npm run check:tokens` (theme parity, palette usage, tone names).
- Contrast rules as data (`contrast.json`): every intended color pairing with its WCAG 2.2 AA
  minimum, checked in both themes. All 18 pass.
- WCAG AA fixes for four colors inherited from Focus Space, each kept on its hue and moved only
  in lightness: `--ps-text-3` (dark `#8F938B`, light `#65685E`), light `--ps-success`
  (`#26762B`), and dark `--ps-on-live` (now dark ink, `--ps-coral-10`). See MIGRATING.md.
- The component contract: one folder per component (`Name.tsx`, `name.css`, `meta.ts`,
  `index.ts`), a `ComponentMeta` type for the documentation, and a shared list of translatable
  words with `LabelsProvider`, `useLabels` and a per-component `labels` prop. Checked by
  `npm run check:components` and a Stylelint rule for class names (`ps-name`,
  `ps-name--variant`, `is-*`).
- Component pages build themselves: the documentation reads each component's props from its
  TypeScript types, the tokens it uses from its stylesheet and the rest from its `meta.ts`, and
  lists it under Components with no page to register.
- One page template for every component: overview, an interactive demo, every state, variants
  and sizes, props, tokens used, keyboard and accessibility, do and don't, and related
  components. Examples live in `apps/docs/src/demos`, one file per component.
- Tests: unit tests with Vitest, Testing Library and jsdom (`npm test`, part of
  `npm run check`), including one that fails when a component's state or variant has no
  example in the docs. Screenshots of every docs page in both themes, compared pixel by pixel
  with a reviewed baseline (`npm run visual:capture`, `npm run visual:diff`).
- The first components, ported from Focus Space: `Button` (four variants, four sizes, leading
  and trailing icons, block, collapsible on phones), `IconButton` (three sizes, a danger tone,
  `active`, and `pressed` for toggles, which sets `aria-pressed`) and `TextButton`. All three
  take a `surface` prop, so their fill and hover stay one step above what they sit on.
- Two button heights Focus Space had and the tokens lacked: `--ps-button-height-lg` (44px)
  and `--ps-button-height-xs` (28px).
- A "Using components" guide: what every component accepts, states, surfaces, words and
  translation, and theming through tokens. The overview lists the components.
- Overlays, ported from Focus Space: `Popover` (anchored to an element or a point, flips above,
  works in another window's document), `Menu` (with `MenuList`, `tidyMenuItems` and the arrow
  keys), `ContextMenuProvider` with `useContextMenu` and `useContextMenuState`, and `Modal`.
  Also `useBlockingOverlay` / `isBlockingOverlayOpen`, so an app can pause its shortcuts, and
  `cssDurationMs`.
- New in the port: a popover takes the theme of the place it opened from; a modal keeps Tab
  inside it, takes focus when it has no field, returns focus to what opened it, and names
  itself with a unique id.
- The shared words get their first entries: `close`, `copy`, `actions`, `moreActions`. Each
  component page lists the words it uses.
- Tokens: `--ps-modal-max-width` (520px) and `--ps-modal-max-width-wide` (620px).
- Surfaces and feedback, ported from Focus Space: `Card` with `CardHeader` and `PanelHeader`,
  `Chip` (default and accent), `IconSwap`, `ProgressBar` and `Toast` with `ToastRegion`.
- New in the port: `ProgressBar` takes a `status` (`starting`, `processing`, `completed`,
  `failed`) in place of Focus Space's `complete`; while starting, the bar has no value and
  shows Material's indeterminate motion (two sweeping bars). With reduced motion one bar fills
  from start to finish and pauses, in a calm loop: `data-ps-keep-motion` exempts such a loop
  from the reduced-motion rule. `useToasts()` keeps the list of toasts and their timing.
  The toast region spans the window, so a toast never runs off a narrow screen, and
  `--ps-toast-region-top` moves it below an app bar.
- Inputs and the player button, ported from Focus Space: `Switch` (a settings row),
  `SegmentedControl` (a radio group with the arrow keys), `Field` with `TextInput`, `TextArea`,
  `FormHint` and `FormError`, `Select` (search, recent options first, create a new one) and
  `PlayerControl`. New in the port: `Field` takes `hint` and `error` and links them to its
  control (`aria-describedby`, `aria-invalid`, a red ring); `Select`'s trigger is a combobox
  that tells screen readers which option the arrow keys are on (`aria-activedescendant`);
  `PlayerControl`'s phase color is four tokens on its class (`--ps-player-control-phase`…).
- Tokens: `--ps-switch-width`, `--ps-switch-height`, `--ps-switch-knob` and the five
  `--ps-player-control-size*` sizes, all Focus Space values. Seven shared words for Select.
- `Slider`, adopted from the media package and kept hand-built: pointer drag, keyboard steps
  (arrows, Page Up/Down, Home/End), a buffered range, chapter gaps, a hover preview, `sm`, and
  a knob that is always shown, shown on hover or hidden. `readOnly` turns it into a progress
  track, the look of Focus Space's timer scrubber. Its colors are tokens on its class; a
  disabled slider uses the tertiary color instead of transparency. Size tokens
  `--ps-slider-height(-sm)`, `--ps-slider-hit`, `--ps-slider-knob(-sm)`, `--ps-slider-mark`.
- `SortableList`, `useSortable` and `moveById`: drag rows into a new order by their grip
  (Focus Space's task rows and reorder hook), plus Alt + ↑ / ↓ from any control in a row (from
  the media package), with focus kept and the move announced. Rows glide to their new place and
  new rows slide in. New: the `--ps-grip` theme role and the `--ps-row-bg` alias (Focus Space
  values), three shared words, and a `.ps-visually-hidden` utility.
- Music parts, adopted from the media package: `CoverArt` (placeholder, loading pulse,
  progress ring, corner badge, four sizes or fluid, round), `TrackInfo`, `MediaTime` (pair,
  elapsed, remaining, total; a toggle that can own its mode) and `Spinner` (it keeps turning
  with reduced motion). `Equalizer` takes Focus Space's bars and timing and replaces
  `IconEqualizer`, which had no styles in the library. The media controller: the
  `MediaController` and `MediaState` types and `useMediaElement`, plus `formatTime`.
- Tokens: `--ps-cover-size-xs/sm/md/lg`, `--ps-dur-equalizer` (Focus Space's 900ms) and
  `--ps-dur-spin`. Icons: `IconMusic`, `IconExplicit`. Three shared words.
- Transport, adopted from the media package on PlayerControl: `TransportControls` (the
  buttons follow the handlers given; shuffle, repeat off/all/one with `nextRepeat`, skips,
  stop; `md` and `sm`, cluster or spread), `LikeButton` and `VolumeControl` (expand, inline
  or button; with `VolumeIcon`). Their words join the shared list; ten transport icons; the
  `--ps-volume-slider-width` token.
- `QueuePanel`, `QueueItem` and `QueueMetaItem` from Focus Space (its session and list queues), on the
  shared reorder hook, so rows also move with Alt + arrows; `EmptyState` from Focus Space. The
  row motion (glide and slide-in) is shared in `lib/listMotion`.
- Card takes `as` (`section`, `aside`, `article`) and `padding` (`sm`, `none`); the PanelHeader
  title is now an `h2` with the same look, with `titleId`. Chosen by the user.
- `PlayQueue` (the music queue: now playing, up next with reorder and remove, history, the
  queue menu, autoplay) and `TrackList` (number that turns into play, cover, album and date
  columns that fold away as it narrows, heart, length, menu, reorder), adopted from the media
  package on the library's pieces. `Track` and `Album` types, `formatDuration` in the reader's
  language, `IconPlaylistAdd`, 23 words, and tokens for the track row, the time column and the
  queue width.
- `MusicPlayer` (a column or a row, chosen by its own width; a side-panel size) and `NowPlayingBar`
  (folds its tools, then its seek into a thin progress line, then down to play), adopted from the
  media package on the library's pieces, with sm controls throughout. TransportControls marks its
  play button. Three icons, nine words, `--ps-progress-hairline`.
- `AlbumHeader`, `AlbumDetails` and `AlbumPage` (an album or playlist page on one card), adopted from
  the media package. The kind and the song count come from shared words, so they translate.
  `IconShare`, `IconDownload`, 17 words.
- Media roles, the same in both themes: `--ps-media-backdrop`, the see-through `--ps-media-overlay` dock and
  its hover, track, buffer and text colors, all from the reference palette (new tone `--ps-graphite-1`).
  The dock is the second documented exception to the flat rule, after the scrim (the user's choice).
  `surface="overlay"` on PlayerControl, IconButton, Slider and MediaTime, and `tone="overlay"` on Chip.
- Menu: in-place submenus with a Back row (→ opens, ← goes back), check rows (`checked`, `radio`),
  `keepOpen`, and `surface="overlay"` for a dark panel over video, as the user chose.
- `VideoSurface` and `MediaControls` (basic, movie and audio; filled or overlay; folding as the
  bar narrows) adopted from the media package, with `buildMediaSettings` and `speedChoices` for the
  gear menu in the reader's language. TransportControls and VolumeControl take `surface="overlay"`.
  Ten video icons, 21 words.
- `VideoPlayer` (filled or overlay controls, full screen, controls that hide while you watch, keyboard
  shortcuts) and `PipPlayer` (a picture-in-picture window that shows as much as its size allows),
  adopted from the media package. The window drag regions come from `dragHandleProps`, so the
  library knows nothing about Tauri (the user's choice). `useIdle` waits while a menu is open.
- A new Files group, adopted from the media package: `Toolbar` (with `ToolbarGroup`,
  `ToolbarDivider`, `ToolbarSpacer`; ← and → move between its buttons), `SearchField`,
  `AddressBar` (breadcrumbs, subfolder menus, an earlier-folders menu, an editable path that
  gives focus back when it closes), `TreeView` (roving focus, lazy children) and `StatusBar`.
  Five words. Tokens `--ps-row-height` (40px, the menu and option rows' existing height, now
  shared) and `--ps-tree-indent` (16px). 31 file icons: folders, file types, drives, cut, paste,
  rename, sort and view modes.
- `FileIcon`, `FileView` (details, list, tiles and icons; a desktop's selection and keyboard;
  sorting, renaming in place, search results) and `DetailsPane`, adopted from the media package,
  with `useFileBrowser` (folder, history, selection, sort, view, search, hidden files) and the
  `FsEntry` helpers (`categoryOf`, `typeLabel`, `findPath`…). Type names such as "PNG image"
  are words with an `{ext}` placeholder, so they translate. `formatBytes` and `formatDateTime`
  follow the reader's locale. 35 words, two arrow icons, six size tokens. Unavailable and hidden
  files fade to `--ps-text-3` instead of the media package's opacity.
- `FileExplorer`, adopted from the media package: navigation, address and search over a folder
  tree, the folder's content and a details pane, as three tonal cards that step aside as the
  window narrows. It changes no files itself: each command shows only when the app gives its
  operation. Its `labels` reach its parts too. `buttonClass()` lets a Menu trigger look like a
  labelled Button. Four icons (back, forward, refresh, home), `--ps-tree-width`, 37 words.
- `FileDialog`, adopted from the media package: the app's own open, save and folder dialog,
  with recent and bookmarked places, a type filter, New folder and hidden items. It reads the
  tree it is given and never touches a disk. `Modal` takes a `className`; `Switch` takes
  `layout="inline"` (the user's choice), a smaller switch beside its label. Six size tokens,
  15 words.
- `NavRail`, ported from Focus Space's navigation drawer (the source, compared with the media
  package's): the mark doubles as the expand toggle, the app's name shows as an overline when
  expanded, badges have their own words, and the current item's pill is a view-transition layer.
  `useDrawer` remembers the choice on the device and keeps the rail under 1024px. Items carry
  `data-key` (Focus Space used `data-tab`). New roles `--ps-drawer-bg` and `--ps-drawer-hover`,
  a step below the page and tinted with the accent's hue (four lime tones), with their contrast
  pairs. `IconSidebar`, two words.
- `ProgressBar` takes `tone="warning"` or `"danger"`; drive meters turn amber past 75% full and
  red past 90% (the user's choice).
- `--ps-measure` (72ch), the longest comfortable line of running text; an album's description
  keeps to it.
- A disabled `IconButton` dims its glyph to `--ps-text-3`, like a disabled `Button` (the media
  package's extra 50% opacity is left out: nothing rests translucent).
- Component pages show a `labels` prop briefly and point to the Words section.
- A modal's long content scrolls inside the dialog's padding, cut before the edge, with the
  scrollbar half a padding from the text and from the edge.
- A menu grows with its content up to `--ps-menu-max-width` (280px, Material 3's limit). Its
  header lines up with the items' text and ends with an ellipsis past that width.
- The drag grip reads as a handle in both themes: `--ps-grip` steps up to `--ps-surface-4` in
  dark instead of sinking below the row, and down to the new `--ps-stone-80` in light, the same
  distance from the row either way. `IconGrip` stands about twice as tall (six rows of dots).
- A disabled `primary` button keeps the neutral fill of the surface it sits on instead of being
  pinned to `--ps-surface-2`, where it matched a raised panel and read as bare text.
- The navigation drawer sits on `--ps-surface-1`, the same surface as the page's cards, in both
  themes. The accent tint is gone, and with it the four lime tones that existed only for it.
- `NavRail` has its own expand and collapse button in the head instead of making the app's mark
  the toggle, and `brand` is now optional, for apps that carry their mark in an app bar. As a rail
  the head stacks, so both controls fit its width.
- `AppShell` and `AppShellPage` replace `AppLayout` (removed with its demo and docs page; nothing else used it). It is Focus Space's
  window: the drawer floats at the left with the page margin around it, and beside it a column holds the top bar over the page, which
  scrolls on its own. Slots: `nav`, `topBar`, the page, `overlays`, `bottomBar`, and `aside` with `asideOpen` (a column beside the page;
  under 1024px wide it floats over the end of the page). `surface="transparent"` leaves the page see-through for a picture drawn behind
  the window, while the top bar and the drawer's gutter keep the background. The margin and gutter are 16px, 20 from 1024 and 24 from
  1920, set on the shell with container queries (it measures itself, not the screen), so everything inside reads `--ps-grid-margin`
  and `--ps-grid-gutter`. `AppShellPage` keeps every page mounted and shows the active one, sliding it in; `fill` makes a page a column
  as tall as the shell. Step 0.6a of the shared shell for Pastel Media Pro.
- `TopBar`: the bar above the page, from Focus Space. Slots: `title` (the page's `h1`), `status` beside it, `tools` at the end,
  `windowControls` after them (which tightens the right padding to sit near the corner), and `dragRegionProps`, spread on the bar, the
  title and the free space so a frameless window can be moved from the empty part (`{ 'data-tauri-drag-region': true }`; the library
  knows no shell). Its side padding is `--ps-grid-margin` when inside an `AppShell`, 16px alone. New token `--ps-topbar-height` (68px).
- `WindowControls` and `WindowButton`: minimize, maximize or restore, and close for a frameless window, as Focus Space draws them
  (40 x 36, the close button red on hover; `size="sm"` at 26 x 26 and `pressed` for a mini window's pin). They draw and report; the app
  makes the window calls. New tokens `--ps-window-button-width`, `-height` and `-size-sm`; three words, `minimize`, `maximize`,
  `restore`. Step 0.6b of the shared shell for Pastel Media Pro.
- The theme module (`packages/react/src/theme`), from Focus Space: `resolveTheme` (`system` follows the OS), `accentTokens`, `applyTheme`
  (sets `data-theme`, `color-scheme` and the accent's eight `--ps-*` tokens inline on any document, so a second window gets the same
  call), `createThemeStore({ prefix, defaultAccent })` (the last mode and accent, so every window paints right on its first frame, and
  the recent accents; keys such as `focusspace_theme_cache`, never throws when storage is blocked) and `useThemeSync`. **The default
  accent is the app's**: the store takes it and the library never picks one, so a new library default cannot repaint an app.
- 32 accent presets in three groups (vibrant, calm, muted) and `npm run accents`, which fits each into sRGB, derives its eight roles for
  both themes and fails when a pairing misses WCAG 2.2 AA (text 4.5:1, focus ring 3:1). It writes `palette.json`; `npm run check:accents`
  (part of `check`) fails when that file is stale. The generator can add a partner family of roles that must never look like the accent
  (Focus Space's break colors) when an app asks; the library's own palette has none. Color math and the generator live in `scripts/accents`.
- Documentation: a Themes and accents page with a live chooser and every preset's roles in both themes. Step 0.6c of the shared shell
  for Pastel Media Pro.
- `ColorSwatchGrid`, from Focus Space: round color swatches as a radio group laid out in rows (one tab stop, arrow keys move and
  select, Home and End). Each option brings its fill and its ink, so it shows any palette; the selected swatch gets a check and a ring in
  its own color. New token `--ps-swatch-size` (36px).
- `AppearancePanel`, from Focus Space's Appearance view: the theme (light, dark, system) and the accent from the recent colors and the 32
  presets in their three groups. It reports (`onThemeChange`, `onAccentChange`) and asks to remember the accents used (`onRemember`) when it
  goes away; `recent` is read once so the grid never moves under the pointer. Spaced like a dialog's body, so it sits in a Modal unchanged.
  Words: the headings and the 32 color names join the shared list (`colorSolarLime`…); the hint is generic ("Colors buttons, highlights and
  the focus ring."), Focus Space passes its own. Step 0.6d of the shared shell for Pastel Media Pro.
- `AccountMenu`, from Focus Space's user badge and account dialog: the signed-in profile at the bottom of the drawer. Its avatar (a
  picture or the initials, with an optional marker dot) opens a menu with the name and handle, the app's views and the exit; a view opens
  in a wide Modal titled by it, and stays while the dialog closes. The exit ("Sign out", "Switch profile") is disabled while its promise
  runs. `compact` shows the avatar alone, for the rail; the view can be controlled with `view` and `onViewChange`. It uses the library's
  own menu look (Focus Space tinted it with the drawer's accent, which the library dropped). New tokens `--ps-avatar-size` (40px) and
  `--ps-avatar-marker-size` (12px).
- `NavRail`'s `footer` can be a function of `{ expanded }`, so an account badge can follow the drawer. Step 0.6e of the shared shell
  for Pastel Media Pro.
- `Tabs`, the folder look designed for Focus Space's Settings: the active tab and its panel share a color (`--ps-surface-2`, on a
  dialog's `--ps-surface-1`) and read as one piece, the tab's bottom corners curving outward into the panel (a transparent square with
  one rounded corner and a solid shadow in the panel's color: a shape, not a decorative shadow). With the first tab active the panel's
  top-left corner is square. Inactive tabs are text, with a fill halfway between the dialog and the panel on hover. Tabs are 40px tall
  with the large radius (14px) at the top; the panel has the 2xl radius. A tab list with automatic activation: one tab stop, the arrows
  move and open (wrapping), Home and End; an optional icon per tab. Step 0.6f of the shared shell for Pastel Media Pro.
- `Checkbox`, from Focus Space, in the corrected look (L9): recessed into its row, a filled square a step darker than its surface
  (`--ps-checkbox-fill`, the page background by default) with a thin ring in `--ps-text-3`, which keeps its edge at 4.8:1 or more on
  every surface (the fill alone was about 1.1:1, under WCAG's 3:1); checked, the accent with a check painted in `--ps-on-accent`.
  New token `--ps-checkbox-mark-size` (14px).
- `StatusChip`, from Focus Space: a live status in the top bar (dot, label, value, action). Tones `idle`, `live` (the dot pulses in the
  accent) and `paused` (amber); the colors are custom properties on the chip (`--ps-status-dot`, `--ps-status-value`, `--ps-status-pulse`),
  so an app adds its own tone, as Focus Space will for its break. Tokens `--ps-status-chip-height` (36px), `--ps-status-dot-size` (8px).
- `ActionRow`, `ConfirmModal`, `FormActions` and the form layouts `ModalForm`, `FormRow` and `Subform`, from Focus Space: a dialog's
  footer buttons, a confirm dialog's body (Cancel and a focused danger action), the form footer whose Cancel appears once something was
  edited, the column of a dialog's fields, two fields side by side (or an emoji button and a field, `--ps-emoji-field-width` 64px) and a
  form nested on a tinted panel. Step 0.6g of the shared shell for Pastel Media Pro.
- `Tour`, Focus Space's onboarding engine without its steps: a welcome card, spot steps that find their target by `data-tour`, dim
  everything else through a hole whose shadow is the scrim, and place the card beside the target with an arrow, then a closing card.
  Steps belong to the app (`steps`, `chapters`, `onShow` to show a step's page); a step whose target isn't on screen is skipped. Arrows,
  Enter and Escape are captured, Tab stays in the card. Words: `tour`, `tourStart`, `tourLater`, `tourDone`, `tourClose`, `tourStepCount`.
- `CrashBoundary` and `CrashScreen`: the calm screen after a render crash, on Focus Space's sign-in card (Reload, Copy details, a hint);
  the app adds its version and platform to the report through `details` and logs through `onError`. Six `crash…` words.
- `UpdateCard`: the frame of Focus Space's update offer (icon, title, a line or a status, Later and Install); the app checks and installs.
  `AppShell` gains `corner`, the bottom-right stack it sits in.
- Tokens for these at Focus Space's values (tour card widths, badge, arrow, dots and 38px buttons; the centered card and the app's mark;
  the update card and its icon). A progress bar in the UpdateCard gets a track one step above the card (in Focus Space it matched the
  card and vanished). The Themes page's sample progress bar now shows 60%, not 0.6%. Step 0.6h, the last of the shared shell
  for Pastel Media Pro.
- Three fixes from measuring the shared shell against Focus Space (Pastel Media Pro step 0.8): toasts inside `AppShell` start
  under the top bar (`--ps-topbar-height` + 4px) instead of covering it; the account menu's name lines up with its items' icons
  (it was padded twice, by the menu's header and its own); the expanded drawer's labels are `--ps-font-size-md`, as the type
  scale's migration table maps Focus Space's `--text-sm` (they had taken `--ps-font-size-sm` by name).
- The documentation as a desktop app (`apps/docs-desktop`, Tauri): the docs build with its live demos in a borderless window
  that opens maximized, for presenting the library. Window buttons appear near the top-right corner, the top edge drags the
  window, F11 and Esc toggle full screen. `npm run desktop:build -w @pastel-studio/docs-desktop` makes the installer.
- The control dock over video is readable for all 32 accents, in both themes (Pastel Media Pro spike S7; contrast computed for
  the dock over black, grey and white video). `--ps-media-overlay` is 90% opaque (was 84%) and `--ps-media-overlay-hover` 92%
  (was 88%): at 84%, five darker accents (red-giant, nebula-purple, andromeda-violet, nebula-magenta, moonlight-blue) fell
  short of 4.5:1 as small text, and 3:1 as an icon on a hovered control, over a full-frame white scene. The dock is dark in
  both themes, so it has its own focus ring, `--ps-media-focus-ring` (the dark theme's ring for the accent; `applyTheme`
  sets it): the light theme's dark ring was 1.9 to 2.9:1 on the dock for every accent. Components on the dock (`is-on-overlay`,
  `MediaControls`, `Menu`, `VideoPlayer` and `VideoSurface` overlays, `PipPlayer`) use it. An app that sets accent tokens
  itself, without `applyTheme`, should also set `--ps-media-focus-ring`.
- Licensed under plain MIT (it was MIT with the Commons Clause, and its LICENSE files named Focus Space), so the
  library is open source like the apps built on it. The documentation site is published on GitHub Pages.
- Icons: the 54 Focus Space icons (24 × 24 grid, 2px round strokes, `currentColor`), without
  the Focus Space logo.
- Documentation site (`apps/docs`): Overview, Getting started, and Foundations pages for
  principles, color (roles, contrast, palette), typography, spacing and sizing, shape,
  elevation and layers, motion and iconography. Dark, light and a side-by-side compare mode.
- The library's source compiles under an app's `noUnusedLocals` and `noUnusedParameters` (the apps link the source, so
  their compiler checks it): four unused `React` imports removed, and `npm run typecheck` now also runs
  `packages/react/tsconfig.consumer.json` so it stays that way. Found while linking Pastel Studio Pro.
- `MediaTile` and `MediaGrid`, for Pastel Studio Pro's file browser (and the ComfyUI frontend's media grid, §8d of its
  handoff). `MediaTile` is a square thumbnail with its name and a meta line under it (never over it), the file type's icon
  until the thumbnail arrives, a favorite, duration and source mark on the media dock, a check for multiple selection,
  a dashed ring for a Shift range preview, quick actions on hover and focus, and a folder variant. `MediaGrid` draws only
  the rows on screen (its own few lines of geometry in `lib/gridLayout.ts`: the library stays free of dependencies), so
  10,000 tiles scroll like 10; tiles stretch to fill each row, the shell's gutter apart. It has `FileView`'s selection
  contract (`onSelect(key, mode)`, `onCommand`, `onContextMenu(event, item | null)`) and keyboard, by row and column,
  plus Page Up / Page Down; Shift + Delete is left to the app. `itemProps` adds drag and drop to a cell, `header`
  scrolls above the tiles and `onEndReached` loads the next page. New tokens `--ps-media-tile-min-s/m/l/xl` (150, 200,
  280, 380px) and `--ps-media-tile-caption` (44px); new words `favorite` and `mediaEmpty`.
- `MediaViewer` and `useZoomPan`: one image or video over the app, as large as the window allows (the ComfyUI handoff's
  "ImageViewer", and Pastel Studio Pro's replacement for a fixed 16:9 modal). A margin that grows with the window
  (`--ps-media-viewer-inset`, 16 to 48px) around a card with a bar (name, "3 of 12", the app's actions, zoom, details,
  full screen, close), the stage and the details panel; the media is fitted to the stage with no shape of the viewer's
  own, and the panel floats over the stage when the viewer is narrower than 880px. Images zoom toward the pointer with
  the wheel, pan by dragging and go between fitted and actual size on a double-click; the readout shows the real pixel
  scale. ← / → for previous and next (Shift + arrows are left to the media), + − 0, I, F and Escape. `useZoomPan` is the
  zoom on its own, for any content fitted to a stage. New tokens `--ps-media-viewer-inset` and `--ps-media-viewer-bar`;
  new words `zoomIn`, `zoomOut` and `zoomFit`.
- `ListPicker` and `ListPickerPanel`: a searchable list to check items off, anchored to its button, for tags and
  collections on one item or a whole selection (Pastel Studio Pro's tag and collection pickers; on Focus Space's list of
  ports). A search field over native check boxes, recent picks first, "Create" for a new name, arrows between the
  rows; Enter in the search toggles the only match or creates what was typed when nothing matches. Each check applies at
  once. The panel alone goes in a side panel or a page. New tokens `--ps-list-picker-width` (300px) and
  `--ps-list-picker-height` (360px); new words `createNamed` and `allItems`.
- `Checkbox`: `mixed`, a dash in the accent for "some but not all" (the DOM's indeterminate state, read out as mixed).
- `MediaGrid`: `openOnClick` (a plain click opens, as in a photo gallery; Ctrl, Shift, the check and the arrows still
  select), `tileWidth` (any narrowest-tile width, for a size slider) and `captions="overlay"` (square rows). `MediaTile`:
  `caption="overlay"`, the name and meta over the thumbnail on the media dock on hover and focus. Clicks on a tile's own
  buttons no longer select it. From Pastel Studio Pro's first test of its rebuilt browser.
- `IconTag`, a price tag, for labels and tags (Pastel Studio Pro's Labels page and tag pickers).
- `FileExplorerLayout`: the file explorer's layout without its state, for an explorer whose data the app owns (Pastel
  Studio Pro's library). Slots: `navigation`, `address` and `search` on the page; `tree`; `commands`, the view and
  `status` in the content card; `details` with `detailsOpen`. Without a tree or an address it closes up. The commands
  keep one line: when they don't fit, collapsible buttons fold to their icons, then the dividers go and the buttons close up
  (measured, not at a fixed width), and they come back when there is room. `FileExplorer` is now built on it: the same cards and responsive steps, with its classes
  renamed `ps-file-explorer-layout-*`. `buildNavTree`, `entryIdOf` and `isGroupRow` are exported, and a folder whose
  `children` are not loaded yet (undefined) can be expanded in the tree, for folders read as they open.
- `NavRail`: the mark is the expand and collapse button again (as in Pastel Espresso), and when expanded the app's name
  follows it, lined up with the labels below, instead of an overline with a separate toggle (the user's choice for
  Pastel Studio Pro). Without a mark, a side-panel button still toggles. New `sections`: foldable lists of places under
  the pages, such as Quick access, Collections and Drives, each with an optional action (New collection) and an
  `empty` line. As a rail, each section is one button whose menu lists its places. A place can be `active`, show a
  `meta` count and a `title`; places carry `data-key`, so an app can add context menus and drop targets.
  Expanded, a section's heading shows its rail icon first and the fold's chevron at the end, as on every collapsible part.
  `openSections` and `onOpenSectionsChange` keep the folds. Pastel Media Pro's drawer, which uses `onToggle`, changes the
  same way.
- `ListRow`, from Pastel Espresso: a row in a list of destinations, such as a Help page. An icon in an accent tile, a
  title (its name) over a description (its description), and a chevron, or an external-link mark with `external`.
- `MenuBar`: a row of menus at the top of an app or a panel, like File, Edit and Help. The first menu can be the
  app's own (`brand`, with its mark as `icon`), and `iconOnly` shows just the icon. One menu is open at a time:
  pointing at another trigger, or ← and → inside an open menu, switches to it. A `menubar` with a roving tabindex.
- `PortalProvider` and `usePortalContainer`: set where popovers, menus, tours, modals and toasts render. Without it
  nothing changes. An app inside a shadow root or a transformed element (a node in a graph editor) gives them a
  container of its own, so they are neither unstyled nor clipped.
- Popovers, modals, tours and right-click menus work inside a shadow root: closing on a press outside, focus
  return and the focus trap look past the shadow host, and a popover takes the theme of the place it opened from
  there too.
- Text formatting icons, from Pastel Espresso's notes editor: `IconHeading`, `IconBold`, `IconItalic`, `IconStrike`,
  `IconCode`, `IconLink`, `IconListOrdered`, `IconChecklist`, `IconQuote`, `IconCodeBlock`, `IconUndo`, `IconRedo`.
- `AccountMenu`: `exit` is optional. A local profile, with nothing to sign out of, leaves it out.
- `PasswordField`, from Pastel Studio Pro's sign-in: a Field for a password with a button at its end that shows what was
  typed and hides it again (`defaultShown` to start shown). Spell check and autocorrect are off, and Edge's
  own reveal and clear buttons are hidden, so only one eye shows. New words `showPassword`
  and `hidePassword`; new icon `IconEyeOff`.
- `WindowFrame`: a frameless window's bare title bar for a screen with no TopBar (starting up, signing in), with TopBar's
  height and the window's buttons where a framed TopBar puts them, so they stay in place after sign-in. In
  `@pastel-studio/desktop`, `DesktopWindowFrame` wires it to the Tauri window and renders the screen alone in a browser.
  Pastel Studio Pro's sign-in had no title bar, so the window could not be moved or closed until signed in.
- `FileExplorerLayout`: from 720px down to 481px the address stays on the top row beside navigation and search, its
  earlier folders folding to "…" and the search narrowing, so the page has two rows above the view instead of three.
  Only at a phone's width (480px or less) does the address take a row of its own. From Pastel Studio Pro's narrow window.
- `Popover` at a point (right-click menus): when the menu fits neither below nor above the pointer it slides up to
  stay whole, instead of shrinking to the taller side with a scrollbar, so a long menu is only ever capped by a
  window shorter than itself. New `columns` prop: a window too short even for that spreads the content into
  side-by-side columns (`data-columns` and `--ps-popover-columns` on the panel); `Menu` and `ContextMenu` turn it on,
  and `MenuList` keeps each group of rows between dividers in one column. Scrolling inside a popover no longer closes
  or moves it; a point menu closes only when the page, or whatever holds what was right-clicked, scrolls, and a
  resized window places it again instead of closing it. A submenu keeps the menu's top edge where it was. The
  placement math is in `lib/position.ts`. From Pastel Studio Pro, whose 16-row media menu came up half height and
  closed when scrolled.
- `Tooltip`, `useTooltip` and `TruncatedText`: a themed tooltip in place of the browser's `title`. It shows after the
  pointer rests 600 ms or on keyboard focus, then for a moment the next one shows at once; one at a time; never for
  touch; hides on leave, a press, Escape, blur and scroll. It holds a name, an optional shortcut (`<kbd>`, also set
  as `aria-keyshortcuts`) and an optional line about the control (added with `aria-describedby`). `IconButton`
  shows its `label` in one and takes `shortcut`, `description` and `tooltip={false}`; `Button` takes `tooltip`;
  `Menu` takes `triggerDescription`. The Menu trigger, NavRail (rail items, toggles, section actions and places, whose
  `title` becomes the line), MenuBar's icon menus, WindowButton, PlayerControl, StatusChip, AddressBar's edit button
  and MediaTime use it, and cut-off names (MediaTile, FileView, QueueItem, MediaViewer's title) show whole in one only
  when they are cut off. New tokens `--ps-tooltip-max-width` and `--ps-z-tooltip`; new helper `mergeRefs`.
- `Combobox`: a text field that suggests as you type, from `suggestions`, from `loadSuggestions` (debounced, a stale
  answer dropped) or both, listed in groups; while empty it offers `recent` items. ↑/↓ move, Enter picks or submits
  the text as typed, Tab completes the field and stays in it (a path's next folder), Escape closes the list and then
  clears, never reaching a dialog around it. Variants `field` (TextInput's box) and `search` (SearchField's pill with
  its clear button); `endAdornment` puts a button inside the field's end. The placeholder is the place for an example
  of what to type. New word `suggestions`; new icon `IconFolderOpen`.
- `TransferCard`, `TransferRow` and `TransferIndicator`: copies, moves and uploads under way, in a card over the
  window's corner. A row shows a bar, how much of how much, the percent, the time left and the speed, the file being
  copied, and Stop; a name already taken asks Replace, Skip or Keep both with "Do this for the rest (n)"; finished,
  it says how it went and lists what went wrong on demand. The card folds to its header and hides without stopping
  anything. TransferIndicator is the top bar's button: a ring of overall progress around the count, amber while a
  question waits. New `formatTimeLeft` ("45 sec", "3 min"); new words for all of it.
- `@pastel-studio/desktop`: `onWindowCloseRequested(handler)` asks before the window closes, however the close was
  asked for, and `destroyWindow()` closes it without asking again; an app keeps the window open while it asks, for
  example while files are still being copied. Needs `core:window:allow-destroy` in the app's capabilities.
- `Combobox` no longer opens its list when it only gets focus (from Tab, or a dialog focusing its first field): a
  click in the field, typing, or ↓ (Alt+↓) opens it, as the APG combobox pattern has it. `openOnFocus` brings back
  the old behaviour. From Pastel Studio Pro, whose folder picker opened with its recent places dropped down over the
  tree.
- `Modal` takes `initialFocus`: a ref, a function that finds the element (a tree's current row), or `'dialog'`, in
  place of its first field. It falls back to the dialog when it finds nothing.
- `TransferRow` takes `onRetry`: a finished row where something went wrong shows Retry beside its close button and
  lists why at once, instead of waiting to be asked. New word `transferRetry`.
- The Figma library (`tools/figma-library`) builds Combobox (field and search, its open list, ComboboxOption),
  Tooltip, and TransferRow, TransferCard and TransferIndicator, in a new batch `buildSuggestAndTransfer`. Apps' screens
  plugins use them; Pastel Studio Pro's folder picker and transfer queue are made of them.
- `MediaTile` takes `dropTarget`: an accent ring and tint (and, with overlay captions, the name showing on the tint)
  while something dragged over the tile would be dropped into it. From Pastel Studio Pro, where media dropped on a
  folder tile move into that folder.
- `FilterChips`: a row of separate chips that filter what a list or a grid shows, one always chosen, each with an
  optional `count` after its label. A radio group like SegmentedControl (one tab stop, the arrows, Home and End), but
  each chip is its own surface and the row wraps to more lines when short of room. Sizes `md` and `lg`. For Pastel
  Media Pro's library filters.
- `TitleTile` and `TitleGrid`: the tile of music and video libraries. A button with a picture (`shape`: `cover` 1:1,
  `poster` 2:3, `wide` 16:9 or `round`, a circle with centred text), a `title` and a `subtitle`, one line each;
  `image` fills the picture and `icon` stands in without one or when it fails; `progress` (0 to 1) draws a thin bar
  along the lower edge, `watched` a check at the top right, `current` an accent ring with `aria-current`. Tiles off
  screen are not drawn (`content-visibility`), so thousands stay cheap. `TitleGrid` is a list that fits as many columns
  as it can, each at least `--ps-title-tile-min` wide (160px, 256px for `wide`; the component's own token for now),
  16px apart and 24px between rows. New word `watched`. Replaces Pastel Media Pro's own tile.
- `MediaRow`: a heading over one row of items that scrolls sideways ("Continue watching"), with "See all" (with
  `onSeeAll`) and Previous / Next at the heading's end. No scrollbar shows and the row comes to rest on an item; the
  arrows scroll about one page, are disabled at the ends and are not shown when everything fits. A `region` named by
  its heading (`headingLevel`, default 2) with its items in a list; one tab stop for the row, with the arrow keys, Home
  and End moving between items and scrolling them into view. New word `seeAll`.
- `HeroBanner`: a large banner that suggests one title at a time (`items`: an overline, a title, facts joined with a
  middle dot, a summary of at most three lines, a picture and its buttons). The picture covers the banner and fades
  out behind the text, which stays on the banner's surface. With several items (six at most) it is a carousel: dots,
  Previous and Next at the lower right, and the arrow keys while the focus is in it, round and round. Controlled with
  `index` and `onIndexChange`, or on its own. `autoAdvance` (off by default) moves on every n ms, waits for the pointer
  and the focus, and never runs with reduced motion. New words `carousel` and `slideOf`.
- `VideoPlayer` and `PipPlayer` hide their controls again when the pointer rests over the picture: only a pointer
  that really moved wakes them (a `pointermove` at the same screen position as the last one is ignored), as do a
  press, a key and the focus. `useIdle` returns a third value for it, `wakeOnMove`, to give to `onPointerMove`. From
  Pastel Media Pro, whose web view sent moves over an embedded video without end, so the controls never hid.
- `EmptyState` can be a small figure: `icon` (a large icon drawn with a thin line, as muted as the text, or a
  `Spinner` while the view is read) and `title` (the line that says what is missing), with `children` under them for
  the reason or the way out (a sentence, a button). Without them it is the one line of text it was.
- `StatusCount`, for a `StatusBar`: a count said with an icon ("▶ 12"), read out and shown as a tooltip in words
  (`label`: "12 videos"). Several in a row tell what a folder holds by kind. From Pastel Studio Pro's explorer.
- `TitleTile` takes `images` and `unavailable`. `images` (used when `image` is not given) makes the picture of a title
  made of others, like a playlist: four or more distinct pictures are a mosaic of the first four, two rows of two;
  fewer show the first alone. A picture that fails to load is left out, so a mosaic falls back to four others or to
  one picture and never shows a hole. `unavailable` takes the reason a title can't be played ("Can't find this file"):
  the picture is dimmed (`--ps-title-tile-dim`) under a warning mark, the reason takes the subtitle's place and so is
  part of the button's name, and the tile stays a button. `CoverArt` takes `images` with the same rule, `Album` has
  `covers`, and `AlbumHeader` passes them on, so a playlist without art of its own shows its albums. For Pastel Media
  Pro's playlists and its files that have gone missing.
- A song can be unavailable: `Track` has `unavailable`, the reason in a few words ("Can't find this file"). `TrackList`
  and `PlayQueue` dim such a row (`is-unavailable`; `--ps-track-list-dim` and `--ps-play-queue-dim` set how much of its
  cover still shows), put the reason where the artist was, and never play it: a double click, Enter (and a click or
  Space in the queue) call the new `onUnavailable(track)` in place of `onPlay`, and a row of `TrackList` has no play
  button. Its ⋮ menu, its heart, removing and reordering still work, and its name reads "Title, Artist, 3:20, Can't
  find this file". `AlbumPage` passes `onUnavailable` on. For Pastel Media Pro's songs whose file has gone missing.
- `PlayQueue`, and `TrackList` when it can be reordered, say where a row went after Alt + ↑ / ↓: "Moved to position 2
  of 12", in a polite live region, with `SortableList`'s word `movedTo` (now also in their `labels`). Until now the
  move was silent for a screen reader.
- `TitleHeader`: the head of a film or series page. A `<header>` with a `title` (a heading, `headingLevel` 1 to 3,
  default 2), an `overline` ("Film"), `facts` joined with a middle dot, a `rating` as a chip beside them (`value`,
  `source`, and `label` for what a screen reader says), the `summary` shown whole at a readable measure, `actions`,
  and a last line (`children`). A 2:3 `poster` sits beside the text, with `icon` in its place when there is none or
  it fails. A `backdrop` covers the header behind everything: it shows in a band above the text and to the right of
  it, has faded out where the text is and fades toward the lower edge (masks, no color laid over it), so the text
  stays on the page's surface in both themes; a backdrop that fails to load behaves as none. Knobs:
  `--ps-title-header-min-height` (360px) and `--ps-title-header-band` (120px) with a backdrop,
  `--ps-title-header-measure` (560px), `--ps-title-header-poster` (200px), `--ps-title-header-radius`. Under 640px
  wide the poster is smaller and sits above the text. For Pastel Media Pro's film and series pages.
- `EpisodeCard`: one episode of a series as a button, for a `MediaRow`. A 16:9 picture (`image`, or `icon` when there
  is none or it fails) over an `overline` ("Episode 3") with the `length` at the line's end, the `title` on one line
  and the `summary` on at most two. `progress`, `watched`, `current` and `unavailable` are `TitleTile`'s: the picture,
  with its bar, check, ring and warning mark, is the same part drawn by both. Every card is as wide as
  `--ps-episode-card-width` (256px), so they line up. The button is named by its overline, title and length, then
  "Watched" or the reason it is unavailable, and described by its summary, so a row of episodes can be gone through
  quickly; an `aria-label` of your own replaces that name. For Pastel Media Pro's series pages.
- A long list draws only the rows near the screen. With more than 200 rows, `TrackList` and `PlayQueue` (up next and
  the history) draw the rows on screen and six around them, and stand for the rest with empty items of their height,
  so the scroll height stays that of the whole list; up to 200 rows nothing changes. The lists are not their own
  scroller: the new hook `useWindowedRows(listRef, { count, overscan, threshold, keep })` finds the nearest scrolling
  element above the list, or the page, reads a row's height from the first row drawn and the space between rows from
  the list's `row-gap`, follows the scroll and any resize, and answers again once per row scrolled (with
  `gridLayout`'s functions, as `MediaGrid`; `listLayout` is new there). It returns the first and last row, the
  heights that stand for the rows above and below, and `slots`, what to draw in order (`windowedSlots` builds them).
  The row that last had the focus and a row being dragged stay drawn while scrolled away (`useSortable` returns
  `draggedId` for it), rows have `aria-posinset` and `aria-setsize`, and the gaps are hidden from assistive
  technology and kept out of scroll anchoring. Without a layout a long list draws its first 48 rows. Tab, Enter,
  Alt + ↑ / ↓, dragging, `currentId` and the row menus work as in a short list. For Pastel Media Pro's song library
  of thousands of songs, and its queue.
- `TitleHeader`: a larger poster set in from the edges and more room between the lines. `rating.stars` (0 to 5) puts the score
  on a line of its own with five ochre stars (`--ps-rating`, new, the same in every accent); `tools` and `toolsLabel` add a
  dock of icon buttons at the top right corner; `logo` shows the title as it is drawn in place of its name in type.
  `aside` is a second column beside the text, and the backdrop rises and fades softly: a trace of it shows under the text.
- `MediaBadge`: what a video is, in a few outlined letters (4K, HDR10, 5.1). `TitleHeader badges` shows some after the facts.
- `TitleHeader` and `HeroBanner` grow with their width: a larger poster, text and picture on a wide page, the second column a fifth of it at the
  far end. `backdropFocus` and `imageFocus` keep what matters of the picture (a face) in view; without one, its upper part.
- `Combobox`: an option's `picture` is a portrait in its icon's place (a poster, a face).
- `FilterChips variant="tabs"`: plain words, the chosen one underlined, for the parts of a page.
- `UpNextCard`: what plays next, near the end of a video, with a countdown or a question.
  `VideoPlayer` takes `tools`, `corner`, `panel` and `ending`: what an app puts over the picture.
- `ListRow`: `picture` puts a 2:3 poster in place of the icon.
- `PersonCard`: someone of a title's cast as a button, for a `MediaRow`: a round portrait (`image`, or initials) over the `name`
  and the `part` they play. For Pastel Media Pro's title pages.
- `FieldLock`: says that a field's value is the person's own, kept as it is, with "Use automatic" as the way back. For a `Field`'s `action`.
- `PicturePicker`: pictures to choose one from (a poster, a backdrop, a logo on the surface it reads on), a radio group in a grid, with an `action` tile for bringing in another.
- `FilterMenu`: a filter with several values to choose at once, as a chip that opens a ticked list and says what is chosen. Sits beside `FilterChips`.
- `TitleTile`: `action` and `menu`, buttons of their own over the picture (Play in its middle, a menu at its lower right corner), there while the pointer is on the tile or the focus is in it.
- `MediaRow`: the arrow keys also move between items that wrap their button, like a `TitleTile` with an `action` or a `menu`.
- `FilterToggle`: a filter that is on or off, as a chip beside `FilterChips` and `FilterMenu` ("Saved"), with an optional count and icon.
- `TitleTile`: `selected`, for choosing several titles: a check box at the picture's top left corner and the tile as a toggle.
- `SelectionBar`: how many are selected, what can be done with them all, and a cross that leaves the selection; it sticks to the lower edge of what scrolls.
- `useSelection`: which items of a list are ticked (a click toggles, Shift-click takes a range, all, none), counting only what is still listed.
- `TitleGrid`: one tab stop and grid keys. The arrow keys move between its tiles by its columns, Home and End go to the
  first and the last, Page Up and Page Down move by a screen, and the tile that takes the focus scrolls into view.
  **Tab no longer stops at every tile**: it comes to the tile the grid was left on and goes on past the grid. ↑ on the
  first row and ↓ on the last are left for the page. A child should pass `tabIndex` on, as in a `MediaRow`.
- `useSpatialFocus`: arrow keys for a whole page. Spread on a page's root, an arrow key that nothing inside used moves the
  focus to the nearest stop in that direction (row to row, from a banner to the first row, from the chips to a grid) and
  scrolls it into view. `MediaRow`, `TitleGrid`, `HeroBanner`, `FilterChips` and `SegmentedControl` are one stop each
  (`data-ps-spatial="group"`); a row's "See all" and arrows are out of the way (`data-ps-spatial="skip"`); fields to
  type in and sliders keep their arrows; in chips or a segmented control ← and → still choose, and ↑ and ↓ move on
  without choosing (also where the chips wrap onto several lines). `moveSpatialFocus` and `nextSpatialStop` do the
  same for another kind of input (a gamepad). No dependency.
- `TitleTile`: the tile with the keyboard focus grows a little with its ring (not with reduced motion). `MediaRow` keeps
  12px of room around its items for it (it was 6px), and brings its heading along when the page scrolls it into view.
- `SheetFrame`: one frame out of a sheet of frames (a single picture holding many small ones in rows), drawn as a window
  over the sheet: `src`, `columns`, `rows`, `index`, `aspectRatio`, `size`. Decoration unless it is given `alt`.
- `MediaControls` and `VideoPlayer`: `seekPreview(time)`, a picture of the moment the pointer is over on the seek bar,
  shown above the time in the bar's preview (a `SheetFrame`). A moment that answers nothing shows the time alone, as before.
- `Slider`: the preview stays within the slider's two ends. Centred on the value as before, and moved in near an end,
  so a wide preview (a picture) is not cut off by what is around the slider.
- A gamepad or a remote, with no code in the components: `createGamepadSource` reads the browser's gamepads once a
  frame (standard layout, only while the window has the keyboard) and says what each button means as an `InputIntent`:
  the D-pad and the left stick move (held, they repeat like a key), A accepts, B and View go back, X is the quick
  action, Y the menu, Menu a row's "See all", the shoulders and the triggers are the app's (sections, seeking); the
  right stick scrolls. `performIntent` does an intent the way the components already know: as the key they listen for,
  sent to what has the focus (`sendKey`), with a click where a browser would have pressed a button. `scrollFocused`
  scrolls what the focus is in. `notePadInput` marks the document (`data-ps-input="pad"`) so the focus ring shows
  where a browser would not call the focus visible; a pointer or a keyboard takes the mark away.
- `useSpatialFocus`: a field to type in and a slider are now stops. The arrows come to them and go on (the control is
  only passed: `data-ps-spatial-state="passing"`); Enter goes into one (`entered`, a wider ring), where the arrows are
  its own again, and Esc comes out. Typing in a field that is being passed goes into it. One that got the focus with
  Tab or a click is as before. A list of choices (a `select`, a combobox button) is opened by Enter, not gone into.
- `data-ps-intent`: a mark for what a gamepad's button means near the focus, looked for in the nearest
  `data-ps-intent-scope` (`intentTarget`). `TitleTile` marks its `action` as `play` and its `menu` as `menu`;
  `MediaRow` marks "See all" as `options`; `Modal` marks its Close button as `back`. `menu` without a mark asks for the
  menu of a right-click, as the menu key of a keyboard does. A menu opened this way gets the focus, and once it has
  closed the next move brings the focus back to where it was (or, when that left, to what is left around it).
- With a dialog or a menu open over the focus (opened with a pointer), moving goes into it and nothing under it is
  pressed. `back` in a `Modal` that Esc does not close goes to its Close button, and from there presses it.
- `Modal`: Esc that closes it (`dismissible`) is now marked as used (`preventDefault`).
- `HeroBanner`: when ← or → changes the item, the focus goes to the button at the same place in the new item (Play
  stays under the hand); to the banner, as before, when that item has no buttons.
- `TitleTile`, `EpisodeCard` and `Menu`: their own look for the focus (the ring on the picture, the highlighted row)
  also shows for a gamepad.
- A mode for a TV: `data-ps-mode="tv"` on the document's root (`@pastel-studio/tokens/modes.css`, part of the
  package's stylesheet). The same components are drawn for a screen across the room: a larger root type size, larger
  tiles (`--ps-title-tile-width`, `--ps-title-tile-width-wide`, the media grid's sizes), taller buttons, fields, rows
  and chips, larger player controls and sliders, wider dialogs and menus. New tokens `--ps-focus-ring-width` (2px;
  4px on a TV, used by every focus ring) and `--ps-focus-grow` (how much a tile in focus grows).
- `SectionBar` (new): an app's sections as a bar across the top, for a screen worked with the arrows of a remote:
  NavRail's place on a TV, as `AppShell`'s `topBar`. One stop for the arrows of a page; the focus arrives on the
  current section, the arrows walk along them and Enter opens one. `start` (the way back) and `end` (a few tools).
- `OnScreenKeyboard` (new): keys to type with where there is no keyboard. Letters, digits, signs behind a one-shot
  Shift, Space, delete and Done; the arrows walk the keys and keep their column across wide ones; a real keyboard's
  keys go into the text all the same. Over the bottom of the window by default; `inline` as a part of a page;
  `masked` for a password.
- `AppShell`: `nav` may be left out (a TV has its sections in the top bar), and the page is a region for the arrows
  (`data-ps-spatial="region"`).
- `useSpatialFocus`: regions. Inside an element marked `data-ps-spatial="region"` the arrows stay while there is
  somewhere to go, so a page that scrolls under a bar is walked to its top before the bar takes the focus. `disabled`
  may be a function, asked at each key. Enter (and a gamepad's accept) comes out of a slider that was gone into, as
  Esc does: a remote may have no other key (`leavesOnEnter`). Going into a control says so with a bubbling event
  (`SPATIAL_ENTER_EVENT`, `enterSpatialControl`), for an app to show a keyboard. A field of a dialog inside the root
  is left to the dialog.
- `padInUse`: whether a gamepad or a remote is what is in use.
- `VideoPlayer`: `dpad`, for a remote (on by itself while a gamepad is in use): on the picture ↑ goes to the Back
  button and ↓ to what stands in `corner`, else to Play; from a control the arrows go to the one next to it. Enter
  on the picture plays or pauses. When the controls hide, the focus goes back to the picture. `idle`: the app says
  that the controls are hidden, for one that keeps the time itself.
- `Slider`: `keyStep`, how far an arrow key moves it. `MediaControls`' seek bar moves 5 seconds a key. The knob of a
  slider in focus shows for a gamepad too.
- `Modal`: the arrow keys move between its controls. The focus goes back to what opened it also when a field of
  its own took the focus as it opened (`autoFocus`): before, it was left on that field and lost.
- `useSpatialFocus`: the arrows never move to something the focus is inside of (a player that can take the focus,
  from one of its controls).
- `Combobox`: its list opens on a change only while the field has the focus, so text written from elsewhere (an
  on-screen keyboard) does not open it over the keys.
- `Picture` (new): an image that arrives softly. It fades in once it is loaded, over whatever its frame shows
  meanwhile; one the browser already holds is there at once, with no fade, so a page drawn again does not flicker.
  Asked for only when it comes near the screen (`lazy`, on by default; off for what a page opens with). It is the
  image alone: its size, shape and fit are its frame's.
- `TitleTile`, `CoverArt`, `PersonCard` and the pictures made of several (a playlist's, a folder's) draw with
  `Picture`: their pictures fade in as they arrive. Nothing to change where they are used.
- `Track` has `disc`, the disc it is on. `TrackList` heads each disc of an album of several ("Disc 2", the new word
  `disc`), and counts a track with no `number` on its own disc. A long list (more than 200 tracks) has no headings.
- `TitleHeader` has `logoInverted`: the logo's light and dark turned over, its colours kept, for a logo picked by the
  person whose tone does not read on the theme (a dark one on the dark theme).
- `HistoryNav`: Back and Forward for pages that open one over another. Back is a chevron with the name of where it
  goes (`backLabel`; a bare chevron without it), Forward a chevron that is disabled while nothing is ahead
  (`forward={false}` leaves it out); `size="sm"` for smaller chevrons. New word `backTo` ("Back to {name}", the
  tooltip). The page keeps the history and the keys.
- `Breadcrumb`: where a page belongs, as a line of quiet links with a chevron between them. `TitleHeader` has `path`,
  a line right under the title and before the facts, for one.
- `ListRow`: `actions` puts a row's own controls at its end, beside its button and in the chevron's place (a ⋮
  `Menu`, one or two small buttons); `as="div"` is a row that shows something and opens nothing, with `children`
  for a line of chips under the description; `pictureShape="square"` for an album's cover.
- `Modal`: `size` (`md`, `lg`, `xl`; `wide` stays as `lg`) with the new token `--ps-modal-max-width-xl`, and
  `description`, a line under the title that also describes the dialog to a screen reader.
- `Checkbox`: `label` writes what it checks off beside it, the box and the words in one `<label>`.
- `TitleHeader`: `posterShape="round"` for someone's face: a circle, smaller than a poster.
- `FactList`: what is known about one thing as names and values, beside each other or in rows. `DetailsPane` draws
  its facts with it (the classes `ps-details-pane-facts` and `ps-details-pane-fact` are gone).
- `Notice`: a sentence that stays on the page where it applies, in four tones, with what to do about it.
- `ShortcutList`: every key an app knows, in groups, for the Shortcuts page of Help.
- A `ListPickerPanel` in a `Modal` fills the dialog's width by itself.
- `TrackList`: a row whose `rowActions` gives nothing has no ⋮ menu, and one that is also `unavailable` is only
  listed, without a heart either: a song of an album's track list that is not in the library ("Not in your library" in
  Pastel Media Pro's albums). An unavailable row that has actions (a file to find) keeps its menu and its heart.
  `AlbumHeader` counts the time of the tracks that can play: an `unavailable` one adds nothing to it (its count of
  songs is still every track; an app that lists songs it does not have says "3 of 12 songs" with `labels`).
- `Tabs`: what is filled in on a tab's panel sits one step above it: text fields, selects and comboboxes
  (`--ps-field-bg`), a `SegmentedControl`'s track, and a `ListPicker`'s search field. Before, they had the panel's
  own colour and only the focused one showed its edge.
- Surfaces: a `ListRow` is never the tone of what it stands on. Its two tones are `--ps-list-row-bg` and
  `--ps-list-row-hover` (surfaces 2 and 3 by default); a `Tabs` panel sets both one step higher for the rows on it,
  as it does for fields. Before, a row on a tab's panel had the panel's own colour. A static row's long title breaks,
  like its description.
- `AccountMenu`: a view may say how wide its dialog is (`size`: `md`, `lg` by default, `xl`), for a Settings view with
  many tabs.
- `TitleHeader`: a round picture stays at the top however long the text beside it is. `summaryColumns` sets a long
  `summary` in two columns where the header is at least 1400px wide.
- `EmptyState`: `size="page"` for a message that is all a page shows: one figure in the middle, the icon large on a
  round patch of two tones, the title a page title's size. `action` is the one thing that fixes it, under the words
  (any size).
- `OverflowRow`: one line of tabs that may not fit. What does not fit is hidden, with no scrollbar, behind an arrow
  that says how many are hidden on that side; the arrow, a drag, the wheel and a swipe move the line, and the chosen
  tab (or the one the keyboard is on) always comes into view. `Tabs`, `SegmentedControl`, `FilterChips` and
  `SectionBar` draw their row with it by themselves. Before, short of room, `Tabs` cut its names with "…",
  `SegmentedControl` and `FilterChips` wrapped onto more lines, and `SectionBar` scrolled without showing it.
- `HeroBanner`: a dot can be pressed to show its item. The dots stay out of the tab order: the keyboard has ← and →.
- `BrowseLayout`: `--ps-browse-top` on its class moves the place its toolbar card stays at, for a page with a strip over it.
- `IconButton`: pressed over a picture (`surface="overlay"`), its icon can be seen in the light theme.
- `TitleTile`: `captions="inside"` puts the name (two lines at most) and the quieter line inside the picture, over
  a soft dark rise from its lower edge, there on hover and focus and always on a touch screen; and `badge`, a short
  fact at the picture's lower right corner (a video's length) that steps aside for the `action`, the `menu` and the
  name inside. For grids of videos whose picture says most of it.
- `TitleTile`, `TitleGrid`: `shape="tall"`, a 9:16 picture for upright videos.
- `SegmentedControl`: an option may have an `icon`, show it alone (`iconOnly`, the label in its tooltip) and start
  another group with a thin line (`divided`); `track={false}` leaves out the pill behind them.
- `TopBar`: `titleHidden` keeps the title for a screen reader alone, where the page's parts stand in its place.
- `IconButton`: `badge`, a small number at its corner: how many wait behind it.
- `BrowseLayout`: `aside`, a card before the content with what narrows it, which stays in view while that scrolls.
- `FilterChips`: `wrap` shows every chip, on as many lines as they need, in a narrow panel.
- `FilterToggle`: a look for `disabled`, for a value that would leave nothing.
- `CategoryTile`: a category as a small colored picture with one large shape, its name and how much is in it.
- Icons: `IconFilm`, `IconSeries`, `IconVideoTall`, `IconListPlay`.
- `TrackCompare`: two albums' songs side by side, each beside the one it is, with what does not agree marked: to check whether
  an album is the one it was taken for.
- `TrackList`, `AlbumPage`: `discNames` (on an `Album` too), a disc's own name in its heading: "Disc 3 · Paris 1937".
- `PicturePicker`: `shape="square"`, for an album's cover.
- `TitleTile`: a `cover` has rounder corners, a larger bold name, and its words set in from the picture's edge; in a
  `TitleGrid` covers stand 8px apart. `tag` puts one short fact, an album's year, in a small pill after the quieter line.
- `MediaRow`: an item the row's end cuts off fades out there, over as much of it as shows; whole items never do.
  `--ps-media-row-fade` is how wide at most.
- `TitleHeader`: `--ps-title-header-inset-start` on its class, the room to the left of the poster and the text: 0px lines them up with
  what the page lists below. The backdrop is fainter behind a second column, higher up too, for a longer one.
- `AlbumHeader`, `AlbumPage`: `tools`, a dock at the top right corner for what can be done about the album itself (find it
  online, edit), as a `TitleHeader` has; `toolsLabel` names it.
- `BrowseLayout`: `bare`, without its two cards: the controls and the content stand on the page itself.
- `AppShell`: `--ps-app-shell-over`, the room over the page, for what stays at the page's top while it scrolls. In a `compact` shell
  the content no longer shows over a `BrowseLayout`'s controls.
- `AppShell`: `compact`, a slimmer frame on steps of 4 and 8: a 56px drawer with 32px circles, a 56px top bar whose
  larger title stands on its lower edge, quieter tools, and the window's buttons as circles on a panel in the corner, whose round end the first one follows.
- Tokens: `--ps-surface-low`, half a step between the background and surface 1 (`--ps-row-bg` is it now, with the
  same color as before), and `--ps-font-size-page`, 24px.
- A mode for a phone and a tablet: `data-ps-mode="touch"` on the document's root. No button, field or row is drawn under
  `--ps-touch-min`, 64px, on any side: about 10.6mm on a phone of 154 CSS pixels to the inch, and 10mm up to 162. Icons
  grow with their buttons (`--ps-touch-icon`, 28px). Track rows fold to number, title and menu, a `NowPlayingBar` to the
  track, play and next, and the volume leaves to the device's own keys. Without the mode nothing changes size.
- For that mode: `NavRail` `variant="bar"` with `AppShell` `navAt="bottom"`, the pages along the foot of a phone;
  `SectionBar` `iconOnly`; `NowPlayingBar` `trackExpands`, the cover and the title open the player; `TrackList` and
  `AlbumPage` `playOn="click"`, one tap plays a row; `MediaRow` `seeAllAs="icon"`; `TopBar` `start`, a way back.
- `AccountPanel` (new): the profile in a phone's top bar. Its avatar opens a panel that slides down from the bar, on the
  page's three columns: the badge and the name in the first, the other buttons in the two that are left.
- Documentation: "Phone and tablet" shows the rule, which labels became icons and the screens, worked with a finger
  (`touch.html`). `npm run check:touch` measures every button of them at five sizes.
