import { describe, expect, it, vi } from 'vitest';
import { getSectorWeight, selectWinningSector } from '../src/core/algorithms/probabilitySelector';
import type { Sector } from '../src';
import { createSeededRandom } from './helpers';

const sector = (id: number, probability?: number): Sector => ({ id, label: `S${id}`, probability });

const sample = (sectors: Sector[], runs: number, seed = 123) => {
  vi.spyOn(Math, 'random').mockImplementation(createSeededRandom(seed));
  const counts = new Array<number>(sectors.length).fill(0);
  for (let i = 0; i < runs; i++) counts[selectWinningSector(sectors)]++;
  return counts;
};

describe('getSectorWeight', () => {
  it('defaults to 1 when probability is not set', () => {
    expect(getSectorWeight(sector(1))).toBe(1);
  });

  it.each([0, -5, Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY])(
    'treats %s as 0',
    (probability) => {
      expect(getSectorWeight(sector(1, probability))).toBe(0);
    },
  );

  it('keeps positive finite values', () => {
    expect(getSectorWeight(sector(1, 0.25))).toBe(0.25);
    expect(getSectorWeight(sector(1, 40))).toBe(40);
  });
});

describe('selectWinningSector', () => {
  it('follows the relative weights', () => {
    const sectors = [sector(1, 50), sector(2, 30), sector(3, 15), sector(4, 5)];
    const runs = 200_000;
    const counts = sample(sectors, runs);

    [0.5, 0.3, 0.15, 0.05].forEach((expected, i) => {
      expect(counts[i] / runs).toBeCloseTo(expected, 2);
    });
  });

  it('gives sectors without probability a weight of 1', () => {
    const sectors = [sector(1, 3), sector(2), sector(3)];
    const runs = 100_000;
    const counts = sample(sectors, runs);
    expect(counts[0] / runs).toBeCloseTo(0.6, 2);
    expect(counts[1] / runs).toBeCloseTo(0.2, 2);
    expect(counts[2] / runs).toBeCloseTo(0.2, 2);
  });

  it('never selects a zero-probability sector', () => {
    const sectors = [sector(1, 0), sector(2, 1), sector(3, 0), sector(4, 2), sector(5, 0)];
    const counts = sample(sectors, 50_000);
    expect(counts[0]).toBe(0);
    expect(counts[2]).toBe(0);
    expect(counts[4]).toBe(0);
    expect(counts[1] + counts[3]).toBe(50_000);
  });

  // Regression: 1.1.0 returned the first sector when Math.random() returned exactly 0, even with probability 0.
  it('does not select a leading zero-probability sector when Math.random() returns 0', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0);
    expect(selectWinningSector([sector(1, 0), sector(2, 1)])).toBe(1);
  });

  // Regression: 1.1.0 fell back to the last sector on floating-point leftovers, even with probability 0.
  it('does not select a trailing zero-probability sector when Math.random() is close to 1', () => {
    vi.spyOn(Math, 'random').mockReturnValue(1 - Number.EPSILON);
    const sectors = [sector(1, 0.1), sector(2, 0.2), sector(3, 0.3), sector(4, 0)];
    expect(selectWinningSector(sectors)).toBe(2);
  });

  it('maps the edges of each slice to the right sector', () => {
    const sectors = [sector(1, 1), sector(2, 1), sector(3, 2)]; // slices: [0,1) [1,2) [2,4)
    const at = (r: number) => {
      vi.spyOn(Math, 'random').mockReturnValue(r);
      return selectWinningSector(sectors);
    };
    expect(at(0)).toBe(0);
    expect(at(0.2499)).toBe(0);
    expect(at(0.25)).toBe(1);
    expect(at(0.4999)).toBe(1);
    expect(at(0.5)).toBe(2);
    expect(at(0.9999)).toBe(2);
  });

  it('ignores negative and invalid probabilities', () => {
    const sectors = [sector(1, -10), sector(2, Number.NaN), sector(3, 1)];
    const counts = sample(sectors, 10_000);
    expect(counts).toEqual([0, 0, 10_000]);
  });

  it('falls back to uniform selection when every probability is 0', () => {
    const sectors = [sector(1, 0), sector(2, 0), sector(3, 0), sector(4, 0)];
    const runs = 100_000;
    const counts = sample(sectors, runs);
    counts.forEach((count) => expect(count / runs).toBeCloseTo(0.25, 2));
  });
});
