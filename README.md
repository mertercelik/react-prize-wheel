# React Prize Wheel

[![npm version](https://img.shields.io/npm/v/@mertercelik/react-prize-wheel)](https://www.npmjs.com/package/@mertercelik/react-prize-wheel)
[![CI](https://github.com/mertercelik/react-prize-wheel/actions/workflows/ci.yml/badge.svg)](https://github.com/mertercelik/react-prize-wheel/actions/workflows/ci.yml)
[![license](https://img.shields.io/npm/l/@mertercelik/react-prize-wheel)](./LICENSE)

A customizable, animated prize wheel component for React, written in TypeScript.

- Weighted random results, or a result decided by your backend
- Smooth GSAP animation with a ticking win indicator
- 2 to 24 sectors, fully customizable colors, borders, text and shadows
- Responsive SVG, works with SSR
- React 18 and React 19, ESM and CommonJS, full type definitions

## Demo

[Live Demo](https://mertercelik.github.io/react-prize-wheel/)

## Installation

```bash
npm install @mertercelik/react-prize-wheel
```

```bash
yarn add @mertercelik/react-prize-wheel
```

```bash
pnpm add @mertercelik/react-prize-wheel
```

Requires `react` and `react-dom` 18 or 19. [GSAP](https://gsap.com) is installed automatically as a dependency.

## Quick Start

```tsx
import { useRef } from 'react';
import { PrizeWheel } from '@mertercelik/react-prize-wheel';
import type { Sector, PrizeWheelRef } from '@mertercelik/react-prize-wheel';
import '@mertercelik/react-prize-wheel/style.css';

const sectors: Sector[] = [
  { id: 1, label: 'Prize 1', probability: 10 },
  { id: 2, label: 'Prize 2', probability: 20 },
  { id: 3, label: 'Prize 3', probability: 15 },
  { id: 4, label: 'Prize 4', probability: 5 },
];

function App() {
  const wheelRef = useRef<PrizeWheelRef>(null);

  const handleSpinEnd = (sector: Sector) => {
    console.log('Winner:', sector.label);
  };

  return (
    <div>
      <PrizeWheel ref={wheelRef} sectors={sectors} onSpinEnd={handleSpinEnd} />
      <button onClick={() => wheelRef.current?.spin()}>Spin the Wheel</button>
    </div>
  );
}
```

Don't forget the stylesheet import. The wheel fills the width of its container, so set the size on a
wrapper element (for example `<div style={{ maxWidth: 480 }}>`).

## Choosing the Winner

### Random, with probabilities

`spin()` picks the winner with a weighted random selection based on each sector's `probability`.

Probabilities are relative weights. They don't need to add up to 100:

```tsx
const sectors: Sector[] = [
  { id: 1, label: 'Common', probability: 50 }, // 50 / 100 = 50%
  { id: 2, label: 'Uncommon', probability: 30 }, // 30%
  { id: 3, label: 'Rare', probability: 15 }, // 15%
  { id: 4, label: 'Legendary', probability: 5 }, // 5%
];
```

- A sector without `probability` has a weight of **1**
- `probability: 0` means the sector is never picked randomly (it can still be forced, see below)
- If every sector has `probability: 0`, every sector is equally likely

### Decided by your backend

For real prizes, decide the result on your server and pass the sector `id` to `spin()`. The wheel
lands on that sector and `onSpinEnd` receives it:

```tsx
import { useRef, useState } from 'react';
import { PrizeWheel } from '@mertercelik/react-prize-wheel';
import type { Sector, PrizeWheelRef } from '@mertercelik/react-prize-wheel';

function BackendWheel({ sectors }: { sectors: Sector[] }) {
  const wheelRef = useRef<PrizeWheelRef>(null);
  // Blocks new requests from the click until the wheel stops, so one click is one prize
  const [busy, setBusy] = useState(false);

  const handleSpin = async () => {
    setBusy(true);
    try {
      const response = await fetch('/api/spin', { method: 'POST' });
      const { sectorId } = await response.json();
      wheelRef.current?.spin(sectorId);
    } catch (error) {
      setBusy(false);
      console.error(error);
    }
  };

  return (
    <>
      <PrizeWheel ref={wheelRef} sectors={sectors} onSpinEnd={() => setBusy(false)} />
      <button onClick={handleSpin} disabled={busy}>
        Spin
      </button>
    </>
  );
}
```

Make sure your server returns an `id` that exists in `sectors`. Numbers and strings match each other
(`3` finds the sector with id `"3"` and the other way around), and an exact match always wins. If no
sector has the given id, a warning is logged and the wheel lands on a random sector instead, which
would not match the prize your server decided.

## API Reference

### Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `sectors` | `Sector[]` | **required** | Sectors of the wheel, clockwise starting at 12 o'clock. 2 to 24 items |
| `onSpinStart` | `() => void` | - | Called when a spin starts |
| `onSpinEnd` | `(sector: Sector) => void` | - | Called when the wheel stops, with the winning sector |
| `duration` | `number` | `4` | Spin duration in seconds. Must be greater than 0 |
| `minSpins` | `number` | `5` | Minimum number of full turns per spin |
| `maxSpins` | `number` | `8` | Maximum number of full turns per spin. Must be `>= minSpins` |

#### Colors

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `wheelColors` | `string[]` | `['#1592e8', '#14c187']` | Sector colors, applied in order and repeated around the wheel |
| `frameColor` | `string` | `'#ddd'` | Outer frame |
| `sticksColor` | `string` | `'#ddd'` | Pegs between the sectors |
| `borderColor` | `string` | `'#ddd'` | Sector borders |
| `textColor` | `string` | `'#fff'` | Sector text |
| `middleColor` | `string` | `'#ddd'` | Center circle |
| `middleDotColor` | `string` | `'#bbb'` | Dot in the center circle |
| `winIndicatorColor` | `string` | `'#ddd'` | Win indicator (pointer) |
| `winIndicatorDotColor` | `string` | `'#bbb'` | Dot on the win indicator |

The first and the last sector are neighbors. They get the same color when the number of sectors
divided by the number of colors leaves a remainder of 1: with two colors that is any odd number of
sectors, with three colors 4, 7, 10, ... sectors. Choose a number of colors that avoids it, for
example 4 colors for 7 sectors.

#### Styling

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `borderWidth` | `number` | `2` | Sector border width in screen pixels. `0` hides the borders |
| `textFontSize` | `number` | `18` | Sector text size in SVG units. The wheel is 730 units wide, so the text scales with it |

Sector text is displayed in uppercase and wrapped onto several lines when needed.

#### Shadows

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `wheelShadowColor` | `string` | `'#000'` | Wheel shadow color |
| `wheelShadowOpacity` | `number` | `0.15` | Wheel shadow opacity (0 to 1) |
| `middleShadowColor` | `string` | `'#000'` | Center circle shadow color |
| `middleShadowOpacity` | `number` | `0.2` | Center circle shadow opacity (0 to 1) |
| `indicatorShadowColor` | `string` | `'#000'` | Win indicator shadow color |
| `indicatorShadowOpacity` | `number` | `0.22` | Win indicator shadow opacity (0 to 1) |

### Sector

```typescript
interface Sector {
  id: number | string;
  label: string;
  probability?: number;
  text?: string;
}
```

| Property | Type | Required | Description |
|----------|------|----------|-------------|
| `id` | `number \| string` | Yes | Unique identifier, used by `spin(winningSectorId)` |
| `label` | `string` | Yes | Name of the sector, displayed when `text` is not set |
| `probability` | `number` | No | Relative weight for random selection. Default: `1` |
| `text` | `string` | No | Text displayed on the sector. Default: `label` |

`onSpinEnd` receives the same sector object you passed in `sectors`, so you can add your own fields
(for example a prize code) and read them back.

### Ref

```typescript
interface PrizeWheelRef {
  spin: (winningSectorId?: number | string) => void;
  isSpinning: boolean;
}
```

| Member | Description |
|--------|-------------|
| `spin()` | Spins to a random sector, using the probabilities |
| `spin(winningSectorId)` | Spins to the sector with this `id` |
| `isSpinning` | `true` while a spin is in progress |

Calls to `spin()` while the wheel is already spinning are ignored.

The ref is set once the wheel is mounted, so you can spin right away from an effect. It keeps the same
object between renders and always uses the latest props. Callback refs work too, including a state
setter (`ref={setWheel}`).

## Behavior Details

- The wheel turns clockwise for a whole number of turns between `minSpins` and `maxSpins`, then
  stops at a random point inside the winning sector, never right on an edge.
- The sector under the indicator when the wheel stops is always the one passed to `onSpinEnd`.
- If `sectors` changes during a spin, the wheel finishes with the sectors it started with. The new
  sectors are shown when it stops.
- If the component unmounts during a spin, the animation stops and `onSpinEnd` is not called.
- If React hides the wheel with `<Activity>` during a spin, the spin pauses and continues when the
  wheel is visible again.

### Validation

These configurations throw an error during render:

| Configuration | Error message |
|---------------|---------------|
| Fewer than 2 or more than 24 sectors | `Sector count must be between 2 and 24` |
| `minSpins` greater than `maxSpins` | `minSpins cannot be greater than maxSpins` |
| `duration` of 0 or less | `duration must be greater than 0` |

These problems only log a `[PrizeWheel]` warning in the console, and the wheel keeps working:

- Duplicate sector ids (`spin(id)` uses the first match)
- Negative or non-finite `probability` (treated as `0`)
- Fractional, negative or non-finite `minSpins` / `maxSpins` (rounded to whole turns inside the range; negatives count as 0; defaults are used for non-finite values)
- Non-finite `duration` (the default is used)
- Empty `wheelColors` (the default colors are used)

## Examples

### Spin Button with State

```tsx
import { useRef, useState } from 'react';
import { PrizeWheel } from '@mertercelik/react-prize-wheel';
import type { Sector, PrizeWheelRef } from '@mertercelik/react-prize-wheel';
import '@mertercelik/react-prize-wheel/style.css';

function App() {
  const wheelRef = useRef<PrizeWheelRef>(null);
  const [isSpinning, setIsSpinning] = useState(false);
  const [winner, setWinner] = useState<Sector | null>(null);

  const handleSpinStart = () => {
    setIsSpinning(true);
    setWinner(null);
  };

  const handleSpinEnd = (sector: Sector) => {
    setIsSpinning(false);
    setWinner(sector);
  };

  return (
    <div>
      <PrizeWheel
        ref={wheelRef}
        sectors={sectors}
        onSpinStart={handleSpinStart}
        onSpinEnd={handleSpinEnd}
      />
      <button onClick={() => wheelRef.current?.spin()} disabled={isSpinning}>
        {isSpinning ? 'Spinning...' : 'Spin the Wheel'}
      </button>
      {winner && <p>Winner: {winner.label}</p>}
    </div>
  );
}
```

### Full Customization

```tsx
<PrizeWheel
  ref={wheelRef}
  sectors={sectors}
  onSpinStart={handleSpinStart}
  onSpinEnd={handleSpinEnd}
  duration={6}
  minSpins={4}
  maxSpins={4}
  frameColor="#ffd700"
  middleColor="#ffd700"
  middleDotColor="#8b7500"
  winIndicatorColor="#ffd700"
  winIndicatorDotColor="#8b7500"
  sticksColor="#ffd700"
  wheelColors={['#0a1d3f', '#0a2249']}
  borderColor="#ffd700"
  borderWidth={3}
  textColor="#ffffff"
  textFontSize={20}
  wheelShadowColor="#000"
  wheelShadowOpacity={0.2}
  middleShadowColor="#000"
  middleShadowOpacity={0.25}
  indicatorShadowColor="#000"
  indicatorShadowOpacity={0.3}
/>
```

## Next.js and SSR

The wheel is rendered on the server, and it can spin once the page has hydrated.

With the App Router, use it from a Client Component. You need one anyway for the ref and the
callbacks:

```tsx
'use client';

import { useRef } from 'react';
import { PrizeWheel } from '@mertercelik/react-prize-wheel';
import type { Sector, PrizeWheelRef } from '@mertercelik/react-prize-wheel';
import '@mertercelik/react-prize-wheel/style.css';

export function Wheel({ sectors }: { sectors: Sector[] }) {
  const wheelRef = useRef<PrizeWheelRef>(null);

  return (
    <>
      <PrizeWheel ref={wheelRef} sectors={sectors} onSpinEnd={(sector) => console.log(sector)} />
      <button onClick={() => wheelRef.current?.spin()}>Spin</button>
    </>
  );
}
```

With the Pages Router, the stylesheet can be imported once in `pages/_app.tsx`.

## Styling

Import `@mertercelik/react-prize-wheel/style.css` once in your app. The stylesheet only targets the
component's own class names.

Every part of the wheel has a class name you can target:

| Class | Element |
|-------|---------|
| `prize-wheel-container` | Wrapper `div` |
| `prize-wheel-svg` | The `svg` element |
| `prize-wheel__wheel` | Rotating group (frame, pegs and sectors) |
| `prize-wheel__frame` | Outer frame |
| `prize-wheel__sticks`, `prize-wheel__stick` | Pegs between the sectors |
| `prize-wheel__sectors`, `prize-wheel__sector` | Sector groups |
| `prize-wheel__sector-path`, `prize-wheel__sector-text` | Sector shape and text |
| `prize-wheel__middle`, `prize-wheel__middle-circle`, `prize-wheel__middle-dot` | Center circle |
| `prize-wheel__indicator`, `prize-wheel__indicator-pointer`, `prize-wheel__indicator-dot` | Win indicator |

Don't set `transform` on `prize-wheel__wheel` or `prize-wheel__indicator`: they are animated by GSAP.

The unprefixed class names of earlier versions (`wheel`, `frame`, `sticks`, `sectors`, `middle`,
`wheelMiddle`, `active`, `winIndicator`) are still rendered but deprecated, and will be removed in
the next major version.

## TypeScript

All types are included. Every prop is documented with JSDoc, so descriptions and defaults show up in
your editor.

```typescript
import type { Sector, PrizeWheelProps, PrizeWheelRef } from '@mertercelik/react-prize-wheel';
```

## Browser Support

Current versions of Chrome, Edge, Firefox and Safari. The package is compiled to ES2020.

## Development

Requires Node.js 22.22.2+, 24.15+ or 26+. `.nvmrc` selects the latest LTS release.

```bash
npm install
npm run dev          # demo app with hot reload
npm test             # unit and component tests
npm run lint
npm run typecheck
npm run build        # library build into dist/
npm run test:dist    # tests the built files in dist/
npm run build:demo   # GitHub Pages demo into docs/
npm run verify       # lint, tests, build, built-package tests and package checks (runs before npm publish)
```

See [ARCHITECTURE.md](./ARCHITECTURE.md) for how the component works and [CHANGELOG.md](./CHANGELOG.md)
for the release history.

## Contributing

Contributions are welcome. Please open an issue or submit a pull request, and run `npm run verify`
before submitting.

## Credits

The wheel SVG design is based on the work by [Soma Szoboszlai](https://codepen.io/szsoma/pen/bYEXGx).
Animations are powered by [GSAP](https://gsap.com).

## License

[MIT](./LICENSE) © Mert Ercelik. The notice for the wheel design by Soma Szoboszlai (MIT) is in
[NOTICE](./NOTICE). GSAP is a separate dependency with its own
[standard license](https://gsap.com/standard-license).
