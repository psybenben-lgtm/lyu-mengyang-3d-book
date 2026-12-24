const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const {chromium}=require('playwright-core');
const root=path.resolve(__dirname,'../..'),out=path.resolve(root,'../2026.12.23军工区域修改/联名展柜');
fs.mkdirSync(out,{recursive:true});
const args=process.argv.slice(2), baseline=args.includes('--before'), plain=args.includes('--entry'), mobile=args.includes('--phone'),dev=args.includes('--dev');
(async()=>{
 const {preview,createServer}=await import('vite');
 const opts={host:'127.0.0.1',port:54501,open:false};
 const server=dev?await createServer({root,server:{...opts,hmr:false},logLevel:'error'}):await preview({root,preview:opts,logLevel:'error'});
 if(dev)await server.listen();
 const url=server.resolvedUrls.local[0];
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{
 const page=await browser.newPage({viewport:mobile?{width:844,height:390}:{width:1440,height:850},deviceScaleFactor:mobile?2:1,hasTouch:true,isMobile:mobile});
 page.setDefaultTimeout(110000);
 const errors=[],files=[];
 page.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
 page.on('response',r=>{if(r.url().includes('/merch'))files.push(r.url().split('/').pop());if(r.status()>=400) console.log('HTTP',r.status(),r.url().slice(-80))});
 await page.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
 const frame=(n=2)=>page.evaluate(async n=>{for(let i=0;i<n;i++)await new Promise(r=>requestAnimationFrame(r))},n);
 const shot=async n=>{await page.screenshot({path:path.join(out,(mobile?'横屏':'桌面')+n+'.png')});console.log('saved',n)};
 const open=async()=>{await page.goto(url+(plain?'':'?qa=dream_space'),{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.__LR_BOOT_DONE__||window.__LR_BOOT_ERROR__);
 assert(!await page.evaluate(()=>window.__LR_BOOT_ERROR__));await page.evaluate(()=>document.fonts.ready);};
 await open();
 if(plain){await require('./entry.cjs')({page,frame,shot,mobile});}
 else {
  await frame(4);
  console.log('scene',await page.evaluate(()=>{const s=window.__QA_STAGES__.dream_space;return [s.merchShowcase?.name,!!s.root.getObjectByName('Zone_Apparel_Rack'),!!s.root.getObjectByName('Zone_Merch_Booth'),s.root.visible,s.cx,s.cz]}));
  const hit=()=>page.evaluate(()=>{const o=window.__QA_STAGES__.dream_space.merchShowcase.userData.hitMesh;
   const pt=o.getWorldPosition(o.position.clone()).project(window.__QA_CTX__.perspCam);
   return [Math.round((pt.x+1)*innerWidth/2),Math.round((1-pt.y)*innerHeight/2)];});
  if(baseline){
    await page.evaluate(()=>window.__QA_STAGES__.dream_space.merchShowcase.userData.ready);
    await frame();await shot('展柜初看');console.log(await hit());
    await page.mouse.click(...await hit());await frame();await shot('展柜测试');
  }
  else await require('./verify.cjs')({page,files,hit,frame,shot,mobile,assert});
 }
 assert.deepEqual(errors,[]);
 console.log('PASS');
 }finally{await browser.close();if(dev)await server.close();else await new Promise(r=>server.httpServer.close(r))}
})().catch(e=>{console.error(e);process.exitCode=1});
