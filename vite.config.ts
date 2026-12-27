import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  // GitHub Pages serwuje aplikację z podkatalogu o nazwie repozytorium.
  base: '/pdf-insight/',
  plugins: [react()],
  server: { port: 5173, strictPort: true },
  test: { include: ['{src,shared,worker}/**/*.test.ts'] },
});
