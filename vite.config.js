import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  css: {
    // LightningCSS ki jagah postcss use karein
    transformer: 'postcss',
  },
  build: {
    // CSS minify ko false karein (temporary)
    cssMinify: false,
    // Ya 'esbuild' use karein (Vite 8 me lightningcss default hai)
    // cssMinify: 'esbuild',
  },
})