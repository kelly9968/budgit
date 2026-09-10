import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: { rollupOptions: { input: { app: 'index.html', purchaseLogin: 'purchase-login.html' } } },
  server: { port: 5173 },
});
