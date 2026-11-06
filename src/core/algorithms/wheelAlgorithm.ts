import { WHEEL_CONSTANTS } from '../config/constants';
import { getRandomInt, normalizeAngle, normalizeSpinRange } from '../config/utils';

export interface WheelCalculation {
  /** Absolute GSAP rotation (degrees) the wheel has to be animated to. */
  totalRotation: number;
  /** Angle on the wheel (relative to the wheel itself) that ends up under the indicator. */
  targetAngle: number;
  /** Wheel rotation, normalized to [0, 360), that puts `targetAngle` under the indicator. */
  wheelRotationNeeded: number;
  /** Extra rotation in [0, 360) on top of the full turns. */
  rotationDelta: number;
  /** Center angle of the winning sector. */
  sectorCenterAngle: number;
  /** Random offset from the sector center, keeping `SAFE_ZONE` away from the edges. */
  randomOffset: number;
  /** Number of full turns. Always an integer. */
  spins: number;
}

/** Center angle of a sector, in wheel coordinates. */
export const getSectorCenterAngle = (sectorIndex: number, sectorsLength: number): number => {
  const degreesPerSector = 360 / sectorsLength;
  return WHEEL_CONSTANTS.FIRST_SECTOR_START + sectorIndex * degreesPerSector + degreesPerSector / 2;
};

/** Index of the sector under the indicator for a given wheel rotation. */
export const getSectorIndexAtRotation = (rotation: number, sectorsLength: number): number => {
  const degreesPerSector = 360 / sectorsLength;
  const angleUnderIndicator = WHEEL_CONSTANTS.INDICATOR_ANGLE - rotation;
  const index = Math.floor(
    normalizeAngle(angleUnderIndicator - WHEEL_CONSTANTS.FIRST_SECTOR_START) / degreesPerSector,
  );
  return Math.min(index, sectorsLength - 1);
};

/**
 * Calculates the rotation that lands the wheel on the given sector.
 *
 * The wheel always turns clockwise, starting from `currentRotation`, by a whole number of
 * turns in [minSpins, maxSpins] plus the extra angle needed to bring a random point of the
 * winning sector under the indicator.
 */
export const calculateWheelRotation = (
  winningSectorIndex: number,
  sectorsLength: number,
  currentRotation: number,
  minSpins: number,
  maxSpins: number,
): WheelCalculation => {
  const degreesPerSector = 360 / sectorsLength;
  const sectorCenterAngle = getSectorCenterAngle(winningSectorIndex, sectorsLength);

  const maxOffset = Math.max(0, degreesPerSector / 2 - WHEEL_CONSTANTS.SAFE_ZONE);
  const randomOffset = -maxOffset + Math.random() * (2 * maxOffset);

  const targetAngle = normalizeAngle(sectorCenterAngle + randomOffset);
  const wheelRotationNeeded = normalizeAngle(WHEEL_CONSTANTS.INDICATOR_ANGLE - targetAngle);
  const rotationDelta = normalizeAngle(wheelRotationNeeded - normalizeAngle(currentRotation));

  const range = normalizeSpinRange(minSpins, maxSpins);
  const spins = getRandomInt(range.min, range.max);
  const totalRotation = currentRotation + spins * 360 + rotationDelta;

  return {
    totalRotation,
    targetAngle,
    wheelRotationNeeded,
    rotationDelta,
    sectorCenterAngle,
    randomOffset,
    spins,
  };
};
