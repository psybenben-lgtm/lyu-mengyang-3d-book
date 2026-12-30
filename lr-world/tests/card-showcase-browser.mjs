// Build dist first. Isolated visitor saves only. --compare repeats the same artwork at all 4 counts.
import { preview } from 'vite';
import { chromium } from 'playwright-core';
import { mkdir, readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { CARD_PACKS } from '../src/config/cardPacks.js';

const phone = process.argv.includes('--phone');
const compare = process.argv.includes('--compare');
const rare = process.argv.includes('--rare');
const viewport = phone ? {width:390,height:844} : {width:1280,height:720};
const dir = '.qa_shots/finishes';
await mkdir(dir, {recursive:true});
const server = await preview({preview:{host:'127.0.0.1',port:phone ? 5372 : 5371,open:false}});
const browser = await chromium.launch({channel:process.env.CHROME_CHANNEL || 'chrome',headless:true,
  args:['--enable-unsafe-swiftshader']});
const errors = [];
const names = {1:'普通',3:'进阶',5:'镭射',9:'钻闪'};
const keys = {1:'normal',3:'rare',5:'laser',9:'diamond'};
const captions = {1:'再集 2 张同款，解锁【进阶】卡牌',3:'再集 2 张同款，解锁【镭射】卡牌',5:'再集 4 张同款，解锁【钻闪】卡牌'};
const id = 's0910_lyumengyang';
async function check(n, full) {
  const page = await browser.newPage({viewport, hasTouch:phone, isMobile:phone});
  page.setDefaultTimeout(48000);
  const one = selector => page.locator(selector).first();
  const click = selector => phone ? one(selector).tap() : one(selector).click();
  const wait = ms => page.waitForTimeout(ms);
  const shot = async name => {
    await wait(370);
    await page.screenshot({path:dir+'/'+(phone?'phone-':'')+name+'.jpg',quality:95});
    console.log(name);
  };
  const count = (cardId, count) => ({
    id:'card_'+cardId,category:'gacha_card',meta:{cardId,count}
  });
  const inventory = [
    count('s0910_wangchangyu',1),count('s0910_liukaiyuan',3),count('s0910_langdacheng',5),count(id,n),
    ...CARD_PACKS[0].cards.map(c=>count(c.id,rare?2:phone?8:4))
  ];
  const profile = () => page.evaluate(()=> JSON.parse(localStorage.getItem('lyu_player_profile_v1')));
  page.on('pageerror',e=>{ errors.push(e.message);console.error(e.message); });
  page.on('console',msg=>{
    if (/Shader Error|not compiled|INVALID_OPERATION/i.test(msg.text())) {
      errors.push(msg.text()); console.error(msg.text().slice(0,400));
    }
  });
  await page.addInitScript(inventory=>localStorage.setItem('lyu_player_profile_v1',JSON.stringify({
    uid:'test',visitedStages:[],inventory,starterCharId:'lyu',
    rewardGrants:['onboarding_guide','exp_entrance_starter','first_tour_complete'],stats:{gachaTickets:20}
  })),inventory);
  async function bounds() {
    const result = await page.evaluate(()=>{
      const box = s=>document.querySelector(s).getBoundingClientRect();
      const hero = box('#ped-card-hero'), tabs = box('#ped-series-tabs'), title = box('.ped-head');
      const stage = box('.ped-stage-box'), back = box('#ped-close-btn');
      const sizes = ['.pedestal-sheet','.ped-main-grid','#ped-series-tabs','.ped-head'].filter(s=>{
        const el = document.querySelector(s);
        return el.scrollWidth > el.clientWidth+2 || el.scrollHeight > el.clientHeight+2;
      });
      const flip = box('#ped-flip-btn');
      const overlap = flip.left < hero.right && flip.bottom > hero.top;
      return [hero.height,hero.width,tabs.top-title.bottom,hero.top-stage.top,back.right-innerWidth,sizes,overlap];
    });
    console.log('layout',page.viewportSize().width,JSON.stringify(result));
    assert.ok(result[0]>115 && result[1]>80 && result[2]>5 && result[3]>=0 && result[4]<0);
    assert.deepEqual(result[5],[]);
    assert.equal(result[6],false);
  }
  try {
    await page.goto(server.resolvedUrls.local[0],{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>!!window.__LR_REWARDS__,null,{timeout:100000});
    const x=viewport.width/2,y=viewport.height*.56;
    if(phone) await page.touchscreen.tap(x,y); else await page.mouse.click(x,y);
    await page.waitForSelector('#pk-guide-btn',{timeout:120000});
    await wait(1800);
    await click('.world-label-pill[data-zone=gacha]');
    await click('#gc-open-packs');
    await page.waitForSelector('#gc-pack-confirm');
    if (full) {
      await wait(1700);
      await shot('packs');
      await click('#gc-ov-rules');
      await shot('rules');
      const pack = await one('#gc-select-title').innerText();
      await page.keyboard.press('ArrowRight');
      assert.equal(await one('#gc-select-title').innerText(),pack);
      assert.deepEqual(await page.locator('.gc-rules-tiers b').allTextContents(),Object.values(names));
      await click('#gc-rules-close');
    }
    await click('#gc-ov-pedestal');
    await click('.ped-series-tab:nth-child(3)');
    await click('[data-cid="'+id+'"]');
    if(!phone) await page.mouse.move(1,1);
    await page.waitForFunction(()=>document.querySelector('#ped-hero-img').naturalWidth>0);
    await wait(800);
    assert.equal(await one('#ped-plinth-rarity').textContent(),names[n]);
    assert.equal(await one('#ped-tier-caption').isVisible(),n!==9);
    if (n!==9) assert.equal(await one('#ped-tier-caption').textContent(),captions[n]);
    for (const side of ['front','back']) {
      const face = one('.ped-face-'+side);
      assert.ok(await face.evaluate((el,key)=>el.classList.contains('finish-'+key),keys[n]));
      assert.equal(await face.locator('.ped-foil').count(),n===1 ? 0 : 1);
    }
    const locked = await one('.ped-slot.locked').evaluate(el=>{
      const art=el.querySelector('.ped-art').getBoundingClientRect();
      const label=el.querySelector('.ped-locked-caption').getBoundingClientRect();
      return {text:el.textContent.trim(), inside:label.left>=art.left && label.right<=art.right && label.bottom<=art.bottom && label.top>=art.top};
    });
    assert.equal(locked.text,'未解锁');
    assert.ok(locked.inside);
    await shot('stand-'+n);
    await one('.ped-stage-box').screenshot({path:dir+'/'+(phone?'mobile-':'')+'tier-'+n+'.png'});
    await bounds();
    await click('#ped-flip-btn');
    await wait(700);
    await shot('back-'+n);
    await one('.ped-stage-box').screenshot({path:dir+'/'+(phone?'mobile-':'')+'back-tier-'+n+'.png'});
    await click('#ped-flip-btn');
    await wait(700);
    if(!full) return;
    await click('#ped-rules-btn');
    await page.waitForSelector('#gc-rules-modal.open');
    await page.keyboard.press('Escape');
    await page.waitForSelector('#gc-rules-modal.open',{state:'hidden'});
    assert.ok(await one('#gc-pedestal-modal').isVisible());
    if (!phone) {
      const r = await one('#ped-card-hero').boundingBox();
      await page.mouse.move(r.x+r.width/2,r.y+r.height/2);
      await page.mouse.down();
      await page.mouse.move(r.x+r.width/2+100,r.y+r.height/2+8,{steps:5});
      assert.match(await one('#ped-card-hero').evaluate(n=>n.style.transform),/rotateY\(72/);
      await page.mouse.up();
      await page.mouse.move(0,0);
    }
    await click('.ped-series-tab:nth-child(2)');
    assert.ok(await one('#ped-hero-mystery-front').isVisible());
    await shot('locked');
    await click('.ped-series-tab:first-child');
    await wait(650);
    await shot('animal');
    await click('.ped-series-tab:nth-child(3)');
    await click('[data-cid="s0910_langdacheng"]');
    await wait(700);
    for(const [width,height] of (phone ? [[320,568],[844,390],[568,320]] : [[1024,768],[768,1024]])) {
      await page.setViewportSize({width,height});
      await shot('size-'+width);
      await bounds();
    }
    await page.setViewportSize(viewport);
    await click('#ped-close-btn');
    if (phone) await shot('again');
    await click('#gc-pack-confirm');
    await click('#gc-skip-btn');
    await page.waitForSelector('#gc-reveal-tip.upgraded');
    await wait(1400);
    await shot('reveal');
    assert.match(await one('#gc-reveal-tip').textContent(),rare?/进阶/:phone?/钻闪/:/镭射/);
    await click('#gc-flip-side');
    await wait(1500);
    await shot('reveal-back-'+(rare?'rare':phone?'diamond':'laser'));
    await click('#gc-to-pedestal');
    await page.waitForSelector('#gc-pedestal-modal.open');
    await wait(780);
    await shot('received');
    await click('#ped-close-btn');
    await click('#gc-close-ov');
    assert.equal((await profile()).stats.gachaTickets,19);
    assert.deepEqual(errors,[]);
    console.log('PASS interactions, upgrade, return and ticket balance');
  } catch(e) {
    await shot('error').catch(()=>{});
    throw e;
  } finally {
    await page.close();
  }
}
try {
  for (const n of (compare?[9,1,3,5]:[9])) await check(n, n===9);
  assert.deepEqual(errors,[]);
  if (compare) {
    const proof = await browser.newPage({viewport:{width:1640,height:610}});
    const images = await Promise.all(Object.keys(names).map(async n => {
      const bytes = await readFile(dir+'/tier-'+n+'.png');
      return '<img src="data:image/png;base64,'+bytes.toString('base64')+'">';
    }));
    await proof.setContent('<style>body{display:flex;margin:0;gap:16px;align-items:center;justify-content:center;background:#fffaf0;height:100vh}img{border-radius:22px}</style>'+images.join(''));
    await proof.screenshot({path:dir+'/four-finishes.png'});
    const backs = await Promise.all(Object.keys(names).map(async n => {
      const bytes = await readFile(dir+'/back-tier-'+n+'.png');
      return '<img src="data:image/png;base64,'+bytes.toString('base64')+'">';
    }));
    await proof.setContent('<style>body{display:flex;margin:0;gap:16px;align-items:center;justify-content:center;background:#fffaf0;height:100vh}img{border-radius:22px}</style>'+backs.join(''));
    await proof.screenshot({path:dir+'/four-finishes-back.png'});
  }
} finally {
  await browser.close();
  await server.close();
}
