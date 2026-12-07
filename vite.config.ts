import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import react from '@vitejs/plugin-react';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';

/** Writes dist/sw.js from src/sw.js with the list of built files, so the app works offline after one visit. */
function serviceWorker(): Plugin {
  return {
    name: 'home-bar-service-worker',
    apply: 'build',
    closeBundle() {
      const dist = join(import.meta.dirname, 'dist');
      const walk = (dir: string): string[] =>
        readdirSync(dir).flatMap((name) => {
          const path = join(dir, name);
          return statSync(path).isDirectory() ? walk(path) : [path];
        });
      const files = walk(dist)
        .map((path) => '/' + relative(dist, path).split('\\').join('/'))
        .filter((url) => !url.endsWith('.license.json') && !url.endsWith('.txt') && !url.endsWith('.map') && url !== '/sw.js' && url !== '/assets/icons/icon-1024.png')
        .sort();
      const hash = createHash('sha256');
      for (const url of files) hash.update(url).update(readFileSync(join(dist, url)));
      const source = readFileSync(join(import.meta.dirname, 'src/sw.js'), 'utf8')
        .replace('__VERSION__', hash.digest('hex').slice(0, 12))
        .replace('__FILES__', JSON.stringify(files.map((url) => (url === '/index.html' ? '/' : url))));
      writeFileSync(join(dist, 'sw.js'), source);
    },
  };
}

export default defineConfig({
  plugins: [react(), serviceWorker()],
  build: { target: 'es2022', assetsDir: 'build' },
  test: { include: ['tests/**/*.test.ts'] },
});
