import type { Sector } from '../../types';
import { WHEEL_CONSTANTS } from './constants';

interface ValidatedProps {
  sectors: readonly Sector[];
  duration: number;
  minSpins: number;
  maxSpins: number;
  wheelColors: readonly string[];
}

/**
 * Configuration errors that make the wheel unusable. These are thrown during render,
 * with the same messages as in 1.1.0 (the sector count check exists since 1.0.0).
 */
export const assertValidProps = ({
  sectors,
  duration,
  minSpins,
  maxSpins,
}: Omit<ValidatedProps, 'wheelColors'>): void => {
  if (sectors.length < WHEEL_CONSTANTS.MIN_SECTORS || sectors.length > WHEEL_CONSTANTS.MAX_SECTORS) {
    throw new Error('Sector count must be between 2 and 24');
  }

  if (minSpins > maxSpins) {
    throw new Error('minSpins cannot be greater than maxSpins');
  }

  if (duration <= 0) {
    throw new Error('duration must be greater than 0');
  }
};

/**
 * Problems the wheel can recover from. They are reported as console warnings instead of
 * errors so that existing apps keep working.
 */
export const getPropWarnings = ({
  sectors,
  duration,
  minSpins,
  maxSpins,
  wheelColors,
}: ValidatedProps): string[] => {
  const warnings: string[] = [];

  const seenIds = new Set<Sector['id']>();
  for (const sector of sectors) {
    if (seenIds.has(sector.id)) {
      warnings.push(
        `Duplicate sector id "${String(sector.id)}". Sector ids should be unique; spin(winningSectorId) always resolves to the first match.`,
      );
    }
    seenIds.add(sector.id);

    const { probability } = sector;
    if (probability !== undefined && !(Number.isFinite(probability) && probability >= 0)) {
      warnings.push(
        `Sector "${String(sector.id)}" has an invalid probability (${String(probability)}). Probabilities must be finite numbers >= 0; it is treated as 0.`,
      );
    }
  }

  if (!Number.isFinite(duration)) {
    warnings.push(`duration must be a finite number (received ${String(duration)}). Falling back to the default.`);
  }

  if (!Number.isFinite(minSpins) || !Number.isFinite(maxSpins)) {
    warnings.push('minSpins and maxSpins must be finite numbers. Falling back to the defaults.');
  } else if (!Number.isInteger(minSpins) || !Number.isInteger(maxSpins)) {
    warnings.push('minSpins and maxSpins should be whole numbers. They are rounded to the nearest whole turns inside the range.');
  } else if (minSpins < 0) {
    warnings.push('minSpins should not be negative. It is treated as 0.');
  }

  if (wheelColors.length === 0) {
    warnings.push('wheelColors is empty. Falling back to the default colors.');
  }

  return warnings;
};

const emittedWarnings = new Set<string>();

/** Logs each distinct message only once to avoid flooding the console on re-renders. */
export const warnOnce = (message: string): void => {
  if (emittedWarnings.has(message)) return;
  emittedWarnings.add(message);
  console.warn(`[PrizeWheel] ${message}`);
};
