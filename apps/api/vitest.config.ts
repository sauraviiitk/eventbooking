import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      '@test': fileURLToPath(new URL('./test', import.meta.url)),
    },
  },
  test: {
    passWithNoTests: true,
    coverage: {
      provider: 'v8',
      include: ['src/**/*.ts'],
      exclude: [
        // Process wiring with no logic of its own.
        'src/server.ts',
        // Interfaces and types only: nothing executes.
        'src/**/*.d.ts',
        'src/application/ports/**',
        'src/application/shared/Page.ts',
        'src/application/auth/AuthResult.ts',
      ],
      reporter: ['text-summary', 'html', 'lcov'],
      // A floor below the current figures (about 95%), so CI fails if coverage slips.
      thresholds: { statements: 90, branches: 90, functions: 90, lines: 90 },
    },
    projects: [
      {
        extends: true,
        test: {
          name: 'unit',
          include: ['test/unit/**/*.test.ts'],
        },
      },
      {
        extends: true,
        test: {
          name: 'integration',
          include: ['test/integration/**/*.test.ts', 'test/api/**/*.test.ts'],
          globalSetup: ['test/support/globalSetup.ts'],
          // One database is shared, so files run one after another and reset it between tests.
          pool: 'forks',
          poolOptions: { forks: { singleFork: true } },
          testTimeout: 30_000,
          hookTimeout: 180_000,
        },
      },
    ],
  },
});
