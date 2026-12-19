export interface Sector {
  /**
   * Unique identifier of the sector. Used to force a result with `spin(winningSectorId)`,
   * where `3` and `"3"` match each other unless another sector matches exactly.
   */
  id: number | string;
  /**
   * Name of the sector. Displayed on the wheel when `text` is not set and returned in `onSpinEnd`.
   */
  label: string;
  /**
   * Relative weight used by the built-in random selection. Weights do not need to add up to 100.
   * `0` excludes the sector from random selection (it can still be forced with `spin(id)`).
   * @default 1
   */
  probability?: number;
  /**
   * Text displayed on the sector. Defaults to `label`.
   */
  text?: string;
}

export interface PrizeWheelRef {
  /**
   * Starts a spin. Calls made while the wheel is already spinning are ignored.
   *
   * @param winningSectorId Id of the sector the wheel must land on (for example a result
   * decided by your backend). When omitted, or when no sector has this id, the winner is
   * picked randomly using the sector probabilities.
   */
  spin: (winningSectorId?: number | string) => void;
  /**
   * `true` while a spin is in progress.
   */
  isSpinning: boolean;
}

export interface PrizeWheelProps {
  /**
   * Sectors of the wheel, clockwise starting at 12 o'clock. Between 2 and 24 items.
   */
  sectors: Sector[];
  /** Called when a spin starts. */
  onSpinStart?: () => void;
  /** Called when the wheel stops, with the sector under the indicator. */
  onSpinEnd?: (sector: Sector) => void;
  /**
   * Spin duration in seconds. Must be greater than 0.
   * @default 4
   */
  duration?: number;
  /**
   * Minimum number of full turns per spin. Must not be greater than `maxSpins`.
   * @default 5
   */
  minSpins?: number;
  /**
   * Maximum number of full turns per spin.
   * @default 8
   */
  maxSpins?: number;
  /** @default '#ddd' */
  frameColor?: string;
  /** @default '#ddd' */
  middleColor?: string;
  /** @default '#bbb' */
  middleDotColor?: string;
  /** @default '#ddd' */
  winIndicatorColor?: string;
  /** @default '#bbb' */
  winIndicatorDotColor?: string;
  /** @default '#ddd' */
  sticksColor?: string;
  /**
   * Sector fill colors, applied in order and repeated around the wheel.
   * The first and the last sector are neighbors and get the same color when
   * `sectors.length % wheelColors.length === 1` (for example an odd number of sectors with two colors).
   * @default ['#1592e8', '#14c187']
   */
  wheelColors?: readonly string[];
  /** @default '#ddd' */
  borderColor?: string;
  /**
   * Sector border width in screen pixels. `0` hides the borders.
   * @default 2
   */
  borderWidth?: number;
  /** @default '#000' */
  wheelShadowColor?: string;
  /** Opacity between 0 and 1. @default 0.15 */
  wheelShadowOpacity?: number;
  /** @default '#000' */
  middleShadowColor?: string;
  /** Opacity between 0 and 1. @default 0.2 */
  middleShadowOpacity?: number;
  /** @default '#000' */
  indicatorShadowColor?: string;
  /** Opacity between 0 and 1. @default 0.22 */
  indicatorShadowOpacity?: number;
  /**
   * Font size of the sector text, in SVG units (the wheel is 730 units wide).
   * @default 18
   */
  textFontSize?: number;
  /** @default '#fff' */
  textColor?: string;
}
