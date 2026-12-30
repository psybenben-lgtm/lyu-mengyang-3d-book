// Run with node tests/expedition-mist-browser.mjs [--phone].
import { chromium } from 'playwright-core';
import { createServer } from 'vite';
import { mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';

const phone = process.argv.includes('--phone');
const dir = '.qa_shots/expedition-mist';
const viewport = phone ? {width:390, height:844} : {width:1280, height:760};
await mkdir(dir, {recursive:true});
const server = await createServer({server:{host:'127.0.0.1', port:phone ? 5353 : 5352, open:false, watch:null, hmr:false}});
await server.listen();
const browser = await chromium.launch({
  channel:process.env.CHROME_CHANNEL || 'chrome', headless:true, args:['--enable-unsafe-swiftshader']
});
const page = await browser.newPage({viewport, isMobile:phone, hasTouch:phone, reducedMotion:phone ? 'reduce' : 'no-preference'});
const errors = [];
page.on('pageerror', e => { console.error(e.message); errors.push(e.message); });
const click = async selector => {
  const el = page.locator(selector).first();
  if (phone) await el.tap(); else await el.click();
};
const shot = async (name, ms=1600) => {
  await page.waitForTimeout(ms);
  const path = dir+'/'+(phone ? 'phone-' : '')+name+'.jpg';
  await page.screenshot({path, quality:95});
  console.log(path);
};
try {
  await page.addInitScript(() => localStorage.setItem('lyu_player_profile_v1', JSON.stringify({
    uid:'mist-test', visitedStages:[], inventory:[], starterCharId:'lyu',
    rewardGrants:['onboarding_guide','exp_entrance_starter','first_tour_complete'], stats:{gachaTickets:5}
  })));
  await page.goto(server.resolvedUrls.local[0], {waitUntil:'domcontentloaded'});
  await page.waitForSelector('#ob-next-btn', {state:'attached',timeout:90000});
  await page.waitForFunction(() => !!window.__LR_REWARDS__);
  const x = viewport.width/2, y = viewport.height*.56;
  if (phone) await page.touchscreen.tap(x,y); else await page.mouse.click(x,y);
  await page.waitForSelector('.world-label-pill[data-zone=recruit]', {timeout:120000});
  await shot('map',3100);
  if (phone) {
    await page.touchscreen.tap(342,275);
    await shot('near',2400);
    assert.equal(await page.locator('#btn-overview-mode').innerText(),'回全图');
    await click('#btn-overview-mode');
    await page.waitForTimeout(2000);
    await page.setViewportSize({width:844,height:390});
    await shot('landscape');
    await page.setViewportSize(viewport);
  } else {
    await page.mouse.move(850,510);
    await page.mouse.down();
    await page.mouse.move(570,236,{steps:7});
    await page.mouse.up();
    await page.mouse.move(580,370);
    for(let i=0;i<8;i++) await page.mouse.wheel(0,-100);
    await shot('bend',2600);
    await shot('drift',2700);
    await page.mouse.move(670,400);
    await page.mouse.down({button:'right'});
    await page.mouse.move(750,445,{steps:6});
    await page.mouse.up({button:'right'});
    await shot('angle',2100);
    await click('#btn-overview-mode');
    await page.waitForTimeout(1700);
    await click('#btn-overview-mode');
    await page.waitForTimeout(2100);
    await page.mouse.click(937,107);
    await shot('near',2600);
    assert.equal(await page.locator('#btn-overview-mode').innerText(),'回全图');
    await shot('trackside',3400);
    await click('#btn-overview-mode');
    await page.waitForTimeout(2100);
  }
  await click('.world-label-pill[data-zone=recruit]');
  await page.waitForSelector('#exhibit-nav-next');
  await shot('open',2000);
  for (let i=0; i<7; i++) {
    await click('#exhibit-nav-next');
    await page.waitForTimeout(400);
  }
  await shot('last');
  await click('#btn-overview-mode');
  await shot('return',2000);
  const data = await page.evaluate(() => JSON.parse(localStorage.getItem('lyu_player_profile_v1')));
  for (const id of ['recruit','star_cup','italy_flip','lamasia_2026','pitch','espanyol_2026','porta_festa','surf_cup']) {
    assert.ok(data.visitedStages.includes(id), id);
  }
  assert.deepEqual(errors,[]);
  console.log('PASS',phone ? 'touch' : 'desktop');
} catch (err) {
  await shot('failure',200);
  throw err;
} finally {
  await browser.close();
  await server.close();
}
