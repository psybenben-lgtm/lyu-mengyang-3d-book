import * as THREE from 'three';
import { ACTIVE_DISPLAY_FONT } from '../config/fontTheme.js';
import { piece, box, tube } from './exhibitProps.js';
import { matchGoal, cupSculpture, starShape, cornerFlag, PITCH } from './starCupProps.js';
import { batchFittings } from './italyAwards.js';
import { enableClayShadows } from './chibiFigures.js';
import { canvasTexture, blobShadowTexture } from '../textures.js';
import { makeDribbleBallTexture } from '../dribbleSystem.js';

const clay=(color,metalness=0)=>new THREE.MeshStandardMaterial({color,metalness,roughness:.88});
const ink=clay(0x4b6182), jade=clay(0x759f89), mint=clay(0xa9cbb5), cream=clay(0xf4ecdc);
const coral=clay(0xcc6857), brass=clay(0xe2b766,.16), bronze=clay(0xd19459,.20);
const white=clay(0xf6eedb);
const TAU=Math.PI*2;

export function group(parent,x=0,y=0,z=0) {
  const g=new THREE.Group(); parent.add(g); g.position.set(x,y,z); return g;
}
function sphere(parent,mat,x,y,z,sx,sy,sz) {
  const m=piece(parent,new THREE.SphereGeometry(1,18,12),mat,x,y,z);
  m.scale.set(sx,sy,sz); return m;
}
function cylinder(parent,mat,x,y,z,r,h) {
  return piece(parent,new THREE.CylinderGeometry(r,r,h,40),mat,x,y,z);
}
function ring(parent,mat,x,y,z,r,tubeRadius) {
  return piece(parent,new THREE.TorusGeometry(r,tubeRadius,8,64),mat,x,y,z);
}
function face(parent,x,y,z,w,h,paint,width=768,height=256) {
  const canvas=document.createElement('canvas');
  canvas.width=width; canvas.height=height;
  const ctx=canvas.getContext('2d'), map=canvasTexture(canvas);
  const mat=new THREE.MeshBasicMaterial({map,toneMapped:false,side:THREE.DoubleSide});
  const m=piece(parent,new THREE.PlaneGeometry(w,h),mat,x,y,z);
  const redraw=(...args)=>{paint(ctx,width,height,...args);map.needsUpdate=true;};
  redraw(); return {m,redraw};
}
function line(c,text,x,y,size,color,maxWidth,font=ACTIVE_DISPLAY_FONT) {
  c.textAlign='center'; c.textBaseline='middle'; c.fillStyle=color;
  c.font='bold '+size+'px '+font; c.fillText(text,x,y,maxWidth);
}
function badge(parent,x,y,z,label,baseColor,inkColor,w,h) {
  return face(parent,x,y,z,w,h,(c,W,H)=>{
    c.fillStyle=baseColor;c.fillRect(0,0,W,H);
    line(c,label,W/2,H*.53,H*.72,inkColor,W*.94);
  },512,96).m;
}
function scoreboard(g){
  const panel=group(g,0,2.01,0);
  for(const side of [-1,1])tube(g,ink,[side*.94,0,0],[side*.94,1.78,0],.061);
  const trim=brass.clone();
  trim.emissive.setHex(0xffbe50);
  box(panel,trim,0,0,0,2.85,1.10,.23,.11);
  box(panel,ink,0,0,.07,2.78,1.03,.19,.09);
  batchFittings(panel);
  const {redraw}=face(panel,0,0,.17,2.64,.93,(c,W,H,score='',label='')=>{
    c.fillStyle='#384c66';c.fillRect(0,0,W,H);
    c.fillStyle='#d87360';c.beginPath();c.arc(74,138,25,0,TAU);c.fill();
    c.fillStyle='#eac26e';c.beginPath();c.arc(W-74,138,25,0,TAU);c.fill();
    line(c,label,W/2,48,56,'#f0d08a',W*.86);
    line(c,score,W/2,166,163,'#faf2de',W*.72);
  },768,268);
  let last='';
  return {
    set(score,label){
      const key=score+'|'+label;
      if(last!==key){last=key;redraw(score,label);}
    },
    glow(power){trim.emissiveIntensity=power;},
    pulse(p){panel.scale.setScalar(1+.13*p);panel.position.y=2.01+.098*p;},
  };
}
function ribbonMedal(g) {
  box(g,ink,0,.06,0,.77,.12,.53);
  for(const s of [-1,1]){
    const tape=box(g,s<0?coral:jade,s*.16,1.03,0,.18,.71,.058);
    tape.rotation.z=-s*.42;
  }
  const disk=cylinder(g,bronze,0,.65,.06,.34,.125); disk.rotation.x=Math.PI/2;
  ring(g,brass,0,.65,.129,.286,.025);
  badge(g,0,.65,.139,'Ⅲ','#bf854f','#fff2c4',.37,.26);
}
function romeCup(g,ballMaterial) {
  cylinder(g,ink,0,.10,0,.35,.20);
  cylinder(g,brass,0,.24,0,.27,.10);
  const body=clay(0xf6be55,.31);
  const profile=[[.24,.29],[.18,.33],[.09,.4],[.10,.47],[.21,.56],[.30,.78],[.32,.91],[.27,.95],[.18,.86],[0,.81]];
  piece(g,new THREE.LatheGeometry(profile.map(([x,y])=>new THREE.Vector2(x,y)),36),body,0,0,0);
  for(const side of [-1,1]){
    const loop=[[.28,.86],[.48,.91],[.52,.79],[.41,.65],[.21,.58]];
    const curve=new THREE.CatmullRomCurve3(loop.map(([x,y])=>new THREE.Vector3(x*side,y,0)));
    piece(g,new THREE.TubeGeometry(curve,16,.038,8),body,0,0,0);
  }
  ring(g,cream,0,.92,0,.30,.023).rotation.x=Math.PI/2;
  sphere(g,ballMaterial,0,1.07,0,.255,.255,.255).rotation.y=.7;
  piece(g,starShape(),cream,0,.77,.298).scale.setScalar(.123);
  badge(g,0,.12,.35,'ROMA','#183c3e','#ffe3a4',.43,.12);
  batchFittings(g);
  return body;
}
function scarf(g) {
  for(const side of [-1,1]){
    const cloth=group(g,side*.18,.46,.145);
    cloth.rotation.set(-.36,side*.14,side*.18);
    box(cloth,white,0,0,0,.116,.35,.038,.018);
    box(cloth,cream,0,-.127,.020,.11,.024,.006);
    for(let j=-2;j<=2;j++)tube(cloth,white,[j*.024,-.17,0],[j*.026,-.206,0],.006);
  }
  const collar=ring(g,white,0,.60,0,.183,.048);collar.rotation.x=Math.PI/2;
  batchFittings(g);
}
export function makeProps(parent) {
  const props={};
  for(const name of ['board','goal','ball','spot','cup','medal','crowd','rome','scarf'])props[name]=group(parent);
  const board=scoreboard(props.board), flexNet=matchGoal(props.goal);
  for(const side of [-1,1]){
    const flag=group(props.goal,side*PITCH.side,0,0);
    if(side<0)flag.rotation.y=Math.PI;
    cornerFlag(flag,side===1?0xffbf42:0xe0483b);
  }
  const ball=piece(props.ball,new THREE.SphereGeometry(.22,26,18),new THREE.MeshStandardMaterial({map:makeDribbleBallTexture(),roughness:.72}),0,0,0);
  const spot=ring(props.spot,cream,0,.012,0,.34,.041);spot.rotation.x=-Math.PI/2;
  cylinder(props.spot,white,0,.011,0,.095,.018);
  const cupGold=cupSculpture(props.cup,'2034 CUP');
  ribbonMedal(props.medal);
  const romeGold=romeCup(props.rome,ball.material);scarf(props.scarf);
  const stars=group(parent),geometry=starShape();
  for(let i=0;i<18;i++) piece(stars,geometry,i%3===0?coral:brass,0,0,0);
  const medal=group(parent);
  const disk=cylinder(medal,brass,0,0,0,.155,.045);disk.rotation.x=Math.PI/2;
  for(const side of [-1,1]) box(medal,coral,side*.078,.14,0,.060,.28,.032).rotation.z=-side*.42;
  const tactics=group(parent);
  box(tactics,brass,0,.33,0,.08,.66,.08);
  box(tactics,cream,0,.85,0,1.11,.69,.075);
  face(tactics,0,.85,.042,1.05,.61,(c,w,h)=>{
    c.fillStyle='#5c8d7a'; c.fillRect(0,0,w,h); c.strokeStyle='#f1e8cb'; c.lineWidth=4;
    c.strokeRect(18,14,w-36,h-28); c.strokeRect(w*.76,h*.20,w*.20,h*.60);
    const path=[[.12,.72],[.39,.32],[.56,.60],[.86,.37]];
    c.beginPath();path.forEach(([x,y],i)=>i?c.lineTo(w*x,h*y):c.moveTo(w*x,h*y));c.stroke();
    for(const [x,y] of path){c.beginPath();c.fillStyle='#ecc478';c.arc(w*x,h*y,11,0,TAU);c.fill();}
  });
  const wish=group(parent);
  box(wish,cream,0,0,0,2.88,.51,.08,.04);
  badge(wish,0,0,.045,'带着梦想上场','#7f6277','#faf0da',2.81,.46);
  wish.position.set(0,2.05,.95);
  const light=group(parent);
  const halo=new THREE.MeshBasicMaterial({color:0xffce53,transparent:true,opacity:.68,depthWrite:false});
  const glitter=Array.from({length:8},()=>piece(light,geometry,halo,0,0,0));
  function shimmer(obj,y,t){
    light.visible=!!obj;
    if(!obj)return;
    light.position.copy(obj.position);
    glitter.forEach((item,i)=>{
      const phase=t*1.75+i*2.4,a=i*TAU/8+t*.57;
      item.position.set(Math.cos(a)*.64,y+Math.sin(phase)*.24,Math.sin(a)*.46);
      item.scale.setScalar(.012+.065*Math.max(0,Math.sin(phase)));
      item.rotation.set(-.33,.12,phase*.48);
    });
  }
  const shade=new THREE.MeshBasicMaterial({map:blobShadowTexture(),transparent:true,opacity:.22,depthWrite:false,toneMapped:false});
  const shadows=Array.from({length:5},()=>{const m=piece(parent,new THREE.PlaneGeometry(.85,.64),shade,0,.405,0);m.rotation.x=-Math.PI/2;return m;});
  enableClayShadows(parent,{cast:true,receive:true});
  return {props,board,flexNet,ball,cupGold,romeGold,stars,medal,tactics,wish,shadows,shimmer,light};
}

