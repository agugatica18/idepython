import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // Necesario para que Capacitor cargue bien los archivos estáticos en Android
  base: './',
})
