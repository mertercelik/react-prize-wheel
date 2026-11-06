import { describe, expect, it } from 'vitest';
import { assertValidProps, getPropWarnings } from '../src/core/config/validation';
import { normalizeAngle, normalizeSpinRange } from '../src/core/config/utils';
import { makeSectors } from './helpers';

const base = { sectors: makeSectors(4), duration: 4, minSpins: 5, maxSpins: 8, wheelColors: ['#000', '#fff'] };

describe('assertValidProps', () => {
  // These messages are part of the 1.1 behavior and must not change.
  it.each([
    [{ sectors: makeSectors(1) }, 'Sector count must be between 2 and 24'],
    [{ sectors: makeSectors(25) }, 'Sector count must be between 2 and 24'],
    [{ minSpins: 9, maxSpins: 8 }, 'minSpins cannot be greater than maxSpins'],
    [{ duration: 0 }, 'duration must be greater than 0'],
    [{ duration: -1 }, 'duration must be greater than 0'],
  ])('throws for %o', (override, message) => {
    expect(() => assertValidProps({ ...base, ...override })).toThrow(message);
  });

  it('accepts the supported limits', () => {
    expect(() => assertValidProps({ ...base, sectors: makeSectors(2) })).not.toThrow();
    expect(() => assertValidProps({ ...base, sectors: makeSectors(24) })).not.toThrow();
    expect(() => assertValidProps({ ...base, minSpins: 3, maxSpins: 3 })).not.toThrow();
  });
});

describe('getPropWarnings', () => {
  it('returns nothing for a valid configuration', () => {
    expect(getPropWarnings(base)).toEqual([]);
  });

  it('reports duplicate ids', () => {
    const sectors = [...makeSectors(3), { id: 2, label: 'Again' }];
    expect(getPropWarnings({ ...base, sectors })).toEqual([expect.stringContaining('Duplicate sector id "2"')]);
  });

  it('reports invalid probabilities', () => {
    const sectors = [
      { id: 'a', label: 'A', probability: -1 },
      { id: 'b', label: 'B', probability: Number.NaN },
      { id: 'c', label: 'C', probability: 0 },
    ];
    const warnings = getPropWarnings({ ...base, sectors });
    expect(warnings).toHaveLength(2);
    expect(warnings[0]).toContain('"a"');
    expect(warnings[1]).toContain('"b"');
  });

  it('reports unusable numeric props and empty colors', () => {
    expect(getPropWarnings({ ...base, duration: Number.NaN })).toHaveLength(1);
    expect(getPropWarnings({ ...base, minSpins: 2.5, maxSpins: 4 })).toHaveLength(1);
    expect(getPropWarnings({ ...base, minSpins: -1, maxSpins: 4 })).toHaveLength(1);
    expect(getPropWarnings({ ...base, maxSpins: Number.POSITIVE_INFINITY })).toHaveLength(1);
    expect(getPropWarnings({ ...base, wheelColors: [] })).toHaveLength(1);
  });
});

describe('utils', () => {
  it('normalizeAngle maps to [0, 360)', () => {
    expect(normalizeAngle(0)).toBe(0);
    expect(normalizeAngle(360)).toBe(0);
    expect(normalizeAngle(-30)).toBe(330);
    expect(normalizeAngle(725)).toBe(5);
    expect(normalizeAngle(-725)).toBe(355);
  });

  it('normalizeSpinRange produces a whole, non-negative, ordered range', () => {
    expect(normalizeSpinRange(5, 8)).toEqual({ min: 5, max: 8 });
    expect(normalizeSpinRange(2.5, 3.5)).toEqual({ min: 3, max: 3 });
    expect(normalizeSpinRange(2.2, 2.8)).toEqual({ min: 3, max: 3 });
    expect(normalizeSpinRange(-3, 2)).toEqual({ min: 0, max: 2 });
    expect(normalizeSpinRange(Number.NaN, Number.NaN)).toEqual({ min: 5, max: 8 });
    expect(normalizeSpinRange(10, Number.POSITIVE_INFINITY)).toEqual({ min: 10, max: 10 });
  });
});
