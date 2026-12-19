# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.2.1] - 2026-12-19

This release has no breaking changes.

### Fixed

- A wheel that starts spinning on mount (`spin()` called in an effect) never stopped in React
  StrictMode, which is enabled in development by Vite and Next.js templates. This was a regression in
  1.2.0
- The wheel stayed in the spinning state forever when React's `<Activity>` hid it during a spin. The
  spin now pauses and continues when the wheel is visible again
- Using a state setter as ref (`ref={setWheel}`) crashed with "Maximum update depth exceeded". The ref
  now keeps the same object between renders
- `spin("3")` did not find a sector with the id `3` (and the other way around) and landed on a random
  sector. Numbers and strings now match each other; an exact match still wins
- Server rendering could cause a hydration mismatch warning, because JavaScript engines calculate the
  last digits of the sector coordinates differently. Coordinates are now rounded to four decimals

### Changed

- `LICENSE` contains only the MIT license, so that tools can detect it, and the year is corrected to
  2025. The notice for the wheel design by Soma Szoboszlai moved to the new `NOTICE` file, which is
  included in the npm package
- Updated the npm description and keywords
- Updated the development dependencies, including security fixes (Vite, cross-spawn, minimatch, semver).
  They are not part of the published package

## [1.2.0] - 2026-11-06

This release has no breaking changes. The public API, the import paths, the names of the existing
files in `dist/` and the look of the wheel are unchanged.

### Added

- React 19 support (`peerDependencies`: `react` / `react-dom` `^18.0.0 || ^19.0.0`)
- `wheelColors` accepts any number of colors (and readonly arrays). With two colors, the first and
  the last sector get the same color when the sector count is odd; another number of colors can
  avoid it (see "Colors" in the README)
- Prefixed CSS class names on the parts of the wheel (`prize-wheel__wheel`, `prize-wheel__sector`,
  `prize-wheel__indicator`, ...) as stable styling hooks
- Console warnings (`[PrizeWheel] ...`, logged once each) for configuration problems the wheel can
  recover from: duplicate sector ids, negative or non-finite probabilities, fractional, negative or
  non-finite `minSpins` / `maxSpins`, non-finite `duration`, empty `wheelColors`
- JSDoc for every prop and type, shown in editor IntelliSense
- Separate type declarations for CommonJS consumers (`dist/index.d.cts`) and a `./package.json` export
- `sideEffects` field so bundlers can tree-shake the package
- `CHANGELOG.md` is now included in the npm package
- Test suite (Vitest + Testing Library) and GitHub Actions CI (Node 22 / 24 / 26 and React 18)

### Changed

- GSAP is no longer bundled into the package. It is imported from the `gsap` dependency, which
  shrinks the ESM build from 109 KB to 12 KB and avoids shipping two copies of GSAP to apps that
  also use it
- `ref.current.isSpinning` now updates as soon as a spin starts or ends instead of after the next
  re-render
- `onSpinStart` / `onSpinEnd` always call the latest callback passed as a prop, even if it changes
  during a spin
- If the `sectors` prop changes during a spin, the wheel finishes the spin with the sectors it started
  with and shows the new sectors when it stops. The visual result always matches the reported winner
- The stylesheet only targets `prize-wheel` prefixed class names. It no longer applies global `.wheel`
  and `.active` rules to elements of the host application
- Development tooling: Vite 8, TypeScript 6, ESLint 10 (flat config), Vitest 5

### Deprecated

- Unprefixed class names (`wheel`, `frame`, `sticks`, `sectors`, `middle`, `wheelMiddle`, `active`,
  `winIndicator`). They are still rendered next to the new ones and will be removed in 2.0.0

### Fixed

- Fractional `minSpins` / `maxSpins` (for example `2.5`) could stop the wheel on a different sector
  than the one reported in `onSpinEnd`. Full turns are now always whole numbers
- A sector with `probability: 0` could still be selected in rare floating-point edge cases
- Negative and non-finite (for example `NaN`) probabilities distorted the random selection. They are
  now treated as `0`
- Calling `spin()` twice in the same tick restarted the animation and fired `onSpinStart` twice
- The win indicator could tick while no peg was passing it, for example on the first frame of every
  spin after the first one
- Calling `spin()` before the wheel was mounted could leave the component stuck in the spinning state
- Demo: setting Min Spins above Max Spins crashed the page
- Demo: the wheel moved down when the result appeared, changing the sector count discarded edited
  labels and weights, and the settings were not fully usable with a keyboard or screen reader
- README: the default `probability` is `1` (it was documented as `10`), and `spin(winningSectorId)` is
  now documented

## [1.1.0] - 2026-03-04

### Added

- Backend-determined winner support via `spin(winningSectorId)` parameter
- Input validation for `minSpins > maxSpins` configuration
- Input validation for `duration <= 0`
- Zero-probability safeguard with uniform random fallback
- SVG accessibility attributes (`role="img"`, `aria-label`)

### Fixed

- Fixed `probability: 0` being treated as `probability: 1` due to `||` operator (replaced with `??`)
- Fixed fallback return in probability selector always favoring first sector
- Fixed potential animation conflict when spin is triggered during an active spin (previous timeline is now killed)
- Consolidated duplicate `onComplete` callbacks (timeline-level and tween-level) into a single handler

## [1.0.2] - 2025-11-27

### Fixed

- Fixed wheel rotation wobble issue with odd-numbered sectors

## [1.0.1] - 2025-11-05

### Fixed

- Fixed package name in README installation instructions
- Fixed import paths in all code examples
- Added missing CSS import in documentation examples

## [1.0.0] - 2025-11-04

### Added

- Initial release of React Prize Wheel component
- Customizable prize wheel with 20+ configuration props
- Probability-based winning system with weighted random selection
- Smooth GSAP-powered animations with configurable duration
- TypeScript support with full type definitions
- Ref API for programmatic control (spin method and isSpinning state)
- Event callbacks (onSpinStart, onSpinEnd)
- Comprehensive color customization (9 color props)
- Shadow customization (3 shadow colors with opacity control)
- Border and text styling options
- Responsive SVG-based rendering
- ESM and CommonJS bundle support
- Professional documentation (README, ARCHITECTURE, LICENSE)

### Credits

- SVG wheel design based on work by Soma Szoboszlai
- Original CodePen: https://codepen.io/szsoma/pen/bYEXGx

### Technical Details

- React 18+ peer dependency
- GSAP 3.12+ for animations
- TypeScript 5.6+ for development
- Vite for building and bundling
- Supports 2-24 sectors
- Sector count validation
- Immutable state updates
- Hardware-accelerated transforms
