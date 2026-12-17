import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    environmentOptions: {
      jsdom: { url: "http://localhost/" },
    },
    setupFiles: "./src/test/setup.js",
    globals: true,
    css: true,
    coverage: {
      // Cuenta todo el codigo, tambien los archivos sin pruebas.
      include: ["src/**/*.{js,jsx}"],
      exclude: ["src/test/**", "src/main.jsx"],
      thresholds: { statements: 80, branches: 80, functions: 80, lines: 80 },
    },
  }
})
