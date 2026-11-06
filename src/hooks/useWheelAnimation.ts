import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { calculateWheelRotation } from '../core/algorithms/wheelAlgorithm';
import { getBoundaryCrossingIndex } from '../core/algorithms/indicatorAlgorithm';
import { createIndicatorAnimation, shouldPlayIndicator } from '../core/animations';

export interface SpinRequest {
  sectorsLength: number;
  winningSectorIndex: number;
  duration: number;
  minSpins: number;
  maxSpins: number;
  onComplete: () => void;
}

/**
 * Owns the GSAP animations of the wheel and the win indicator.
 */
export const useWheelAnimation = () => {
  const wheelRef = useRef<SVGGElement>(null);
  const activeRef = useRef<SVGGElement>(null);
  const indicatorTimeline = useRef<gsap.core.Timeline | null>(null);
  const spinTween = useRef<gsap.core.Tween | null>(null);

  useEffect(() => {
    const indicator = activeRef.current;
    if (!indicator) return;

    indicatorTimeline.current = createIndicatorAnimation(indicator);

    return () => {
      indicatorTimeline.current?.kill();
      indicatorTimeline.current = null;
      spinTween.current?.kill();
      spinTween.current = null;
    };
  }, []);

  /**
   * Starts the spin animation. Returns `false` if the wheel is not mounted.
   */
  const spin = ({
    sectorsLength,
    winningSectorIndex,
    duration,
    minSpins,
    maxSpins,
    onComplete,
  }: SpinRequest): boolean => {
    const wheel = wheelRef.current;
    if (!wheel) return false;

    spinTween.current?.kill();

    // Start from the rotation the wheel actually has, so an interrupted animation can never
    // desynchronize the calculation from what is on screen.
    const startRotation = Number(gsap.getProperty(wheel, 'rotation')) || 0;
    const { totalRotation } = calculateWheelRotation(
      winningSectorIndex,
      sectorsLength,
      startRotation,
      minSpins,
      maxSpins,
    );

    let lastBoundaryIndex = getBoundaryCrossingIndex(startRotation, sectorsLength);

    gsap.set(wheel, { force3D: true, willChange: 'transform' });

    spinTween.current = gsap.to(wheel, {
      rotation: totalRotation,
      transformOrigin: '50% 50%',
      ease: 'power3.out',
      duration,
      force3D: true,
      onUpdate: () => {
        const rotation = Number(gsap.getProperty(wheel, 'rotation'));
        const boundaryIndex = getBoundaryCrossingIndex(rotation, sectorsLength);
        if (boundaryIndex <= lastBoundaryIndex) return;

        lastBoundaryIndex = boundaryIndex;
        const indicator = indicatorTimeline.current;
        if (indicator && shouldPlayIndicator(indicator)) {
          indicator.play(0);
        }
      },
      onComplete: () => {
        gsap.set(wheel, { willChange: 'auto' });
        spinTween.current = null;
        onComplete();
      },
    });

    return true;
  };

  return {
    wheelRef,
    activeRef,
    spin,
  };
};
