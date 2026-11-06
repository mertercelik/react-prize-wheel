/**
 * Smoke tests for the BUILT package (dist/), run with `npm run test:dist` after `npm run build`.
 *
 * The regular test suite runs against src/. These tests make sure the published files work too:
 * externals (react, gsap) resolve correctly in both module formats and the wheel spins.
 */
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import type * as Library from '../../src';
import type { PrizeWheelRef, Sector } from '../../src';
import type * as ReactNamespace from 'react';
import type * as ReactDomClientNamespace from 'react-dom/client';
import type * as GsapNamespace from 'gsap';

type ReactModule = typeof ReactNamespace;
type ReactDomClient = typeof ReactDomClientNamespace;
type Gsap = typeof GsapNamespace.gsap;

const require = createRequire(import.meta.url);
// npm scripts always run from the package root
const distPath = (file: string) => join(process.cwd(), 'dist', file);

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const spinThroughBuild = async (
  lib: typeof Library,
  React: ReactModule,
  { createRoot }: ReactDomClient,
  gsap: Gsap,
) => {
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  const ref = React.createRef<PrizeWheelRef>();
  const winners: Array<Sector['id']> = [];
  const sectors = Array.from({ length: 7 }, (_, i) => ({ id: i + 1, label: `Prize ${i + 1}` }));

  await React.act(async () => {
    root.render(React.createElement(lib.PrizeWheel, { ref, sectors, onSpinEnd: (s) => winners.push(s.id) }));
  });

  const wheel = container.querySelector('.prize-wheel__wheel')!;
  for (const id of [3, 7, 1, 5]) {
    await React.act(async () => ref.current!.spin(id));
    expect(ref.current!.isSpinning).toBe(true);
    await React.act(async () => {
      gsap.getTweensOf(wheel).forEach((tween) => tween.progress(1));
    });
    expect(ref.current!.isSpinning).toBe(false);
  }

  await React.act(async () => root.unmount());
  container.remove();
  return winners;
};

describe('built package', () => {
  it('dist/index.cjs works when loaded with require()', async () => {
    const lib = require(distPath('index.cjs')) as typeof Library;
    const winners = await spinThroughBuild(
      lib,
      require('react') as ReactModule,
      require('react-dom/client') as ReactDomClient,
      (require('gsap') as typeof GsapNamespace).gsap,
    );
    expect(winners).toEqual([3, 7, 1, 5]);
  });

  it('dist/index.js works when loaded with import', async () => {
    const lib = (await import(/* @vite-ignore */ distPath('index.js'))) as typeof Library;
    const winners = await spinThroughBuild(
      lib,
      await import('react'),
      await import('react-dom/client'),
      (await import('gsap')).gsap,
    );
    expect(winners).toEqual([3, 7, 1, 5]);
  });
});
