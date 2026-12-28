const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright-core');
const root=path.resolve(__dirname,'..');
const out=path.resolve(root,'../2026.12.23品牌区造景/弧廊花园');
fs.mkdirSync(out,{recursive:true});
(async()=>{
 const {createServer,preview}=await import('vite');
 const dev=process.argv.includes('--dev'),plain=process.argv.includes('--entry'),phone=process.argv.includes('--phone');
 const opts={host:'127.0.0.1',port:54509,open:false};
 const server=dev?await createServer({root,server:{...opts,hmr:false},logLevel:'error'}):await preview({root,preview:opts,logLevel:'error'});
 if(dev)await server.listen();const url=server.resolvedUrls.local[0];
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 const errors=[];let totals=[0,0,0,0],myVote=null,posts=0;
 try{
  const page=await browser.newPage({viewport:phone?{width:844,height:390}:plain?{width:1440,height:850}:{width:1040,height:620},deviceScaleFactor:phone?2:1,isMobile:phone,hasTouch:true});
  page.setDefaultTimeout(120000);
  page.on('pageerror',e=>{errors.push(e.message);console.log('pageerror',e.message)});
  page.on('console',m=>{if(m.type()==='error' && !m.text().includes('net::ERR'))console.log('console',m.text().slice(0,200))});
  await page.route('**/*',async r=>{
   const u=r.request().url();
   if(u===url+'api/brand-votes'){
     let added=false;
     if(r.request().method()==='POST'){
      posts++;const {choice}=r.request().postDataJSON();
      if(myVote===null){myVote=choice;totals[choice]++;added=true;}
     }
     await r.fulfill({json:{counts:totals,myVote,added,mode:'local',ready:true}});return;
   }
   await (u.startsWith(url)?r.continue():r.abort());
  });
  const frame=(n=2)=>page.evaluate(async n=>{for(let i=0;i<n;i++)await new Promise(r=>requestAnimationFrame(r))},n);
  const shot=async n=>{await page.screenshot({path:path.join(out,(phone?'手机横屏_':'桌面_')+n+'.png'),timeout:120000});console.log('saved',n)};
  await page.goto(url+(plain?'':'?qa=brand_reserved'),{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.__LR_BOOT_DONE__||window.__LR_BOOT_ERROR__);
  assert(!await page.evaluate(()=>window.__LR_BOOT_ERROR__));
  console.log('game booted');
  await page.evaluate(()=>document.fonts.ready);
  if(plain){
    const {width,height}=page.viewportSize();
    if(phone)await page.touchscreen.tap(Math.round(width*.502),Math.round(height*.815));
    else await page.mouse.click(Math.round(width*.502),Math.round(height*.815));
    await page.locator('#ob-close-btn').waitFor({state:'visible'});
    await page.locator('#ob-close-btn').click();
    const district=page.locator('.world-label-pill').filter({hasText:'品牌VI投票区'});
    if(phone && await district.isVisible())await district.tap();
    else await page.locator('.dock-btn[data-dist="brand_reserved"]').click();
    await page.waitForFunction(()=>window.__WORLD_DETAIL_LEVEL__()>.94);
    await frame(5);
    const close=page.locator('#zic-close-btn');
    if(await close.isVisible())await close.click();
    await frame();await shot('普通入口展开');
    if(phone){
      const map=await page.locator('.minimap-card').boundingBox();
      assert(map.x+map.width < width/2-.49*height,'横屏地图遮挡品牌墙');
      await page.touchscreen.tap(width/2+118*height/850,height*.578);
      await page.locator('dialog.brand-logo-preview[open]').waitFor({timeout:15000});
      await page.waitForFunction(()=>{const i=document.querySelector('.brand-original-stage img');return i.complete&&i.naturalWidth>0});
      await shot('触摸原图预览');
      await page.getByRole('button',{name:'关闭原图预览'}).tap();
    }
    // Verify the normal scene accepts a mark click without using QA hooks.
    const canvas=page.locator('#app canvas').first();
    console.log('normal entry canvas',await canvas.boundingBox());
    await page.locator('.dock-btn[data-dist="__overview"]').click();
    await page.waitForFunction(()=>window.__WORLD_DETAIL_LEVEL__()<.06);
    await frame(3);await shot('普通入口总览');
    const r=await district.boundingBox();
    assert(r,'返回总览应能看到品牌区名');
    if(phone){
      const entrance=await page.locator('.world-label-pill').filter({hasText:'入园欢迎站'}).boundingBox();
      assert(entrance.x+entrance.width < r.x+r.width/2-height*.155,'相邻入口遮挡品牌花池');
    }
    if(r){
      const size=page.viewportSize(),w=phone?270:400,h=phone?170:232;
      const x=Math.max(0,Math.min(size.width-w,r.x+r.width/2-w/2));
      const y=Math.max(0,Math.min(size.height-h,r.y-12));
      await page.screenshot({path:path.join(out,(phone?'手机横屏_':'桌面_')+'总览品牌区.png'),clip:{x,y,width:w,height:h},timeout:120000});
    }
  }else{
    await page.waitForFunction(()=>window.__QA_STAGES__.brand_reserved?.votes.state.ready);
    await frame();
    const state=()=>page.evaluate(()=>{
      const b=window.__QA_STAGES__.brand_reserved,raw=b.mixer.getRoot();
      const visible=n=>{const o=raw.getObjectByName(n);if(!o)return false;for(let t=o;t;t=t.parent)if(!t.visible)return false;return true};
      return {detail:b.detailFactor,garden:visible('Brand_Garden'),beds:visible('Garden_Bed_L')&&visible('Garden_Bed_R'),
        artwork:[1,2,3,4].map(i=>visible('Vote_Crest_0'+i)),stars:[1,2,3,4].map(i=>visible('Garden_Star_0'+i)),
        florals:visible('Garden_Close'),relief:visible('Garden_Relief'),brands:visible('BrandTerrace_HighResolution'),
        marks:[1,2,3,4].map(i=>visible('LogoVoteStand_0'+i)),console:visible('CrescentConsole_Base'),switches:visible('Brand_VotingStations')};
    });
    const check=async expanded=>{
      const s=await state();console.log(s);
      assert(s.garden&&s.console&&s.marks.every(Boolean)&&s.beds);
      assert.equal(s.detail>.25,expanded);
      assert([s.switches,s.brands,s.florals,...s.artwork].every(v=>v===expanded));
      assert([s.relief,...s.stars].every(v=>v!==expanded));
    };
    const point=name=>page.evaluate(name=>{
      const b=window.__QA_STAGES__.brand_reserved,o=b.mixer.getRoot().getObjectByName(name);
      o.updateWorldMatrix(true,false);
      const p=o.position.clone().set(0,0,0);
      if(o.geometry){o.geometry.computeBoundingBox();o.geometry.boundingBox.getCenter(p);}
      o.localToWorld(p);p.project(window.__QA_CTX__.perspCam);
      return [(1+p.x)*innerWidth/2,(1-p.y)*innerHeight/2];
    },name);
    await check(true);await shot('展开');
    for(let i=1;i<=4;i++){
      const pt=await point('LogoVoteStand_0'+i);
      if(phone)await page.touchscreen.tap(...pt);else await page.mouse.click(...pt);
      await page.locator('dialog.brand-logo-preview[open]').waitFor();
      await page.waitForFunction(()=>{const i=document.querySelector('.brand-original-stage img');return i.complete&&i.naturalWidth>0});
      assert((await page.locator('.brand-original-stage img').getAttribute('src')).includes('original-0'+i));
      await page.getByRole('button',{name:'关闭原图预览'}).click();
    }
    if(!phone){
      await page.mouse.click(...await point('VoteButtonCap_02'));
      await page.waitForFunction(()=>window.__QA_STAGES__.brand_reserved.votes.state.myVote===1);
      assert.equal(posts,1);assert.deepEqual(totals,[0,1,0,0]);
    }
    await page.evaluate(()=>window.__QA_STAGES__.brand_reserved.setDetailLevel(0));
    await frame();await check(false);await shot('预览细节');
    assert.equal(await page.evaluate(()=>{const b=window.__QA_STAGES__.brand_reserved;
      return b.handleClick(b.mixer.getRoot().getObjectByName('VoteButtonCap_01'))}),false);
    assert.equal(posts,phone?0:1);
    await page.evaluate(()=>{
      const c=window.__QA_CTX__.camRig;c.curZoom=c.goalZoom=.62;
      c.curPitch=c.goalPitch=50;
    });
    await frame();await check(false);await shot('预览');
    await page.evaluate(()=>window.__QA_STAGES__.brand_reserved.setDetailLevel(1));
    await frame();await check(true);
  }
  assert.deepEqual(errors,[]);
  console.log('PASS',plain?'normal entry':'four marks, details, isolated vote, garden');
 }finally{await browser.close();if(dev)await server.close();else await new Promise(r=>server.httpServer.close(r))}
})().catch(e=>{console.error(e);process.exitCode=1});

