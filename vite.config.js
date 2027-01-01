import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { defineConfig } from 'vite';

// Injects all built dist/assets/* JS/CSS/font bundles into dist/sw.js and versions the cache name
// so signed-in and offline users always boot reliably without internet after one online visit.
function daynouraSwPrecachePlugin() {
  return {
    name: 'daynoura-sw-precache',
    apply: 'build',
    closeBundle() {
      const distDir = path.resolve(process.cwd(), 'dist');
      const swPath = path.join(distDir, 'sw.js');
      if (!fs.existsSync(swPath)) return;

      const assetsDir = path.join(distDir, 'assets');
      let assetUrls = [];
      if (fs.existsSync(assetsDir)) {
        const walk = (dir, prefix) => {
          for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
            const full = path.join(dir, entry.name);
            const rel = `${prefix}/${entry.name}`;
            if (entry.isDirectory()) walk(full, rel);
            else if (/\.(js|css|woff2?|svg|png)$/i.test(entry.name)) assetUrls.push(rel);
          }
        };
        walk(assetsDir, '/assets');
        assetUrls.sort();
      }

      const hash = crypto.createHash('sha1').update(assetUrls.join('|')).digest('hex').slice(0, 8);
      let swCode = fs.readFileSync(swPath, 'utf8');
      swCode = swCode.replace(
        /const CACHE_NAME = 'daynoura-shell-v\d+';/,
        `const CACHE_NAME = 'daynoura-shell-v8-${hash}';`
      );
      swCode = swCode.replace(
        'const BUILD_ASSETS = [];',
        `const BUILD_ASSETS = ${JSON.stringify(assetUrls)};`
      );
      fs.writeFileSync(swPath, swCode, 'utf8');
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [daynouraSwPrecachePlugin()],
  server: {
    host: '0.0.0.0',
    port: 3000,
    allowedHosts: true,
  },
  preview: {
    host: '0.0.0.0',
    port: 3000,
    allowedHosts: true,
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    sourcemap: false,
  },
});
