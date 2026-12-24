const {pathToFileURL}=require('node:url'),path=require('node:path');
module.exports=async function verify({page,files,hit,frame,shot,mobile,assert}){
 const {MERCH_CATALOG:items}=await import(pathToFileURL(path.resolve(__dirname,'../../src/config/merchCatalog.js')));
 const click=(x,y)=>mobile?page.touchscreen.tap(x,y):page.mouse.click(x,y);
 const current=()=>page.evaluate(()=>window.__QA_STAGES__.dream_space.merchShowcase.userData.getCurrentIndex());
 const select=i=>page.evaluate(i=>window.__QA_STAGES__.dream_space.merchShowcase.userData.select(i),i);
 const pause=async()=>page.locator('dialog[open] .merch-hd:not([hidden])').waitFor({timeout:15000});
 const check=async i=>{
   await pause();
   const view=await page.evaluate(()=>{
     const d=document.querySelector('dialog.merch-gallery');
     return [d.dataset.product,d.querySelector('h2').textContent,d.querySelector('.merch-hd').getAttribute('src'),d.querySelector('.merch-hd').naturalWidth>0,d.querySelectorAll('.merch-strip button').length];
   });
   assert.deepEqual(view,[items[i].id,items[i].name,items[i].src,true,19]);
 };
 assert(await page.evaluate(async()=>{
   const s=window.__QA_STAGES__.dream_space;
   await s.merchShowcase.userData.ready;
   return !s.root.getObjectByName('Zone_Apparel_Rack')&&!s.root.getObjectByName('Zone_Merch_Booth');
 }));
 await select(0);await frame();await shot('联名展柜');
 console.log('hit',await hit(),'hd requests before click',files.filter(f=>/\.(png|jpg)$/.test(f)).length);
 assert(!files.some(f=>/\.(png|jpg)$/.test(f)));
 await page.evaluate(()=>window.__QA_STAGES__.dream_space.merchShowcase.userData.update(1,true));
 await page.waitForFunction(()=>{
   const api=window.__QA_STAGES__.dream_space.merchShowcase.userData;
   api.update(4.55,true);api.update(.32,true);api.update(.33,true);
   return api.getCurrentIndex()===1;
 });
 await frame();await shot('温变杯');
 await click(...await hit());await check(1);await shot('商品图册');
 const showAngle=async(i,k)=>{
   const btn=page.locator('.merch-view').nth(k);
   if(mobile)await btn.tap();else await btn.click();
   await pause();
   assert.equal(await page.locator('.merch-hd').getAttribute('src'),items[i].views[k].src);
 };
 await showAngle(1,1);await showAngle(1,0);
 const session=await page.context().newCDPSession(page);
 const drag=async dx=>{
   const box=await page.locator('.merch-picture').boundingBox();
   const x=Math.round(box.x+box.width/2),y=Math.round(box.y+box.height/2);
   if(mobile){
     const touch=(type,points)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:points});
     await touch('touchStart',[{x,y}]);await touch('touchMove',[{x:x+dx,y}]);await touch('touchEnd',[]);
   }else{
     await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+dx,y);await page.mouse.up();
   }
 };
 await drag(-100);await check(2);await drag(100);await check(1);
 await page.locator('.merch-prev').click();await check(0);await shot('卫衣原图');
 await page.locator('.merch-prev').click();await check(18);
 await page.locator('.merch-next').click();await check(0);
 if(!mobile){
   await page.keyboard.press('ArrowLeft');await check(18);
   await page.keyboard.press('ArrowRight');await check(0);
 }
 await page.locator('.merch-zoom').click();
 assert(await page.locator('.merch-gallery.is-zoomed').count());
 const transform=()=>page.locator('.merch-hd').evaluate(im=>im.style.transform);
 const before=await transform();await drag(81);assert.notEqual(await transform(),before);
 if(mobile)await page.locator('.merch-zoom').click();else await page.keyboard.press('Escape');
 await check(0);
 assert.equal(await current(),1);
 console.log('swipe, arrows, loop, zoom, pan, pause passed');
 if(!mobile){
   const paths=await page.evaluate(async()=>{
     const d=document.querySelector('dialog.merch-gallery'), paths=[];
     for(const b of d.querySelectorAll('.merch-strip button')){
       b.click();
       await new Promise((ok,fail)=>{
          const timer=setTimeout(()=>{o.disconnect();fail(new Error('timeout '+d.dataset.product))},12000);
          const o=new MutationObserver(()=>{
            const img=d.querySelector('.merch-hd:not([hidden])');
            if(!img)return;
            clearTimeout(timer);o.disconnect();paths.push(img.getAttribute('src'));ok();
          });
          o.observe(d,{childList:true,subtree:true});
       });
     }
     return paths;
   });
   assert.deepEqual(paths,items.map(p=>p.src));
   console.log('all 19 originals loaded');
   for(const [i,p] of items.entries()){
     if(p.views.length<2)continue;
     await page.locator('.merch-strip button').nth(i).evaluate(b=>b.click());
     await check(i);await showAngle(i,1);
   }
   console.log('all additional angles loaded');
 }
 await page.locator('.merch-strip button').nth(2).click();await check(2);
 await page.locator('.merch-close').click();
 await page.waitForFunction(()=>{const s=window.__QA_STAGES__.dream_space;return !s.isAlbumOpen&&s.merchShowcase.userData.getCurrentIndex()===2});
 await frame();await shot('毛绒展品');
 if(!mobile){
   const stats=await page.evaluate(async n=>{
     const obj=window.__QA_STAGES__.dream_space.merchShowcase;
     const pass=[];
     for(let i=0;i<n;i++){
       await obj.userData.select(i);
       const p=obj.getObjectByName('ProductPoster') || obj.getObjectByName('ProductRelief');
       pass.push(obj.userData.getCurrentIndex()===i && p?.children.some(m=>m.material.map?.image?.naturalWidth>0 && m.geometry.attributes.position.count>0));
     }
     return pass;
   },items.length);
   console.log('verified turntable items',stats.filter(Boolean).length);assert(stats.every(Boolean));
 }
};
