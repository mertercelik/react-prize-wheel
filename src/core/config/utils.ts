import { DEFAULTS } from './constants';

/** Maps any angle to the range [0, 360). */
export const normalizeAngle = (angle: number): number => {
  return ((angle % 360) + 360) % 360;
};

/** Random integer in the inclusive range [min, max]. Both bounds must be integers. */
export const getRandomInt = (min: number, max: number): number => {
  return Math.floor(Math.random() * (max - min + 1)) + min;
};

/**
 * Turns the `minSpins` / `maxSpins` props into a safe integer range.
 *
 * Full turns must be whole numbers: a fractional turn (e.g. 2.5 × 360°) would shift the
 * landing position away from the selected sector. Negative values are clamped to 0 and
 * non-finite values fall back to the defaults.
 */
export const normalizeSpinRange = (
  minSpins: number,
  maxSpins: number,
): { min: number; max: number } => {
  const min = Number.isFinite(minSpins) ? Math.max(0, Math.ceil(minSpins)) : DEFAULTS.minSpins;
  const rawMax = Number.isFinite(maxSpins) ? Math.floor(maxSpins) : DEFAULTS.maxSpins;
  return { min, max: Math.max(min, rawMax) };
};
