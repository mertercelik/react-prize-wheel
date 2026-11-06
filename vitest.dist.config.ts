import { defineConfig } from 'vitest/config';

// Smoke tests for the built package. Requires `npm run build` first.
export default defineConfig({
  test: {
    environment: 'jsdom',
    include: ['tests/package/**/*.test.ts'],
  },
});
