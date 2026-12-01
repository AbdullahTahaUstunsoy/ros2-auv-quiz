import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

// Uygulama yalnızca yerelde çalışır: geliştirme ve önizleme sunucuları localhost'a bağlanır.
export default defineConfig({
  plugins: [react()],
  server: { host: 'localhost', port: 5173, strictPort: true },
  preview: { host: 'localhost', port: 4173, strictPort: true },
  // Soru bankası (JSON) pakete gömüldüğü için tek parça ~600 kB olur; yerel uygulama için sorun değildir.
  build: { sourcemap: false, chunkSizeWarningLimit: 1000 },
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node',
  },
});
