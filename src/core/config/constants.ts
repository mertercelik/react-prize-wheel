/**
 * Geometry of the wheel SVG.
 *
 * Angles use SVG conventions: 0° points to 3 o'clock and angles grow clockwise
 * (the y axis points down). A positive GSAP `rotation` therefore turns the wheel clockwise.
 */
export const WHEEL_CONSTANTS = {
  /** Angle the tip of the win indicator points at (≈ 2 o'clock). */
  INDICATOR_ANGLE: -31,
  /** Angle where the first sector starts (12 o'clock). Sectors follow clockwise. */
  FIRST_SECTOR_START: -90,
  /** Minimum distance, in degrees, kept between the landing point and a sector edge. */
  SAFE_ZONE: 2,
  /** The indicator "tick" animation may restart once it has progressed past this point. */
  INDICATOR_PROGRESS_THRESHOLD: 0.15,
  MIN_SECTORS: 2,
  MAX_SECTORS: 24,
} as const;

export const ANIMATION_CONFIG = {
  INDICATOR_ROTATION_DOWN: -10,
  INDICATOR_TRANSFORM_ORIGIN: '65% 36%',
} as const;

/** Default values of the public props. Documented in README.md. */
export const DEFAULTS = {
  duration: 4,
  minSpins: 5,
  maxSpins: 8,
  wheelColors: ['#1592e8', '#14c187'],
} as const;

/** Wheel rotation at which the first sector boundary sits exactly under the indicator. */
export const getIndicatorOffset = (): number => {
  return WHEEL_CONSTANTS.INDICATOR_ANGLE - WHEEL_CONSTANTS.FIRST_SECTOR_START;
};
