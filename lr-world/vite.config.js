import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import { brandVotePlugin } from './server/brandVotes.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function studioLocalPersistPlugin() {
  const publicDir = path.resolve(__dirname, 'public');
  const distDir = path.resolve(__dirname, 'dist');
  const layoutName = 'studio-layout.json';
  const modelsSubDir = path.join('models', 'studio');

  const safeId = (raw) => String(raw || '').replace(/[^a-z0-9_-]/gi, '').slice(0, 48);
  const safeExt = (raw) => (String(raw || '').toLowerCase() === '.gltf' ? '.gltf' : '.glb');

  function readBodyBuffer(req) {
    return new Promise((resolve, reject) => {
      const chunks = [];
      req.on('data', (c) => chunks.push(c));
      req.on('end', () => resolve(Buffer.concat(chunks)));
      req.on('error', reject);
    });
  }

  function writeToPublicAndDist(relPath, data) {
    const pubTarget = path.join(publicDir, relPath);
    fs.mkdirSync(path.dirname(pubTarget), { recursive: true });
    fs.writeFileSync(pubTarget, data);
    if (fs.existsSync(distDir)) {
      const distTarget = path.join(distDir, relPath);
      fs.mkdirSync(path.dirname(distTarget), { recursive: true });
      fs.writeFileSync(distTarget, data);
    }
  }

  function attachMiddleware(middlewares) {
    middlewares.use(async (req, res, next) => {
      const reqUrl = new URL(req.url || '/', 'http://127.0.0.1');
      if (!reqUrl.pathname.startsWith('/__studio/')) {
        next();
        return;
      }

      const sendJson = (status, obj) => {
        res.statusCode = status;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.end(JSON.stringify(obj));
      };

      try {
        if (req.method === 'POST' && reqUrl.pathname === '/__studio/save-layout') {
          const raw = (await readBodyBuffer(req)).toString('utf8');
          const parsed = JSON.parse(raw);
          const formatted = JSON.stringify(parsed, null, 2);
          writeToPublicAndDist(layoutName, formatted);
          sendJson(200, { ok: true, path: 'public/studio-layout.json' });
          return;
        }

        if (req.method === 'POST' && reqUrl.pathname === '/__studio/upload-glb') {
          const id = safeId(reqUrl.searchParams.get('id'));
          const ext = safeExt(reqUrl.searchParams.get('ext'));
          if (!id) {
            sendJson(400, { ok: false, error: 'Missing valid id' });
            return;
          }
          const buf = await readBodyBuffer(req);
          const rel = path.join(modelsSubDir, `${id}${ext}`);
          writeToPublicAndDist(rel, buf);
          sendJson(200, { ok: true, url: `./models/studio/${id}${ext}`, bytes: buf.length });
          return;
        }

        if (req.method === 'POST' && reqUrl.pathname === '/__studio/delete-glb') {
          const id = safeId(reqUrl.searchParams.get('id'));
          if (id) {
            for (const ext of ['.glb', '.gltf']) {
              for (const root of [publicDir, distDir]) {
                const p = path.join(root, modelsSubDir, `${id}${ext}`);
                if (fs.existsSync(p)) fs.unlinkSync(p);
              }
            }
          }
          sendJson(200, { ok: true });
          return;
        }

        if (req.method === 'POST' && reqUrl.pathname === '/__studio/reset') {
          for (const root of [publicDir, distDir]) {
            const lf = path.join(root, layoutName);
            if (fs.existsSync(lf)) fs.unlinkSync(lf);
            const md = path.join(root, modelsSubDir);
            if (fs.existsSync(md)) fs.rmSync(md, { recursive: true, force: true });
          }
          sendJson(200, { ok: true });
          return;
        }

        next();
      } catch (err) {
        sendJson(500, { ok: false, error: err?.message || String(err) });
      }
    });
  }

  return {
    name: 'studio-local-persist',
    configureServer(server) {
      attachMiddleware(server.middlewares);
    },
    configurePreviewServer(server) {
      attachMiddleware(server.middlewares);
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [studioLocalPersistPlugin(), brandVotePlugin(__dirname)],
  build: {
    outDir: 'dist',
    assetsInlineLimit: 4096,
  },
});
