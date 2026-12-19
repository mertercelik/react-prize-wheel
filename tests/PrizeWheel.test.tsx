import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest';
import { act, render, screen } from '@testing-library/react';
import * as React from 'react';
import { createRef, StrictMode, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { PrizeWheel } from '../src';
import type { PrizeWheelProps, PrizeWheelRef, Sector } from '../src';
import { WHEEL_CONSTANTS } from '../src/core/config/constants';
import { makeSectors, sectorIndexAtIndicatorFromDom } from './helpers';

const getWheel = (container: HTMLElement) => container.querySelector<SVGGElement>('.prize-wheel__wheel')!;

const getRotation = (container: HTMLElement) => Number(gsap.getProperty(getWheel(container), 'rotation'));

/** Jumps the running spin animation to its end (fires onUpdate/onComplete synchronously). */
const finishSpin = (container: HTMLElement) => {
  act(() => {
    gsap.getTweensOf(getWheel(container)).forEach((tween) => tween.progress(1));
  });
};

/** Sector under the indicator, computed from the rendered SVG paths only. */
const landedIndex = (container: HTMLElement) => {
  const hits = sectorIndexAtIndicatorFromDom(container, getRotation(container), WHEEL_CONSTANTS.INDICATOR_ANGLE);
  expect(hits).toHaveLength(1);
  return hits[0];
};

const setup = (props: Partial<PrizeWheelProps> = {}, options: { strict?: boolean } = {}) => {
  const ref = createRef<PrizeWheelRef>();
  const onSpinStart = vi.fn();
  const onSpinEnd = vi.fn();
  const allProps: PrizeWheelProps = { sectors: makeSectors(8), onSpinStart, onSpinEnd, ...props };
  const element = <PrizeWheel ref={ref} {...allProps} />;
  const utils = render(options.strict ? <StrictMode>{element}</StrictMode> : element);

  return {
    ...utils,
    ref,
    onSpinStart,
    onSpinEnd,
    spin: (id?: number | string) => act(() => ref.current!.spin(id)),
    rerenderWith: (next: Partial<PrizeWheelProps>) =>
      utils.rerender(<PrizeWheel ref={ref} {...allProps} {...next} />),
  };
};

describe('PrizeWheel', () => {
  let consoleError: MockInstance;

  beforeEach(() => {
    consoleError = vi.spyOn(console, 'error');
  });

  afterEach(() => {
    expect(consoleError).not.toHaveBeenCalled();
  });

  describe('rendering', () => {
    it('renders one sector and one stick per item', () => {
      const { container } = setup({ sectors: makeSectors(7) });
      expect(container.querySelectorAll('.prize-wheel__sector')).toHaveLength(7);
      expect(container.querySelectorAll('.prize-wheel__stick')).toHaveLength(7);
      expect(screen.getByRole('img', { name: 'Prize wheel' })).toBeTruthy();
    });

    it('shows `text` when provided, otherwise `label`', () => {
      const sectors: Sector[] = [
        { id: 1, label: 'Label One' },
        { id: 2, label: 'Hidden', text: 'Shown' },
      ];
      const { container } = setup({ sectors });
      const texts = Array.from(container.querySelectorAll('.prize-wheel__sector-text')).map((t) => t.textContent);
      expect(texts).toEqual(['Label One', 'Shown']);
    });

    it('keeps the 1.x class names next to the prefixed ones', () => {
      const { container } = setup();
      for (const selector of ['.wheel', '.frame', '.sticks', '.sectors', '.middle', '.wheelMiddle', '.active', '.winIndicator']) {
        expect(container.querySelector(selector), selector).not.toBeNull();
      }
      expect(container.querySelector('.prize-wheel__wheel.wheel')).not.toBeNull();
      expect(container.querySelector('.prize-wheel__indicator.active')).not.toBeNull();
    });

    it('alternates the two default colors', () => {
      const { container } = setup({ sectors: makeSectors(4) });
      const fills = Array.from(container.querySelectorAll('.prize-wheel__sector-path')).map((p) => p.getAttribute('fill'));
      expect(fills).toEqual(['#1592e8', '#14c187', '#1592e8', '#14c187']);
    });

    it('cycles through any number of wheelColors', () => {
      const { container } = setup({ sectors: makeSectors(5), wheelColors: ['red', 'green', 'blue'] });
      const fills = Array.from(container.querySelectorAll('.prize-wheel__sector-path')).map((p) => p.getAttribute('fill'));
      expect(fills).toEqual(['red', 'green', 'blue', 'red', 'green']);
    });

    it('falls back to the default colors when wheelColors is empty', () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      const { container } = setup({ sectors: makeSectors(2), wheelColors: [] });
      const fills = Array.from(container.querySelectorAll('.prize-wheel__sector-path')).map((p) => p.getAttribute('fill'));
      expect(fills).toEqual(['#1592e8', '#14c187']);
      expect(warn).toHaveBeenCalledWith(expect.stringContaining('wheelColors is empty'));
    });

    it('warns once about duplicate sector ids', () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      const sectors = [
        { id: 'dup-x', label: 'A' },
        { id: 'dup-x', label: 'B' },
      ];
      const { rerenderWith } = setup({ sectors });
      rerenderWith({ sectors: [...sectors] });
      expect(warn).toHaveBeenCalledTimes(1);
      expect(warn).toHaveBeenCalledWith(expect.stringContaining('Duplicate sector id "dup-x"'));
    });
  });

  describe('spinning', () => {
    it('reports the sector that actually stops under the indicator', () => {
      const { container, ref, spin, onSpinStart, onSpinEnd } = setup({ sectors: makeSectors(9) });

      for (let i = 0; i < 30; i++) {
        spin();
        expect(ref.current!.isSpinning).toBe(true);
        finishSpin(container);
        expect(ref.current!.isSpinning).toBe(false);

        const reported = onSpinEnd.mock.lastCall![0] as Sector;
        expect(reported.id).toBe(landedIndex(container) + 1);
      }

      expect(onSpinStart).toHaveBeenCalledTimes(30);
      expect(onSpinEnd).toHaveBeenCalledTimes(30);
    });

    it('lands on the sector requested with spin(winningSectorId) for every wheel size', () => {
      for (const count of [2, 3, 5, 7, 8, 13, 24]) {
        const sectors = makeSectors(count);
        const { container, spin, onSpinEnd, unmount } = setup({ sectors });

        for (const sector of [...sectors, ...sectors].reverse()) {
          spin(sector.id);
          finishSpin(container);
          expect(onSpinEnd.mock.lastCall![0]).toBe(sector);
          expect(landedIndex(container)).toBe(sectors.indexOf(sector));
        }
        unmount();
      }
    });

    it('accepts string ids', () => {
      const sectors = [
        { id: 'gold', label: 'Gold' },
        { id: 'silver', label: 'Silver' },
        { id: 'bronze', label: 'Bronze' },
      ];
      const { container, spin, onSpinEnd } = setup({ sectors });
      spin('silver');
      finishSpin(container);
      expect(onSpinEnd).toHaveBeenCalledWith(sectors[1]);
      expect(landedIndex(container)).toBe(1);
    });

    it('can force a sector whose probability is 0', () => {
      const sectors = [
        { id: 1, label: 'Jackpot', probability: 0 },
        { id: 2, label: 'Other', probability: 1 },
      ];
      const { container, spin, onSpinEnd } = setup({ sectors });
      spin(1);
      finishSpin(container);
      expect(onSpinEnd).toHaveBeenCalledWith(sectors[0]);
    });

    it('never lands on zero-probability sectors when spinning randomly', () => {
      const sectors = makeSectors(6).map((s, i) => ({ ...s, probability: i % 2 === 0 ? 0 : 1 }));
      const { container, spin, onSpinEnd } = setup({ sectors });
      for (let i = 0; i < 100; i++) {
        spin();
        finishSpin(container);
        expect((onSpinEnd.mock.lastCall![0] as Sector).probability).toBe(1);
      }
    });

    it('matches numeric ids sent as strings and the other way around', () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      const numeric = setup({ sectors: makeSectors(8) });
      const text = setup({ sectors: makeSectors(8).map((sector) => ({ ...sector, id: String(sector.id) })) });
      for (let id = 1; id <= 8; id++) {
        numeric.spin(String(id));
        finishSpin(numeric.container);
        expect((numeric.onSpinEnd.mock.lastCall![0] as Sector).id).toBe(id);
        expect(landedIndex(numeric.container)).toBe(id - 1);

        text.spin(id);
        finishSpin(text.container);
        expect((text.onSpinEnd.mock.lastCall![0] as Sector).id).toBe(String(id));
      }
      expect(warn).not.toHaveBeenCalled();
    });

    it('prefers an exact id match over a match with another type', () => {
      const sectors: Sector[] = [
        { id: '1', label: 'String' },
        { id: 1, label: 'Number' },
      ];
      const { container, spin, onSpinEnd } = setup({ sectors });
      spin(1);
      finishSpin(container);
      expect(onSpinEnd).toHaveBeenLastCalledWith(sectors[1]);
      spin('1');
      finishSpin(container);
      expect(onSpinEnd).toHaveBeenLastCalledWith(sectors[0]);
    });

    it('falls back to random selection for an unknown id', () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      const { container, spin, onSpinEnd } = setup();
      spin('does-not-exist');
      finishSpin(container);
      expect(warn).toHaveBeenCalledWith(expect.stringContaining('Sector with id "does-not-exist" not found'));
      expect((onSpinEnd.mock.lastCall![0] as Sector).id).toBe(landedIndex(container) + 1);
    });

    it('ignores spin() calls while spinning, even in the same tick', () => {
      const { container, ref, onSpinStart, onSpinEnd } = setup();
      act(() => {
        ref.current!.spin(3);
        ref.current!.spin(5);
      });
      act(() => ref.current!.spin(6));
      finishSpin(container);

      expect(onSpinStart).toHaveBeenCalledTimes(1);
      expect(onSpinEnd).toHaveBeenCalledTimes(1);
      expect((onSpinEnd.mock.lastCall![0] as Sector).id).toBe(3);
      expect(landedIndex(container)).toBe(2);
    });

    it('keeps the spinning wheel unchanged when sectors change mid-spin', () => {
      const original = makeSectors(6, 'Old');
      const { container, spin, rerenderWith, onSpinEnd } = setup({ sectors: original });

      spin(4);
      rerenderWith({ sectors: makeSectors(10, 'New') });
      expect(container.querySelectorAll('.prize-wheel__sector')).toHaveLength(6);

      finishSpin(container);
      expect(onSpinEnd).toHaveBeenCalledWith(original[3]);
      expect(container.querySelectorAll('.prize-wheel__sector')).toHaveLength(10);
    });

    it('calls the latest onSpinEnd', () => {
      const { container, spin, rerenderWith, onSpinEnd } = setup();
      const latest = vi.fn();
      spin(2);
      rerenderWith({ onSpinEnd: latest });
      finishSpin(container);
      expect(onSpinEnd).not.toHaveBeenCalled();
      expect(latest).toHaveBeenCalledTimes(1);
    });

    it('can start the next spin from onSpinEnd (auto play)', () => {
      const ref = createRef<PrizeWheelRef>();
      const sectors = makeSectors(6);
      const queue = [2, 5, 1];
      const winners: Array<Sector['id']> = [];
      const onSpinEnd = (sector: Sector) => {
        winners.push(sector.id);
        const next = queue.shift();
        if (next !== undefined) ref.current!.spin(next);
      };
      const { container } = render(<PrizeWheel ref={ref} sectors={sectors} onSpinEnd={onSpinEnd} />);

      act(() => ref.current!.spin(4));
      for (let i = 0; i < 4; i++) {
        expect(ref.current!.isSpinning).toBe(true);
        finishSpin(container);
      }

      expect(winners).toEqual([4, 2, 5, 1]);
      expect(ref.current!.isSpinning).toBe(false);
      expect(landedIndex(container)).toBe(0);
    });

    it('lands correctly with fractional minSpins / maxSpins', () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      const { container, spin, onSpinEnd } = setup({ sectors: makeSectors(8), minSpins: 2.5, maxSpins: 3.5 });
      for (const id of [1, 4, 6, 8, 3]) {
        spin(id);
        finishSpin(container);
        expect((onSpinEnd.mock.lastCall![0] as Sector).id).toBe(id);
        expect(landedIndex(container)).toBe(id - 1);
      }
      expect(warn).toHaveBeenCalled();
    });

    it('stops cleanly when unmounted mid-spin', () => {
      const { container, spin, unmount, onSpinEnd } = setup();
      spin();
      const wheel = getWheel(container);
      unmount();
      expect(gsap.getTweensOf(wheel).filter((t) => t.isActive())).toHaveLength(0);
      expect(onSpinEnd).not.toHaveBeenCalled();
    });

    it('works inside StrictMode', () => {
      const { container, spin, onSpinStart, onSpinEnd } = setup({ sectors: makeSectors(5) }, { strict: true });
      spin(2);
      finishSpin(container);
      expect(onSpinStart).toHaveBeenCalledTimes(1);
      expect(onSpinEnd).toHaveBeenCalledTimes(1);
      expect(landedIndex(container)).toBe(1);
    });

    it.each([
      { hook: 'useEffect', useMountEffect: useEffect, strict: false },
      { hook: 'useEffect', useMountEffect: useEffect, strict: true },
      { hook: 'useLayoutEffect', useMountEffect: useLayoutEffect, strict: false },
      { hook: 'useLayoutEffect', useMountEffect: useLayoutEffect, strict: true },
    ])('can be started on mount from $hook (StrictMode: $strict)', ({ useMountEffect, strict }) => {
      const onSpinStart = vi.fn();
      const onSpinEnd = vi.fn();
      const handle = createRef<PrizeWheelRef>();
      const AutoSpin = () => {
        useMountEffect(() => handle.current!.spin(3), []);
        return (
          <PrizeWheel ref={handle} sectors={makeSectors(6)} onSpinStart={onSpinStart} onSpinEnd={onSpinEnd} />
        );
      };
      const { container } = render(strict ? <StrictMode><AutoSpin /></StrictMode> : <AutoSpin />);

      expect(handle.current!.isSpinning).toBe(true);
      finishSpin(container);
      expect(handle.current!.isSpinning).toBe(false);
      expect(onSpinStart).toHaveBeenCalledTimes(1);
      expect(onSpinEnd).toHaveBeenCalledTimes(1);
      expect((onSpinEnd.mock.lastCall![0] as Sector).id).toBe(3);
      expect(landedIndex(container)).toBe(2);

      act(() => handle.current!.spin(5));
      finishSpin(container);
      expect(landedIndex(container)).toBe(4);
    });

    // <Activity> was added in React 19.2
    const Activity = (React as unknown as {
      Activity?: React.ComponentType<{ mode: 'visible' | 'hidden'; children: React.ReactNode }>;
    }).Activity;

    it.skipIf(!Activity)('resumes the spin when a hidden <Activity> becomes visible again', () => {
      const ActivityComponent = Activity!;
      const ref = createRef<PrizeWheelRef>();
      const onSpinEnd = vi.fn();
      const sectors = makeSectors(6);
      const ui = (mode: 'visible' | 'hidden') => (
        <ActivityComponent mode={mode}>
          <PrizeWheel ref={ref} sectors={sectors} onSpinEnd={onSpinEnd} />
        </ActivityComponent>
      );
      const { container, rerender } = render(ui('visible'));

      act(() => ref.current!.spin(4));
      act(() => gsap.getTweensOf(getWheel(container)).forEach((tween) => tween.progress(0.4)));
      const interruptedAt = getRotation(container);
      expect(interruptedAt).toBeGreaterThan(0);
      const indicator = container.querySelector('.prize-wheel__indicator')!;
      gsap.set(indicator, { rotation: -8 }); // interrupted in the middle of a tick

      rerender(ui('hidden'));
      expect(gsap.getTweensOf(getWheel(container)).filter((tween) => tween.isActive())).toHaveLength(0);

      rerender(ui('visible'));
      expect(getRotation(container)).toBeCloseTo(interruptedAt, 3);
      expect(Number(gsap.getProperty(indicator, 'rotation'))).toBe(0);
      expect(ref.current!.isSpinning).toBe(true);

      finishSpin(container);
      expect(ref.current!.isSpinning).toBe(false);
      expect(onSpinEnd).toHaveBeenCalledTimes(1);
      expect(onSpinEnd).toHaveBeenCalledWith(sectors[3]);
      expect(landedIndex(container)).toBe(3);
    });

    it('completes on its own in real time', async () => {
      const { spin, onSpinEnd } = setup({ duration: 0.05 });
      spin(1);
      await act(() => new Promise((resolve) => setTimeout(resolve, 400)));
      expect(onSpinEnd).toHaveBeenCalledTimes(1);
    });
  });
});

describe('ref', () => {
  it('accepts a state setter as ref without re-rendering forever', () => {
    let renders = 0;
    let wheel: PrizeWheelRef | null = null;
    const App = () => {
      const [handle, setHandle] = useState<PrizeWheelRef | null>(null);
      renders++;
      wheel = handle;
      return <PrizeWheel ref={setHandle} sectors={makeSectors(4)} />;
    };
    render(<App />);
    expect(renders).toBe(2);
    expect(wheel!.isSpinning).toBe(false);
  });

  it('keeps the same handle, and the handle always uses the latest props', () => {
    const { container, ref, rerenderWith, onSpinEnd } = setup({ sectors: makeSectors(4) });
    const handle = ref.current!;
    const next = makeSectors(10, 'New');
    rerenderWith({ sectors: next });
    expect(ref.current).toBe(handle);

    act(() => handle.spin(9));
    finishSpin(container);
    expect(onSpinEnd).toHaveBeenCalledWith(next[8]);
    expect(landedIndex(container)).toBe(8);
  });

  it('uses the new sectors when the parent spins in the layout effect of the same update', () => {
    const onSpinEnd = vi.fn();
    const next = makeSectors(8, 'New');
    const App = ({ sectors }: { sectors: Sector[] }) => {
      const ref = useRef<PrizeWheelRef>(null);
      useLayoutEffect(() => {
        if (sectors === next) ref.current!.spin(7);
      }, [sectors]);
      return <PrizeWheel ref={ref} sectors={sectors} onSpinEnd={onSpinEnd} />;
    };
    const { container, rerender } = render(<App sectors={makeSectors(4)} />);
    rerender(<App sectors={next} />);
    finishSpin(container);
    expect(onSpinEnd).toHaveBeenCalledWith(next[6]);
    expect(landedIndex(container)).toBe(6);
  });
});

describe('PrizeWheel validation', () => {
  beforeEach(() => {
    // React logs render errors; they are expected here.
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  it.each([
    [{ sectors: makeSectors(1) }, 'Sector count must be between 2 and 24'],
    [{ sectors: makeSectors(25) }, 'Sector count must be between 2 and 24'],
    [{ minSpins: 6, maxSpins: 5 }, 'minSpins cannot be greater than maxSpins'],
    [{ duration: 0 }, 'duration must be greater than 0'],
  ])('throws the 1.1 error for %o', (props, message) => {
    expect(() => render(<PrizeWheel sectors={makeSectors(4)} {...props} />)).toThrow(message);
  });
});
