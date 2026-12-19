// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import { renderToString } from 'react-dom/server';
import { PrizeWheel } from '../src';
import { makeSectors } from './helpers';

/** Markup of every wheel size (2 to 24 sectors). */
const renderAllSizes = () =>
  Array.from({ length: 23 }, (_, i) => renderToString(<PrizeWheel sectors={makeSectors(i + 2)} />));

describe('server rendering', () => {
  it('runs without a DOM and logs nothing', () => {
    expect(typeof window).toBe('undefined');
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect(renderAllSizes().every((html) => html.includes('prize-wheel__sector'))).toBe(true);
    expect(error).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
  });

  // The server (V8) and the browser (for example JavaScriptCore in Safari) return slightly
  // different results for Math.sin / Math.cos. Different markup is a hydration mismatch.
  it.each([1e-15, -1e-15])('renders the same markup when Math.sin / Math.cos are off by %d', (error) => {
    const expected = renderAllSizes();
    const { sin, cos } = Math;
    vi.spyOn(Math, 'sin').mockImplementation((angle) => sin(angle) + error);
    vi.spyOn(Math, 'cos').mockImplementation((angle) => cos(angle) + error);
    expect(renderAllSizes()).toEqual(expected);
  });
});
