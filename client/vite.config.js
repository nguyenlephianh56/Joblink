import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  server: {
    proxy: {
      '/server/api.php': {
        target: 'http://127.0.0.1',
        rewrite: (path) => `/joblink${path}`,
      },
    },
  },
});
