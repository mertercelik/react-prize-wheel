# Architecture

## Credits

The SVG wheel design is based on work by Soma Szoboszlai.
Original CodePen: https://codepen.io/szsoma/pen/bYEXGx

## Project Structure

```
react-prize-wheel/
├── src/
│   ├── components/
│   │   ├── PrizeWheel/
│   │   │   ├── PrizeWheel.tsx          # Component: props, ref API, spin lifecycle, SVG markup
│   │   │   ├── PrizeWheel.css          # Component styles (prefixed class names only)
│   │   │   └── index.ts
│   │   └── generators/
│   │       └── sectorGenerator.tsx     # Sector paths, text and pegs
│   ├── core/
│   │   ├── algorithms/
│   │   │   ├── probabilitySelector.ts  # Weighted random selection
│   │   │   ├── wheelAlgorithm.ts       # Landing rotation, sector under the indicator
│   │   │   └── indicatorAlgorithm.ts   # When the indicator ticks
│   │   ├── animations/
│   │   │   └── index.ts                # GSAP timeline of the indicator tick
│   │   └── config/
│   │       ├── constants.ts            # Geometry constants and prop defaults
│   │       ├── utils.ts                # Angle and spin range helpers
│   │       └── validation.ts           # Prop errors and warnings
│   ├── hooks/
│   │   └── useWheelAnimation.ts        # Owns the GSAP animations
│   ├── types/
│   │   └── index.ts                    # Public types (Sector, PrizeWheelProps, PrizeWheelRef)
│   └── index.ts                        # Package entry point
├── tests/                              # Vitest test suite (tests/package: built package)
├── demo/                               # Demo app (npm run dev)
├── docs/                               # Built demo, served by GitHub Pages
└── dist/                               # Library build output (published to npm)
    ├── index.js                        # ESM bundle
    ├── index.cjs                       # CommonJS bundle
    ├── index.d.ts                      # Types for ESM consumers
    ├── index.d.cts                     # Types for CommonJS consumers
    └── style.css                       # Component styles
```

The package entry point only exports `PrizeWheel` and the types `Sector`, `PrizeWheelProps` and
`PrizeWheelRef`. Everything else is internal.

## Layers

1. **Component** (`PrizeWheel.tsx`): reads props, validates them, exposes the ref API, runs the
   spin lifecycle and renders the SVG.
2. **Generation** (`generators/`): pure functions that turn sectors into SVG elements.
3. **Animation** (`hooks/useWheelAnimation.ts`, `core/animations/`): the only code that talks to GSAP.
4. **Logic** (`core/algorithms/`, `core/config/`): plain functions without React or GSAP, unit
   tested in isolation.

## Geometry

The SVG `viewBox` is `0 0 730 730` and the wheel center is `(365, 365)`. Angles follow SVG
conventions: 0° points to 3 o'clock and angles grow clockwise (the y axis points down), so a
positive GSAP `rotation` turns the wheel clockwise.

| Constant | Value | Meaning |
|----------|-------|---------|
| `FIRST_SECTOR_START` | `-90°` | Sector 0 starts at 12 o'clock, the next sectors follow clockwise |
| `INDICATOR_ANGLE` | `-31°` | Angle the tip of the win indicator points at (about 2 o'clock) |
| `SAFE_ZONE` | `2°` | Minimum distance between the landing point and a sector edge |

Sector `i` of `n` covers the angles `FIRST_SECTOR_START + i·d` to `FIRST_SECTOR_START + (i+1)·d`,
where `d = 360 / n`. The pegs (sticks) sit on the sector edges.

When the wheel is rotated by `R`, a point drawn at angle `θ` appears at `θ + R`. The point under the
indicator is therefore at angle `INDICATOR_ANGLE − R` on the wheel (`getSectorIndexAtRotation`).

The wheel group contains an invisible circle of radius 360 so that its bounding box is always
centered on `(365, 365)`. GSAP rotates around the bounding box center (`transformOrigin: 50% 50%`),
so this keeps the rotation centered for every sector count.

Sector coordinates are rounded to four decimals. JavaScript engines return slightly different last
digits for `Math.sin` / `Math.cos`, and without rounding the server and the browser could render
different markup, which React reports as a hydration mismatch.

## Spin Lifecycle

```
ref.spin(id?)
  │
  ├─ already spinning, or wheel not mounted? ────► ignored
  │
  ├─ resolve the winner
  │    id given and found  → that sector (exact match first, then compared as text: 3 = "3")
  │    id given, not found → console warning, then weighted random
  │    no id               → selectWinningSector (weighted random)
  │
  ├─ calculateWheelRotation → target rotation
  ├─ GSAP tween to the target rotation (power3.out, `duration` seconds)
  │    onUpdate: tick the indicator each time a peg passes it
  │
  ├─ isSpinning = true, snapshot the sectors (rendered until the spin ends)
  ├─ onSpinStart()
  │
  └─ tween complete
       ├─ clear the snapshot, isSpinning = false
       └─ onSpinEnd(winning sector)
```

### State

| State | Kind | Purpose |
|-------|------|---------|
| `isSpinningRef` | ref | Re-entrancy guard and value of `ref.current.isSpinning`. A ref (not state) so it is correct immediately, even for two `spin()` calls in the same tick |
| `spinningSectors` | state | Sectors the running spin started with. Rendered instead of the `sectors` prop until the spin ends, so the visual result always matches `onSpinEnd` |
| `latestRef` | ref | `spin` and `onSpinEnd` of the latest render. The ref handle is created once and reads them from here, so it never uses old props and a callback that changes during a spin is still called. Updated in a layout effect, before the layout effects of the parent |
| `spinTween`, `indicatorTimeline` | refs (hook) | GSAP animations, killed when the effect is cleaned up |
| `resumeSpin` | ref (hook) | Continues the running spin from where it was killed. `null` when no spin is running |

The ref handle has a stable identity on purpose. With a new handle on every render, React would call a
callback ref on every render, and `ref={setWheel}` (a state setter) would be an infinite loop.

React can clean up effects and run them again without unmounting the component: StrictMode does it once
after mounting (development only), `<Activity>` does it when it hides and shows its children. The
cleanup has to kill the animations, so when the effect runs again and finds a spin without a tween, it
calls `resumeSpin`. Otherwise the wheel would stay in the spinning state forever.

The starting rotation of each spin is read from GSAP (`gsap.getProperty(wheel, 'rotation')`) instead
of being tracked separately, so the calculation always starts from what is on screen.

## Algorithms

### Weighted Random Selection (`probabilitySelector.ts`)

```
weight(sector) = sector.probability ?? 1, or 0 if negative / not finite
total          = sum of weights

if total is 0:
  return a uniformly random sector

r = random() × total                         // r ∈ [0, total)
for each sector with weight > 0:
  if r < weight: return sector
  r -= weight
return the last sector with weight > 0       // floating-point leftover only
```

Zero-weight sectors are skipped entirely, so they can never be returned, not even when `random()`
returns exactly 0 or rounding leaves a small remainder at the end.

### Landing Rotation (`wheelAlgorithm.ts`)

```
d          = 360 / n
center     = FIRST_SECTOR_START + i·d + d/2           // center of the winning sector i
offset     = random in [−(d/2 − SAFE_ZONE), +(d/2 − SAFE_ZONE)]
target     = normalize(center + offset)               // wheel angle that must end under the indicator
needed     = normalize(INDICATOR_ANGLE − target)      // wheel rotation (mod 360) that achieves it
delta      = normalize(needed − normalize(current))   // extra rotation in [0, 360)
spins      = random integer in [minSpins, maxSpins]
total      = current + spins·360 + delta
```

`total ≡ needed (mod 360)`, so the wheel always stops with `target` under the indicator, and it
always turns clockwise. `spins` must be a whole number, otherwise the remainder of the fractional
turn would move the landing point to another sector. `normalizeSpinRange` therefore rounds
`minSpins` up and `maxSpins` down, clamps negatives to 0 and replaces non-finite values with the
defaults.

### Indicator Tick (`indicatorAlgorithm.ts`)

A peg is under the indicator when `R ≡ INDICATOR_ANGLE − FIRST_SECTOR_START (mod d)`. The number of
pegs that have passed the indicator at rotation `R` is:

```
crossings(R) = floor((R − (INDICATOR_ANGLE − FIRST_SECTOR_START)) / d)
```

The hook stores `crossings(start)` when the spin starts and, on every animation frame, plays the
indicator tick when `crossings(R)` increased. The tick animation only restarts once it is past 15%
(`INDICATOR_PROGRESS_THRESHOLD`), so it stays readable when the wheel is fast.

## Validation

`validation.ts` separates two kinds of problems:

- **Errors** (`assertValidProps`): configurations the wheel cannot render or spin. They are thrown
  during render with the same messages as in 1.1.0 (the sector count check exists since 1.0.0):
  sector count outside 2–24, `minSpins > maxSpins`, `duration <= 0`.
- **Warnings** (`getPropWarnings`): problems the wheel recovers from (duplicate ids, invalid
  probabilities, fractional, negative or non-finite spin counts, non-finite duration, empty colors).
  They are logged once per message from an effect, never during render.

## Build

The library is built with Vite in library mode (`vite.config.ts`):

- **Formats**: ESM (`index.js`) and CommonJS (`index.cjs`), compiled to ES2020
- **Externals**: `react`, `react-dom` and `gsap` are not bundled. `gsap` is a regular dependency
  that the consumer's bundler resolves, so apps that also use GSAP ship it only once. The source
  must import it as `import { gsap } from 'gsap'`: with the default import, the CommonJS build
  receives the whole module object instead of `gsap` and crashes on mount
  (`tests/package/bundle.test.ts` guards this)
- **Types**: `vite-plugin-dts` bundles the declarations into one self-contained file, written as
  `index.d.ts` (ESM) and `index.d.cts` (CommonJS). `package.json` `exports` points each condition to
  the matching file
- **CSS**: extracted to `style.css`, exported as `@mertercelik/react-prize-wheel/style.css`
- **No `"use client"` banner**: bundlers such as Vite warn about module-level directives in every
  consumer build, and the component is only useful inside a Client Component anyway (ref and
  callbacks)

The demo is built separately (`vite build --mode demo`) into `docs/` for GitHub Pages.

`npm run check:package` runs [publint](https://publint.dev) and
[Are the Types Wrong?](https://arethetypeswrong.github.io) on the packed tarball.

## Testing

Tests live in `tests/` and run with Vitest and Testing Library in jsdom (`ssr.test.tsx` runs in plain
Node.js):

| File | Covers |
|------|--------|
| `wheelAlgorithm.test.ts` | Every sector of every wheel size (2–24) lands under the indicator, safe zone, whole turns, extreme random values, geometry constants against the SVG |
| `probabilitySelector.test.ts` | Distribution of the weights (seeded random), zero/negative/invalid probabilities, slice boundaries |
| `indicatorAlgorithm.test.ts` | One tick per peg crossing, compared with a brute-force simulation |
| `validation.test.ts` | Error messages, warnings, helpers |
| `PrizeWheel.test.tsx` | Rendering, ref API, callbacks, forced winners, re-entrancy, spinning again from `onSpinEnd`, sector changes during a spin, unmount, spinning on mount, StrictMode, `<Activity>` |
| `ssr.test.tsx` | Server rendering without a DOM, identical markup in engines with different `Math.sin` / `Math.cos` results |
| `package/bundle.test.ts` | The built files: `dist/index.cjs` loaded with `require()` and `dist/index.js` loaded with `import` both render and spin (run with `npm run test:dist` after a build) |

The component tests check where the wheel stopped using only the rendered SVG paths and the final
rotation, independently from the library's own angle math.

CI (`.github/workflows/ci.yml`) runs lint, type checking, tests, both builds, the built-package
tests and the package checks on Node 22, 24 and 26, and runs the type checks and tests again with
React 18.

## Compatibility Policy

The project follows [Semantic Versioning](https://semver.org). The public API is:

- The exports of the package entry point and their types
- The props, their defaults and the ref API
- The import paths `@mertercelik/react-prize-wheel` and `@mertercelik/react-prize-wheel/style.css`
- The error messages listed above
- The documented class names

The unprefixed class names (`wheel`, `frame`, `sticks`, `sectors`, `middle`, `wheelMiddle`,
`active`, `winIndicator`) are deprecated and will be removed in 2.0.0.

## Possible Enhancements

- Respect `prefers-reduced-motion` (opt-in)
- Predefined themes
- Sound effects
