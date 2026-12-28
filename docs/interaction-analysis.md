# Interaction Analysis — Ananya's Room (Home)

Extracted from `<script type="text/x-dc" data-dc-script="">` (`class Component extends DCLogic`) inside `Main.html`.

---

## 1. Component State Model

All state is **in-memory only** — refreshing or closing the page resets everything. There is no `localStorage`, API call, backend sync, or animation.

```js
state = {
  done: {},       // { [habitIndex: 0..7]: boolean } — all start falsy
  water: 3,       // integer 0..10 (initial: 3 glasses = 0.75 L)
  secs: 0,        // elapsed study seconds (integer >= 0)
  running: false, // whether study timer interval is active
  tab: 'Home'     // active sidebar tab name string
};
```

Derived helper values recalculated on every render:
- `n = habits.filter((h) => h.done).length` (integer `0..8`)
- `todayY = 120 - n * 13` (integer `16..120`)
- `streak = n >= 4 ? 7 : 6`
- `weekThings = 35 + n`
- `weekHours = (14 + s.secs / 3600).toFixed(1)`
- `litres = (s.water * 0.25).toFixed(2)`
- `coins = n * 5`

---

## 2. Interactive Elements (Live State Logic)

### A. Sidebar Tab Buttons (7 buttons)
- **Trigger:** `onClick` → `this.setState({ tab: name })`.
- **Visual change:** Active button swaps to `background: #F5B8DA; color: #141414`; previously active reverts to `background: #141414; color: #fff`.
- **Side effect:** Updates `<header>` `<p>` text:
  - `'Home'` → `"{n} of 8 little things done today."`
  - Any other tab → `"{tab} screen comes next. This mockup shows Home."`
- **Limitation:** Does **not** hide/replace the Home dashboard or navigate routes.

### B. Study Timer Toggle Button
- **Trigger:** `onClick` → `this.toggleTimer()`.
- **Logic:**
  - If `running` is `true`: `clearInterval(this.timer)`, set `running: false`. Elapsed `secs` is preserved.
  - If `running` is `false`: start `setInterval(() => this.setState((s) => ({ secs: s.secs + 1 })), 1000)`, set `running: true`.
  - Cleanup: `componentWillUnmount()` calls `clearInterval(this.timer)`.
- **Visual changes:**
  - Button label flips between `'Start studying'` and `'Stop studying'`.
  - Clock updates every second as `HH:MM:SS` (`pad` to 2 digits).
  - Streak card's `weekHours` updates live (`(14 + secs / 3600).toFixed(1)`).
- **Limitations:** No reset button, no session history/log, no Pomodoro break mode, no persistence.

### C. Water Glass Buttons (10 buttons)
- **Trigger:** `onClick` → `this.setState({ water: s.water === i + 1 ? i : i + 1 })`.
- **Logic:**
  - Clicking an empty glass fills all glasses up through that glass (`i + 1`).
  - Clicking the highest currently filled glass empties it (`i`), letting users step down by 1.
  - Clicking a lower filled glass sets the level down to that glass (`i + 1`).
- **Visual changes:** Glasses `0..water-1` fill `#B6CBEA`; remaining glasses fill `#fff`. Heading reads `"Water: {litres} of 2.5 L"`.
- **Accessibility:** Each button has `aria-label="Set water to {i+1} glasses"`.
- **Limitation:** Does not affect Streak, Coins, Mochi, or Weekly Graph.

### D. Daily Checklist Habit Buttons (8 buttons)
- **Trigger:** `onClick` → `this.setState({ done: { ...s.done, [i]: !s.done[i] } })`.
- **Accessibility:** `aria-pressed` reflects boolean `!!s.done[i]`.
- **Visual & cascading side effects (all driven by `n`):**

| Target Component | When `n < 4` | When `4 <= n < 8` | When `n === 8` |
| --- | --- | --- | --- |
| Clicked habit button | `♡`, `#FBF5E6` | `♥`, `#F5B8DA` | `♥`, `#F5B8DA` |
| Header note (on `Home`) | `{n} of 8 little things done today.` | `{n} of 8 little things done today.` | `8 of 8 little things done today.` |
| Streak value | `6 days` | `7 days` | `7 days` |
| Streak note | `Tick 4 things to keep it going.` | `Today counts. Keep glowing!` | `Today counts. Keep glowing!` |
| Streak weekly count | `35 + n` | `35 + n` | `43` |
| Weekly chart `Today` dot | `y = 120 - n * 13` (120→81) | `y = 120 - n * 13` (68→29) | `y = 16` |
| Weekly chart `aria-label` | Ends with `today {n}` | Ends with `today {n}` | Ends with `today 8` |
| Mochi eyes | Dot circles (`calm: true`) | Happy arcs (`happy: true`) | Happy arcs (`happy: true`) |
| Mochi mood text | `Tick 4 things to make me smile.` | `So happy with you!` | `Purring. A perfect day!` |
| Mochi coins | `n * 5` (`0`–`15`) | `n * 5` (`20`–`35`) | `40 coins` |

---

## 3. Visual-Only / Static Elements (No Interaction in `Main.html`)

| Element | Details |
| --- | --- |
| Page background gingham | Static CSS linear-gradients |
| Sidebar brand (`my room ✿`) | Static `<div>`, not a home link |
| Greeting headline (`Good morning, Ananya`) | Hardcoded text (does not change by time of day) |
| Streak card | Display-only (no click-through or history modal) |
| Weekly line graph | Static prior 6 days (`Sat`–`Thu` hardcoded as `5, 4, 7, 6, 8, 5`; `Fri` absent). No hover tooltip or click |
| Internship roadmap (all 4 bars) | Hardcoded `SQL 60%`, `Python 75%`, `Statistics 40%`, `System design 15%`. No click, edit, or increment |
| Mochi SVG illustration | Not clickable/pettable; no animation beyond instant dot↔arc eye swap at `n = 4` |
| Tonight reminders (all 3 pills) | Plain `<div>` elements; cannot be checked off, snoozed, edited, or dismissed |
| Button hover states | None defined (`cursor: pointer` only; `:focus-visible` shows `3px solid #8a2b63`) |
| CSS transitions / keyframes | None defined |
| Link hover (`a:hover { color: #8a2b63 }`) | Defined in `<helmet>` CSS, unused (no `<a>` elements present) |

---

## 4. Interactive State Dependency Diagram

```mermaid
flowchart LR
  Tab["Sidebar tabs (7)"] -->|state.tab| Header["Header subtitle"]
  Habits["Daily checklist (8)"] -->|state.done -> n| Header
  Habits -->|n >= 4 threshold & 35 + n| Streak["Streak card"]
  Habits -->|todayY = 120 - n * 13| Chart["Weekly line graph"]
  Habits -->|happy/calm, mood, n * 5| Mochi["Mochi card"]
  Timer["Study timer button"] -->|state.secs -> weekHours| Streak
  Water["Water glasses (10)"] -->|state.water -> litres| WaterTitle["Water card heading"]
```
