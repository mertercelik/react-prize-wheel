import type { Sector } from '../src';

/** Deterministic PRNG (mulberry32) so statistical tests never flake. */
export const createSeededRandom = (seed: number) => {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

export const makeSectors = (count: number, prefix = 'Prize'): Sector[] =>
  Array.from({ length: count }, (_, i) => ({ id: i + 1, label: `${prefix} ${i + 1}` }));

export const normalize = (angle: number) => ((angle % 360) + 360) % 360;

const WHEEL_CENTER = 365;

/** Tip of the win indicator, taken from the indicator path in PrizeWheel.tsx. */
export const INDICATOR_TIP = { x: 614.4, y: 218 };

export const angleOf = (x: number, y: number) =>
  (Math.atan2(y - WHEEL_CENTER, x - WHEEL_CENTER) * 180) / Math.PI;

/**
 * Finds the sector under the indicator using only the rendered SVG paths and the wheel
 * rotation. Independent from the library's own angle math.
 */
export const sectorIndexAtIndicatorFromDom = (
  container: HTMLElement,
  rotation: number,
  indicatorAngle: number,
): number[] => {
  const paths = Array.from(container.querySelectorAll('.prize-wheel__sector-path'));
  const hits: number[] = [];

  paths.forEach((path, index) => {
    const d = path.getAttribute('d') ?? '';
    const numbers = d.match(/-?\d+(\.\d+)?(e-?\d+)?/g)?.map(Number) ?? [];
    // M cx,cy L x1,y1 A r,r 0 largeArc,1 x2,y2 Z
    const [, , x1, y1, , , , , , x2, y2] = numbers;
    const start = angleOf(x1, y1);
    const span = normalize(angleOf(x2, y2) - start) || 360;
    const offsetInSector = normalize(indicatorAngle - rotation - start);
    if (offsetInSector < span) hits.push(index);
  });

  return hits;
};
