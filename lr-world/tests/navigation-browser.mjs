// Run with node tests/navigation-browser.mjs [--phone | --landscape].
// Use a temporary, returning visitor profile. Never load a live player's data.
import { chromium } from 'playwright-core';
import { createServer } from 'vite';
import { mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';

const landscape = process.argv.includes('--landscape');
const phone = process.argv.includes('--phone');
const touch = phone || landscape;
const viewport = landscape ? {width:844, height:390} :
  phone ? {width:390, height:844} : {width:1280, height:760};
const dir = '.qa_shots/navigation' + (landscape ? '-landscape' : phone ? '-phone' : '');
const tickets = landscape ? 0 : 11;
await mkdir(dir, {recursive:true});
const server = await createServer({
  server:{host:'127.0.0.1', port:landscape ? 5345 : phone ? 5343 : 5341, open:false, watch:null, hmr:false}
});
await server.listen();
const browser = await chromium.launch({
  channel:process.env.CHROME_CHANNEL || 'chrome', headless:true, args:['--enable-unsafe-swiftshader']
});
const page = await browser.newPage({viewport, isMobile:touch, hasTouch:touch});
page.setDefaultTimeout(40000);
const errors = [];
page.on('pageerror', e => { console.error(e.message); errors.push(e.message); });
const el = selector => page.locator(selector).first();
const click = selector => touch ? el(selector).tap() : el(selector).click();
const profile = () => page.evaluate(() => JSON.parse(localStorage.getItem('lyu_player_profile_v1')));
async function shot(name, delay=1300) {
  await page.waitForTimeout(delay);
  await page.screenshot({path:dir+'/'+name+'.jpg', quality:93});
  console.log(name);
}
async function checkRow(selector) {
  const boxes = await page.locator(selector).evaluateAll(nodes => nodes
    .map(n => n.getBoundingClientRect()).filter(r => r.width && r.height)
    .map(r => [r.left, r.right]).sort((a,b) => a[0]-b[0]));
  const width = page.viewportSize().width;
  for (const [i,[left,right]] of boxes.entries()) {
    assert.ok(left >= 0 && right <= width && (!i || left >= boxes[i-1][1]), selector+' '+JSON.stringify(boxes));
  }
}

try {
  await page.addInitScript(n => localStorage.setItem('lyu_player_profile_v1', JSON.stringify({
    uid:'test', visitedStages:[], inventory:[], starterCharId:'lyu',
    rewardGrants:['onboarding_guide','exp_entrance_starter','first_tour_complete'], stats:{gachaTickets:n}
  })), tickets);
  await page.goto(server.resolvedUrls.local[0], {waitUntil:'domcontentloaded'});
  await page.waitForSelector('#ob-next-btn', {state:'attached', timeout:90000});
  await page.waitForFunction(() => !!window.__LR_REWARDS__);
  const x = viewport.width/2, y = viewport.height*.56;
  if (touch) await page.touchscreen.tap(x,y);
  else await page.mouse.click(x,y);
  await page.waitForSelector('#pk-guide-btn', {timeout:120000});
  await shot('map',3000);
  assert.equal(await el('#btn-hud-zone-info').count(),0);
  assert.equal(await el('.zone-info-card').count(),0);
  assert.equal(await el('#btn-overview-mode').innerText(),'去探索');
  await click('.world-label-pill[data-zone=gacha]');
  await page.waitForSelector('#gc-open-packs');
  await shot('plaza',3500);
  await checkRow('.hud-top button');
  assert.equal(await el('#btn-overview-mode').innerText(),'回全图');
  await click('#gc-open-packs');
  await shot('packs',2400);
  await checkRow('.gc-ov-top .gc-glass-pill');
  assert.equal(await el('#gc-close-ov').innerText(),'返回乐园');
  assert.equal(await el('#gc-ov-tickets').textContent(),String(tickets));
  assert.equal(await el('#gc-ov-quests').isVisible(),!tickets);
  assert.equal(await el('#gc-open-packs').isVisible(),false);
  if (landscape) {
    await page.setViewportSize({width:320, height:568});
    await shot('narrow');
    await checkRow('.gc-ov-top .gc-glass-pill');
    await page.setViewportSize(viewport);
  }
  await click('#gc-ov-pedestal');
  await shot('stand');
  if (!touch) {
    await page.setViewportSize({width:390,height:844});
    await shot('stand-phone',800);
    assert.ok((await el('.ped-card-hero').boundingBox()).height > 180);
    await page.setViewportSize({width:844,height:390});
    await shot('stand-landscape',800);
    assert.ok((await el('.ped-card-hero').boundingBox()).height > 115);
    await page.setViewportSize(viewport);
  }
  await click('#ped-close-btn');
  await click('#gc-pack-next');
  await shot('switch');
  await click('#gc-close-ov');
  await shot('back');
  assert.equal((await profile()).stats.gachaTickets,tickets);
  assert.equal(await el('#btn-overview-mode').innerText(),'回全图');
  // In addition to the CTA, the tower itself opens the same panel.
  if (touch) await click('#gc-open-packs');
  else await page.mouse.click(viewport.width*.48,viewport.height*.67);
  await page.waitForSelector('.gacha-overlay.visible[data-phase=select]');
  await click('#gc-pack-confirm');
  await page.waitForSelector('#gc-skip-btn');
  await shot('tear',1800);
  await checkRow('.gc-ov-top .gc-glass-pill');
  await click('#gc-skip-btn');
  await page.waitForSelector('.gacha-overlay[data-phase=reveal]');
  await shot('reveal',1600);
  await click('#gc-close-ov');
  await click('#btn-overview-mode');
  await shot('backmap',2500);
  assert.equal(await el('#btn-overview-mode').innerText(),'去探索');
  assert.equal((await profile()).stats.gachaTickets, Math.max(0,tickets-1));
  await click('#btn-overview-mode');
  await page.waitForSelector('#gc-open-packs');
  await page.waitForTimeout(1700);
  if (landscape) {
    await page.setViewportSize({width:320, height:568});
    await shot('narrow-plaza');
    await checkRow('.hud-top button');
    await page.setViewportSize(viewport);
  }
  await page.keyboard.down('s');
  try {
    await page.waitForSelector('#gc-open-packs',{state:'hidden',timeout:35000});
  } finally {
    await page.keyboard.up('s');
  }
  await shot('walked',2000);
  assert.equal(await el('#btn-overview-mode').innerText(),'回全图');
  assert.equal(await el('#gc-open-packs').isVisible(),false);
  assert.deepEqual(errors,[]);
  console.log('PASS',dir);
} catch(e) {
  await shot('failure');
  throw e;
} finally {
  await browser.close();
  await server.close();
}
