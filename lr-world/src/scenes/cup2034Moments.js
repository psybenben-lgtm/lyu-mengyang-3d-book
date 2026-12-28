import * as THREE from 'three';
import { box, piece, tube } from './exhibitProps.js';
import { group } from './cup2034Art.js';
import { canvasTexture, blobShadowTexture, FONT } from '../textures.js';
import { batchFittings } from './italyAwards.js';
import { starShape, PITCH } from './starCupProps.js';
import { popPart, setPopAnchor, posePopPart } from './cup2034Transition.js';
import { buildPlushCrowdGeo, makePlushCrowdMaterial } from './chibiFigures.js';

const {sin,cos,PI}=Math,TAU=PI*2, floor=PITCH.floor;
const smooth=THREE.MathUtils.smoothstep,mix=THREE.MathUtils.lerp;
const clay=(color,metalness=0)=>new THREE.MeshStandardMaterial({color,metalness,roughness:.88});
// Unified warm cream matte miniature clay palette matching cup2034Art / cup2034Venues / park
const red=clay(0xc95e4e),rouge=clay(0xa9534c),ink=clay(0x455c7f),teal=clay(0x5b8f8c);
const green=clay(0x87aa74),gold=clay(0xe4b868),brass=clay(0xcc9358),cream=clay(0xf4ecdc);
const light=new THREE.MeshBasicMaterial({color:0xffefbc,toneMapped:false});
const ball=new THREE.SphereGeometry(1,14,10),star=starShape();
const shade=new THREE.MeshBasicMaterial({map:blobShadowTexture(),transparent:true,opacity:.24,depthWrite:false});
function bead(g,m,x,y,z,r,h=r,d=r){
  const o=piece(g,ball,m,x,y,z);o.scale.set(r,h,d);return o;
}
function hoop(g,m,x,y,z,r,d){
  return piece(g,new THREE.TorusGeometry(r,d,8,36),m,x,y,z);
}
function cylinder(g,m,x,y,z,r,h){
  return piece(g,new THREE.CylinderGeometry(r,r,h,36),m,x,y,z);
}
function curve(g,m,pts,r){
  const path=new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p)));
  piece(g,new THREE.TubeGeometry(path,18,r,7,false),m,0,0,0);
}
function shadow(g,x,z,w){
  const s=piece(g,new THREE.PlaneGeometry(w,w*.77),shade,x,floor+.009,z);
  s.rotation.x=-PI/2;return s;
}
function batch(g,geo,mat,count,shadows=false){
  const mesh=new THREE.InstancedMesh(geo,mat,count);
  mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  if(shadows){mesh.castShadow=true;mesh.receiveShadow=true;}
  g.add(mesh);return mesh;
}
const tmp=new THREE.Object3D();
function stamp(mesh,i,x,y,z,rx,ry,rz,w,h=w,d=w){
  tmp.position.set(x,y,z);tmp.rotation.set(rx,ry,rz,'YXZ');tmp.scale.set(w,h,d);tmp.updateMatrix();
  mesh.setMatrixAt(i,tmp.matrix);
}

export {group,box,piece,tube,batchFittings,bead,hoop,cylinder,curve,shadow,batch,stamp,
  red,rouge,ink,teal,green,gold,brass,cream,light,ball,star,shade,clay,floor,TAU,smooth,mix};

// One floor hinge per layer of the paper diorama.
export function layers(parent){
  const root=group(parent),parts=[];
  function part(kind,x,z,delay=0){
    const p=popPart(root,kind,x,z,delay);
    setPopAnchor(p,x,floor,z);parts.push(p);return p.contents;
  }
  return {root,part,pose(reveal,dir){for(const p of parts)posePopPart(p,reveal,dir);}};
}
export function label(g,x,y,z,w,h,draw,width=768,height=192){
  const c=document.createElement('canvas');c.width=width;c.height=height;
  const ctx=c.getContext('2d'),map=canvasTexture(c);
  const mesh=piece(g,new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({
    map,alphaTest:.12,toneMapped:false,side:THREE.DoubleSide
  }),x,y,z);
  function paint(){
    ctx.clearRect(0,0,width,height);
    ctx.save();draw(ctx,width,height);ctx.restore();map.needsUpdate=true;
  }
  paint();document.fonts.ready.then(paint);
  return {mesh,paint};
}
export function type(ctx,msg,x,y,size,color,max,weight='bold'){
  ctx.font=weight+' '+size+'px '+FONT;
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=color;
  ctx.fillText(msg,x,y,max);
}
export function sign(g,msg,x,y,z,w,h,col='#faf3e0',scale=.75){
  return label(g,x,y,z,w,h,(c,W,H)=>type(c,msg,W/2,H*.54,H*scale,col,W*.98),Math.ceil(160*w/h),160).mesh;
}
// Unified rounded plush chibi figures matching the 5 base starter mascots and
// the stadium bowl crowd. Instances share geometry, boots and contact shadows.
const moulds=new Map();
const bootMat=clay(0x3b4d63);
export function miniatures(parent,colors,capacity,{feet=true}={}){
  const crowdMat=makePlushCrowdMaterial();
  const bins=colors.map((color,i)=>{
    const species=['dog','rabbit','cat','bear'][(i+Math.floor(i/4))%4];
    const key=species+'|'+color+'|'+(i%3);
    if(!moulds.has(key)){
      moulds.set(key,buildPlushCrowdGeo(species,color,i%3===0));
    }
    return batch(parent,moulds.get(key),crowdMat,capacity,true);
  });
  const feetMesh=feet?batch(parent,new THREE.CapsuleGeometry(.044,.065,2,6),bootMat,capacity*2,true):null;
  const shades=batch(parent,new THREE.PlaneGeometry(.53,.37),shade,capacity,false);
  const all=feet?[...bins,feetMesh,shades]:[...bins,shades];
  return {
    begin(){for(const m of all)m.count=0;},
    add(k,x,y,z,size,yaw,jump=0,stride=0,roll=0,sit=0){
      if(size<.002)return;
      const bin=bins[k%bins.length],h=y+jump+(feet?.056-.078*sit:0)*size;
      stamp(bin,bin.count++,x,h,z,-.18+.27*sit+.22*Math.abs(stride),yaw,roll,size);
      if(feet)for(const s of [-1,1]){
        const dx=s*(.060+.022*sit)*size,dz=(s*.088*stride+.126*sit)*size;
        stamp(feetMesh,feetMesh.count++,x+dx*cos(yaw)+dz*sin(yaw),h-.008*size+.40*Math.abs(dz)+.020*sit*size,
          z-dx*sin(yaw)+dz*cos(yaw),-1.10-.45*sit+.40*s*stride,yaw,0,size);
      }
      stamp(shades,shades.count++,x,y+.009,z,-PI/2,0,0,size);
    },
    end(){for(const m of all)if(m.count)m.instanceMatrix.needsUpdate=true;},
    bins
  };
}

// A simplified four-colour ball for the cloth, stand sign and match ticket.
// Coordinates share one 512-unit dial so that the two venues read as one event.
export function drawCupBall(c,w){
  c.save();c.translate(w/2,w/2);c.scale(w/512,w/512);
  c.fillStyle='#fbf6e9';c.beginPath();c.arc(0,0,250,0,TAU);c.fill();
  c.save();c.beginPath();c.arc(0,0,237,0,TAU);c.clip();
  function patch(col,path){
    c.fillStyle=col;c.fill(new Path2D(path),'evenodd');
  }
  patch('#3a8eb8','M-257 8 C-191 -120 -136 -127 -102 -115 C-124 -101 -135 -74 -141 -47 C-94 -92 -36 -109 26 -114 C53 -115 112 -111 114 -74 C179 -151 113 -225 27 -248 L-224 -261Z');
  patch('#82ab55','M-260 15 C-192 -113 -146 -106 -154 -60 C-158 -25 -204 13 -171 121 L-265 106Z');
  patch('#82ab55','M-179 130 C-220 27 -103 -77 -17 -37 C54 -3 35 129 -35 175 C-99 219 -160 187 -179 130Z M-110 120 C-151 56 -77 -13 -45 28 C-3 83 -80 167 -110 120Z');
  patch('#e3a74c','M64 -256 C144 -221 190 -147 146 -62 C208 -115 226 -94 177 2 L246 -30 L273 -219Z M194 51 L261 19 L215 148 L118 223 Q196 125 194 51Z');
  patch('#c94e53','M158 -59 Q201 -131 205 -113 Q205 -70 175 -27 L165 9 L205 -9 L200 33 L154 53 C162 153 97 228 10 203 Q-58 181 -10 125 C-11 170 63 166 69 122 C74 83 17 102 15 78 C15 56 77 62 80 29 C84 -3 54 -4 19 20 C27 -39 105 -64 143 -17Z');
  c.restore();
  c.lineWidth=5;c.strokeStyle='#e8cfa0';c.beginPath();c.arc(0,0,247,0,TAU);c.stroke();
  c.restore();
}

export function cupMark(g,x,y,z,r){
  const badge=group(g,x,y,z);badge.scale.setScalar(r);
  cylinder(badge,cream,0,0,0,1,.16).rotation.x=PI/2;
  hoop(badge,gold,0,0,.071,.92,.07);
  for(const s of [-1,1]){
    curve(badge,s>0?red:teal,[[.43*s,-.65,.11],[.18*s,-.35,.12],[-.48*s,.05,.12],[-.63*s,.36,.12]],.086);
  }
  batchFittings(badge);
  label(badge,0,.258,.25,1.13,1.13,drawCupBall,256,256);
  return badge;
}
