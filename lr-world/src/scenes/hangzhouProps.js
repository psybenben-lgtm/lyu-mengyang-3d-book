import * as THREE from 'three';
import { piece, box, tube, batchFittings } from './exhibitProps.js';
import { canvasTexture, blobShadowTexture } from '../textures.js';
import { trackArt, noticeArt } from './hangzhouArt.js';
import { makeDribbleBallTexture } from '../dribbleSystem.js';

const clay=color=>new THREE.MeshStandardMaterial({color,roughness:.83});
const pine=clay(0x255b53), jade=clay(0x66a990), wood=clay(0xc18c62);
const cream=clay(0xffedc6), gold=clay(0xefb860), coral=clay(0xe66c4f), coal=clay(0x334c4a);
const paper=sheet=>new THREE.MeshBasicMaterial({map:canvasTexture(sheet),toneMapped:false,transparent:true,depthWrite:false});
export const SURFACE=.274;
function roundDeck(parent,mat,w,d,height,y,radius) {
  const shape=new THREE.Shape(),x=-w/2,z=-d/2;
  shape.moveTo(x+radius,z);shape.lineTo(-x-radius,z);shape.quadraticCurveTo(-x,z,-x,z+radius);
  shape.lineTo(-x,-z-radius);shape.quadraticCurveTo(-x,-z,-x-radius,-z);
  shape.lineTo(x+radius,-z);shape.quadraticCurveTo(x,-z,x,-z-radius);
  shape.lineTo(x,z+radius);shape.quadraticCurveTo(x,z,x+radius,z);
  const geo=new THREE.ExtrudeGeometry(shape,{depth:height,bevelEnabled:true,bevelSize:.035,bevelThickness:.024,bevelSegments:3,curveSegments:16});
  geo.rotateX(-Math.PI/2);return piece(parent,geo,mat,0,y,0);
}
export function makeTrainingGround(group) {
  roundDeck(group,pine,6.87,3.92,.125,.045,.68);
  roundDeck(group,gold,6.82,3.88,.040,.17,.67);
  roundDeck(group,jade,6.80,3.86,.035,.208,.67);
  const print=piece(group,new THREE.PlaneGeometry(6.83,3.88),paper(trackArt()),0,SURFACE,0);
  print.rotation.x=-Math.PI/2;
  batchFittings(group);
}
export function makeTrainingEquipment(group) {
  const ball=piece(group,new THREE.SphereGeometry(.207,26,18),
    new THREE.MeshStandardMaterial({map:makeDribbleBallTexture(),roughness:.76}),.28,.207,1.43);
  ball.rotation.z=.42;
  for(const [x,z] of [[2.71,1.14],[2.90,-1.18]]){
    box(group,coral,x,.041,z,.35,.075,.35,.045);
    piece(group,new THREE.CylinderGeometry(.041,.125,.274,16),coral,x,.18,z);
    piece(group,new THREE.CylinderGeometry(.072,.092,.061,16),cream,x,.192,z);
  }
  const end=2.66, start=-.07, back=-1.47;
  for(const x of [start,end]){
    piece(group,new THREE.CylinderGeometry(.024,.030,.97,12),wood,x,.48,back);
    piece(group,new THREE.SphereGeometry(.052,12,8),gold,x,.98,back);
  }
  const sag=u=>.953-.13*Math.sin(Math.PI*u);
  for(let i=0;i<8;i++)tube(group,cream,[start+(end-start)*i/8,sag(i/8),back],[start+(end-start)*(i+1)/8,sag((i+1)/8),back],.012);
  for(let i=0;i<6;i++){
    const u=(i+.5)/6,x=start+(end-start)*u, y=sag(u);
    const shape=new THREE.Shape();shape.moveTo(-.124,0);shape.lineTo(.124,0);shape.lineTo(.042,-.235);shape.closePath();
    const triangle=new THREE.ExtrudeGeometry(shape,{depth:.017,bevelEnabled:false});
    piece(group,triangle,[cream,coral,gold][i%3],x,y,back);
  }
  batchFittings(group);
  contactShadow(group,.28,1.43,.53,.49);
}
export function makeNotice(group) {
  for(const x of [-1.14,1.14]){
    box(group,wood,x,.84,0,.13,1.68,.18);
    box(group,pine,x,.06,0,.33,.12,.45,.04);
  }
  box(group,pine,0,1.56,.018,3.04,1.32,.16,.075);
  box(group,wood,0,1.55,.104,2.96,1.22,.057,.045);
  for(const x of [-1.365,1.365])piece(group,new THREE.SphereGeometry(.030,12,8),gold,x,2.05,.152);
  batchFittings(group);
  const sheet=new THREE.PlaneGeometry(2.84,1.146);
  const face=piece(group,sheet,paper(noticeArt()),0,1.55,.138);
  const reveal=piece(group,sheet,paper(noticeArt(true)),0,1.55,.153);
  reveal.renderOrder=1;
  reveal.visible=false;
  const c=document.createElement('canvas');c.width=c.height=128;
  const ctx=c.getContext('2d'),grad=ctx.createRadialGradient(64,64,10,64,64,61);
  grad.addColorStop(0,'rgba(255,225,142,.87)');grad.addColorStop(.59,'rgba(255,214,134,.49)');grad.addColorStop(1,'rgba(255,215,141,0)');
  ctx.fillStyle=grad;ctx.fillRect(0,0,128,128);
  const halo=piece(group,new THREE.PlaneGeometry(4.25,2.35),paper(c),0,1.60,-.12);
  return {face,reveal,halo};
}
export function makeWhistleDock(group) {
  const dock=piece(group,new THREE.CylinderGeometry(.70,.77,.14,48),pine,0,.072,0);
  dock.scale.z=.68;
  const top=piece(group,new THREE.CylinderGeometry(.66,.69,.075,48),cream,0,.177,0);
  top.scale.z=.68;
  const cord=new THREE.CatmullRomCurve3([
    [-.35,.24,.02],[-.53,.24,.14],[-.44,.24,.33],[-.17,.24,.36],[.04,.24,.31],[.14,.24,.22]
  ].map(p=>new THREE.Vector3(...p)));
  piece(group,new THREE.TubeGeometry(cord,40,.021,7,false),pine,0,0,0);
  batchFittings(group);
}
export function makeWhistle(group) {
  const side=new THREE.Shape();
  side.moveTo(-.20,-.24);side.bezierCurveTo(-.58,-.24,-.60,.29,-.24,.31);
  side.quadraticCurveTo(-.08,.34,.032,.185);side.lineTo(.54,.164);
  side.quadraticCurveTo(.60,.15,.60,.086);side.lineTo(.60,-.031);side.lineTo(.01,-.046);
  side.quadraticCurveTo(-.020,-.24,-.20,-.24);
  const shell=new THREE.ExtrudeGeometry(side,{depth:.29,bevelEnabled:true,bevelSize:.044,bevelThickness:.035,bevelSegments:4,curveSegments:24});
  piece(group,shell,coral,0,0,-.145);
  for(const z of [-.183,.183]){
    const face=piece(group,new THREE.CylinderGeometry(.197,.197,.019,32),gold,-.234,.029,z);face.rotation.x=Math.PI/2;
    const center=piece(group,new THREE.CylinderGeometry(.145,.145,.024,32),coral,-.234,.029,z*1.07);center.rotation.x=Math.PI/2;
  }
  box(group,coal,.146,.220,0,.180,.014,.211,.006);
  box(group,coal,.646,.065,0,.013,.066,.211,.006);
  const eye=piece(group,new THREE.TorusGeometry(.085,.020,8,20),gold,-.550,.050,0);
  eye.rotation.x=.38;
  batchFittings(group);
}
export function contactShadow(parent,x,z,w,d) {
  const mat=new THREE.MeshBasicMaterial({map:blobShadowTexture(),transparent:true,depthWrite:false,opacity:.52,toneMapped:false});
  const shadow=piece(parent,new THREE.PlaneGeometry(w,d),mat,x,.009,z);
  shadow.rotation.x=-Math.PI/2;shadow.renderOrder=4;
}