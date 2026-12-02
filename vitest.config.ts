import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: [],
    include: ['src/**/*.{test,spec}.{ts,tsx}'],
    // Fase 0 no define specs todavia; evita que `vitest run` falle con exit 1.
    passWithNoTests: true,
  },
});
