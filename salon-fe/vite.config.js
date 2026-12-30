import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// BASE lets the same build run at "/" locally or "/salon/" on GitHub Pages.
export default defineConfig({
  base: process.env.BASE || '/',
  plugins: [react()],
})
