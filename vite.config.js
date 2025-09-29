import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/backside': {  // Proxy API calls to backend
        target: 'http://localhost:80',
        changeOrigin: true,
      },
    },
  },
});