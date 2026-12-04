import { defineConfig, type Plugin } from 'vite';
import { readdirSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

function pageInputs(): Record<string, string> {
  const inputs: Record<string, string> = { main: resolve(__dirname, 'index.html') };
  if (existsSync(resolve(__dirname, '404.html'))) inputs.notFound = resolve(__dirname, '404.html');
  const toolsDir = resolve(__dirname, 'tools');
  if (existsSync(toolsDir)) {
    for (const slug of readdirSync(toolsDir)) {
      const p = resolve(toolsDir, slug, 'index.html');
      if (existsSync(p)) inputs[`tool-${slug}`] = p;
    }
  }
  return inputs;
}

const generate: Plugin = {
  name: 'toolbin-generate-pages',
  async buildStart() {
    const { execSync } = await import('node:child_process');
    execSync('tsx scripts/generate-pages.ts', { stdio: 'inherit' });
  },
};

export default defineConfig({
  base: '/toolbin/',
  plugins: [generate],
  build: { rollupOptions: { input: pageInputs() } },
});
