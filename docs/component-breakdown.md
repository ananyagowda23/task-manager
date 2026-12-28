# Component Breakdown — Ananya's Room (Home)

Every visible element from `Main.html` (`__bundler/template`) is documented below with appearance, position, dimensions, colours, typography, behaviour, and relationships.

---

## 1. App Shell / Page Canvas
- **Appearance:** Full-viewport cream-and-pink gingham surface with 3 rounded panels arranged horizontally (`<nav>`, `<main>`, `<aside>`).
- **Position:** Root wrapper inside `<x-dc>` (`data-canvas-width="1280"`, `data-canvas-height="1150"`, `data-label="Main"`).
- **Dimensions:** `min-height: 900px`, `padding: 20px`, `gap: 20px`, `box-sizing: border-box`.
- **Colours:** Base `#FBF5E6`, perpendicular 50% gradient stripes `rgba(245,184,218,.18)` at `32px 32px`, default text `#141414`.
- **Typography:** Default `Manrope, sans-serif` (browser default `16px`).
- **Behaviour:** Pure flex-wrap layout container; no JS handlers.
- **Relationships:** Houses Sidebar, Main Column, and Right Column.

---

## 2. Sidebar (`<nav aria-label="Tabs">`)
- **Appearance:** Tall dark rounded vertical card with script title `my room ✿` and 7 stacked navigation buttons.
- **Position:** Leftmost column.
- **Dimensions:** `flex: 1 0 180px; max-width: 100%; padding: 24px 16px; border-radius: 24px; gap: 6px;` (content-box → ≥ `212px` outer width). Auto-stretches vertically to match row height. Each tab button: `min-height: 44px; padding: 0 14px; border-radius: 14px; border: 0;`. Logo padding: `0 10px 18px`.
- **Colours:** Container `#141414`, logo `#fff`. Active tab: bg `#F5B8DA`, text `#141414`. Inactive tab: bg `#141414`, text `#fff`.
- **Typography:** Logo `Pacifico, cursive`, `28px`. Tab buttons inherit `Manrope`, `16px`, `text-align: left`.
- **Behaviour:** Clicking any tab sets `state.tab = name`. Only updates button active styling and the `<header>` subtitle (`tabNote`). Does **not** swap the page body — all Home widgets remain visible.
- **Relationships:** Controls `tab` highlight and `Header` subtitle (`tabNote`).

---

## 3. Main Header (`<header>`)
- **Appearance:** Greeting heading with a single-line status note directly beneath it (transparent, sits directly on gingham background).
- **Position:** Top of `<main>`.
- **Dimensions:** Auto width/height; `h1` `margin: 0`, `p` `margin: 6px 0 0`.
- **Colours:** `#141414`.
- **Typography:** `<h1>`: `Pacifico, cursive`, `font-weight: 400`, `font-size: 38px`. `<p>`: `Manrope`, inherited size/weight.
- **Behaviour:** Display-only; text reacts to `tab` and completed habit count `n`.
  - When `tab === 'Home'`: `"{n} of 8 little things done today."`
  - Otherwise: `"{tab} screen comes next. This mockup shows Home."`
- **Relationships:** Reads `state.tab` (from Sidebar) and `n` (from Daily Checklist).

---

## 4. Streak Card (`<section>`)
- **Appearance:** Dark rounded card showing heading, large yellow pixel-font streak count, motivational note, and weekly summary line.
- **Position:** Main Column, Row 1, left slot.
- **Dimensions:** `flex: 1 1 180px; padding: 20px; border-radius: 22px;`.
- **Colours:** Background `#141414`, text `#fff`, streak metric `#F5D867`.
- **Typography:** `<h2>`: `18px` bold (`margin: 0`). Metric: `'Pixelify Sans', monospace`, `48px`. Note 1: `margin: 0 0 12px`. Note 2: `margin: 0`.
- **Behaviour:** Display-only (not clickable), dynamically computed from `n` and `secs`:
  - `streak`: `n >= 4 ? 7 : 6` (`"{streak} days"`)
  - `streakNote`: `n >= 4 ? 'Today counts. Keep glowing!' : 'Tick 4 things to keep it going.'`
  - `weekHours`: `(14 + s.secs / 3600).toFixed(1)`
  - `weekThings`: `35 + n`
- **Relationships:** Reacts live to **Daily Checklist** (`n`) and **Study Timer** (`secs`).

---

## 5. Weekly Line Graph Card (`<section>`)
- **Appearance:** White rounded card with title and a clean pink polyline chart plotting 7 daily habit totals (`Sat`–`Thu` + `Today`).
- **Position:** Main Column, Row 1, right slot.
- **Dimensions:** `flex: 2 1 300px; padding: 20px; border-radius: 22px;`. SVG `viewBox="0 0 420 150"`, `width: 100%; height: auto`.
- **Colours:** Card `#fff`, heading/dots/labels `#141414`, line stroke `#e07ab5` (`stroke-width: 4`, round cap & join).
- **Typography:** `<h2>`: `18px` bold (`margin: 0 0 12px`). SVG labels: `font-size: 13`, `text-anchor: middle`, `y: 144`.
- **Behaviour:** Display-only SVG (`role="img"` with dynamic `aria-label`). No tooltips, hover effects, or clicks.
  - Static prior points: `Sat: 5 (30,55)`, `Sun: 4 (90,68)`, `Mon: 7 (150,29)`, `Tue: 6 (210,42)`, `Wed: 8 (270,16)`, `Thu: 5 (330,55)` (`r=5`).
  - Dynamic today point: `x=390`, `y = 120 - n * 13`, `r=7`.
- **Relationships:** Reacts live to **Daily Checklist** (`n`).

---

## 6. Study Timer Card (`<section>`)
- **Appearance:** Pastel blue rounded card with heading, large pixel digital clock `00:00:00`, and dark pill toggle button.
- **Position:** Main Column, Row 2, left slot.
- **Dimensions:** `flex: 1 1 240px; padding: 20px; border-radius: 22px;`. Button: `min-height: 44px; padding: 0 22px; border-radius: 99px; border: 0;`.
- **Colours:** Card `#B6CBEA`, heading/clock `#141414`, button bg `#141414`, button text `#fff`.
- **Typography:** `<h2>`: `18px` bold (`margin: 0`). Clock: `'Pixelify Sans', monospace`, `52px`, `margin: 8px 0`. Button: inherits `Manrope`.
- **Behaviour:** Clicking button toggles `running` and starts/clears a `1000ms` `setInterval` incrementing `secs` by 1. Label switches between `'Start studying'` and `'Stop studying'`. Stopping keeps elapsed `secs`; restarting resumes counting. No reset control. Interval cleared in `componentWillUnmount()`.
- **Relationships:** Feeds `secs` into **Streak Card** (`weekHours`).

---

## 7. Water Tracker Card (`<section>`)
- **Appearance:** Pastel yellow rounded card with heading showing litres progress and 10 rounded-bottom cup buttons wrapping across rows (6 + 4 at 1280px).
- **Position:** Main Column, Row 2, right slot.
- **Dimensions:** `flex: 1 1 240px; padding: 20px; border-radius: 22px;`. Cups wrapper: `flex; flex-wrap: wrap; gap: 8px`. Each cup: `width: 44px; height: 48px; border: 2px solid #141414; border-radius: 6px 6px 16px 16px;`.
- **Colours:** Card `#F5D867`, heading `#141414`, filled cup `#B6CBEA`, empty cup `#fff`, borders `#141414`.
- **Typography:** `<h2>`: `18px` bold (`margin: 0 0 12px`).
- **Behaviour:** Initial state `water: 3` (`0.75 of 2.5 L`). Clicking cup `i` (0-indexed) sets `water` to `i` if `water === i + 1` (toggles off top filled cup), otherwise sets `water` to `i + 1`. Each cup = `0.25 L`. Accessible `aria-label`: `"Set water to {i+1} glasses"`.
- **Relationships:** Self-contained; does not affect Streak, Mochi, Coins, or Weekly Graph.

---

## 8. Daily Checklist Card — "Today’s little things" (`<section>`)
- **Appearance:** Full-width white card with pink dashed border, pixel heading, and responsive grid of 8 soft-cream/pink habit toggle buttons prefixed with heart glyphs (`♡` / `♥`).
- **Position:** Main Column, Row 3.
- **Dimensions:** Full `<main>` width, `padding: 20px; border-radius: 22px; border: 2px dashed #e07ab5;`. Grid: `repeat(auto-fit, minmax(210px, 1fr))`, `gap: 8px`. Each button: `min-height: 48px; border-radius: 14px; padding: 0 14px; border: 0;`.
- **Colours:** Card `#fff`, dashed border `#e07ab5`, heading/button text `#141414`, unchecked bg `#FBF5E6`, checked bg `#F5B8DA`.
- **Typography:** `<h2>`: `'Pixelify Sans', monospace`, `24px`, bold, `margin: 0 0 10px`. Buttons: inherit `Manrope`, `text-align: left`.
- **Behaviour:** Clicking toggles `state.done[i]` independently and sets `aria-pressed`. Mark switches between `♡` and `♥`.
  - Exact 8 labels: `Supplements`, `Morning serum`, `Lip balm`, `Night skincare`, `Read 30 minutes`, `Study session`, `Write journal`, `No screens before bed`.
- **Relationships:** Primary state driver across the entire page — updates **Header** (`tabNote`), **Streak Card** (`streak`, `streakNote`, `weekThings`), **Weekly Graph** (`todayY`, `linePoints`, `chartLabel`), and **Mochi Card** (`happy`/`calm` eyes, `mood`, `coins`).

---

## 9. Internship Roadmap Card (`<section>`)
- **Appearance:** Olive green rounded card listing 4 technical topics with cream horizontal progress tracks, solid black fill bars (sharp right edge), and percentage labels.
- **Position:** Main Column, Row 4 (bottom of main column).
- **Dimensions:** Full `<main>` width, `padding: 20px; border-radius: 22px; gap: 10px;`. Row gap: `12px`. Topic label: `width: 120px`. Track: `flex: 1; height: 14px; border-radius: 9px; overflow: hidden;`. Fill: `height: 14px; width: {{p.pct}};`. Percent label: `width: 40px`.
- **Colours:** Card `#9BAE64`, track `#FBF5E6`, fill `#141414`, text `#141414`.
- **Typography:** `<h2>`: `18px` bold (`margin: 0`). Labels/percents: inherit `Manrope`.
- **Behaviour:** **Purely visual / hardcoded static data** (`SQL 60%`, `Python 75%`, `Statistics 40%`, `System design 15%`). No interactions.
- **Relationships:** Independent of all component state.

---

## 10. Right-Side Column (`<aside>`)
- **Appearance:** Vertical container holding Mochi and Tonight cards.
- **Position:** Rightmost column.
- **Dimensions:** `flex: 1 1 270px; width: 272px; height: 848px; gap: 16px; display: flex; flex-direction: column;`.
- **Colours / Typography:** Transparent wrapper; inherits page font/colour.
- **Behaviour:** Layout container only.
- **Relationships:** Contains Mochi Card and Tonight Card.

---

## 11. Mochi Card (`<section>`)
- **Appearance:** Pastel pink rounded card, centered script title, white minimalist cat face SVG with pink blush cheeks, bold mood line, and pixel coin count.
- **Position:** Right Column, top.
- **Dimensions:** `padding: 20px; border-radius: 22px; text-align: center;`. SVG `viewBox="0 0 200 170"`, `width: 100%; max-width: 220px`.
- **Colours:** Card `#F5B8DA`, cat fill `#fff`, cat strokes/eyes/mouth `#141414`, blush cheeks `#F5B8DA`, text `#141414`.
- **Typography:** `<h2>`: `Pacifico, cursive`, `font-weight: 400`, `font-size: 28px`, `margin: 0`. Mood `<p>`: `Manrope`, `font-weight: 600`, `margin: 6px 0`. Coins `<div>`: `'Pixelify Sans', monospace`, `20px`.
- **Behaviour:** Display-only SVG (no click/pet interaction). Dynamically reflects habit count `n`:
  - `n < 4`: dot eyes, `"Tick 4 things to make me smile."`
  - `4 <= n < 8`: smiling arc eyes, `"So happy with you!"`
  - `n === 8`: smiling arc eyes, `"Purring. A perfect day!"`
  - Coins: `n * 5` (`"{coins} coins"`).
- **Relationships:** Driven strictly by **Daily Checklist** (`n`).

---

## 12. Tonight's Reminder Card (`<section>`)
- **Appearance:** White rounded card with heading and 3 colour-coded rounded reminder rows.
- **Position:** Right Column, below Mochi.
- **Dimensions:** `padding: 20px; border-radius: 22px; gap: 10px;`. Each pill: `border-radius: 12px; padding: 12px;`.
- **Colours:** Card `#fff`, text `#141414`. Pill 1: `#F5D867`. Pill 2: `#B6CBEA`. Pill 3: `#F5B8DA`.
- **Typography:** `<h2>`: `18px` bold (`margin: 0`). Pills: inherit `Manrope`.
- **Behaviour:** **Purely visual / hardcoded static text** (`<div>` elements, not buttons or checkboxes):
  1. `9:30 pm: check in with Mochi`
  2. `10:00 pm: screens off`
  3. `11:00 pm: sleep`
- **Relationships:** Independent of all component state.
