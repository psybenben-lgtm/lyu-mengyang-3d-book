const path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url');
const root=path.resolve(__dirname,'../../../lr-world');
const pw=require(path.join(root,'node_modules/playwright-core'));
const out=path.resolve(__dirname,'..');
const assert=require('node:assert/strict');
(async()=>{
 const {createServer}=await import(pathToFileURL(path.join(root,'node_modules/vite/dist/node/index.js')));
 const server=await createServer({root,server:{host:'127.0.0.1',port:54387,open:false,hmr:false},logLevel:'error'});
 await server.listen();
 const url=server.resolvedUrls.local[0];
 const browser=await pw.chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{
 const page=await browser.newPage({viewport:{width:1360,height:780},hasTouch:true});
 const errors=[];page.on('pageerror',e=>{console.log('page:',e.message);errors.push(e.message)});
 page.on('console',m=>{if(m.type()==='error')console.log('ERROR',m.text().slice(0,170))});
 await page.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
 page.on('response',r=>{if(r.url().includes('brand_vi_voting.glb'))console.log('brand asset',r.status(),r.headers()['content-length'])});
 async function ready(){
 await page.waitForFunction(()=>window.__LR_BOOT_DONE__||window.__LR_BOOT_ERROR__,null,{timeout:120000});const e=await page.evaluate(()=>window.__LR_BOOT_ERROR__);if(e)throw Error(e);
 }
 async function frame(n=3){await page.evaluate(count=>new Promise(r=>{function next(){if(--count<0)return r();requestAnimationFrame(next)}next()}),n)}
 async function shot(title){await frame();await page.screenshot({path:path.join(out,title+'.png'),timeout:75000});console.log(title)}
 await page.goto(url,{waitUntil:'domcontentloaded',timeout:90000});await ready();
 console.log('Normal entry loaded');
 await page.goto(url+'?qa=brand_reserved',{waitUntil:'domcontentloaded',timeout:90000});await ready();
 const track=await page.evaluate(()=>{
 const b=window.__QA_STAGES__.brand_reserved;
 const s=b.mixer.getRoot(), names=[];s.traverse(x=>{if(x.name.startsWith('Artwork_'))names.push([x.name,x.material.map.image.width,x.material.map.image.height])});
 return {names,clips:[...b.clipsByName.keys()],pos:b.root.position};
 });
 console.log(track);assert.equal(track.names.length,9);assert.equal(track.clips.length,6);
 async function point(i){
 return await page.evaluate(i=>{
  const b=window.__QA_STAGES__.brand_reserved;
  const o=b.mixer.getRoot().getObjectByName('Vote_Crest_0'+i);
  const pos=o.position.clone().set(0,0,0);o.localToWorld(pos);pos.project(window.__QA_CTX__.perspCam);
  const x=(1+pos.x)*innerWidth/2,y=(1-pos.y)*innerHeight/2;
  return [x,y,document.elementFromPoint(x,y)?.tagName];
 },i);
 }
 async function vote(i,touch){
  const [x,y,el]=await point(i);console.log(touch?'tap':'mouse',i,x,y,el);
  if(touch)await page.touchscreen.tap(x,y);else await page.mouse.click(x,y);
  await frame(2);
  const title=await page.evaluate(()=>document.querySelector('#story-speaker-label')?.textContent);console.log('selected',title);
  if(!title?.includes('0'+i)){await shot('排查点击'+i);throw Error('vote target '+i)}
  await page.evaluate(async()=>{const mod=await import('/src/ui/dialogueBox.js');mod.getStoryDialogueUI().hideDialogue({silent:true})});
  await page.waitForTimeout(360);
 }
 await shot('桌面实机');
 for(let i=1;i<=4;i++)await vote(i,false);
 await page.setViewportSize({width:844,height:390});await frame(4);
 await shot('手机横屏实机');
 for(let i=1;i<=4;i++)await vote(i,true);
 console.log('TEST PASS',errors);
 }finally{await browser.close();await server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
