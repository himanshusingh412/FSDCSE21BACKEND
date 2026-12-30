import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Requests to /files go to the Express server, so no CORS setup is needed
export default defineConfig({
  plugins: [react()],
  server: { proxy: { '/files': 'http://localhost:5001' } },
});
