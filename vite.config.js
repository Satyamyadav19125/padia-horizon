import { defineConfig } from 'vite'

// The website is in web/. Pictures, voice, fonts and places are the ones of the Android app, so there is only one copy of them.
export default defineConfig({
  root: 'web',
  publicDir: '../app/src/main/assets',
  build: { outDir: '../dist', emptyOutDir: true },
})
