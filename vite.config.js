import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Dev only: forward API, uploaded files and public QR links to the backend.
// "^/s/" is a regex so it matches /s/<token> but NOT /src/main.jsx.
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': 'http://localhost:5000',
      '/uploads': 'http://localhost:5000',
      '^/s/': 'http://localhost:5000',
    },
  },
});
