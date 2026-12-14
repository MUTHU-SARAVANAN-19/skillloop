import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    // In development, /api requests go to the Express server. The browser sees
    // one origin (localhost:5173), so the login cookie works without CORS tricks.
    proxy: { '/api': 'http://localhost:5000' },
  },
});
