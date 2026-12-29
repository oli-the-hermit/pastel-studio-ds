import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { componentsPlugin, tokensPlugin } from '@pastel-studio/catalog/vite';

const page = (name: string) => fileURLToPath(new URL(name, import.meta.url));

// DOCS_BASE sets the public path for hosting under a sub-path, e.g. /pastel-studio-ds/ on GitHub Pages.
export default defineConfig({
  base: process.env.DOCS_BASE ?? '/',
  plugins: [react(), tokensPlugin(), componentsPlugin()],
  server: { port: 5310, strictPort: true },
  // touch.html is the phone and tablet design, shown in frames by its page (Foundations).
  build: { rollupOptions: { input: { main: page('index.html'), touch: page('touch.html') } } },
});
