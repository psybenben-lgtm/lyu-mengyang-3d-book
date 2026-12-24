const fs = require('node:fs'), path = require('node:path'), { pathToFileURL } = require('node:url');
const root = path.resolve(__dirname, '..'), out = path.resolve(root, '../2026.12.22品牌区域替换、邮箱与分享系统/高清品牌弧墙');
const pw = require(path.join(root, 'node_modules/playwright-core')), assert = require('node:assert/strict');
(async () => {
  process.env.BRAND_VOTE_STORE = path.join(root, '.runtime/vote-browser-test.json');
  if (fs.existsSync(process.env.BRAND_VOTE_STORE)) throw Error('Test data path already exists');
  const { createServer, preview } = await import(pathToFileURL(path.join(root, 'node_modules/vite/dist/node/index.js')));
  const production = process.argv.includes('--dist');
  const server = production
    ? await preview({ root, preview: { host: '127.0.0.1', port: 54388, open: false }, logLevel: 'error' })
    : await createServer({ root, server: { host: '127.0.0.1', port: 54388, open: false, hmr: false }, logLevel: 'error' });
  if (!production) await server.listen(); const url = server.resolvedUrls.local[0];
  const browser = await pw.chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] });
  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 850 }, hasTouch: true });
    const page = await context.newPage(), errors = [];
    page.on('pageerror', e => { console.log('page', e.message); errors.push(e.message); });
    page.on('console', m => { if (m.type() === 'error') console.log('console', m.text().slice(0, 180)); });
    await page.route('**/*', r => r.request().url().startsWith(url) ? r.continue() : r.abort());
    await page.goto(url + '?qa=brand_reserved', { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.__LR_BOOT_DONE__ || window.__LR_BOOT_ERROR__, null, { timeout: 120000 });
    if (await page.evaluate(() => window.__LR_BOOT_ERROR__)) throw Error(await page.evaluate(() => window.__LR_BOOT_ERROR__));
    await page.waitForFunction(() => window.__QA_STAGES__?.brand_reserved?.votes?.state.ready);
    async function frame() { await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))); }
    async function point(name) {
      return page.evaluate(name => {
        const b = window.__QA_STAGES__.brand_reserved, object = b.mixer.getRoot().getObjectByName(name);
        object.updateWorldMatrix(true, false); const p = object.position.clone().set(0, 0, 0); object.localToWorld(p); p.project(window.__QA_CTX__.perspCam);
        return [(1 + p.x) * innerWidth / 2, (1 - p.y) * innerHeight / 2];
      }, name);
    }
    async function click(name) { const [x, y] = await point(name); console.log('click', name, x, y); await page.mouse.click(x, y); await frame(); }
    const initial = await page.evaluate(() => window.__QA_STAGES__.brand_reserved.votes.state);
    assert.deepEqual(initial.counts, [0, 0, 0, 0]); assert.equal(initial.myVote, null);
    await frame(); await page.screenshot({ path: path.join(out, '投票按钮_桌面实机.png'), timeout: 60000 });
    for (let i = 1; i <= 4; i++) {
      await click('Vote_Crest_0' + i);
      await page.waitForSelector('dialog.brand-logo-preview[open]');
      const data = await page.locator('.brand-original-stage img').evaluate(img => new Promise(resolve => { const done = () => resolve([img.naturalWidth, img.naturalHeight, img.getAttribute('src')]); if (img.complete) done(); else img.onload = done; }));
      assert.deepEqual(data.slice(0, 2), [512, 512]); assert(data[2].includes('original-0' + i)); console.log('original', i, data);
      assert.equal(await page.evaluate(() => window.__QA_STAGES__.brand_reserved.votes.state.myVote), null);
      if (i === 4) await page.screenshot({ path: path.join(out, '投票_原图预览.png'), timeout: 60000 });
      await page.getByRole('button', { name: '关闭原图预览' }).click();
    }
    // The red switch is its own target, independent of opening a mark.
    const red = await page.evaluate(() => {
      const b = window.__QA_STAGES__.brand_reserved, cap = b.voteStations.group.getObjectByName('VoteStation_02').children.find(x => x.userData.brandAction?.kind === 'vote' && x.geometry?.type === 'CylinderGeometry' && x.material.color?.getHex() !== 0xffedcf);
      const s = b.voteStations.group.getObjectByName('VoteStation_02');
      const p = s.position.clone().set(0, 1.038, .30); s.localToWorld(p); p.project(window.__QA_CTX__.perspCam);
      return [(1 + p.x) * innerWidth / 2, (1 - p.y) * innerHeight / 2];
    });
    await page.mouse.click(...red); await page.waitForFunction(() => window.__QA_STAGES__.brand_reserved.votes.state.myVote === 1);
    assert.deepEqual(await page.evaluate(() => window.__QA_STAGES__.brand_reserved.votes.state.counts), [0, 1, 0, 0]);
    await page.reload({ waitUntil: 'domcontentloaded' }); await page.waitForFunction(() => window.__LR_BOOT_DONE__, null, { timeout: 120000 });
    await page.waitForFunction(() => window.__QA_STAGES__.brand_reserved.votes.state.ready);
    assert.equal(await page.evaluate(() => window.__QA_STAGES__.brand_reserved.votes.state.myVote), 1);
    await click('Vote_Crest_03'); await page.waitForSelector('dialog[open]');
    assert.equal(await page.locator('.brand-preview-vote').isDisabled(), true);
    await page.getByRole('button', { name: '关闭原图预览' }).click();
    // Another browser shares the count, but retains its own single chance.
    const other = await browser.newContext();
    const response = await other.request.get(url + 'api/brand-votes'); const shared = await response.json();
    assert.deepEqual(shared.counts, [0, 1, 0, 0]); assert.equal(shared.myVote, null);
    await other.close();
    await page.setViewportSize({ width: 844, height: 390 }); await frame();
    await page.screenshot({ path: path.join(out, '投票按钮_手机横屏.png'), timeout: 60000 });
    const [x, y] = await point('Vote_Crest_04'); await page.touchscreen.tap(x, y); await page.waitForSelector('dialog[open]');
    await page.screenshot({ path: path.join(out, '投票_手机原图.png'), timeout: 60000 });
    await page.getByRole('button', { name: '关闭原图预览' }).click();
    assert.equal(errors.length, 0); console.log('PASS: originals, separate vote, shared counts, refresh, lockout, touch');
  } finally {
    await browser.close();
    if (production) await new Promise(r => server.httpServer.close(r)); else await server.close();
    if (fs.existsSync(process.env.BRAND_VOTE_STORE)) fs.unlinkSync(process.env.BRAND_VOTE_STORE);
  }
})().catch(e => { console.error(e); process.exitCode = 1; });

