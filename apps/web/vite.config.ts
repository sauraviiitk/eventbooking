import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      '@test': fileURLToPath(new URL('./test', import.meta.url)),
    },
  },
  server: {
    port: 5173,
    // In development the API runs on :3000; proxying keeps requests same-origin.
    proxy: { '/api': 'http://localhost:3000' },
  },
  // `vite preview` serves the production build with the same proxy, for a local smoke test.
  preview: {
    port: 4173,
    proxy: { '/api': 'http://localhost:3000' },
  },
  build: {
    rollupOptions: {
      output: {
        // Vendor code changes rarely, so it gets its own long-cached chunks. React itself
        // depends on nothing else, so splitting it out cannot create a chunk cycle.
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined;
          if (/[\\/]node_modules[\\/](react|react-dom|scheduler)[\\/]/.test(id)) return 'react';
          return 'vendor';
        },
      },
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}', 'test/**/*.test.{ts,tsx}'],
    passWithNoTests: true,
    // Dates in tests are formatted for one fixed zone, whatever the machine's zone is.
    env: { TZ: 'Asia/Kolkata' },
    coverage: {
      provider: 'v8',
      include: ['src/**/*.{ts,tsx}'],
      exclude: ['src/main.tsx', 'src/**/*.d.ts'],
      reporter: ['text-summary', 'html', 'lcov'],
      // Functions sit lower than the rest: small render callbacks inside JSX count individually.
      thresholds: { statements: 90, branches: 85, functions: 80, lines: 90 },
    },
  },
});
