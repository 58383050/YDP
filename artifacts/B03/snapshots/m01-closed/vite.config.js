import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue2';

export default defineConfig({
  root: 'src/web',
  plugins: [vue()],
  build: {
    outDir: '../../dist/web',
    emptyOutDir: true,
  },
});
