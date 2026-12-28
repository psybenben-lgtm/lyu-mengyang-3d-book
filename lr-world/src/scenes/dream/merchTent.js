// 以原迷彩穹顶为顶盖。门帘、展台、店员和热区跟随帐篷节点及编辑器变换。
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { makeChibiAnimalPlayer } from '../chibiFigures.js';
import { MERCH_CATALOG as products } from '../../config/merchCatalog.js';
import './merchTent.css';

const V = (x,y,z) => new THREE.Vector3(x,y,z);
const cream=0xffefcc, linen=0xf9deb1, wood=0xbb7e43, darkWood=0x956339;
const olive=0x8c9f66, brass=0xfac260, clay=0xd97347;

function glowTexture(){
  const c=document.createElement('canvas');
  c.width=c.height=128;
  const ctx=c.getContext('2d');
  const g=ctx.createRadialGradient(64,64,0,64,64,64);
  g.addColorStop(0,'rgba(255,248,196,1)');
  g.addColorStop(.42,'rgba(255,207,111,.57)');
  g.addColorStop(1,'rgba(255,179,71,0)');
  ctx.fillStyle=g;ctx.fillRect(0,0,128,128);
  const map=new THREE.CanvasTexture(c);
  map.colorSpace=THREE.SRGBColorSpace;
  return map;
}

export function makeMerchTent(tent) {
  const jelly=tent.getObjectByName('Camp_Tent_Jelly');
  const body=tent.getObjectByName('Camp_Tent_Body');
  for(const mesh of [...body.children]){
    if(mesh.material?.name==='mat_tex_tent_roof') mesh.position.y=.32;
    else mesh.removeFromParent();
  }
  jelly.getObjectByName('Tent_Flag_Top').position.y+=.32;
  const shop=new THREE.Group();
  shop.name='Merch_Tent_Entry';
  jelly.add(shop);
  const parts=[], lights=[];
  const box=new RoundedBoxGeometry(1,1,1,2,.09), ball=new THREE.SphereGeometry(1,14,10);
  const rod=new THREE.CylinderGeometry(1,1,1,12);
  const transform=new THREE.Object3D();
  // 静态木件与帆布合批，发光部分单独调节亮度。
  function stamp(shape,color,x,y,z,sx=1,sy=1,sz=1,rx=0,ry=0,rz=0,lit=false){
    const g=shape.index?shape.toNonIndexed():shape.clone();
    g.deleteAttribute('uv');g.clearGroups();
    transform.position.set(x,y,z);transform.scale.set(sx,sy,sz);
    transform.rotation.set(rx,ry,rz,'YXZ');transform.updateMatrix();
    g.applyMatrix4(transform.matrix);
    const colors=new Float32Array(g.attributes.position.count*3);
    const rgb=new THREE.Color(color);
    for(let i=0;i<colors.length;i+=3)rgb.toArray(colors,i);
    g.setAttribute('color',new THREE.BufferAttribute(colors,3));
    (lit?lights:parts).push(g);
  }
  function rope(color,r,...points){
    const path=new THREE.CatmullRomCurve3(points.map(p=>V(...p)));
    const g=new THREE.TubeGeometry(path,14,r,8);
    stamp(g,color,0,0,0);g.dispose();
  }
  function mesh(parent,name,geo,mat,x,y,z){
    const m=new THREE.Mesh(geo,mat);m.name=name;m.position.set(x,y,z);parent.add(m);return m;
  }
  function hit(name,x,y,z,w,h,d){
    return mesh(shop,name,new THREE.BoxGeometry(w,h,d),new THREE.MeshBasicMaterial({visible:false}),x,y,z);
  }
  const glow=glowTexture();
  function halo(x,y,z,w,h,alpha,floor=false){
    const m=mesh(shop,'DoorGlow',new THREE.PlaneGeometry(w,h),
      new THREE.MeshBasicMaterial({map:glow,transparent:true,opacity:alpha,depthWrite:false,toneMapped:false}),x,y,z);
    if(floor)m.rotation.x=-Math.PI/2;
    m.userData.ignorePick=true;
    return m;
  }

  // 缺口圆柱形成真实门洞。木板延伸至檐口，内部保留纵深。
  const wall=new THREE.CylinderGeometry(1.46,1.51,1.68,44,1,true,.81,2*Math.PI-1.62);
  stamp(wall,linen,0,.92,0);
  stamp(rod,wood,0,.066,0,1.51,.13,1.51);
  for(let i=0;i<10;i++)stamp(box,i%2?0xe2ac6a:0xe9b87b,0,.096,.16+i*.174,2.24,.115,.169);
  stamp(box,olive,0,1.93,1.31,2.47,.105,1.22,.165);
  stamp(box,0x788e53,0,1.81,1.91,2.45,.108,.09);
  stamp(box,0xd3974e,0,.92,.25,1.99,1.7,.10,0,0,0,true);
  stamp(box,0xffd18a,0,.9,.32,1.85,1.55,.04,0,0,0,true);
  halo(0,.9,.37,2.24,2.3,.65);
  const doorLight=halo(0,.17,1.12,2.42,2.08,.85,true);
  for(const s of [-1,1]){
    stamp(rod,wood,s*1.07,.96,1.81,.058,1.88,.058);
    stamp(ball,brass,s*1.07,1.91,1.81,.073,.067,.073);
    for(let k=0;k<4;k++){
      const off=k*.096;
      rope(k%2?cream:linen,.085,
        [s*(.96-off*.92),.18,1.76],[s*(.95-off*.44),.67,1.78],
        [s*(.94-off*.63),1.05,1.77],[s*(.96-off*1.96),1.79,1.73]);
    }
    stamp(ball,wood,s*.89,.73,1.79,.18,.068,.12);
    stamp(ball,brass,s*.89,.735,1.9,.048,.05,.047);
  }
  rope(darkWood,.015,[-1.06,1.8,1.89],[0,1.64,1.9],[1.06,1.8,1.89]);
  for(let i=-3;i<=3;i++){
    const x=i*.286,y=1.585+x*x*.14;
    stamp(rod,wood,x,y+.043,1.91,.029,.09,.029);
    stamp(ball,0xffef94,x,y,1.91,.056,.066,.056,0,0,0,true);
    halo(x,y,1.99,.37,.37,.39);
  }

  // 商品取自同一个目录；用 UV 选择包正面和士气章的一枚，详情仍加载完整原图。
  const textures=new Map();
  function display(parent,id,x,y,z,w,h,uv=[0,0,1,1],yaw=0,roll=0){
    const product=products.find(p=>p.id===id);
    if(!textures.has(id)){
      const map=new THREE.TextureLoader().load(product.preview);
      map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
      textures.set(id,map);
    }
    const g=new THREE.PlaneGeometry(w,h);
    const v=g.attributes.uv;
    for(let i=0;i<v.count;i++)v.setXY(i,uv[0]+uv[2]*v.getX(i),uv[1]+uv[3]*v.getY(i));
    const m=mesh(parent,'Display_'+id,g,new THREE.MeshBasicMaterial({
      map:textures.get(id),side:THREE.DoubleSide,transparent:true,alphaTest:.2,toneMapped:false,
    }),x,y,z);
    m.rotation.set(-.17,yaw,roll,'YXZ');
    return m;
  }
  // 门内低台与两侧露天木架。
  stamp(box,wood,0,.315,.87,1.55,.32,.5);
  stamp(box,0xf8ce8a,0,.492,.87,1.62,.07,.54);
  display(shop,'plush-younger',-.29,.776,1.07,.82,.536);
  display(shop,'cup',.45,.728,1.06,.37,.43);
  for(const s of [-1,1]){
    const x=s*1.755,z=1.36;
    for(const d of [-1,1]){
      stamp(rod,wood,x+d*.67,.76,z,.044,1.5,.044);
      stamp(box,wood,x+d*.67,.064,z,.118,.118,.59);
      stamp(ball,brass,x+d*.67,1.53,z,.06,.055,.06);
    }
    stamp(rod,wood,x,1.436,z,.048,1.51,.048,0,0,Math.PI/2);
    stamp(box,wood,x,.256,z,1.4,.125,.48);
    stamp(box,0xefd099,x,.319,z,1.415,.046,.505);
  }
  for(const s of [-1,1]){
    const x=-1.755+s*.324;
    rope(0xeeac53,.018,[x-.052,1.455,1.41],[x,1.491,1.41],[x+.04,1.432,1.41],[x,1.33,1.41]);
    rope(wood,.027,[x-.26,1.219,1.44],[x,1.343,1.44],[x+.26,1.219,1.44]);
    display(shop,s<0?'tee-duo':'tee-younger',x,.939,1.48,.717,.735);
    display(shop,s<0?'canvas-bag':'generic-canvas',1.755+s*.322,.735,1.49,.577,.79,s<0?[0,0,.5,1]:[.5,0,.5,1]);
    display(shop,s<0?'morale-p2':'morale-p3',1.755+s*.481,.842,1.556,.24,.156,[0,.67,.49,.33],0,s*.22);
  }

  // 入场短毯、织边和门口两道向内的箭头。
  stamp(box,clay,0,.075,2.341,1.16,.049,1.21,.096);
  for(const s of [-1,1]){
    stamp(box,0xffbe78,s*.523,.102,2.341,.029,.012,1.18,.096);
    for(const z of [2.18,2.53])
      stamp(box,cream,s*.136,.122-(z-2.34)*.096,z,.363,.023,.092,.093,-s*.52,0,true);
  }
  const pool=halo(0,.038,2.56,2.26,1.66,.78,true);
  const ring=mesh(shop,'Tent_Halo',new THREE.RingGeometry(.93,1,64),
    new THREE.MeshBasicMaterial({color:0xffda79,transparent:true,opacity:.85,depthWrite:false}),0,.056,2.48);
  ring.rotation.x=-Math.PI/2;
  hit('Tent_Carpet',0,.1,2.46,1.84,.23,1.08);
  hit('Tent_Door',0,.93,1.69,2.22,1.7,.31);
  for(const s of [-1,1])hit('Tent_Rack_'+s,1.77*s,.83,1.38,1.37,1.55,.44);

  // 复用园区毛绒小熊，左手拎包，另一只手招呼玩家。
  const bear=makeChibiAnimalPlayer(shop,'bear',1.19,0x75894a);
  bear.root.name='Tent_Bear';
  bear.root.position.set(.906,.04,2.245);
  bear.root.rotation.y=-.28;
  bear.head.rotation.x=-.23;
  const capMat=new THREE.MeshStandardMaterial({color:0x6b8044,roughness:.91});
  mesh(bear.head,'Bear_Cap',ball,capMat,0,.231,.057).scale.set(.302,.136,.264);
  mesh(bear.head,'Bear_Visor',ball,capMat,0,.172,.285).scale.set(.238,.036,.134);
  mesh(bear.head,'Bear_Pin',ball,new THREE.MeshStandardMaterial({color:brass}),0,.226,.328).scale.set(.044,.04,.016);
  bear.limbs[0].arm.rotation.x=.87;
  bear.limbs[1].arm.rotation.z=.54;
  display(bear.root,'canvas-bag',.315,.242,.206,.32,.454,[0,0,.5,1],-.05,-.14);
  hit('Tent_Host',.906,.66,2.26,1.01,1.31,.65);

  const litMat=new THREE.MeshBasicMaterial({vertexColors:true,toneMapped:false});
  const clayMat=new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.93});
  const shell=mesh(shop,'Tent_Canvas',mergeGeometries(parts),clayMat,0,0,0);
  shell.castShadow=shell.receiveShadow=true;
  mesh(shop,'Tent_Lamps',mergeGeometries(lights),litMat,0,0,0);
  for(const g of [...parts,...lights,wall,box,rod])g.dispose();
  const anchor=new THREE.Object3D();
  anchor.position.set(.53,2.58,1.53);
  shop.add(anchor);
  const point=V(0,0,0);
  const pin=document.createElement('button');
  pin.type='button';
  pin.className='tent-entry';
  pin.hidden=true;
  pin.innerHTML='<span>小将 × 军工 · '+products.length+' 件联名先行展</span><strong>点击进帐参观</strong>';
  document.body.append(pin);
  let hover=false;
  pin.onpointerenter=()=>{hover=true;};
  pin.onpointerleave=()=>{hover=false;};
  const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
  return {
    pin,
    setHover(on){hover=on;},
    project(camera,available){
      if(!available || !tent.visible || !jelly.visible){
        pin.hidden=true;
        return;
      }
      anchor.getWorldPosition(point).project(camera);
      const x=(point.x+1)*innerWidth/2,y=(1-point.y)*innerHeight/2;
      pin.hidden=point.z>1 || point.z< -1 || x<35 || x>innerWidth-35 || y<30 || y>innerHeight;
      if(pin.hidden)return;
      const compact=innerHeight<560;
      const left=Math.max(10,Math.min(innerWidth-pin.offsetWidth-10,x-pin.offsetWidth*(compact ? .46 : .31)));
      pin.style.left=left.toFixed(1)+'px';
      pin.style.top=Math.max(pin.offsetHeight+6,y-(compact ? 2 : 10)).toFixed(1)+'px';
      pin.style.setProperty('--tip',(x-left)+'px');
    },
    update(t){
      const pulse=motion.matches?0:Math.sin(t*2.6);
      ring.scale.set(1+.044*pulse,.64+.03*pulse,1);
      ring.material.opacity=.72+.19*pulse;
      pool.material.opacity=hover?1:.71+.09*pulse;
      doorLight.material.opacity=hover?1:.75+.075*pulse;
      litMat.color.setScalar(hover?1.16:1);
      bear.limbs[0].arm.rotation.z=-2.05+(motion.matches?0:.27*Math.sin(4.1*t));
      bear.head.rotation.z=.08+.038*pulse;
    },
  };
}
