const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright-core');
const root=path.resolve(__dirname,'../..');
const out=path.resolve(root,'../2026.12.23军工区域修改/帐篷先行展');
fs.mkdirSync(out,{recursive:true});
const flag=f=>process.argv.includes('--'+f);
const mobile=flag('phone'),dev=flag('dev'),qa=flag('qa');
(async()=>{
 const {createServer,preview}=await import('vite');
 const opts={host:'127.0.0.1',port:54501,open:false};
 const server=dev?await createServer({root,server:{...opts,hmr:false},logLevel:'error'}):await preview({root,preview:opts,logLevel:'error'});
 if(dev)await server.listen();
 const url=server.resolvedUrls.local[0];
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{
 const page=await browser.newPage({viewport:mobile?{width:844,height:390}:{width:1440,height:850},deviceScaleFactor:mobile?2:1,hasTouch:true,isMobile:mobile});
 page.setDefaultTimeout(80000);
 const errors=[],files=[];
 page.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
 page.on('console',m=>{if(/MilitaryDreamCamp|THREE.PropertyBinding|Merch_Tent|Error:/.test(m.text()))console.log(m.text().slice(0,250))});
 page.on('response',r=>{if(r.url().includes('/merch'))files.push(r.url().split('/').pop());if(r.status()>=400) console.log('HTTP',r.status(),r.url().slice(-80))});
 await page.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
 const frame=(n=2)=>page.evaluate(async n=>{for(let i=0;i<n;i++)await new Promise(r=>requestAnimationFrame(r))},n);
 const shot=async(n,clip)=>{await page.screenshot({path:path.join(out,(qa?'检查':mobile?'横屏':'桌面')+n+'.png'),clip});console.log('saved',n)};
 const tap=(x,y)=>mobile?page.touchscreen.tap(x,y):page.mouse.click(x,y);
 const press=sel=>mobile?page.locator(sel).tap():page.locator(sel).click();
 await page.goto(url+(qa?'?qa=dream_space':''),{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.__LR_BOOT_DONE__||window.__LR_BOOT_ERROR__);
 assert(!await page.evaluate(()=>window.__LR_BOOT_ERROR__));await page.evaluate(()=>document.fonts.ready);
 console.log('booted');
 await require(qa?'./verify.cjs':'./entry.cjs')({page,frame,shot,mobile,tap,press,files,assert,flag});
 assert.deepEqual(errors,[]);
 console.log('PASS');
 }finally{await browser.close();if(dev)await server.close();else await new Promise(r=>server.httpServer.close(r))}
})().catch(e=>{console.error(e);process.exitCode=1});
