import { copyFileSync, mkdirSync } from 'node:fs';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode, command }) => {
  const desktop = mode === 'desktop';
  const outDir = desktop ? 'dist-desktop' : 'dist';
  return {
    plugins: [react(), desktop && {
      name: 'songscope-desktop-assets',
      // Keep the PWA and design galleries out of the embedded WebView assets.
      transformIndexHtml(html) { return html.replace(/\s*<link rel="(?:manifest|apple-touch-icon|icon)"[^>]*>/g, ''); },
      writeBundle() {
        mkdirSync(`${outDir}/brand`, { recursive: true });
        copyFileSync('public/brand/songscope-logo.png', `${outDir}/brand/songscope-logo.png`);
      },
    }],
    publicDir: desktop && command === 'build' ? false : 'public',
    base: './',
    build: { outDir, assetsDir: 'assets' },
    server: { port: 5199, watch: { ignored: ['**/src-tauri/**'] } },
  };
});
