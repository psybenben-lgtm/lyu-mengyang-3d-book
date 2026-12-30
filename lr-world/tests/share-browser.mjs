// node tests/share-browser.mjs [--phone]. Optional independent QR reader in .qa_shots/share-tools.
import { chromium } from 'playwright-core';
import { createServer } from 'vite';
import { mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import assert from 'node:assert/strict';

const phone = process.argv.includes('--phone');
const viewport = phone ? {width:390, height:844} : {width:1280, height:760};
const dir = '.qa_shots/share';
const device = phone ? 'phone' : 'desktop';
const reader = '.qa_shots/share-tools/node_modules/jsqr/dist/jsQR.js';
await mkdir(dir, {recursive:true});
const server = await createServer({
  server:{host:'127.0.0.1', port:phone ? 5353 : 5351, open:false, watch:null, hmr:false}
});
await server.listen();
const browser = await chromium.launch({
  channel:process.env.CHROME_CHANNEL || 'chrome', headless:true, args:['--enable-unsafe-swiftshader']
});
const page = await browser.newPage({viewport, isMobile:phone, hasTouch:phone, acceptDownloads:true});
page.setDefaultTimeout(40000);
const errors = [];
page.on('pageerror', e => { console.error(e.message); errors.push(e.message); });
page.on('console', msg => { if (msg.text().includes('海报失败')) console.log(msg.text()); });
const el = selector => page.locator(selector).first();
const click = selector => phone ? el(selector).tap() : el(selector).click();
const preview = el('#sh-poster-wrap img');
const tickets = () => page.evaluate(() => JSON.parse(localStorage.getItem('lyu_player_profile_v1')).stats.gachaTickets);
async function ready() {
  await page.waitForSelector('#sh-poster-wrap[aria-busy="false"] img');
  return preview.evaluate(async img => { await img.decode(); return img.src; });
}
async function shot(name) {
  await page.waitForTimeout(400);
  await page.screenshot({path:dir+'/'+name+'.jpg', quality:93});
  const bounds = await page.locator('.share-book button,.share-book img,#share-title').evaluateAll(nodes => nodes.map(el => {
    const r = el.getBoundingClientRect();
    return [el.id||el.tagName, r.left,r.top,r.right,r.bottom];
  }));
  const {width,height} = page.viewportSize();
  for (const [,x,y,r,b] of bounds) assert.ok(x >= 0 && y >= 0 && r <= width+1 && b <= height+1,JSON.stringify(bounds));
  console.log(name);
}
async function save(name, w, h) {
  const dims = await preview.evaluate(img => [img.naturalWidth,img.naturalHeight]);
  assert.deepEqual(dims,[w,h]);
  const pending = page.waitForEvent('download');
  await click('#sh-download-btn');
  const download = await pending;
  const file = dir+'/'+device+'-'+name+'.png';
  await download.saveAs(file);
  if (existsSync(reader)) {
    const {readFile} = await import('node:fs/promises');
    const data = await readFile(file);
    const result = await page.evaluate(async png => {
      const img = new Image();
      img.src = 'data:image/png;base64,' + png;
      await img.decode();
      const c = document.createElement('canvas');
      c.width = img.width;
      c.height = img.height;
      const p = c.getContext('2d');
      p.drawImage(img,0,0);
      const pixels = p.getImageData(0,0,c.width,c.height);
      return window.jsQR(pixels.data,c.width,c.height)?.data;
    }, data.toString('base64'));
    assert.equal(result,server.resolvedUrls.local[0]);
    console.log('decoded '+name);
  }
}
try {
  await page.addInitScript(() => {
    localStorage.setItem('lyu_player_profile_v1', JSON.stringify({
      uid:'test', visitedStages:[], inventory:[], starterCharId:'lyu',
      rewardGrants:['onboarding_guide','exp_entrance_starter','first_tour_complete'], stats:{gachaTickets:11}
    }));
    Object.defineProperty(navigator,'clipboard',{value:{async writeText(text) { window.testCopy=text; }}});
  });
  await page.goto(server.resolvedUrls.local[0], {waitUntil:'domcontentloaded'});
  await page.waitForSelector('#ob-next-btn', {state:'attached', timeout:90000});
  await page.waitForFunction(() => !!window.__LR_REWARDS__);
  const x = viewport.width/2, y = viewport.height*.56;
  if (phone) await page.touchscreen.tap(x,y);
  else await page.mouse.click(x,y);
  await page.waitForSelector('#pk-guide-btn', {timeout:120000});
  if (existsSync(reader)) await page.addScriptTag({path:reader});
  await page.waitForTimeout(2000);
  await click('.world-label-pill[data-zone=gacha]');
  await page.waitForSelector('#gc-open-packs');
  await page.waitForTimeout(3000);
  await click('#btn-share-poster');
  const first = await ready();
  await page.waitForTimeout(2600);
  await shot(device);
  assert.equal(await el('[data-view=close]').getAttribute('aria-pressed'),'true');
  const earned = await tickets();
  await click('#sh-copy-btn');
  assert.equal(await page.evaluate(() => window.testCopy),server.resolvedUrls.local[0]);
  await save('portrait',960,1320);
  await click('[data-view=wide]');
  assert.notEqual(first,await ready());
  await page.waitForTimeout(2450);
  await shot(device+'-wide');
  await save('landscape',1440,960);
  await click('[data-view=scene]');
  await ready();
  await page.waitForTimeout(2400);
  await shot(device+'-original');
  await click('#sh-refresh-btn');
  await ready();
  await click('[data-view=vertical]');
  await ready();
  assert.equal(await tickets(),earned);
  if (phone) {
    for (const [w,h] of [[320,568],[844,390],[568,320]]) {
      await page.setViewportSize({width:w,height:h});
      await shot('size-'+w);
    }
    await page.setViewportSize(viewport);
  }
  await click('#sh-close-btn');
  await page.waitForSelector('#share-poster-modal.open',{state:'detached'});
  await click('#btn-overview-mode');
  await page.waitForTimeout(2300);
  await click('#btn-share-poster');
  await ready();
  await shot(device+'-overview');
  assert.equal(await el('[data-view=close]').getAttribute('aria-pressed'),'true');
  await page.keyboard.press('Escape');
  await page.waitForSelector('#share-poster-modal.open',{state:'detached'});
  assert.equal(await tickets(),earned);
  assert.deepEqual(errors,[]);
  console.log('PASS',device);
} catch (e) {
  await page.screenshot({path:dir+'/'+device+'-error.jpg',quality:85}).catch(()=>{});
  throw e;
} finally {
  await browser.close();
  await server.close();
}
