/**
 * Prize Wheel Component
 * SVG design based on work by Soma Szoboszlai
 * https://codepen.io/szsoma/pen/bYEXGx
 */

import { forwardRef, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState } from 'react';
import type { PrizeWheelProps, PrizeWheelRef, Sector } from '../../types';
import { useWheelAnimation } from '../../hooks/useWheelAnimation';
import { selectWinningSector } from '../../core/algorithms/probabilitySelector';
import { DEFAULTS } from '../../core/config/constants';
import { assertValidProps, getPropWarnings, warnOnce } from '../../core/config/validation';
import { generateSectorPaths, generateSticks } from '../generators/sectorGenerator';
import './PrizeWheel.css';

// React 18 logs a warning when useLayoutEffect is rendered on the server.
const useIsomorphicLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

const resolveWinningSectorIndex = (
  sectors: readonly Sector[],
  winningSectorId?: number | string,
): number => {
  if (winningSectorId == null) {
    return selectWinningSector(sectors);
  }

  let index = sectors.findIndex((sector) => sector.id === winningSectorId);
  if (index === -1) {
    // JSON and form data often turn the id 3 into "3" (or back). Landing on a random sector
    // because of that would show a different prize than the one the backend decided.
    index = sectors.findIndex((sector) => String(sector.id) === String(winningSectorId));
  }
  if (index === -1) {
    console.warn(
      `[PrizeWheel] Sector with id "${winningSectorId}" not found. Falling back to probability-based selection.`,
    );
    return selectWinningSector(sectors);
  }

  return index;
};

export const PrizeWheel = forwardRef<PrizeWheelRef, PrizeWheelProps>((props, ref) => {
  const {
    sectors,
    onSpinStart,
    onSpinEnd,
    duration = DEFAULTS.duration,
    minSpins = DEFAULTS.minSpins,
    maxSpins = DEFAULTS.maxSpins,
    frameColor = '#ddd',
    middleColor = '#ddd',
    middleDotColor = '#bbb',
    winIndicatorColor = '#ddd',
    winIndicatorDotColor = '#bbb',
    sticksColor = '#ddd',
    wheelColors = DEFAULTS.wheelColors,
    borderColor = '#ddd',
    borderWidth = 2,
    wheelShadowColor = '#000',
    wheelShadowOpacity = 0.15,
    middleShadowColor = '#000',
    middleShadowOpacity = 0.2,
    indicatorShadowColor = '#000',
    indicatorShadowOpacity = 0.22,
    textFontSize = 18,
    textColor = '#fff',
  } = props;

  assertValidProps({ sectors, duration, minSpins, maxSpins });

  // Sectors the running spin was started with. While spinning, the wheel keeps rendering
  // this snapshot so that what lands under the indicator is always the reported winner,
  // even if the `sectors` prop changes mid-spin.
  const [spinningSectors, setSpinningSectors] = useState<readonly Sector[] | null>(null);
  const isSpinningRef = useRef(false);

  useEffect(() => {
    getPropWarnings({ sectors, duration, minSpins, maxSpins, wheelColors }).forEach(warnOnce);
  }, [sectors, duration, minSpins, maxSpins, wheelColors]);

  const { wheelRef, activeRef, spin: startSpinAnimation } = useWheelAnimation();

  const spin = (winningSectorId?: number | string) => {
    if (isSpinningRef.current) return;

    const spinSectors = sectors;
    const winningSectorIndex = resolveWinningSectorIndex(spinSectors, winningSectorId);

    const started = startSpinAnimation({
      sectorsLength: spinSectors.length,
      winningSectorIndex,
      duration: Number.isFinite(duration) ? duration : DEFAULTS.duration,
      minSpins,
      maxSpins,
      onComplete: () => {
        isSpinningRef.current = false;
        setSpinningSectors(null);
        latestRef.current.onSpinEnd?.(spinSectors[winningSectorIndex]);
      },
    });
    if (!started) return;

    isSpinningRef.current = true;
    setSpinningSectors(spinSectors);
    onSpinStart?.();
  };

  // What the ref handle and a running spin must read from the latest render. A layout effect, so
  // that it is up to date before the layout effects of the parent, which may call spin().
  const latestRef = useRef({ spin, onSpinEnd });
  useIsomorphicLayoutEffect(() => {
    latestRef.current = { spin, onSpinEnd };
  });

  // The handle is created once. A new handle on every render would call a callback ref on every
  // render, which is an infinite loop when the callback sets state: ref={setWheel}.
  useImperativeHandle(
    ref,
    () => ({
      spin: (winningSectorId) => latestRef.current.spin(winningSectorId),
      get isSpinning() {
        return isSpinningRef.current;
      },
    }),
    [],
  );

  const renderedSectors = spinningSectors ?? sectors;
  const colors = wheelColors.length > 0 ? wheelColors : DEFAULTS.wheelColors;

  return (
    <div className="prize-wheel-container">
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 730 730"
        className="prize-wheel-svg"
        role="img"
        aria-label="Prize wheel"
      >
        <g ref={wheelRef} className="prize-wheel__wheel wheel">
          {/* Invisible circle that keeps the group's bounding box centered, so the wheel rotates around its true center. */}
          <circle cx="365" cy="365" r="360" fill="none" opacity="0" pointerEvents="none" />
          <circle className="prize-wheel__frame frame" cx="365" cy="365" r="347.6" fill={frameColor} />
          <g className="prize-wheel__sticks sticks">{generateSticks(renderedSectors.length, sticksColor)}</g>
          <g className="prize-wheel__sectors sectors">
            {generateSectorPaths(renderedSectors, colors, borderColor, borderWidth, textFontSize, textColor)}
          </g>
        </g>
        <g opacity={wheelShadowOpacity}>
          <path
            d="M46.9,372.5c0-181.7,147.4-329,329.1-329A327.3,327.3,0,0,1,556.3,97.2,327.3,327.3,0,0,0,365,35.9C183.3,35.9,35.9,183.3,35.9,365c0,115.2,59.2,216.5,148.8,275.3C101.3,580.6,46.9,482.9,46.9,372.5Z"
            fill={wheelShadowColor}
          />
        </g>
        <g className="prize-wheel__middle middle">
          <g opacity={middleShadowOpacity}>
            <circle cx="368.5" cy="368.5" r="54.5" fill={middleShadowColor} />
          </g>
          <g className="prize-wheel__middle-circle wheelMiddle">
            <circle cx="365" cy="365" r="54.5" fill={middleColor} />
          </g>
          <circle className="prize-wheel__middle-dot" cx="365" cy="365" r="11.6" fill={middleDotColor} />
        </g>
        <g ref={activeRef} className="prize-wheel__indicator active">
          <g>
            <path
              d="M707,160.5c-11.4-17.9-35.8-22.8-54.5-11a41.7,41.7,0,0,0-13.6,14.1l-33.6,58.9a2.3,2.3,0,0,0,0,2.4,2.4,2.4,0,0,0,2.3,1.1l67.5-5.1a43.8,43.8,0,0,0,18.6-6.3C712.4,202.7,718.3,178.5,707,160.5Z"
              fill={indicatorShadowColor}
              fillOpacity={indicatorShadowOpacity}
            />
            <path
              className="prize-wheel__indicator-pointer winIndicator"
              d="M711.9,157.4a38.4,38.4,0,0,0-66,1.8l-31.5,57.5a2.1,2.1,0,0,0,0,2.4,2.6,2.6,0,0,0,2.2,1.2l65.6-3.9a39.6,39.6,0,0,0,17.9-5.9A38.5,38.5,0,0,0,711.9,157.4Z"
              fill={winIndicatorColor}
            />
            <path
              className="prize-wheel__indicator-dot"
              d="M681.7,166.9a9.3,9.3,0,0,0-6.6,4.8l-.8,2.1a14.9,14.9,0,0,0-.2,2.1,8.8,8.8,0,0,0,1.1,4.2,9.2,9.2,0,0,0,2.9,3,7.6,7.6,0,0,0,2.9,1.3l1.1.2a8.6,8.6,0,0,0,4.2-.6,8.4,8.4,0,0,0,3.4-2.5,7.4,7.4,0,0,0,2-3.8,8.5,8.5,0,0,0-.1-4.2,8.4,8.4,0,0,0-2.1-3.8,7.4,7.4,0,0,0-3.5-2.3l-1-.3A12.2,12.2,0,0,0,681.7,166.9Z"
              fill={winIndicatorDotColor}
            />
          </g>
        </g>
      </svg>
    </div>
  );
});

PrizeWheel.displayName = 'PrizeWheel';
