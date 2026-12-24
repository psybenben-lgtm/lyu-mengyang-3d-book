const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../../../lr-world');
const pw=require(path.join(root,'node_modules/playwright-core'));
const file=path.resolve(__dirname,'../新logo与品牌区_悬浮立柱版.glb');
(async()=>{
 const browser=await pw.chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{
 const page=await browser.newPage({viewport:{width:1680,height:990}});
 page.on('pageerror',e=>console.log('page:',e.message));
 page.on('console',m=>{if(m.type()!=='debug')console.log('page:',m.text().slice(0,300))});
 await page.route('**/*',async r=>{
   const u=new URL(r.request().url()),p=u.pathname;
   if(u.hostname!=='127.0.0.1')return r.abort();
   if(p==='/')return r.fulfill({contentType:'text/html',body:'<!DOCTYPE html><style>body{margin:0}canvas{display:block}</style><script type="importmap">'+JSON.stringify({imports:{three:'/node_modules/three/build/three.module.js','three/addons/':'/node_modules/three/examples/jsm/','three/examples/jsm/':'/node_modules/three/examples/jsm/'}})+'</script><body></body>'});
   if(p==='/models/brand_vi_voting.glb')return r.fulfill({path:file,contentType:'model/gltf-binary'});
   if(p.endsWith('.js')&&(p.startsWith('/node_modules/three/')||p.startsWith('/src/')))return r.fulfill({path:path.join(root,p),contentType:'text/javascript'});
   return r.abort();
 });
 await page.goto('http://127.0.0.1/');
 console.log(await page.evaluate(async()=>{
  const T=await import('three'), {BrandPlazaScene}=await import('/src/scenes/brandPlazaScene.js');
  const ren=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
  ren.setSize(1680,990);ren.shadowMap.enabled=true;ren.shadowMap.type=T.PCFShadowMap;
  document.body.appendChild(ren.domElement);
  const sc=new T.Scene();sc.background=new T.Color(0xc6d7ab);
  const plaza=new BrandPlazaScene(sc,null,0,0,{rotDeg:0});await plaza.init();
  if(!plaza.mixer)throw Error('GLB load failed');
  const raw=plaza.mixer.getRoot();
  const badges=raw.getObjectsByProperty('isMesh',true).filter(m=>m.name.startsWith('Float_'));
  const voteClips=Array.from(new Set(plaza.clickables.map(m=>m.userData.brandAction?.clip).filter(Boolean)));
  if(voteClips.length!==4||badges.length!==10||plaza.clipsByName.size!==6)throw Error('missing targets');
  plaza.setDetailLevel(.1);
  if(plaza.detailNodes.find(x=>x.visible)||!plaza.mascotGroup.visible)throw Error('LOD');
  plaza.setDetailLevel(1);
  const y0=badges.map(o=>o.position.y);
  plaza.update(.47);
  if(!badges.every((o,i)=>o.position.y!==y0[i])) throw Error('Idle missing');
  for(const c of voteClips){
    const n=raw.getObjectByName('LogoVoteStand_'+c.slice(-2)),base=n.scale.clone();
    plaza._playClip(c);plaza.update(.15);if(n.scale.equals(base))throw Error(c);plaza.update(.6);plaza.update(.4);
  }
  plaza._playClip('mascot_bounce');plaza.update(.22);plaza.update(1);plaza.update(.4);
  const hemi=new T.HemisphereLight(0xfffdf9,0xe6d7be,1.24);sc.add(hemi);
  const key=new T.DirectionalLight(0xfff6e5,1.66);key.position.set(-16,32,22);key.castShadow=true;
  key.shadow.mapSize.set(2048,2048);Object.assign(key.shadow.camera,{left:-5.6,right:5.6,bottom:-5.6,top:5.6,near:24,far:65});
  key.shadow.bias=-.00012;key.shadow.normalBias=.003;key.shadow.radius=3;sc.add(key);
  const fill=new T.DirectionalLight(0xeef5ff,.42);fill.position.set(16,16,-12);sc.add(fill);
  const rim=new T.DirectionalLight(0xffead0,.34);rim.position.set(8,14,-22);sc.add(rim);
  const floor=new T.Mesh(new T.PlaneGeometry(140,140),new T.MeshStandardMaterial({color:0xc6d7ab,roughness:1}));
  floor.rotation.x=-Math.PI/2;floor.position.y=-.006;floor.receiveShadow=true;sc.add(floor);
  window.renderModel=(width,pitch,yaw,x,y,z,mode='persp')=>{
    pitch*=Math.PI/180;yaw*=Math.PI/180;
    let center=new T.Vector3(x,y,z).multiplyScalar(.34);
    const w=width*.34,aspect=1680/990;
    const cam=mode==='ortho'?new T.OrthographicCamera(-w/2,w/2,w/2/aspect,-w/2/aspect,.01,100):new T.PerspectiveCamera(31,aspect,.01,100);
    const dist=w/(2*aspect*Math.tan(31*Math.PI/360));
    cam.position.set(Math.cos(pitch)*Math.sin(yaw),Math.sin(pitch),Math.cos(pitch)*Math.cos(yaw)).multiplyScalar(dist).add(center);
    cam.lookAt(center);cam.updateProjectionMatrix();ren.render(sc,cam);
  };
  return {voteClips,badges:badges.length,animations:[...plaza.clipsByName.keys()],detail:plaza.detailNodes.length};
 }));
 const shots=[
 ['入口实拍',30.5,24.5,0,0,1.84,-.51],
 ['斜侧实拍',32.3,29,23,0,1.67,-.6],
 ['左侧细节',10.2,19,-8,-7.30,2.03,-3.23],
 ['右侧细节',10.2,19,8,7.30,2.03,-3.23]
 ];
 for(const [title,...args]of shots){
  await page.evaluate(a=>window.renderModel(...a),args);
  await page.screenshot({path:path.resolve(__dirname,'../'+title+'.png')});console.log('render',title);
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

