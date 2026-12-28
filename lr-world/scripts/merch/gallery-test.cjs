const fs=require('node:fs'), path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright-core');
const root=path.resolve(__dirname,'../..');
(async()=>{
 const server=await (await import('vite')).createServer({root,server:{host:'127.0.0.1',hmr:false,port:54504},logLevel:'error'});
 await server.listen();const url=server.resolvedUrls.local[0];
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:900},hasTouch:true});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>r.request().url()===url?r.fulfill({contentType:'text/html',body:'<!DOCTYPE html><html lang="zh"><head><meta charset="utf-8"><style>*{box-sizing:border-box}body{background:#c9d5ab}</style></head><body></body></html>'}):r.request().url().startsWith(url)?r.continue():r.abort());
  await page.goto(url);
  const items=await page.evaluate(async()=>{
    window.album=(await import('/src/ui/merchGallery.js')).createMerchGallery();
    window.album.open();
    await Promise.all([...document.querySelectorAll('.merch-stall img')].map(i=>i.decode()));
    return (await import('/src/config/merchCatalog.js')).MERCH_CATALOG;
  });
  const photo=page.locator('.merch-hd:not([hidden])'),card=id=>page.locator('[data-item="'+id+'"]');
  const shot=async name=>page.screenshot({path:path.join(root,'.runtime/tent-'+name+'.png')});
  const check=async i=>{
    assert.equal(await page.locator('.merch-counter').textContent(),String(i+1).padStart(2,'0')+' / 19');
    await photo.waitFor({timeout:20000});
    assert.equal(await photo.getAttribute('src'),items[i].src);
    assert.equal(await page.locator('.merch-info h2').textContent(),items[i].name);
  };
  await shot('stall');
  assert.deepEqual(await page.locator('[data-item]').evaluateAll(els=>els.map(el=>el.dataset.item)),items.map(x=>x.id));
  assert.deepEqual(await page.locator('.merch-no').evaluateAll(els=>els.map(el=>parseInt(el.textContent))),items.map((_,i)=>i+1));
  const metrics=()=>page.locator('.merch-aisle').evaluate(el=>[el.scrollHeight,el.clientHeight,el.scrollTop,el.scrollWidth,el.clientWidth]);
  console.log('desktop',await metrics());
  assert.equal((await metrics())[0],(await metrics())[1]);
  assert.equal(await page.locator('[data-item]').count(),19);
  assert.equal(await page.locator('.merch-strip button').count(),19);
  for(const [i,item] of items.entries()){
    await card(item.id).click({timeout:4000});await check(i);
    if(item.id==='tee-duo')await shot('detail');
    for(let k=1;k<item.views.length;k++){
      await page.locator('.merch-view').nth(k).click();await photo.waitFor();
      assert.equal(await photo.getAttribute('src'),item.views[k].src);
    }
    if(item.pair){
      await page.locator('.merch-pair-tab[aria-current=false]').click();
      await check(i+(item.id.startsWith('plush')?1:-1));
      if(item.id==='patch-elder')await shot('pair');
    }
    await page.locator('.merch-back').click();
    assert(await card(item.id).evaluate(el=>el===document.activeElement));
  }
  console.log('All 19 card targets, 26 originals and back verified');
  for(const [width,height] of [[844,390],[390,844],[1366,768]]){
    await page.setViewportSize({width,height});await page.waitForTimeout(60);
    await page.locator('.merch-aisle').evaluate(el=>el.scrollTop=0);
    await shot('stall'+width);
    const [sh,h,,sw,w]=await metrics();console.log(width,sh,h,sw,w);assert(sw<=w+1);
    await page.locator('.merch-aisle').evaluate(el=>el.scrollTop=el.scrollHeight);
    const top=(await metrics())[2];
    await card('patch-younger').tap();await check(18);await shot('detail'+width);
    await page.locator('.merch-next').tap();await check(0);
    await page.locator('.merch-zoom').tap();
    await page.locator('.merch-back').tap();
    assert.equal((await metrics())[2],top);
    await page.locator('.merch-aisle').evaluate(el=>el.scrollTop=0);
  }
  await card('canvas-bag').click();await check(4);
  const rect=await page.locator('.merch-picture').boundingBox();
  const drag=async(dx,dy=0)=>{
    const x=rect.x+rect.width/2,y=rect.y+rect.height/2;
    await page.mouse.move(x,y);await page.mouse.down();
    await page.mouse.move(x+dx,y+dy,{steps:6});await page.mouse.up();
  };
  await drag(-100);await check(5);
  await drag(100);await check(4);
  await page.keyboard.press('ArrowRight');await check(5);
  await page.locator('.merch-strip button').nth(3).click();await check(3);
  await page.locator('.merch-zoom').click();
  const transform=()=>photo.evaluate(el=>el.style.transform);
  const before=await transform();
  await drag(-95,65);assert.notEqual(await transform(),before);await check(3);
  await page.keyboard.press('Escape');await check(3);
  assert.equal(await page.locator('.merch-zoom').getAttribute('aria-pressed'),'false');
  await page.keyboard.press('Escape');await card('canvas-bag').waitFor();
  console.log('swipe, strip, keyboard, pan, zoom reset, Escape verified');
  await card('canvas-bag').click();await check(4);await page.mouse.click(2,2);
  assert(!await page.locator('dialog').isVisible());
  await page.evaluate(()=>window.album.open());
  await page.locator('.merch-close').click();
  assert(!await page.locator('dialog').isVisible());
  assert.deepEqual(errors,[]);console.log('PASS');
 }finally{await browser.close();await server.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
