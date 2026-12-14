import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const pdfjsRoot = path.resolve(__dirname, 'node_modules/pdfjs-dist');
const assetFolders = ['cmaps', 'standard_fonts', 'wasm', 'iccs'];

const MIME_TYPES = {
  '.bcmap': 'application/octet-stream',
  '.pfb': 'application/octet-stream',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.wasm': 'application/wasm',
  '.mjs': 'application/javascript; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.icc': 'application/vnd.iccprofile',
  '.properties': 'text/plain; charset=utf-8',
};

function createPdfjsStaticMiddleware() {
  return (req, res, next) => {
    const cleanUrl = (req.url || '').split('?')[0];
    const match = cleanUrl.match(/\/pdfjs\/(cmaps|standard_fonts|wasm|iccs)\/(.+)$/);
    if (!match) {
      next();
      return;
    }

    const [, folder, relPath] = match;
    const safeRel = path.normalize(decodeURIComponent(relPath)).replace(/^(\.\.(\/|\\|$))+/, '');
    const targetFile = path.resolve(pdfjsRoot, folder, safeRel);
    const allowedRoot = path.resolve(pdfjsRoot, folder);

    if (!targetFile.startsWith(allowedRoot) || !fs.existsSync(targetFile) || fs.statSync(targetFile).isDirectory()) {
      next();
      return;
    }

    const ext = path.extname(targetFile).toLowerCase();
    res.setHeader('Content-Type', MIME_TYPES[ext] || 'application/octet-stream');
    fs.createReadStream(targetFile).pipe(res);
  };
}

function pdfjsAssetsPlugin() {
  let outDir = path.resolve(__dirname, 'dist');

  return {
    name: 'pdfjs-self-hosted-assets',
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir);
    },
    configureServer(server) {
      server.middlewares.use(createPdfjsStaticMiddleware());
    },
    configurePreviewServer(server) {
      server.middlewares.use(createPdfjsStaticMiddleware());
    },
    closeBundle() {
      for (const folder of assetFolders) {
        const src = path.join(pdfjsRoot, folder);
        const dest = path.join(outDir, 'pdfjs', folder);
        if (fs.existsSync(src)) {
          fs.cpSync(src, dest, { recursive: true, force: true });
        }
      }
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [pdfjsAssetsPlugin()],
  build: {
    target: 'es2022',
    outDir: 'dist',
    assetsInlineLimit: 0,
  },
});
