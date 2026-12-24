import fs from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { emptyPool, readPool, addVote, publicVote } from '../src/services/brandVotePool.js';

export function createVoteMiddleware({ storeFile }) {
  let queue = Promise.resolve();
  const serial = work => { const next = queue.then(work); queue = next.catch(() => {}); return next; };
  const cookieName = 'lr_brand_voter_v1';
  return async (req, res, next) => {
    const pathname = new URL(req.url, 'http://localhost').pathname;
    if (pathname !== '/api/brand-votes') return next();
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    const send = (code, data) => { res.statusCode = code; res.end(JSON.stringify(data)); };
    if (!['GET', 'POST'].includes(req.method)) return send(405, { error: '不支持的请求' });
    let sameOrigin = true;
    if (req.headers.origin) { try { sameOrigin = new URL(req.headers.origin).host === req.headers.host; } catch { sameOrigin = false; } }
    if (req.method === 'POST' && (!sameOrigin || !req.headers['content-type']?.startsWith('application/json'))) return send(403, { error: '请从游戏页面投票' });
    let uid = req.headers.cookie?.split(';').map(s => s.trim()).find(s => s.startsWith(cookieName + '='))?.slice(cookieName.length + 1);
    if (!/^[a-f0-9-]{36}$/.test(uid || '')) {
      uid = randomUUID();
      res.setHeader('Set-Cookie', cookieName + '=' + uid + '; HttpOnly; SameSite=Lax; Path=/; Max-Age=31536000' + (req.socket.encrypted ? '; Secure' : ''));
    }
    try {
      let choice;
      if (req.method === 'POST') {
        let body = '';
        for await (const chunk of req) { body += chunk; if (body.length > 256) return send(413, { error: '请求过长' }); }
        try { choice = JSON.parse(body).choice; } catch { return send(400, { error: '请选择一个方案' }); }
        if (!Number.isInteger(choice) || choice < 0 || choice > 3) return send(400, { error: '请选择一个方案' });
      }
      const result = await serial(async () => {
        let pool;
        try { pool = readPool(JSON.parse(await fs.readFile(storeFile, 'utf8'))); }
        catch (e) { if (e.code === 'ENOENT') pool = emptyPool(); else throw e; }
        let added = false;
        if (req.method === 'POST') {
          const update = addVote(pool, uid, choice); pool = update.pool; added = update.added;
          if (added) {
            await fs.mkdir(path.dirname(storeFile), { recursive: true });
            const temporary = storeFile + '.' + randomUUID() + '.tmp';
            await fs.writeFile(temporary, JSON.stringify(pool), { flag: 'wx' });
            await fs.rename(temporary, storeFile);
          }
        }
        return { ...publicVote(pool, uid, 'local'), added };
      });
      send(200, result);
    } catch {
      send(503, { error: '暂时无法连接票池，请稍后重试' });
    }
  };
}
export function brandVotePlugin(root) {
  const storeFile = process.env.BRAND_VOTE_STORE || path.resolve(root, '.runtime/brand-votes.json');
  const attach = server => { server.middlewares.use(createVoteMiddleware({ storeFile })); };
  return { name: 'shared-brand-vote-pool', configureServer: attach, configurePreviewServer: attach };
}

