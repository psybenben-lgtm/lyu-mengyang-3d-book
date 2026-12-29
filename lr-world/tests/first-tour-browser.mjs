// Run with node tests/first-tour-browser.mjs [--phone]. Uses an isolated browser
// profile and an in-process Vite server. No data is sent to a vote service.
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { createServer } from 'vite';
import { mkdir } from 'node:fs/promises';
import { CARD_PACKS } from '../src/config/cardPacks.js';

const phone = process.argv.includes('--phone');
const viewport = phone ? {width:390, height:844} : {width:1100, height:720};
const dir = '.qa_shots/first-tour-' + (phone ? 'phone' : 'desktop');
await mkdir(dir, {recursive:true});
const server = await createServer({server:{host:'127.0.0.1',port:phone ? 5386 : 5387,open:false,watch:null,hmr:false}});
await server.listen();
const browser = await chromium.launch({channel:process.env.CHROME_CHANNEL || 'chrome',headless:true,args:['--enable-unsafe-swiftshader']});
const page = await browser.newPage({viewport,hasTouch:phone,isMobile:phone});
page.setDefaultTimeout(40000);
const errors = [];
page.on('pageerror', err => { console.error(err.message); errors.push(err.message); });
page.on('request', req => { if (req.url().includes('/api/brand-votes')) errors.push('legacy vote request'); });
const shot = async (name, wait = 650) => {
  await page.waitForTimeout(wait);
  await page.screenshot({path:dir + '/' + name + '.jpg',quality:86});
  console.log(name);
};
const el = selector => page.locator(selector).first();
const click = selector => phone ? el(selector).tap() : el(selector).click();
const next = () => click('[data-ft=next]');
const visit = () => click('[data-ft=visit]');
const back = () => click('[data-ft=return]');
const profile = () => page.evaluate(() => JSON.parse(localStorage.getItem('lyu_player_profile_v1')));
const station = id => page.waitForSelector('.first-tour[data-mode=dialog][data-stop=' + id + ']');
async function enter() {
  await page.goto(server.resolvedUrls.local[0], {waitUntil:'domcontentloaded'});
  await page.waitForSelector('#ob-next-btn', {state:'attached',timeout:90000});
  await page.waitForFunction(() => !!window.__LR_REWARDS__);
  const x = viewport.width/2, y = viewport.height*.56;
  if (phone) await page.touchscreen.tap(x,y);
  else await page.mouse.click(x,y);
}
async function tear() {
  await page.waitForSelector('#gc-seam-line');
  const {x,y,width} = await el('#gc-seam-line').boundingBox();
  const start = Math.max(3,x+2), end = Math.min(viewport.width-1,x+width+10);
  if (phone) {
    const cdp = await page.context().newCDPSession(page);
    const touch = (type, pos) => cdp.send('Input.dispatchTouchEvent',{type,touchPoints:pos == null ? [] : [{x:pos,y,id:1}]});
    await touch('touchStart',start);
    for (let i=1;i<=10;i++) await touch('touchMove',start+(end-start)*i/10);
    await touch('touchEnd');
    await cdp.detach();
  } else {
    await page.mouse.move(start,y);
    await page.mouse.down();
    await page.mouse.move(end,y,{steps:10});
    await page.mouse.up();
  }
}

try {
  await enter();
  await page.waitForSelector('.ob-backdrop.open',{timeout:120000});
  await page.keyboard.press('Escape');
  await page.mouse.click(8,180);
  assert.equal(await el('.ob-backdrop.open').isVisible(),true);
  for (let i=0;i<2;i++) await click('#ob-next-btn');
  assert.doesNotMatch(await el('#ob-desc').textContent(), /点击左下角入口/);
  await click('#ob-next-btn');
  await station('entrance');
  assert.match(await el('#ft-title').textContent(), /准备好探索乐园了吗/);
  await shot('welcome');
  await page.mouse.click(2,270);
  await next();
  await shot('picker',1600);
  assert.doesNotMatch(await el('#sp-bio').textContent(), /←|→|C 键/);
  assert.match(await el('#sp-bio').textContent(), /点一点你感兴趣的小将/);
  assert.equal(await el('[data-ft=return]').isVisible(), true);
  assert.equal(await el('#starter-picker-card').getAttribute('data-guided'), 'unpicked');
  assert(await el('#sp-confirm').isDisabled());
  const activeFace = () => page.locator('.sp-pill[aria-pressed=true]');
  assert.equal(await activeFace().count(), 0);
  assert.equal(await page.locator('.sp-pill img').evaluateAll(icons =>
    icons.length === 5 && icons.every(img => img.naturalWidth > 0)), true);
  await page.mouse.click(10,120);
  await page.keyboard.press('m');
  await page.keyboard.press('ArrowRight');
  assert(await el('#sp-confirm').isEnabled());
  assert.equal(await el('#starter-picker-card').getAttribute('data-guided'), 'picked');
  assert.equal(await activeFace().count(), 1);
  const previous = await activeFace().getAttribute('data-char-id');
  await page.keyboard.press('c');
  assert.notEqual(await activeFace().getAttribute('data-char-id'), previous);
  await page.keyboard.press('ArrowLeft');
  assert.equal(await activeFace().getAttribute('data-char-id'), previous);
  await back();
  await station('entrance');
  await next();
  assert(await el('#sp-confirm').isDisabled());
  for (const id of ['rabbit','mouse','player_v2','lyu','lion']) {
    const btn = '[data-char-id=' + id + ']';
    await click(btn);
    assert.equal(await activeFace().count(), 1);
    assert.equal(await activeFace().getAttribute('data-char-id'), id);
    assert.equal(await el('#sp-name').textContent(), await el(btn).getAttribute('aria-label'));
    assert(await el('#sp-bio').textContent());
  }
  await shot('partner',1600);
  await click('#sp-confirm');
  await page.waitForSelector('.first-tour[data-mode=walk] .ft-dialog');
  await shot('walk',1400);
  assert.equal(await el('.ft-dialog').isVisible(), true);
  assert.equal((await profile()).starterCharId,'lion');
  assert.equal((await profile()).stats.gachaTickets,6);
  if (phone) {
    for (let step = 0; step < 6; step++) {
      if (await page.locator('.first-tour[data-mode=dialog][data-stop=gacha]').isVisible().catch(() => false)) break;
      await page.touchscreen.tap(viewport.width * 0.5, viewport.height * 0.25);
      await page.waitForTimeout(1100);
    }
  } else {
    await page.keyboard.down('KeyW');
    await page.waitForSelector('.first-tour[data-mode=dialog][data-stop=gacha]', { timeout: 20000 });
    await page.keyboard.up('KeyW');
  }
  await station('gacha');
  await shot('gacha-dialog', 1200);
  await next();
  await page.waitForSelector('.first-tour[data-mode=packs][data-phase=select] .ft-dialog');
  await shot('select',1350);
  assert.equal(await el('.ft-dialog').isVisible(), true);
  assert.equal(await el('[data-ft=return]').isVisible(), true);
  assert.equal(await el('#gc-pack-confirm').isVisible(), false);
  assert.equal(await el('#ft-title').textContent(), CARD_PACKS[0].name);
  assert.match(await el('#ft-copy').textContent(), /本系列共 9 张卡，一次抽卡消耗 1 张抽卡券/);
  assert.doesNotMatch(await el('#ft-copy').textContent(), /工艺/);
  await click('#gc-pack-next');
  assert.equal(await el('#ft-title').textContent(), CARD_PACKS[1].name);
  assert.match(await el('#ft-copy').textContent(), /本系列共 14 张卡，一次抽卡消耗 1 张抽卡券/);
  await click('[data-ft=next]');
  await page.waitForSelector('.first-tour[data-mode=packs][data-phase=tear] .ft-dialog');
  await shot('tear',1350);
  assert.equal(await el('.ft-dialog').isVisible(), true);
  assert.equal(await el('.ft-seam-ring').isVisible(), true);
  assert(!(await el('#gc-skip-btn').isVisible()));
  assert(!(await el('#gc-back-select').isVisible()));
  assert.match(await el('#ft-copy').textContent(), /按住向右滑动，拆开这包属于你的小将卡吧/);
  assert.doesNotMatch(await el('#ft-copy').textContent(), /工艺/);
  assert.match(await el('[data-ft=next]').textContent(), /已点亮 0 \/ 3 颗星/);
  await click('[data-ft=prev]');
  await page.waitForSelector('.first-tour[data-mode=packs][data-phase=select] .ft-dialog');
  await back();
  await station('gacha');
  assert.equal((await profile()).stats.gachaTickets,6);
  await next();
  await page.waitForSelector('.first-tour[data-mode=packs][data-phase=select] .ft-dialog');
  await click('[data-ft=next]');
  await page.waitForSelector('.first-tour[data-mode=packs][data-phase=tear] .ft-dialog');
  await page.waitForTimeout(1250);
  await tear();
  await page.waitForSelector('.gacha-overlay[data-phase=reveal]');
  await page.waitForSelector('.first-tour[data-mode=packs][data-phase=reveal] .ft-dialog');
  await shot('result');
  assert.equal(await el('.ft-dialog').isVisible(), true);
  assert.match(await el('.ft-count').textContent(), /2 \/ 8 · 已收卡/);
  const saved = await profile();
  assert.equal(saved.stats.gachaDraws,1);
  assert.equal(saved.stats.gachaTickets,5);
  assert(saved.firstTour.draw.cardId);
  await back();
  await station('gacha');
  await next();
  await page.waitForSelector('.first-tour[data-mode=packs][data-phase=reveal] .ft-dialog');
  assert.deepEqual((await profile()).firstTour.draw,saved.firstTour.draw);
  if (!phone) {
    await enter();
    await page.waitForSelector('.first-tour[data-stop=gacha]',{timeout:120000});
    await next();
    await page.waitForSelector('.first-tour[data-mode=packs][data-phase=reveal] .ft-dialog');
    assert.deepEqual((await profile()).firstTour.draw,saved.firstTour.draw);
    await visit();
    await page.waitForSelector('#gc-pedestal-modal.open');
    await shot('pedestal', 500);
    assert.equal(await el('.ft-dialog').isVisible(), false);
    assert.match(await el('.ft-return-label').textContent(), /回到球星卡/);
    await back();
    await page.waitForSelector('.first-tour[data-mode=packs][data-phase=reveal] .ft-dialog');
    assert.equal(await el('.ft-dialog').isVisible(), true);
    assert.equal(await el('#gc-pedestal-modal').evaluate(node => node.classList.contains('open')), false);
  }
  await next();
  await station('stadium_2034');
  assert.match(await el('#ft-copy').textContent(), /2021 首届.*2026 第六届/);
  assert.doesNotMatch(await el('#ft-copy').textContent(), /六届比赛都在/);
  await shot('cup',3200);
  await visit();
  assert.equal(await el('[data-ft=return]').isVisible(), true);
  assert.match(await el('.ft-return-hint').textContent(), /先过主线/);
  await shot('calendar',3000);
  await back();
  await station('stadium_2034');
  await next();
  await station('recruit');
  assert.match(await el('#ft-copy').textContent(), /反馈邮箱/);
  assert.match(await el('.ft-event-meta').textContent(), /第 1 \/ 8 站/);
  await page.waitForTimeout(3000);
  assert.match(await el('.ft-event-meta').textContent(), /第 [2-8] \/ 8 站/);
  await click('.ft-events button:nth-child(2)');
  assert.match(await el('.ft-event-meta').textContent(), /第 2 \/ 8 站/);
  await shot('expedition',2600);
  await visit();
  await click('#exhibit-nav-next');
  await back();
  await station('recruit');
  assert.equal((await profile()).firstTour.eventId,'italy_flip');
  await next();
  await station('trophy_gallery');
  assert.match(await el('#ft-copy').textContent(), /夺冠时刻获得的奖杯/);
  assert.doesNotMatch(await el('#ft-copy').textContent(), /读到它的故事/);
  await shot('trophy', 1800);
  await next();
  await station('brand_reserved');
  assert.match(await el('#ft-copy').textContent(), /并肩战斗的伙伴.*新 logo/);
  await shot('brand', 1800);
  await visit();
  await click('[data-quick="1"]');
  await shot('try-on',1000);
  await click('#vote');
  await click('#confirmCancelBtn');
  assert.equal((await profile()).crestVote2027, undefined);
  if (!phone) {
    await click('#vote');
    await click('#confirmSubmitBtn');
    await shot('voted');
    const voted = await profile();
    assert.equal(voted.crestVote2027,1);
    assert.equal(voted.stats.gachaTickets,6);
    await click('.cfj27-choice #next');
    assert(await el('#vote').isDisabled());
  }
  await back();
  await station('brand_reserved');
  await next();
  if (await el('.first-tour').getAttribute('data-stop') === 'sea_bay') {
    assert.match(await el('#ft-copy').textContent(), /放空发呆.*掉落抽奖道具/);
    await shot('sea-bay', 1200);
    await next();
  }
  await station('dream_space');
  if (!phone) {
    await visit();
    await shot('camp',2200);
    await click('.merch-close');
    await back();
    await station('dream_space');
  }
  await next();
  await station('gift');
  await shot('gift');
  const before = await profile();
  await next();
  await page.waitForSelector('#pk-guide-btn');
  await shot('finished',1600);
  const after = await profile();
  assert.equal(after.stats.gachaTickets,before.stats.gachaTickets+5);
  assert.equal(after.stats.gachaDraws,1);
  assert.equal(after.firstTour,null);
  assert.equal(after.rewardGrants.filter(id => id === 'first_tour_complete').length,1);
  if (!phone) {
    await enter();
    await page.waitForSelector('#pk-guide-btn',{timeout:120000});
    assert(!(await el('.first-tour').isVisible()));
    assert(!(await el('.ob-backdrop.open').isVisible()));
    assert.deepEqual((await profile()).stats,after.stats);
  }
  assert.deepEqual(errors,[]);
  console.log('PASS',phone?'touch':'desktop',after.stats.gachaTickets,'tickets');
} catch(err) {
  await shot('failure');
  throw err;
} finally {
  await browser.close();
  await server.close();
}
