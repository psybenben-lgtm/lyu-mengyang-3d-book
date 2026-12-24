import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { emptyPool, readPool, addVote } from '../src/services/brandVotePool.js';
import { createVoteMiddleware } from '../server/brandVotes.js';
import { createBrandVoteService } from '../src/services/brandVoteService.js';

test('shared local pool survives restart and counts each browser once, including concurrent posts', async () => {
  const directory = await fs.mkdtemp(path.resolve('.runtime/vote-test-'));
  const storeFile = path.join(directory, 'votes.json');
  async function start() {
    const middleware = createVoteMiddleware({ storeFile });
    const server = http.createServer((req, res) => middleware(req, res, () => { res.statusCode = 404; res.end(); }));
    await new Promise(r => server.listen(0, '127.0.0.1', r));
    return { server, url: 'http://127.0.0.1:' + server.address().port + '/api/brand-votes' };
  }
  let { server, url } = await start();
  try {
    const people = await Promise.all(Array.from({ length: 12 }, async () => {
      const res = await fetch(url); assert.deepEqual((await res.json()).counts, [0, 0, 0, 0]);
      return res.headers.get('set-cookie').split(';')[0];
    }));
    async function send(cookie, choice) { const res = await fetch(url, { method: 'POST', headers: { Cookie: cookie, 'Content-Type': 'application/json' }, body: JSON.stringify({ choice }) }); assert.equal(res.status, 200); return res.json(); }
    await Promise.all(people.flatMap((p, i) => [send(p, i % 4), send(p, (i + 1) % 4)]));
    const data = await (await fetch(url, { headers: { Cookie: people[0] } })).json();
    assert.equal(data.counts.reduce((a, b) => a + b), 12); assert.notEqual(data.myVote, null);
    const originalCounts = data.counts;
    await new Promise(r => server.close(r));
    ({ server, url } = await start());
    assert.deepEqual((await send(people[0], 3)).counts, originalCounts);
    await fs.writeFile(storeFile, '{bad');
    const bad = await fetch(url, { method: 'POST', headers: { Cookie: people[0], 'Content-Type': 'application/json' }, body: '{"choice":0}' });
    assert.equal(bad.status, 503); assert.equal(await fs.readFile(storeFile, 'utf8'), '{bad');
  } finally { await new Promise(r => server.close(r)); await fs.rm(directory, { recursive: true }); }
});

test('platform CAS resolves concurrent accounts and prevents account repeat or cross-choice re-vote', async () => {
  globalThis.window = { GameSDK: { isPlatformSDKError: e => typeof e.code === 'string' } };
  let current = null, version = 0, writes = 0;
  const storage = {
    async get() { const value = structuredClone(current), v = version; await new Promise(r => setTimeout(r, 1)); return { value, version: v }; },
    async set({ value, ifVersion }) {
      if (ifVersion !== version) throw Object.assign(new Error('conflict'), { code: 'STORAGE_CONFLICT' });
      current = structuredClone(value); version++; writes++;
    },
  };
  const user = id => createBrandVoteService({ local: false, platform: async () => ({ context: { user: { id } }, storage }) });
  const a = user('account-a'), same = user('account-a'), b = user('account-b');
  await Promise.all([a.refresh(), b.refresh(), same.refresh()]);
  const results = await Promise.all([a.vote(0), same.vote(3), b.vote(2)]);
  assert.equal(current.votes.length, 2); assert.equal(current.counts.reduce((a, b) => a + b), 2);
  assert.equal(results.filter(r => r.added).length, 2); assert.equal(writes, 2);
  await a.vote(1); assert.equal(writes, 2);
  const reloaded = user('account-a'); await reloaded.refresh(); assert.notEqual(reloaded.state.myVote, null);
  const guest = createBrandVoteService({ local: false, platform: async () => ({ context: { user: null }, storage }) });
  await guest.refresh(); assert.equal(guest.state.ready, false);
  await assert.rejects(guest.vote(0)); assert.equal(writes, 2);
});

test('corrupt and failed reads never become empty votes', async () => {
  assert.throws(() => readPool({ v: 1, counts: [1, 0, 0, 0], votes: [] }));
  assert.equal(addVote(emptyPool(), 'a', 1).pool.counts[1], 1);
  let writes = 0;
  const broken = createBrandVoteService({ local: false, platform: async () => ({ context: { user: { id: 'a' } }, storage: { get: async () => { throw new Error('offline'); }, set: async () => { writes++; } } }) });
  await broken.refresh(); assert.equal(broken.state.ready, false);
  await assert.rejects(broken.vote(0)); assert.equal(writes, 0);
});

