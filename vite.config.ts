import { defineConfig } from 'vite';
import { fileURLToPath, URL } from 'node:url';

const fromRoot = (p: string) => fileURLToPath(new URL(p, import.meta.url));

export default defineConfig({
  root: fromRoot('./apps/web-toy'),
  base: './',
  resolve: {
    alias: {
      '@core': fromRoot('./core'),
      '@adapter': fromRoot('./adapter'),
    },
  },
  build: {
    outDir: fromRoot('./dist/web-toy'),
    emptyOutDir: true,
    assetsInlineLimit: 4096,
  },
  server: {
    host: '127.0.0.1',
    port: 5173,
  },
});
