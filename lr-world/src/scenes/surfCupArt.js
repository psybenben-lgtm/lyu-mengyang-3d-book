import * as THREE from 'three';
import { ACTIVE_DISPLAY_FONT } from '../config/fontTheme.js';
import { canvasTexture } from '../textures.js';
import { group } from './cup2034Art.js';
import { piece,box,tube } from './exhibitProps.js';
import { batchFittings } from './italyAwards.js';
import { makePlushAnimalRow, enableClayShadows } from './chibiFigures.js';
import { field,starShape } from './starCupProps.js';

const clay=color=>new THREE.MeshStandardMaterial({color,roughness:.88,metalness:0});
const sand=clay(0xeed194),shell=clay(0xf6eedb),navy=clay(0x3d5c78),blue=clay(0x4f789a),
  surf=clay(0x7ab8b8),foam=clay(0xf0f4ec),red=clay(0xd16b56),sun=clay(0xe8bd64),
  trunk=clay(0xae7754),leaf=clay(0x7aa874),frond=clay(0x5e8f6e);
const unit=new THREE.SphereGeometry(1,14,10);
function ellipsoid(parent,m,x,y,z,a,b,c){
  const o=piece(parent,unit,m,x,y,z);o.scale.set(a,b,c);return o;
}
function disk(parent,m,x,y,z,r,h,r2=r){
  return piece(parent,new THREE.CylinderGeometry(r,r2,h,24),m,x,y,z);
}
function print(parent,x,y,z,w,h,paint){
  const c=document.createElement('canvas'); c.width=1024;c.height=256;
  const ctx=c.getContext('2d');
  const tex=canvasTexture(c);
  const plane=piece(parent,new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:tex,toneMapped:false,transparent:true}),x,y,z);
  function draw(...args){ctx.clearRect(0,0,1024,256);paint(ctx,...args);tex.needsUpdate=true;}
  return {plane,draw};
}
function text(c,label,x,y,size,color,max){
  c.font='900 '+size+'px ' + ACTIVE_DISPLAY_FONT;
  c.fillStyle=color;c.textAlign='center';c.textBaseline='middle';c.fillText(label,x,y,max);
}

// Curled waves are real solids. The smaller layer and round foam crest face the visitor.
function wave(parent,side,x,y,z,scale){
  const g=group(parent,x,y,z);g.scale.set(-side*scale,scale,scale);
  const path=new THREE.Shape();
  path.moveTo(-1,0);
  path.bezierCurveTo(-.4,.06,-.65,1.04,.13,1.10);
  path.bezierCurveTo(.54,1.16,.78,.77,.56,.61);
  path.bezierCurveTo(.46,.9,.18,.75,.28,.48);
  path.bezierCurveTo(.41,.19,.68,.1,1,0);
  path.closePath();
  const curl=new THREE.ExtrudeGeometry(path,{depth:.13,bevelSize:.048,bevelThickness:.043,bevelSegments:3,curveSegments:10});
  piece(g,curl,blue,0,0,0);
  piece(g,curl,surf,.02,.014,.14).scale.set(.92,.87,.57);
  for(const [a,b,r] of [[-.32,.94,.10],[-.15,1.04,.15],[.052,1.10,.153],[.25,1.1,.135],[.4,1.04,.13],[.52,.94,.093]]){
    ellipsoid(g,foam,a,b,.155,r,r,r);
  }
  ellipsoid(g,foam,.75,.79,0,.052,.125,.052).rotation.z=-.35;
  ellipsoid(g,foam,.94,.54,0,.06,.06,.06);
  batchFittings(g);
  enableClayShadows(g,{cast:true,receive:true});
  return g;
}

export function salouBase(g){
  field(g);
  const shore=group(g);
  box(shore,blue,0,.089,-.25,8.63,.15,6.56,.075);
  box(shore,surf,0,.166,-.25,8.54,.11,6.49,.052);
  box(shore,sand,0,.24,-.25,8.28,.09,6.36,.045);
  for(const s of [-1,1]){
    for(let k=0;k<9;k++){
      const z=k*.49-2.21;
      ellipsoid(shore,k%3===0?foam:surf,s*(4.18+.054*Math.cos(k*2)),.213,z,.19,.083,.30);
    }
    for(const k of [0,1,2]){
      const star=piece(shore,starShape(),k===0?red:sun,s*(2.5+k*.29),.32,2.87+.05*Math.sin(k));
      star.scale.setScalar(k?.074:.124);star.rotation.set(-1.07,.2,k+.3);
    }
  }
  batchFittings(shore);
  enableClayShadows(shore,{cast:true,receive:true});
  const plaque=group(g,0,.205,2.995);
  plaque.rotation.x=-.33;
  box(plaque,navy,0,0,0,3.10,.40,.17,.084);
  enableClayShadows(plaque,{cast:true,receive:true});
  const label=print(plaque,0,0,.092,2.86,.375,c=>{
    text(c,'SURF CUP',313,137,152,'#faf0d8',537);
    text(c,'SALOU',826,137,141,'#eac472',347);
  });
  label.draw();
  return [-1,1].map(s=>wave(g,s,1.75*s,.22,2.87,.39));
}

function lighthouse(g){
  disk(g,navy,0,.12,0,.48,.23);
  for(let k=0;k<5;k++)disk(g,k%2?shell:red,0,.4+k*.32,0,.381-k*.033,.326,.413-k*.033);
  disk(g,navy,0,1.86,0,.366,.105);
  disk(g,sun,0,2.074,0,.223,.34);
  for(let k=0;k<6;k++)tube(g,navy,[.23*Math.cos(k*1.047),1.88,.23*Math.sin(k*1.047)],[.23*Math.cos(k*1.047),2.27,.23*Math.sin(k*1.047)],.024);
  disk(g,red,0,2.36,0,.049,.255,.366);
  ellipsoid(g,navy,0,2.52,0,.064,.074,.064);
  for(const y of [.51,1.13,1.64])ellipsoid(g,navy,0,y,.426-y*.093,.069,.098,.035);
  batchFittings(g);
}
function palm(g){
  for(let k=0;k<9;k++)disk(g,k%2?sand:trunk,-.023*k,.13+.226*k,0,.104,.265,.139).rotation.z=.104;
  for(let k=0;k<7;k++){
    const a=k*Math.PI*2/7;
    const stalk=group(g,-.18,2.04,0);
    stalk.rotation.y=a;
    const m=k%2===0?leaf:frond;
    ellipsoid(stalk,m,.37,.09,0,.443,.116,.195).rotation.z=.25;
    ellipsoid(stalk,m,.738,.063,0,.289,.081,.158).rotation.z=-.64;
  }
  for(let k=0;k<3;k++)ellipsoid(g,trunk,-.26+.12*k,1.93+.064*(k%2),.13,.11,.126,.105);
  batchFittings(g);
}
export function backdrop(parent,s){
  const structure=group(parent);
  if(s===-1)lighthouse(group(structure,-1.27,.14,-.19));
  else palm(group(structure,1.36,.23,-.11));
  for(let k=0;k<2;k++){
    box(structure,k?sand:blue,0,.355+.28*k,-.53*k,2.35,.51,.56,.062);
    box(structure,shell,0,.611+.28*k,-.53*k,2.37,.07,.57,.034);
  }
  batchFittings(structure);
  enableClayShadows(structure,{cast:true,receive:true});
  const rows=[0,1].map(k=>{
    const row=group(parent,0,.64+.28*k,-.53*k);
    const fans=Array.from({length:6},(_,i)=>({
      x:(i-2.5)*.335-.095*s,top:[sun,red,blue,shell][(i+3*k)%4],
      species:['dog','bear','cat','rabbit'][(i+k+s+2)%4],raised:(i+k)%3!==1,
    }));
    makePlushAnimalRow(row,fans);
    return row;
  });
  const crest=wave(parent,s,1.07*s,.20,1.52,.98);
  crest.rotation.y=-s*.52;
  return {rows,crest};
}

export function surfBoard(parent){
  const poles=group(parent);
  for(const s of [-1,1])tube(poles,navy,[s*1.33,0,0],[s*1.33,2.12,0],.064);
  batchFittings(poles);
  const board=group(parent,0,2.43,0);
  board.rotation.x=-.28;
  box(board,navy,0,0,0,4.26,1.14,.27,.124);
  box(board,sand,0,0,.102,4.20,1.08,.15,.074);
  box(board,navy,0,0,.17,4.08,.97,.102,.05);
  for(const s of [-1,1]){
    box(board,s===1?red:blue,1.28*s,-.038,.222,1.25,.47,.046,.021);
    for(let k=0;k<3;k++)ellipsoid(board,sun,s*(1.29+.165*(k-1)),.327,.218,.039,.039,.031);
  }
  batchFittings(board);
  enableClayShadows(parent,{cast:true,receive:true});
  const panel=print(board,0,0,.25,4.03,.99,(c,label,l,r)=>{
    text(c,'女足小将',188,141,63,'#faf2de',283);
    text(c,'阿森纳',836,141,63,'#faf2de',283);
    text(c,label,512,47,56,'#efe2be',306);
    text(c,l+' : '+r,512,157,147,'#f0cc75',262);
  });
  let current='';
  return (label,l,r,pop)=>{
    const key=label+l+r;
    if(current!==key){panel.draw(label,l,r);current=key;}
    board.scale.setScalar(1+.083*pop);
  };
}

export function salouTrophy(parent){
  const gold=new THREE.MeshStandardMaterial({color:0xe6b55a,roughness:.42,metalness:.22,emissive:0xd48e2a,emissiveIntensity:.08});
  const profile=[[0,0],[.30,0],[.32,.065],[.25,.12],[.115,.22],[.126,.30],[.221,.36],[.31,.56],[.35,.86],[.374,.91],[.36,.96],[.33,.96],[.31,.86],[.23,.58],[0,.42]];
  piece(parent,new THREE.LatheGeometry(profile.map(p=>new THREE.Vector2(...p)),48),gold,0,0,0);
  for(const s of [-1,1]){
    const curve=new THREE.CatmullRomCurve3([[.336,.83],[.516,.875],[.546,.735],[.451,.533],[.28,.46]].map(([x,y])=>new THREE.Vector3(x*s,y,0)));
    piece(parent,new THREE.TubeGeometry(curve,22,.045,8),gold,0,0,0);
  }
  for(const [y,r] of [[.092,.29],[.30,.135],[.92,.36]])piece(parent,new THREE.TorusGeometry(r,.023,8,36),sand,0,y,0).rotation.x=Math.PI/2;
  batchFittings(parent);
  enableClayShadows(parent,{cast:true,receive:true});
  const brand=print(parent,0,.68,.35,.52,.216,c=>{
    text(c,'SURF CUP',512,95,181,'#395778',994);
    text(c,'S A L O U',512,212,95,'#b55340',790);
  });brand.plane.rotation.x=-.13;brand.draw();
  return gold;
}
