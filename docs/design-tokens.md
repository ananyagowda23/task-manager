# Design Tokens — Ananya's Room

Extracted verbatim from the embedded `__bundler/template` inside the supplied `Main.html` artifact wrapper. No values have been invented or altered.

> **Box-sizing note:** Only the outer page wrapper `<div>` declares `box-sizing: border-box`. Inner elements rely on the browser default (`box-sizing: content-box`). Because Tailwind CSS Preflight sets `box-sizing: border-box` globally, account for padding when porting widths/heights (e.g., sidebar `flex-basis: 180px` + `padding: 0 16px` = `212px` effective minimum width).

---

## 1. Colour Palette

### Named Palette Tokens

| Token (suggested) | Exact Value | Usage in `Main.html` |
| --- | --- | --- |
| `--color-ink` | `#141414` | Primary text, links, sidebar background, Streak card background, primary buttons, water cup borders, chart dots & axis labels, Mochi outlines/pupils/mouth, roadmap progress fill, inactive tab background |
| `--color-cream` | `#FBF5E6` | Page background base, unchecked habit button background, roadmap progress bar track |
| `--color-white` | `#fff` | Weekly chart card, daily checklist card, Tonight card, empty water cups, sidebar text, active Streak card text, primary button text, Mochi ears & head fill |
| `--color-pink` | `#F5B8DA` | Active sidebar tab background, checked habit button background, Mochi card background, Mochi blush cheeks, Tonight 11:00 pm reminder pill |
| `--color-pink-tint` | `rgba(245, 184, 218, .18)` | Repeating gingham pattern horizontal & vertical 50% gradient stripes over `#FBF5E6` |
| `--color-pink-accent` | `#e07ab5` | Weekly line graph `<polyline>` stroke, daily checklist `2px dashed` border |
| `--color-berry` | `#8a2b63` | `a:hover` text colour, `button:focus-visible` outline colour |
| `--color-butter` | `#F5D867` | Streak metric text (`6 days`), Water tracker card background, Tonight 9:30 pm reminder pill |
| `--color-sky` | `#B6CBEA` | Study timer card background, filled water cup background, Tonight 10:00 pm reminder pill |
| `--color-olive` | `#9BAE64` | Internship roadmap card background |

### Computed Gingham Pattern Colours (Visual Appearance)

Layering two perpendicular `linear-gradient(..., rgba(245,184,218,.18) 50%, transparent 50%)` gradients on `#FBF5E6` yields three visual squares per `32px × 32px` tile:
- **Base (no stripe):** `#FBF5E6`
- **Single stripe (18% `#F5B8DA` over `#FBF5E6`):** ~18% pink tint
- **Stripe intersection (two 18% layers):** effective alpha `1 − (1 − 0.18)² = 0.3276` (~32.8% `#F5B8DA` over `#FBF5E6`)

---

## 2. Typography

### Font Families & Loading Status in `Main.html`

All three families carry the SIL Open Font License 1.1 (included in the HTML license comment).

| Family | Fallback | Weights Declared | Bundled in Manifest? | External URLs Remaining |
| --- | --- | --- | --- | --- |
| `Manrope` | `sans-serif` | `400`, `600`, `800` | **Yes** — all 6 subsets embedded as `font/woff2` (`cyrillic-ext`, `cyrillic`, `greek`, `vietnamese`, `latin-ext`, `latin`; UUIDs shared across declared weights) | None |
| `Pacifico` | `cursive` | `400` | **Partial** — `latin` only embedded (`039db567-...`) | `cyrillic-ext`, `cyrillic`, `vietnamese`, `latin-ext` → `fonts.gstatic.com/s/pacifico/v23/...` |
| `Pixelify Sans` | `monospace` | `500`, `700` | **Partial** — `latin` only embedded (`2674fc63-...`; shared across weights `500` & `700`) | `cyrillic`, `latin-ext` → `fonts.gstatic.com/s/pixelifysans/v3/...` |

> **Note on `Manrope` weight `800`:** Declared via `@font-face`, but not explicitly referenced by any inline style or CSS rule in `Main.html`.

### Type Scale (Exact Declarations)

| Role | Font Family | Size | Weight | Colour | Extra |
| --- | --- | --- | --- | --- | --- |
| Page greeting (`<h1>`) | `Pacifico, cursive` | `38px` | `400` | `#141414` | `margin: 0` |
| Sidebar logo (`my room ✿`) | `Pacifico, cursive` | `28px` | inherited (`400`) | `#fff` | `padding: 0 10px 18px` |
| Mochi card title (`<h2>`) | `Pacifico, cursive` | `28px` | `400` | `#141414` | `margin: 0` |
| Study timer clock | `'Pixelify Sans', monospace` | `52px` | inherited (`400`, browser matches closest `500`) | `#141414` | `margin: 8px 0` |
| Streak value (`6 days`) | `'Pixelify Sans', monospace` | `48px` | inherited (`400`, matches closest `500`) | `#F5D867` | — |
| Daily checklist title (`<h2>`) | `'Pixelify Sans', monospace` | `24px` | browser default (`700`) | `#141414` | `margin: 0 0 10px` |
| Mochi coins readout | `'Pixelify Sans', monospace` | `20px` | inherited (`400`, matches closest `500`) | `#141414` | — |
| Standard card headings (`<h2>`) | `Manrope, sans-serif` | `18px` | browser default (`700`) | `#141414` (or `#fff` on Streak) | `margin: 0` or `0 0 12px` |
| Body copy, buttons, tabs, roadmap, reminders | `Manrope, sans-serif` | inherited (browser default `16px`) | `400` | `#141414` (or `#fff` on dark surfaces) | `button { font: inherit }` |
| Mochi mood message | `Manrope, sans-serif` | inherited (`16px`) | `600` | `#141414` | `margin: 6px 0` |
| Weekly chart X-axis labels (`<text>`) | `Manrope, sans-serif` | `13` (SVG user units) | inherited (`400`) | `#141414` | `text-anchor="middle"` |

---

## 3. Spacing, Layout & Sizing

| Token / Usage | Exact Value |
| --- | --- |
| Page outer padding | `20px` |
| Page column gap (sidebar ↔ main ↔ aside) | `20px` |
| Section/row vertical & horizontal gap | `16px` |
| Card inner padding | `20px` |
| Sidebar padding | `24px 16px` |
| Sidebar logo padding | `0 10px 18px` |
| Sidebar nav button gap | `6px` |
| Tab & habit button horizontal padding | `0 14px` |
| Study timer button horizontal padding | `0 22px` |
| Water cup gap | `8px` |
| Habit grid gap | `8px` |
| Roadmap row gap | `10px` |
| Roadmap row element gap | `12px` |
| Tonight reminders gap | `10px` |
| Tonight reminder pill padding | `12px` |
| Background gingham tile size | `32px 32px` |
| Page minimum height | `900px` |
| Reference design canvas metadata | `1280 × 1150` (`data-canvas-width="1280"`, `data-canvas-height="1150"`); script `$preview`: `1280 × 900` |

### Element Dimensions

| Element | Exact Dimension Declaration |
| --- | --- |
| Sidebar (`<nav>`) | `flex: 1 0 180px; max-width: 100%` (content-box → ≥ `212px` wide with `16px` L/R padding) |
| Sidebar tab button | `min-height: 44px` |
| Main column (`<main>`) | `flex: 999 1 500px; min-width: 0` |
| Right column (`<aside>`) | `flex: 1 1 270px; width: 272px; height: 848px` (inline fixed hint) |
| Streak card | `flex: 1 1 180px` |
| Weekly chart card | `flex: 2 1 300px` |
| Study timer card | `flex: 1 1 240px` |
| Study timer button | `min-height: 44px` |
| Water tracker card | `flex: 1 1 240px` |
| Water glass button | `width: 44px; height: 48px` |
| Habit checklist button | `min-height: 48px` (grid: `minmax(210px, 1fr)`) |
| Roadmap label span | `width: 120px` |
| Roadmap bar track | `flex: 1; height: 14px` |
| Roadmap bar fill | `height: 14px; width: {{p.pct}}` |
| Roadmap percent span | `width: 40px` |
| Weekly chart SVG | `viewBox="0 0 420 150"`, `width: 100%; height: auto` |
| Mochi cat SVG | `viewBox="0 0 200 170"`, `width: 100%; max-width: 220px` |

---

## 4. Border Radius & Borders

| Element | Border Radius | Border / Outline |
| --- | --- | --- |
| Sidebar (`<nav>`) | `24px` | `none` |
| All dashboard cards (`<section>`) | `22px` | `none` (except checklist below) |
| Daily checklist card | `22px` | `2px dashed #e07ab5` |
| Water glass buttons | `6px 6px 16px 16px` (flat top, rounded bottom) | `2px solid #141414` |
| Sidebar tab buttons | `14px` | `0` |
| Habit checklist buttons | `14px` | `0` |
| Tonight reminder pills | `12px` | `none` |
| Roadmap progress track | `9px` | `none` (`overflow: hidden`) |
| Roadmap progress fill | `0` (sharp right edge inside clipped track) | `none` |
| Study timer button | `99px` (pill) | `0` |
| Focus-visible ring (buttons) | follows element | `outline: 3px solid #8a2b63; outline-offset: 2px` |

### Shadows, Opacity & Animations
- **Box shadows:** None anywhere in `Main.html`.
- **Opacity:** Only `rgba(245, 184, 218, .18)` on the background gingham gradients.
- **CSS transitions / `@keyframes` / animations:** **None defined.** All state updates render instantaneously.

---

## 5. Manifest Asset Inventory (`__bundler/manifest`)

11 entries total inside `Main.html`:

| UUID | MIME | Compressed | Role |
| --- | --- | --- | --- |
| `a1e756c1-4f30-43ab-8375-2d10dacabed2` | `text/javascript` | gzip | Custom `<x-dc>` / `DCLogic` template runtime (internal minified source not decoded) |
| `5272c9e0-f231-4972-b871-12ba20527201` | `text/javascript` | gzip | `react@18.3.1` production UMD bundle (mapped via `__bundler/ext_resources`) |
| `d618e30f-e662-427f-8ec9-a4eff3e848c8` | `text/javascript` | gzip | `react-dom@18.3.1` production UMD bundle (mapped via `__bundler/ext_resources`) |
| `8f9dc14a-63b6-48f0-97a3-a569cf89f6c6` | `font/woff2` | no | Manrope `cyrillic-ext` (weights `400`, `600`, `800`) |
| `be9354f5-41dc-4065-8ebb-ce83f00d3ba9` | `font/woff2` | no | Manrope `cyrillic` (weights `400`, `600`, `800`) |
| `4e5e95da-01df-40fe-a2bd-e6bbf10002e0` | `font/woff2` | no | Manrope `greek` (weights `400`, `600`, `800`) |
| `c525cfcd-0054-47da-8c23-2b41404db9e1` | `font/woff2` | no | Manrope `vietnamese` (weights `400`, `600`, `800`) |
| `9734702a-7744-42f4-aeff-311b75943687` | `font/woff2` | no | Manrope `latin-ext` (weights `400`, `600`, `800`) |
| `e6106281-e4ef-4cc1-9064-d37f77d0b4c7` | `font/woff2` | no | Manrope `latin` (weights `400`, `600`, `800`) |
| `039db567-4093-4bcf-8170-dfb86fe4bfcf` | `font/woff2` | no | Pacifico `latin` (weight `400`) |
| `2674fc63-8944-4d95-b6d2-96c51593133e` | `font/woff2` | no | Pixelify Sans `latin` (weights `500`, `700`) |
