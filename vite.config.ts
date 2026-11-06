import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import dts from 'vite-plugin-dts';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('.', import.meta.url));

export default defineConfig(({ mode }) => {
  // GitHub Pages demo (served from /docs on the main branch)
  if (mode === 'demo') {
    return {
      plugins: [react()],
      base: '/react-prize-wheel/',
      build: {
        outDir: 'docs',
        emptyOutDir: true,
      },
    };
  }

  // Library build
  return {
    plugins: [
      react(),
      dts({
        tsconfigPath: resolve(root, 'tsconfig.build.json'),
        bundleTypes: true,
        // index.d.ts for ESM consumers, index.d.cts for CommonJS consumers
        outDirs: ['dist', { dir: 'dist', moduleFormat: 'cjs' }],
      }),
    ],
    build: {
      // Same syntax level as the 1.x releases so consumer browser support does not change
      target: 'es2020',
      lib: {
        entry: resolve(root, 'src/index.ts'),
        formats: ['es', 'cjs'],
        fileName: (format) => (format === 'es' ? 'index.js' : 'index.cjs'),
        // Keep the `@mertercelik/react-prize-wheel/style.css` path stable
        cssFileName: 'style',
      },
      rolldownOptions: {
        // Peer/runtime dependencies are resolved by the consumer, never bundled
        external: [/^react(\/.*)?$/, /^react-dom(\/.*)?$/, /^gsap(\/.*)?$/],
        output: {
          // No "use client" banner on purpose: bundlers such as Vite warn about it in every
          // consumer build, and the wheel is only useful inside a Client Component anyway
          // (ref + callbacks). See "Next.js" in README.md.
          //
          // Keep the `"use strict"` directive in the CommonJS build, as in 1.x
          strict: true,
        },
      },
      cssCodeSplit: false,
      sourcemap: false,
    },
  };
});
