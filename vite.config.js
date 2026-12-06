import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// `npm run build` produces one self-contained dist/index.html (JS and CSS inlined),
// so the game can still be dropped anywhere as a single file, like the original.
export default defineConfig({
  base: './',
  plugins: [viteSingleFile()],
  build: { target: 'es2020' },
  test: { environment: 'node' },
});
