import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue2';
import { createRequire } from 'node:module';
const desktop = createRequire(import.meta.url)('./tools/desktop-build.cjs');

export default defineConfig({
  root: 'src/web',
  plugins: [vue(), desktop.stampPlugin()],
  build: {
    outDir: '../../dist/web',
    emptyOutDir: true,
  },
});
