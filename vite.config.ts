import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const base = process.env.BASE_URL || '/'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  base,
})
