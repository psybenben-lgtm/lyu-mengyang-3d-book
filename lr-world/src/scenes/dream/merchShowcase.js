// The olive travel case, captions and cutouts share one hit target. A change of
// product swaps the mesh and the name together at the middle of the turn.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { MERCH_CATALOG as products } from '../../config/merchCatalog.js';

// 轻量海报立牌：直接用商品原图贴平面，不做轮廓挤出，避免轮播时主线程卡顿。
function makePoster(texture) {
  const image = texture.image;
  const scale = Math.min(2.42 / image.width, 1.55 / image.height);
  const w = scale * image.width, h = scale * image.height;
  const model = new THREE.Group();
  model.name = 'ProductPoster';
  const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({
    map: texture, transparent: true, alphaTest: .035, toneMapped: false, depthWrite: false, side: THREE.DoubleSide,
  }));
  face.userData.noShadow = true;
  model.add(face);
  model.position.y = .86 - Math.max(0, 1.42 - h) * .21;
  return model;
}

const FONT = '"975Maru SC","Microsoft YaHei",sans-serif';
const CYCLE = 4.5;
const TURN = .54;
const wrap = i => (i + products.length) % products.length;
const cream = 0xffedc6, sage = 0x7b966c, green = 0x385d4b, honey = 0xd3995c, brass = 0xf4c25f;

function panel(width, height, radius, depth, bevel=.04) {
  const x=width/2-bevel, y=height/2-bevel, r=Math.min(radius-bevel,x,y);
  const shape = new THREE.Shape();
  shape.moveTo(-x+r,-y);
  shape.lineTo(x-r,-y); shape.quadraticCurveTo(x,-y,x,-y+r);
  shape.lineTo(x,y-r); shape.quadraticCurveTo(x,y,x-r,y);
  shape.lineTo(-x+r,y); shape.quadraticCurveTo(-x,y,-x,y-r);
  shape.lineTo(-x,-y+r); shape.quadraticCurveTo(-x,-y,-x+r,-y);
  return new THREE.ExtrudeGeometry(shape, {
    depth:depth-bevel*2,bevelEnabled:true,bevelThickness:bevel,bevelSize:bevel,
    curveSegments:8,bevelSegments:3
  }).center();
}

function stamp(parent,w,h,x,y,z) {
  const c=document.createElement('canvas');
  c.width=896; c.height=Math.round(c.width*h/w);
  const ctx=c.getContext('2d');
  const texture=new THREE.CanvasTexture(c);
  texture.colorSpace=THREE.SRGBColorSpace;
  texture.anisotropy=4;
  const plate=new THREE.Mesh(new THREE.PlaneGeometry(w,h),
    new THREE.MeshBasicMaterial({map:texture,transparent:true,toneMapped:false,depthWrite:false}));
  plate.userData.noShadow=true;
  plate.position.set(x,y,z);
  parent.add(plate);
  return (line, color, weight=0) => {
    ctx.clearRect(0,0,c.width,c.height);
    const fs=c.height*.82;
    ctx.font='400 '+fs+'px '+FONT;
    ctx.textAlign='center';
    ctx.textBaseline='alphabetic';
    ctx.fillStyle=ctx.strokeStyle=color;
    ctx.lineJoin='round';
    const m=ctx.measureText(line);
    const baseline=(c.height+m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2;
    if(weight){
      ctx.lineWidth=fs*weight;
      ctx.strokeText(line,c.width/2,baseline,c.width-8);
    }
    ctx.fillText(line,c.width/2,baseline,c.width-8);
    texture.needsUpdate=true;
  };
}

export function buildMerchShowcaseProp() {
  const group = new THREE.Group();
  group.name='MerchShowcase';
  const paints=new Map();
  const paint=color=>{
    if(!paints.has(color))paints.set(color,new THREE.MeshStandardMaterial({color,roughness:.83}));
    return paints.get(color);
  };
  function mesh(geo,mat,x,y,z,parent=group) {
    const m=new THREE.Mesh(geo,typeof mat==='number'?paint(mat):mat);
    m.position.set(x,y,z); parent.add(m);
    return m;
  }
  const block=(w,h,d,r,color,x,y,z,parent)=>mesh(new RoundedBoxGeometry(w,h,d,2,r),color,x,y,z,parent);
  const plate=(w,h,r,d,color,y,z,parent)=>mesh(panel(w,h,r,d,Math.min(.055,d*.32)),color,0,y,z,parent);
  const axis=new THREE.Group();
  axis.position.set(0,.56,.39);
  axis.rotation.x=-.245;
  group.add(axis);

  // Rounded field case with a deep recess, brass trim and a softly lit lining.
  block(3.09,.22,1.29,.098,0x73543b,0,.115,0);
  block(3.27,.55,1.38,.14,honey,0,.365,0);
  block(3.37,.15,1.48,.074,cream,0,.645,0);
  plate(3.27,3.04,.43,.62,green,1.44,-.38,axis);
  plate(3.17,2.96,.38,.18,sage,1.44,-.022,axis);
  plate(2.96,2.28,.33,.15,cream,1.19,.074,axis);
  plate(2.81,2.14,.275,.09,0xb99561,1.19,.116,axis);
  const lining = new THREE.MeshStandardMaterial({color:0xffebc2,emissive:0xffe6b6,emissiveIntensity:.33,roughness:1});
  plate(2.74,2.07,.255,.08,lining,1.19,.132,axis);
  // Feet, webbing and edge rivets.
  for(const s of [-1,1]) {
    block(.132,.49,1.399,.043,0xa77448,s*1.403,.356,0);
    for(const y of [.31,2.03])mesh(new THREE.SphereGeometry(.042,10,8),brass,s*1.531,y,.072,axis);
  }
  // Top rail and enamel star pins.
  plate(3.01,.624,.29,.185,green,2.597,.09,axis);
  const header=stamp(axis,2.065,.419,0,2.601,.19);
  const star=new THREE.Shape();
  for(let i=0;i<10;i++){
    const a=i*Math.PI/5,r=i%2 ? .066 : .12;
    star[i?'lineTo':'moveTo'](Math.sin(a)*r,Math.cos(a)*r);
  }
  star.closePath();
  const pin=new THREE.ExtrudeGeometry(star,{depth:.016,bevelSegments:2,bevelSize:.01,bevelThickness:.01});
  for(const s of [-1,1])mesh(pin,brass,1.187*s,2.597,.19,axis);
  // A low turntable and a linen nameplate, pitched towards the elevated park camera.
  for(const [r,h,y,col] of [[1.223,.105,.74,green],[1.16,.062,.818,brass],[1.136,.054,.87,cream]]) {
    mesh(new THREE.CylinderGeometry(r,r,h,52),col,0,y,.482).scale.z=.359;
  }
  const caption=new THREE.Group();
  caption.position.set(0,.402,.746);caption.rotation.x=-.295;
  group.add(caption);
  plate(3.09,.584,.19,.14,green,0,0,caption);
  plate(3.005,.514,.16,.078,cream,0,.074,caption);
  const name=stamp(caption,2.22,.35,-.213,0,.119);
  const button=mesh(new THREE.CylinderGeometry(.201,.214,.086,32),0xd95433,1.185,0,.143,caption);
  button.rotation.x=Math.PI/2;
  mesh(new THREE.TorusGeometry(.075,.018,8,24),cream,1.164,.023,.195,caption);
  block(.037,.102,.033,.016,cream,1.244,-.055,.197,caption).rotation.z=.79;
  const slot=new THREE.Group();
  slot.name='MerchStage';
  slot.position.set(0,.315,.522);axis.add(slot);
  const swivel=new THREE.Group();
  swivel.position.set(0,.865,0);slot.add(swivel);
  const stand=new THREE.Group();stand.position.y=-.865;swivel.add(stand);

  const hit=mesh(new THREE.BoxGeometry(3.32,3.48,1.73),new THREE.MeshBasicMaterial({visible:false}),0,1.74,.02);
  hit.name='MerchCaseTouch';
  hit.userData.dreamAction='merch_item';
  hit.userData.noShadow=true;
  const loader=new THREE.TextureLoader(), cache=new Map();
  let current=0, elapsed=0, turn=-1, active=null, pending=null, revision=0;
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function redraw() {
    header('小将 × 军工','#fff1c8',.032);
    const p=products[current];
    name(p.style==='吕家兄弟' ? p.title : p.name,'#354b39',.025);
  }
  function load(index) {
    if (cache.has(index)) return cache.get(index);
    const p=products[index];
    const job=loader.loadAsync(p.preview).catch(()=>loader.loadAsync(p.src)).then(t=>{
      t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;
      return makePoster(t);
    }).catch(()=>{ cache.delete(index);return null; });
    cache.set(index,job);
    return job;
  }
  function display(index,model) {
    if (!model) return;
    if (active!==model) {
      active?.removeFromParent();
      active=model;stand.add(model);
    }
    current=index;
    redraw();
    for(const [k,v] of cache) {
      if(k===current || k===wrap(current+1) || k===wrap(current-1)) continue;
      cache.delete(k);
      v.then(old=>old?.traverse(m=>{
        if (!m.isMesh) return;
        m.geometry.dispose();m.material.map?.dispose();m.material.dispose();
      }));
    }
  }
  function select(i) {
    const ticket=++revision;
    elapsed=0;turn=-1;pending=null;swivel.rotation.y=0;
    slot.position.y=.315;
    return load(wrap(i)).then(m=>{
      if(ticket===revision)display(wrap(i),m);
    });
  }
  function update(dt,visible) {
    if(!visible || document.hidden) return;
    if(turn>=0) {
      turn=Math.min(1,turn+dt/TURN);
      if(turn>=.5 && pending){
        display(wrap(current+1),pending);
        pending=null;
      }
      const t=turn<.5 ? turn : turn-1;
      swivel.rotation.y= -Math.PI*t;
      slot.position.y=.315+.09*Math.sin(turn*Math.PI);
      if(turn>=1) {turn=-1;elapsed=0;}
      return;
    }
    elapsed+=dt;
    if(elapsed>.7 && !pending) {
      const next=wrap(current+1),ticket=revision;
      pending='loading';
      load(next).then(m=>{
        if(ticket!==revision) return;
        pending=m;
        if(!m) elapsed=0;
      });
    }
    if(elapsed>=CYCLE && pending && pending!=='loading'){
      if (reduced || !active) {display(wrap(current+1),pending);elapsed=0;pending=null;}
      else turn=0;
    }
  }
  redraw();
  const ready=select(0);
  document.fonts.load('400 64px "975Maru SC"', '小将 × 军工'+products.map(p=>p.name).join('')).then(redraw).catch(()=>{});
  Object.assign(group.userData,{hitMesh:hit, getCurrentIndex:()=>current, select, update, ready});
  return group;
}
