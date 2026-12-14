import { defineConfig } from 'vite';
import { resolve, dirname, relative } from 'path';
import { fileURLToPath, pathToFileURL } from 'url';
import fs from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const HEADER_TPL_PATH = resolve(__dirname, 'scripts/lib/header-template.mjs');
const FOOTER_TPL_PATH = resolve(__dirname, 'scripts/lib/footer-template.mjs');
const CHROME_LIB_PATH = resolve(__dirname, 'scripts/lib/site-chrome.mjs');

function getHtmlEntries(dir = __dirname, entryMap = {}) {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    if (
      file === 'node_modules' ||
      file === '.git' ||
      file === 'dist' ||
      file === 'scratch' ||
      file === 'public' ||
      file === '.cursor' ||
      file === 'content' ||
      file === 'templates' ||
      file === 'site-media-archive' ||
      file === 'backend' ||
      file === 'admin'
    ) {
      continue;
    }
    const fullPath = resolve(dir, file);
    const stat = fs.statSync(fullPath);
    if (stat.isDirectory()) {
      getHtmlEntries(fullPath, entryMap);
    } else if (file.endsWith('.html')) {
      const relPath = fullPath.substring(__dirname.length).replace(/^[\\/]/, '').replace(/\\/g, '/');
      const entryKey = relPath.replace(/\.html$/, '').replace(/[\\/]/g, '_');
      entryMap[entryKey] = fullPath;
    }
  }
  return entryMap;
}

function siteChromePlugin() {
  let chromeVer = 0;

  return {
    name: 'nepal-unique-site-chrome',
    configureServer(server) {
      const watchTargets = [HEADER_TPL_PATH, FOOTER_TPL_PATH, CHROME_LIB_PATH];
      server.watcher.add(watchTargets);
      server.watcher.on('change', (changedPath) => {
        const norm = changedPath.replace(/\\/g, '/');
        if (norm.endsWith('/scripts/lib/header-template.mjs') || norm.endsWith('/scripts/lib/footer-template.mjs') || norm.endsWith('/scripts/lib/site-chrome.mjs')) {
          chromeVer = Date.now();
          server.ws.send({ type: 'full-reload' });
        }
      });
    },
    transformIndexHtml: {
      order: 'pre',
      async handler(html, ctx) {
        const stamp = chromeVer || Math.max(fs.statSync(HEADER_TPL_PATH).mtimeMs, fs.statSync(FOOTER_TPL_PATH).mtimeMs);
        const [{ renderSiteHeader }, { renderSiteFooter }, { applySiteChrome }] = await Promise.all([
          import(`${pathToFileURL(HEADER_TPL_PATH).href}?v=${stamp}`),
          import(`${pathToFileURL(FOOTER_TPL_PATH).href}?v=${stamp}`),
          import(`${pathToFileURL(CHROME_LIB_PATH).href}?v=${stamp}`)
        ]);

        let relPath = 'index.html';
        if (ctx?.filename) {
          relPath = relative(__dirname, ctx.filename).replace(/\\/g, '/');
        } else if (ctx?.path) {
          const clean = ctx.path.replace(/^\/+/, '');
          relPath = clean === '' ? 'index.html' : clean.endsWith('/') ? `${clean}index.html` : clean;
        }
        const depth = Math.max(0, relPath.split('/').length - 1);
        const rootPrefix = '../'.repeat(depth);

        return applySiteChrome(html, {
          relPath,
          rootPrefix,
          renderHeader: renderSiteHeader,
          renderFooter: renderSiteFooter
        });
      }
    }
  };
}

export default defineConfig({
  plugins: [siteChromePlugin()],
  publicDir: 'public',
  server: {
    host: '127.0.0.1',
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:4000',
        changeOrigin: true
      },
      '/admin': {
        target: 'http://127.0.0.1:4000',
        changeOrigin: true
      }
    }
  },
  preview: {
    host: '127.0.0.1',
    port: 4173,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:4000',
        changeOrigin: true
      },
      '/admin': {
        target: 'http://127.0.0.1:4000',
        changeOrigin: true
      }
    }
  },
  build: {
    rollupOptions: {
      maxParallelFileOps: 1,
      input: getHtmlEntries()
    }
  }
});
