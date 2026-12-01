import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

// Uygulama yalnızca yerelde çalışır: geliştirme ve önizleme sunucuları localhost'a bağlanır.
export default defineConfig({
  plugins: [react()],
  server: { host: 'localhost', port: 5173, strictPort: true },
  preview: { host: 'localhost', port: 4173, strictPort: true },
  build: { sourcemap: false },
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node',
  },
});
