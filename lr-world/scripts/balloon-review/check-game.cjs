// Exercise the actual built client. No injected models, textures or replacement scripts.
const {chromium}=require('playwright-core');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../..'), out=path.resolve(root,'../气球路标定稿');
const labels=require('../../src/config/balloonLabels.json');
const plain=process.argv.includes('--normal'), phone=process.argv.includes('--mobile');
(async()=>{
 const {preview}=await import('vite');
 const server=await preview({root,preview:{host:'127.0.0.1',port:54670,open:false},logLevel:'error'});
 const url=server.resolvedUrls.local[0];
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const errors=[];
 try {
  const page=await browser.newPage({viewport:phone?{width:844,height:390}:{width:1440,height:900},deviceScaleFactor:phone?2:1,isMobile:phone,hasTouch:true});
  page.setDefaultTimeout(120000);
  page.on('pageerror',e=>{console.error(e.message);errors.push(e.message)});
  page.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,170))});
  await page.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
  await page.goto(url+(plain?'':'?qa=hub_plaza'),{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.__LR_BOOT_DONE__||window.__LR_BOOT_ERROR__);
  assert(!await page.evaluate(()=>window.__LR_BOOT_ERROR__));
  const frame=n=>page.evaluate(async n=>{for(let i=0;i<n;i++)await new Promise(r=>requestAnimationFrame(r))},n);
  const snap=name=>page.screenshot({path:path.join(out,name+'.png'),timeout:120000});
  const mobile=async()=>{
    if(!phone) await page.setViewportSize({width:844,height:390});
    await frame(2);
    const values=await page.evaluate(()=>[innerWidth,innerHeight,devicePixelRatio,document.querySelector('#app canvas').width]);
    console.log('mobile',values);
    assert.deepEqual(values,[844,390,phone?2:1,phone?1688:844]);
  };
  await page.evaluate(()=>document.fonts.ready);
  console.log('boot',plain?'ordinary':'QA');
  if(plain) {
    await page.mouse.click(723,734);
    console.log('entered');
    await page.waitForSelector('#ob-close-btn',{state:'visible',timeout:110000}).catch(async e=>{await snap('入口检查');throw e;});
    await page.locator('#ob-close-btn').click();
    await page.mouse.move(526,330);
    await page.mouse.down();
    await page.mouse.move(683,474);
    await page.mouse.up();
    await page.mouse.move(670,410);
    for(let i=0;i<8;i++)await page.mouse.wheel(0,-116);
    await page.waitForFunction(()=>window.__WORLD_DETAIL_LEVEL__()>.95,null,{timeout:100000}).catch(async e=>{await snap('漫游检查');throw e;});
    await frame(3);
    await snap('普通入口_桌面');
    console.log('desktop ok');
    await mobile();
    // Preserve the camera pose when checking the mobile layout.
    await frame(3);
    await snap('普通入口_横屏');
  }else{
    const info=await page.evaluate(async labels=>{
      const {scene}=window.__QA_CTX__,ring=scene.getObjectByName('PlazaPerimeterProps');
      // hub_plaza freezes before the first roam update. Unhide its normal perimeter layer.
      ring.visible=true;
      const parts=Object.keys(labels).map(id=>{
        const g=ring.children.find(x=>x.userData.studioRef?.id===id);
        const b=g.getObjectByName('ParkBalloon'), face=b.getObjectByName('Lettering');
        const mat=face.material,plate=b.getObjectByName('Nameplate');
        return {id,b,face,plate,data:mat.map.image.toDataURL()};
      });
      window.inspectLabels=()=>parts.map(({id,b,face,plate,data})=>{
        const tex=face.material.map.image;
        return {id,lines:b.userData.balloonText,scale:plate.scale.toArray(),same:tex.toDataURL()===data,
          visible:b.parent.visible, dims:[tex.width,tex.height]};
      });
      return window.inspectLabels();
    },labels);
    function check(data) {
      assert.equal(data.length,8);
      for(const {id,lines,scale,same,visible,dims} of data){
        const spec=labels[id];
        assert.deepEqual(lines,[spec.title,spec.subtitle]);assert.deepEqual(scale,[1,1,1]);
        assert(same&&visible);assert.equal(dims[0],768);
      }
    }
    check(info); console.log('checked',info.map(x=>x.lines.join('/')));
    const pose=async a=>{
      await page.evaluate(([x,y,z,pitch,yaw,zoom])=>{
        const {camRig:r}=window.__QA_CTX__;
        r.curTarget.set(x,y,z);r.curPitch=pitch;r.curYaw=yaw;r.curZoom=zoom;
      },a);
      await frame(2);
      check(await page.evaluate(()=>window.inspectLabels()));
    };
    async function canvas(name,x=0,y=0,width=0,height=0) {
      const data=await page.evaluate(({x,y,width,height})=>{
        const src=document.querySelector('#app canvas');
        if(!width)return src.toDataURL().split(',')[1];
        const c=document.createElement('canvas');c.width=width;c.height=height;
        c.getContext('2d').drawImage(src,-x,-y);return c.toDataURL().split(',')[1];
      },{x,y,width,height});
      fs.writeFileSync(path.join(out,name+'.png'),Buffer.from(data,'base64'));
      console.log(name);
    }
    const plaza=[-4.35,4.37,-5.15,16,-7,.87];
    if(!phone) {
    await pose(plaza);await canvas('广场样件',322,0,796,900);
    await pose([7.15,5.06,-10.6,16,-13,.7]);await canvas('同行者样件',420,0,600,610);
    await pose([-10.9,3.2,10.1,25,-7,.59]);await canvas('造梦营地位置',240,0,960,855);
    }
    await mobile();
    await pose([-3.7,4.1,-4.9,23,-20,.8]);
    await canvas(phone?'横屏同机位':'横屏同机位_1x');await snap(phone?'横屏含界面':'横屏含界面_1x');
    if(phone) {
    await pose(plaza);await canvas('横屏广场');
    await pose([7.15,5.06,-10.6,16,-13,.7]);await canvas('横屏同行者');
    await pose([-13.8,4,5.8,24,57,.88]);
    await canvas('横屏看台');
    await pose([-8.4,4,10.6,24,70,.86]);
    await canvas('横屏营地');
    }
  }
  assert.deepEqual(errors,[]);
  console.log('PASS');
 } finally {
  await browser.close();
  await new Promise(r=>server.httpServer.close(r));
 }
})().catch(e=>{console.error(e);process.exitCode=1});
