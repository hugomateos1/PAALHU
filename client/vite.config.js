// Vite settings for the PAALHU React app.
//   npm run dev    -> http://localhost:5173, with /api sent on to the Express server on port 3000
//   npm run build  -> client/dist, which Express serves at http://localhost:3000 (src/app.js)
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  server: {
    // While developing, the page comes from Vite (5173) and the API from Express (3000).
    // The proxy makes /api look like the same server, so api.js can always use the relative path /api.
    proxy: {
      '/api': 'http://localhost:3000',
    },
  },
});
