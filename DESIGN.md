---
name: LiveHealthy
description: A weight-category check that places you among 2,111 surveyed people and shows the vote behind the answer.
colors:
  bg: "#0b1a3d"
  card: "#12244f"
  raised: "#1a2d5c"
  ink: "#eaf0ff"
  ink-2: "#a9b8dc"
  mute: "#8fa0c8"
  dot: "#9cc0ff"
  accent: "#ffb38a"
  light:
    bg: "#eef2fa"
    card: "#f8faff"
    raised: "#e1e8f5"
    ink: "#0b1a3d"
    ink-2: "#34466f"
    mute: "#56658a"
    dot: "#1f4fa8"
    accent: "#b8532a"
typography:
  display: { family: "Cormorant Garamond", weight: 500 }
  text: { family: "Mona Sans", weights: [400, 500, 600] }
  figures: { family: "Spline Sans Mono", weight: 500, use: "numbers only" }
rounded: { pill: "height / 2", control: 10, card: 16, panel: 20 }
spacing: [4, 8, 12, 16, 20, 24, 32, 40, 48, 56, 72, 96, 112]
---

# LiveHealthy design

## Dials

Reading this as: a single-purpose health tool for curious adults, in a calm, exact, night-glacier language.

| Dial | Value | Why |
| --- | --- | --- |
| Variance | 5 | Split layouts and one full-bleed hero, never three equal cards |
| Motion | 7 | Scroll-driven sequences explain the model; everything else stays still |
| Density | 4 | Generous sections; the check panel is the only dense surface |

## The idea in one sentence

LiveHealthy shows where you stand among 2,111 real people, and the 46 votes behind it.

## Colour

- One navy ramp for every surface: `bg`, `card`, `raised`. Text in three roles: `ink`, `ink-2`, `mute`.
- `dot` is the ice blue of data: every survey point, bar and tree.
- `accent` (alpenglow) marks only what is yours: your dot, your category, the highlighter under your result. Nothing else uses it.
- The footer image is baked to the navy and snow duotone, so its sky is the page colour.
- Light theme follows the system setting; the footer stays navy in both.

## Type

- Cormorant Garamond 500 for headings only. Mona Sans for all interface text. Spline Sans Mono for numbers, never for labels.
- Sentence case everywhere. Headlines stay within two lines.

## Signature

The mark is seven dots on a dial with one ringed in alpenglow: seven categories, one is yours. The same ringed dot is you on every chart.

## Components

- **Buttons:** pills. Primary is `ink` on `on-ink`; secondary is `raised` with a hairline; quiet is a hairline only.
- **`<lh-dial>`:** a form-associated rotary input for numbers. Drag, arrow keys, or "Type it" for an exact value.
- **Choice pills:** native radios styled as pills, in label-left, options-right rows.
- **Gauge:** seven bands on a semicircle, one dot per tree vote, a needle on your category.
- **Tray:** native `<dialog>` that rises from the bottom for "Why this result".

## Motion

Motion follows Benji Taylor's Family values: purposeful, directional, and richer where a feature is used rarely.

- Only `transform` and `opacity` animate. One easing curve, `cubic-bezier(0.22, 1, 0.36, 1)`.
- Steps in the check slide in the direction you move. Votes drop into the gauge on a 28 ms stagger.
- Scroll-driven sections use CSS scroll timelines only, never a scroll listener. Write `animation-timeline` in its own rule, apart from the other animation properties, or the CSS minifier folds it into an `animation` shorthand that browsers reject.
- `prefers-reduced-motion` turns every sequence into a static, fully drawn layout. So does a browser without scroll timelines.
- The footer does not move.

## Do and don't

- Do take every number on the page from the model or a cited source.
- Do keep alpenglow for the person's own result.
- Don't add a second accent, a gradient between hues, glows, or emoji.
- Don't use mono type for labels or captions.
