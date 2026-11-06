import { describe, expect, it, vi } from 'vitest';
import {
  calculateWheelRotation,
  getSectorCenterAngle,
  getSectorIndexAtRotation,
} from '../src/core/algorithms/wheelAlgorithm';
import { WHEEL_CONSTANTS } from '../src/core/config/constants';
import { angleOf, createSeededRandom, INDICATOR_TIP, normalize } from './helpers';

const SECTOR_COUNTS = Array.from({ length: 23 }, (_, i) => i + 2); // 2..24

describe('geometry', () => {
  it('INDICATOR_ANGLE matches the tip of the indicator drawn in the SVG', () => {
    expect(Math.abs(angleOf(INDICATOR_TIP.x, INDICATOR_TIP.y) - WHEEL_CONSTANTS.INDICATOR_ANGLE)).toBeLessThan(1.5);
  });

  it.each([
    // [sectors, sector under the indicator when the wheel is not rotated]
    [2, 0], // sector 0 spans -90°..90°
    [4, 0], // -90°..0°
    [8, 1], // -45°..0°
    [12, 1], // -60°..-30°
    [24, 3], // -45°..-30°
  ])('getSectorIndexAtRotation(0, %i) is sector %i', (count, expected) => {
    expect(getSectorIndexAtRotation(0, count)).toBe(expected);
  });

  it('a clockwise turn of one sector brings the previous sector under the indicator', () => {
    for (const count of SECTOR_COUNTS) {
      const degreesPerSector = 360 / count;
      const atRest = getSectorIndexAtRotation(0.5, count);
      expect(getSectorIndexAtRotation(0.5 + degreesPerSector, count)).toBe((atRest - 1 + count) % count);
    }
  });

  it('getSectorCenterAngle returns the middle of each sector', () => {
    expect(getSectorCenterAngle(0, 4)).toBe(-45);
    expect(getSectorCenterAngle(3, 4)).toBe(225);
  });
});

describe('calculateWheelRotation', () => {
  it('lands every sector of every supported wheel size under the indicator', () => {
    const random = createSeededRandom(42);
    vi.spyOn(Math, 'random').mockImplementation(random);

    for (const count of SECTOR_COUNTS) {
      const degreesPerSector = 360 / count;

      for (let index = 0; index < count; index++) {
        for (let attempt = 0; attempt < 25; attempt++) {
          const currentRotation = random() * 100_000 - 50_000;
          const result = calculateWheelRotation(index, count, currentRotation, 5, 8);

          expect(getSectorIndexAtRotation(result.totalRotation, count)).toBe(index);

          // Never closer than SAFE_ZONE to a sector edge
          const angleUnderIndicator = normalize(
            WHEEL_CONSTANTS.INDICATOR_ANGLE - result.totalRotation - WHEEL_CONSTANTS.FIRST_SECTOR_START,
          );
          const positionInSector = angleUnderIndicator - index * degreesPerSector;
          expect(positionInSector).toBeGreaterThanOrEqual(WHEEL_CONSTANTS.SAFE_ZONE - 1e-6);
          expect(positionInSector).toBeLessThanOrEqual(degreesPerSector - WHEEL_CONSTANTS.SAFE_ZONE + 1e-6);
        }
      }
    }
  });

  it('always turns clockwise by minSpins..maxSpins full turns plus less than one turn', () => {
    const random = createSeededRandom(7);
    vi.spyOn(Math, 'random').mockImplementation(random);

    for (let attempt = 0; attempt < 2_000; attempt++) {
      const count = 2 + Math.floor(random() * 23);
      const index = Math.floor(random() * count);
      const current = random() * 10_000;
      const result = calculateWheelRotation(index, count, current, 3, 6);
      const travelled = result.totalRotation - current;

      expect(Number.isInteger(result.spins)).toBe(true);
      expect(result.spins).toBeGreaterThanOrEqual(3);
      expect(result.spins).toBeLessThanOrEqual(6);
      expect(result.rotationDelta).toBeGreaterThanOrEqual(0);
      expect(result.rotationDelta).toBeLessThan(360);
      expect(travelled).toBeCloseTo(result.spins * 360 + result.rotationDelta, 6);
    }
  });

  it('can produce every whole number of turns in the range', () => {
    const seen = new Set<number>();
    const random = createSeededRandom(1);
    vi.spyOn(Math, 'random').mockImplementation(random);
    for (let i = 0; i < 500; i++) seen.add(calculateWheelRotation(0, 8, 0, 5, 8).spins);
    expect([...seen].sort()).toEqual([5, 6, 7, 8]);
  });

  it('handles the extreme values of Math.random()', () => {
    for (const value of [0, 0.999999999999]) {
      vi.spyOn(Math, 'random').mockReturnValue(value);
      for (const count of SECTOR_COUNTS) {
        for (let index = 0; index < count; index++) {
          const result = calculateWheelRotation(index, count, 1234.5, 5, 8);
          expect(getSectorIndexAtRotation(result.totalRotation, count)).toBe(index);
        }
      }
    }
  });

  // Regression: 1.1.0 used fractional turns as-is, so 2.5 turns shifted the result by 180°.
  it('still lands on the right sector with fractional minSpins / maxSpins', () => {
    const random = createSeededRandom(3);
    vi.spyOn(Math, 'random').mockImplementation(random);

    for (const [min, max] of [
      [2.5, 3.5],
      [0.3, 0.7],
      [1.2, 4.9],
    ]) {
      for (let attempt = 0; attempt < 200; attempt++) {
        const count = 2 + Math.floor(random() * 23);
        const index = Math.floor(random() * count);
        const result = calculateWheelRotation(index, count, random() * 5_000, min, max);
        expect(Number.isInteger(result.spins)).toBe(true);
        expect(getSectorIndexAtRotation(result.totalRotation, count)).toBe(index);
      }
    }
  });

  it('turns less than one full turn when minSpins and maxSpins are 0', () => {
    const result = calculateWheelRotation(3, 8, 100, 0, 0);
    expect(result.spins).toBe(0);
    expect(result.totalRotation - 100).toBeLessThan(360);
    expect(getSectorIndexAtRotation(result.totalRotation, 8)).toBe(3);
  });
});
