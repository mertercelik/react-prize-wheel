import { describe, expect, it } from 'vitest';
import { getBoundaryCrossingIndex } from '../src/core/algorithms/indicatorAlgorithm';
import { WHEEL_CONSTANTS } from '../src/core/config/constants';
import { createSeededRandom, normalize } from './helpers';

/**
 * Brute force: counts how many times any stick crosses the indicator while the wheel turns
 * from `from` to `to`, by moving the wheel in tiny steps.
 */
const countStickCrossings = (from: number, to: number, sectorsLength: number) => {
  const degreesPerSector = 360 / sectorsLength;
  const indicator = normalize(WHEEL_CONSTANTS.INDICATOR_ANGLE);
  let crossings = 0;

  for (let k = 0; k < sectorsLength; k++) {
    const stickAngle = WHEEL_CONSTANTS.FIRST_SECTOR_START + k * degreesPerSector;
    // Clockwise distance from the stick to the indicator at the start
    const firstHit = normalize(indicator - (stickAngle + from)) || 360;
    const travel = to - from;
    if (travel >= firstHit) crossings += 1 + Math.floor((travel - firstHit) / 360);
  }

  return crossings;
};

/** Simulates animation frames and counts the ticks the hook would trigger. */
const countTicks = (from: number, to: number, sectorsLength: number, frames: number) => {
  let last = getBoundaryCrossingIndex(from, sectorsLength);
  let ticks = 0;
  for (let f = 1; f <= frames; f++) {
    const rotation = from + ((to - from) * f) / frames;
    const current = getBoundaryCrossingIndex(rotation, sectorsLength);
    if (current > last) {
      ticks += current - last;
      last = current;
    }
  }
  return ticks;
};

describe('getBoundaryCrossingIndex', () => {
  it('counts exactly one tick per stick that passes the indicator', () => {
    const random = createSeededRandom(99);

    for (let attempt = 0; attempt < 500; attempt++) {
      const sectorsLength = 2 + Math.floor(random() * 23);
      const from = random() * 20_000;
      const to = from + random() * 3_000;
      expect(countTicks(from, to, sectorsLength, 20_000)).toBe(countStickCrossings(from, to, sectorsLength));
    }
  });

  // Regression: 1.1.0 ticked on the first frame of every spin after the first one.
  it('does not tick when the wheel has not moved past a stick', () => {
    const degreesPerSector = 360 / 8;
    const offset = WHEEL_CONSTANTS.INDICATOR_ANGLE - WHEEL_CONSTANTS.FIRST_SECTOR_START;
    const from = 3_000 * degreesPerSector + offset + 1; // 1° after a stick passed
    expect(countTicks(from, from + degreesPerSector - 2, 8, 100)).toBe(0);
    expect(countTicks(from, from + degreesPerSector, 8, 100)).toBe(1);
  });
});
