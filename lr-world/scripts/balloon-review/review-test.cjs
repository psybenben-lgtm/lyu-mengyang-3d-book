const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const {chromium}=require('playwright-core'), assert=require('node:assert/strict');
const out=path.resolve(__dirname,'../../../气球路标定稿');
(async()=>{
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{
  const page=await browser.newPage({viewport:{width:1280,height:760},hasTouch:true,acceptDownloads:true,offline:true});
  page.setDefaultTimeout(20000);
  const errors=[];
  page.on('pageerror',e=>{console.error(e.message);errors.push(e.message)});
  page.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,200))});
  await page.goto(pathToFileURL(path.join(out,'气球模板.html')).href);
  await page.waitForSelector('body[data-ready=yes]');
  const snap=async name=>page.screenshot({path:path.join(out,name+'.png'),fullPage:true});
  const getCanvas=()=>page.locator('#comparison').evaluate(x=>x.toDataURL());
  await snap('改字预览');
  const old=await getCanvas();
  const transfer=page.waitForEvent('download');await page.locator('#save').click();
  const file=path.join(out,'气球路标.glb');await (await transfer).saveAs(file);
  const b=fs.readFileSync(file);
  assert.equal(b.toString('ascii',0,4),'glTF');assert.equal(b.readUInt32LE(8),b.length);
  const json=JSON.parse(b.toString('utf8',20,20+b.readUInt32LE(12)));
  assert.equal(json.images.length,1);assert.equal(json.meshes.length,4);
  assert(json.images[0].bufferView>=0);
  console.log(b.length,json.nodes.map(n=>n.name),json.materials.map(m=>m.name));
  await page.locator('#orbit').click();await snap('侧面检查');
  await page.locator('#face').click();await page.locator('#reset').click();
  await page.locator('#presets button').nth(1).tap();assert.equal(await page.locator('#title').inputValue(),'同行者');
  await page.locator('#subtitle').fill('');assert.notEqual(old,await getCanvas());
  await page.locator('#title').fill('足球小将');await page.locator('#subtitle').fill('星光中心');
  await page.setViewportSize({width:390,height:844});await snap('手机改字预览');
  await page.locator('#presets button').nth(3).tap();assert.equal(await page.locator('#title').inputValue(),'造梦营地');
  assert.deepEqual(errors,[]);
  console.log('PASS: offline, GLB, rotate, text, touch');
  if(process.argv.includes('--board')){
    await page.setViewportSize({width:976,height:508});
    const shot=(name,dx,dy,label)=>'<article><h3>'+label+'</h3><div><img src="data:image/png;base64,'+
      fs.readFileSync(path.resolve(out,name+'.png')).toString('base64')+'" style="left:-'+dx+'px;top:-'+dy+'px"></div></article>';
    await page.setContent('<!doctype html><meta charset=utf-8><style>body{margin:0;padding:18px;display:flex;gap:14px;color:#23364d;background:#faf7ed;font-family:Microsoft YaHei,sans-serif}h3{font-size:17px;line-height:26px;margin:0 0 12px;text-align:center}article:nth-child(2) h3{color:#b84932}div{position:relative;overflow:hidden;border-radius:17px;width:304px;height:434px}img{position:absolute}</style>'+
      shot('../气球模板初审/广场样件',133,46,'首轮预览')+shot('广场样件',133,46,'搭载版 · 同机位')+shot('同行者样件',148,176,'搭载版 · 同行者'));
    await page.evaluate(()=>Promise.all(Array.from(document.images,i=>i.decode())));
    await snap('气球实机对比');
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
