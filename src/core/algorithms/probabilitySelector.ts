import type { Sector } from '../../types';

/**
 * Effective selection weight of a sector.
 *
 * A missing `probability` counts as 1. Zero, negative and non-finite values count as 0,
 * which means the sector is never picked by the random selection.
 */
export const getSectorWeight = (sector: Sector): number => {
  const weight = sector.probability ?? 1;
  return Number.isFinite(weight) && weight > 0 ? weight : 0;
};

/**
 * Weighted random selection. Returns the index of the winning sector.
 *
 * If no sector has a positive weight, every sector is equally likely.
 */
export const selectWinningSector = (sectors: readonly Sector[]): number => {
  const weights = sectors.map(getSectorWeight);
  const totalWeight = weights.reduce((sum, weight) => sum + weight, 0);

  if (!(totalWeight > 0)) {
    return Math.floor(Math.random() * sectors.length);
  }

  // `remaining` is in [0, totalWeight). A sector wins when it falls inside its slice.
  let remaining = Math.random() * totalWeight;
  let lastEligibleIndex = -1;

  for (let i = 0; i < weights.length; i++) {
    const weight = weights[i];
    if (weight === 0) continue;

    lastEligibleIndex = i;
    if (remaining < weight) return i;
    remaining -= weight;
  }

  // Only reachable through floating-point rounding; never returns a zero-weight sector.
  return lastEligibleIndex;
};
