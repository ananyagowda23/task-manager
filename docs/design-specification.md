# Design Specification — Ananya's Room (Home)

Primary source of truth: the complete `Main.html` source provided in chat (exported bundler artifact containing the full `<script type="__bundler/template">` markup, inline styles, SVGs, and `DCLogic` script). Visual verification: the uploaded rendered screenshot of the Home view.

> **Reference file location note:** `ananyas-room/design-references/Main.html` and `Main.webp` were not found on disk during Phase 2 inspection (folder contains only `.gitkeep`). Analysis below is taken directly from the full pasted `Main.html` source and verified against the uploaded dashboard screenshot.

---

## 1. Inspection of `Main.html` Wrapper vs. Application Source

`Main.html` is **an exported artifact wrapper containing the complete Home screen source**:

- **Outer wrapper (`<html>`):** A loading shell (`Loading Ananya’s room: home...` / `Unpacking...`) plus an inline unpacker script that decodes `<script type="__bundler/manifest">`, replaces asset UUIDs in `<script type="__bundler/template">`, swaps `document.documentElement`, and executes scripts.
- **`__bundler/page_order`:** `[]` — only one page (`Main` / Home) exists. No sub-pages or iframes are bundled.
- **`__bundler/ext_resources`:** Maps `react@18.3.1` and `react-dom@18.3.1` CDN URLs to bundled gzipped JS entries.
- **`__bundler/manifest`:** 11 entries (3 gzipped JS bundles + 8 uncompressed `font/woff2` files).
  - *Transparency note:* The internal minified source of the custom runtime bundle (`a1e756c1-...`) was not decompressed/inspected; its template directives (`<x-dc>`, `<helmet>`, `<sc-for>`, `<sc-if>`, `sc-camel-view-box`, `sc-camel-on-click`, `DCLogic`) are clearly visible in the unminified template and script.
  - Some non-Latin `@font-face` subsets for `Pacifico` and `Pixelify Sans` still point to external `fonts.gstatic.com` URLs; all Latin subsets and all Manrope subsets are bundled locally.
- **`__bundler/template`:** Contains the **complete** HTML layout, CSS rules, inline styles, 2 inline SVGs (weekly chart and Mochi cat), and the full interactive JavaScript component (`class Component extends DCLogic`).
- **Raster images / icons / animations:** **Zero** `<img>` elements, **zero** external icon packs, **zero** CSS animations/keyframes/transitions. The flower in `my room ✿` and hearts `♥`/`♡` are Unicode glyphs (`U+273F`, `U+2665`, `U+2661`).

---

## 2. Background Pattern & Exact Colours

The outer page container (`<div data-canvas-width="1280" data-canvas-height="1150" data-document-role="page" data-label="Main">`) uses a cream-and-pink gingham grid:

```css
background-color: #FBF5E6;
background-image:
  linear-gradient(90deg, rgba(245, 184, 218, .18) 50%, transparent 50%),
  linear-gradient(rgba(245, 184, 218, .18) 50%, transparent 50%);
background-size: 32px 32px;
color: #141414;
font-family: Manrope, sans-serif;
padding: 20px;
gap: 20px;
min-height: 900px;
box-sizing: border-box;
display: flex;
flex-wrap: wrap;
```

- Visual check against screenshot: renders crisp `16px × 16px` alternating cream, light-blush, and slightly deeper-blush squares (tile size `32px × 32px` at 50% stop) with uniform `20px` outer margin and `20px` gutter between the three columns.

---

## 3. Three-Column Layout Architecture

```text
+------------------------------------------------------------------------+
| 20px padding (gingham background #FBF5E6 + pink stripes)               |
| +---------------+ 20px +-------------------------------+ 20px +------+ |
| | <nav>         |      | <main>                        |      |aside | |
| | flex:1 0 180  |      | flex: 999 1 500px; min-w: 0   |      |flex: | |
| | pad: 24px 16  |      |                               |      |1 1   | |
| | bg: #141414   |      | [Header: Good morning, Ananya]|      |270px | |
| | radius: 24px  |      | [Streak 1] [My week 2]        |      |w:272 | |
| |               |      | [Study timer 1] [Water 1]     |      |h:848 | |
| |               |      | [Today's little things]       |      |[Mochi| |
| |               |      | [Internship roadmap]          |      |]     | |
| |               |      |                               |      |[Toni-| |
| |               |      |                               |      |ght]  | |
| +---------------+      +-------------------------------+      +------+ |
+------------------------------------------------------------------------+
```

### Sidebar (`<nav aria-label="Tabs">`)
- Flex item: `flex: 1 0 180px; max-width: 100%;` (no explicit `box-sizing: border-box` → content-box `180px` + `32px` horizontal padding = ≥ `212px` wide).
- Height: auto-stretches in the flex container to match the row height (in the screenshot, spans the full height of `<main>`).
- Styling: `background: #141414; color: #fff; border-radius: 24px; padding: 24px 16px; display: flex; flex-direction: column; gap: 6px;`.
- Logo: `my room ✿` in `Pacifico, cursive`, `28px`, `padding: 0 10px 18px`.
- 7 tab buttons: `Home`, `Health & hygiene`, `Study`, `Roadmap`, `Internship`, `Journal`, `Vision board`.
  - Each: `min-height: 44px; text-align: left; border: 0; border-radius: 14px; padding: 0 14px;`.
  - Active: `bg #F5B8DA`, text `#141414`. Inactive: `bg #141414`, text `#fff`.

### Main Content Column (`<main>`)
- Flex item: `flex: 999 1 500px; min-width: 0; display: flex; flex-direction: column; gap: 16px;`.
- Uses `flex-grow: 999` so it absorbs almost all extra horizontal space before the sidebar or right column grow.
- Vertical stack order:
  1. `<header>` — Greeting `<h1>` + dynamic subtitle `<p>`.
  2. Row 1 (`flex; flex-wrap: wrap; gap: 16px`): Streak card (`flex: 1 1 180px`) + Weekly line graph card (`flex: 2 1 300px`). Approximate 1:2 visual proportion (verified in screenshot).
  3. Row 2 (`flex; flex-wrap: wrap; gap: 16px`): Study timer card (`flex: 1 1 240px`) + Water tracker card (`flex: 1 1 240px`). Equal 1:1 visual proportion (verified in screenshot).
  4. Row 3: Daily checklist card (`Today’s little things`), full `<main>` width.
  5. Row 4: Internship roadmap card, full `<main>` width.

### Right-Side Column (`<aside>`)
- Flex item: `flex: 1 1 270px; width: 272px; height: 848px; display: flex; flex-direction: column; gap: 16px;`.
- Note: `width: 272px; height: 848px;` are inline dimensions left from the design canvas tool. In the screenshot at 1280px, the Mochi card and Tonight card sit at the top leaving open gingham space below Tonight while the sidebar and main column extend further down.
- Vertical stack order:
  1. Mochi card (`#F5B8DA`).
  2. Tonight card (`#fff`).

---

## 4. Card Summary Table

| Card | Column / Row | Flex / Sizing | Background | Border | Radius | Padding |
| --- | --- | --- | --- | --- | --- | --- |
| Sidebar (`<nav>`) | Col 1 | `flex: 1 0 180px; max-width: 100%` | `#141414` | none | `24px` | `24px 16px` |
| Streak | Main / Row 1 | `flex: 1 1 180px` | `#141414` | none | `22px` | `20px` |
| Weekly line graph | Main / Row 1 | `flex: 2 1 300px` | `#fff` | none | `22px` | `20px` |
| Study timer | Main / Row 2 | `flex: 1 1 240px` | `#B6CBEA` | none | `22px` | `20px` |
| Water tracker | Main / Row 2 | `flex: 1 1 240px` | `#F5D867` | none | `22px` | `20px` |
| Today's little things | Main / Row 3 | full width | `#fff` | `2px dashed #e07ab5` | `22px` | `20px` |
| Internship roadmap | Main / Row 4 | full width | `#9BAE64` | none | `22px` | `20px` |
| Mochi | Aside / 1 | full width | `#F5B8DA` | none | `22px` | `20px` |
| Tonight | Aside / 2 | full width | `#fff` | none | `22px` | `20px` |

---

## 5. Typography & Button Rules

See [design-tokens.md](design-tokens.md) for the exact type scale and font loading details.

- **Global base styles:**
  ```css
  body { margin: 0; }
  a { color: #141414; }
  a:hover { color: #8a2b63; }
  button { font: inherit; color: #141414; cursor: pointer; }
  button:focus-visible { outline: 3px solid #8a2b63; outline-offset: 2px; }
  ```
- **Hover effects:** **No `:hover` rules exist on any button** (neither sidebar tabs, study timer button, water glasses, nor habit checklist buttons). Only `<a>` has a hover colour (`#8a2b63`), and there are currently no `<a>` elements in the DOM.

---

## 6. Key Illustrations & Widgets

### Mochi Cat SVG
- Inline SVG (`viewBox="0 0 200 170"`, `width: 100%; max-width: 220px`, `role="img"`, `aria-label="Mochi the cat"`).
- Composed of 4 static groups + 1 conditional eye swap (`n >= 4`):
  - Ears path: `M45 75 L48 22 L85 52 Z M155 75 L152 22 L115 52 Z` (`fill="#fff"`, `stroke="#141414"`, `stroke-width="3"`, `stroke-linejoin="round"`).
  - Head ellipse: `cx="100" cy="105" rx="70" ry="58"` (`fill="#fff"`, `stroke="#141414"`, `stroke-width="3"`).
  - Blush cheeks: two `#F5B8DA` circles (`cx="62" cy="118" r="10"` and `cx="138" cy="118" r="10"`).
  - Eyes:
    - Calm (`n < 4`): solid black circles (`cx="77" cy="100" r="6"`, `cx="123" cy="100" r="6"`).
    - Happy (`n >= 4`): curved happy arcs (`M68 103 q9 -14 18 0 M114 103 q9 -14 18 0`, `stroke="#141414"`, `stroke-width="4"`, `stroke-linecap="round"`, `fill="none"`).
  - Mouth: `M90 115 q5 8 10 0 q5 8 10 0` (`stroke="#141414"`, `stroke-width="3"`, `stroke-linecap="round"`, `fill="none"`).
- Visual check: matches screenshot verbatim (no whiskers, no nose dot, no inner ears).

### Weekly Line Graph SVG
- Inline SVG (`viewBox="0 0 420 150"`, `display: block; width: 100%; height: auto`).
- Stroke: `<polyline>` `#e07ab5`, `stroke-width="4"`, `stroke-linecap="round"`, `stroke-linejoin="round"`, `fill="none"`.
- Data points (`#141414` circles): `Sat (30,55) r=5`, `Sun (90,68) r=5`, `Mon (150,29) r=5`, `Tue (210,42) r=5`, `Wed (270,16) r=5`, `Thu (330,55) r=5`, `Today (390, todayY) r=7`.
- Formula: `todayY = 120 - n * 13` (values 0–8 map cleanly onto Y coordinates `120` down to `16`).
- X-axis labels at `y="144"`, `font-size="13"`, `text-anchor="middle"`.
- *Note:* Labels jump directly from `Thu` to `Today` (`Fri` is omitted in the reference). No gridlines, Y-axis labels, or tooltips exist.

### Study Timer, Water Tracker, Daily Checklist, Internship Roadmap, Tonight
- Documented individually in [component-breakdown.md](component-breakdown.md) and [interaction-analysis.md](interaction-analysis.md).

---

## 7. Responsive Behaviour

- **No `@media` queries exist** anywhere in `Main.html`.
- Layout adapts purely through intrinsic Flexbox wrapping (`flex-wrap: wrap`) and CSS Grid (`repeat(auto-fit, minmax(210px, 1fr))`):
  - **Wide desktop (~1280px, as in screenshot):** 3 columns side-by-side (`<nav>` | `<main>` | `<aside>`). Water glasses wrap `6 + 4`. Checklist forms 3 columns (`3 + 3 + 2`).
  - **Medium viewport:** `<aside>` wraps underneath when `<nav>` + `<main>` + `<aside>` + gaps/padding exceed viewport width (exact breakpoint depends on content-box math: `~212 + 500 + ~270 + 80 ≈ 1062px`!). Row 1 (`Streak` + `My week`) wraps below ~552px inside `<main>`; Row 2 (`Study timer` + `Water`) wraps below ~536px inside `<main>`.
  - **Narrow / mobile viewport:** `<nav>`, `<main>`, and `<aside>` stack vertically. Checklist collapses to 1–2 columns (`minmax(210px, 1fr)`).
  - **Caveat to fix when implementing React (flag for approval, do not change silently):** `<aside>` has an explicit inline `width: 272px; height: 848px;`, which comes from the canvas editor and could constrain or leave excess vertical space when wrapped on smaller screens.

---

## 8. Screenshot Verification Discrepancies

Comparing the rendered screenshot (`media_1798203536275_cd5e7891.jpg`) with the `Main.html` source:
- **Exact match** on background gingham, palette, fonts, layout order, sidebar active tab, header text, initial values (`6 days`, `14.0 study hours, 35 little things done`, `00:00:00`, `0.75 of 2.5 L` with 3 filled + 7 empty cups, `0 of 8 little things done today`, 4 roadmap bars with sharp inner right edge, Mochi calm face + `0 coins`, 3 Tonight pills).
- **Subtle typo/quirk in HTML source:** `{{h.mark}}  {{h.name}}` has two ASCII spaces, which standard HTML collapses to one visual space.
- **No missing visual elements:** Every visible pixel in the dashboard screenshot is accounted for in `Main.html`.
- *(Note: The first uploaded image, `media_1798203535349_981bb429.jpg`, is an unrelated photo and was excluded from this analysis.)*
