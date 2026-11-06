import { getIndicatorOffset } from '../config/constants';

/**
 * Counts the sector boundaries (sticks) that have passed the indicator at a given wheel rotation.
 *
 * While the wheel turns clockwise this value increases by exactly one each time a stick
 * crosses the indicator, so comparing it between animation frames tells whether the
 * indicator should "tick". It works on raw (unrounded) angles and is independent of where
 * the spin started.
 */
export const getBoundaryCrossingIndex = (rotation: number, sectorsLength: number): number => {
  const degreesPerSector = 360 / sectorsLength;
  return Math.floor((rotation - getIndicatorOffset()) / degreesPerSector);
};
