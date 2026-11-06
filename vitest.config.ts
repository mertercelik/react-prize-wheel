import { configDefaults, defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    include: ['tests/**/*.test.{ts,tsx}'],
    // Built-package tests run separately after the build (npm run test:dist)
    exclude: [...configDefaults.exclude, 'tests/package/**'],
    restoreMocks: true,
    setupFiles: ['./tests/setup.ts'],
  },
});
