import * as THREE from 'three';
import { ACTIVE_DISPLAY_FONT } from '../config/fontTheme.js';
import { piece, box, tube, batchFittings } from './exhibitProps.js';
import { canvasTexture } from '../textures.js';

const clay = (color, metalness = 0) => new THREE.MeshStandardMaterial({color, roughness: .69, metalness});
const pine = clay(0x13534f), red = clay(0xc6463f);
const ivory = clay(0xfbf0d5), gold = clay(0xf5b83e, .29), amber = clay(0xbc7132, .21);
function print(w,h,draw) {
  const c=document.createElement('canvas'); c.width=w; c.height=h;
  const ctx=c.getContext('2d'); draw(ctx,w,h);
  return new THREE.MeshBasicMaterial({map:canvasTexture(c),transparent:true,depthWrite:false,toneMapped:false});
}
function lettering(text, ink, paper, size=56) {
  return print(1024,128,(ctx,w,h)=>{
    ctx.fillStyle=paper; ctx.fillRect(0,0,w,h);
    ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.fillStyle=ink;
    ctx.font='bold '+size+'px ' + ACTIVE_DISPLAY_FONT; ctx.fillText(text,w/2,h/2,w-32);
  });
}
export function netGoal(group) {
  const w=2.11,h=1.28,d=.55;
  for(const x of [-w/2,w/2]){
    tube(group,ivory,[x,0,0],[x,h,0],.041);
    tube(group,ivory,[x,h,0],[x,.05,-d],.024);
    tube(group,ivory,[x,.05,-d],[x,.05,0],.022);
  }
  tube(group,ivory,[-w/2,h,0],[w/2,h,0],.044);
  batchFittings(group);
  const lines=[];
  for(let i=0;i<=14;i++){
    const x=w*(i/14-.5); lines.push(x,h,0,x,h,-.19,x,h,-.19,x,.03,-d);
  }
  for(let i=0;i<=8;i++){
    const y=.03+(h-.03)*i/8, z=-d+.36*i/8;
    lines.push(-w/2,y,z,w/2,y,z);
    for(const x of [-w/2,w/2]) lines.push(x,y,z,x,y,0);
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(lines,3));
  const net=new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:0xe6f3df,transparent:true,opacity:.87}));
  group.add(net);
  return net;
}

export function cupSculpture(group, inscription = 'STAR MOVEMENT') {
  box(group,pine,0,.09,0,.84,.16,.69,.06);
  box(group,amber,0,.191,0,.67,.075,.55);
  const surface=gold.clone();
  const outline=[[0,.22],[.24,.22],[.27,.27],[.20,.32],[.078,.38],[.064,.56],[.17,.60],[.27,.74],[.35,1.01],[.36,1.08],[.31,1.10],[.30,1.03],[.24,.83],[.13,.68],[0,.66]];
  piece(group,new THREE.LatheGeometry(outline.map(([x,y])=>new THREE.Vector2(x,y)),48),surface,0,0,0);
  for(const side of [-1,1]){
    const pts=[[.30,1.00],[.52,1.01],[.54,.87],[.43,.73],[.24,.71]];
    const path=new THREE.CatmullRomCurve3(pts.map(([x,y])=>new THREE.Vector3(x*side,y,0)));
    piece(group,new THREE.TubeGeometry(path,18,.035,8,false),gold,0,0,0);
    box(group,side===1?pine:red,side*.43,.66,.01,.066,.37,.033).rotation.z=side*.16;
  }
  piece(group,new THREE.PlaneGeometry(.54,.10),lettering(inscription,'#fff1bd','#80542e',95),0,.125,.351);
  batchFittings(group);
  return surface;
}

export function starShape() {
  const shape=new THREE.Shape();
  for(let i=0;i<10;i++){
    const a=Math.PI/2+i*Math.PI/5,r=i%2?.46:1;
    if(i) shape.lineTo(r*Math.cos(a),r*Math.sin(a)); else shape.moveTo(0,1);
  }
  shape.closePath();
  return new THREE.ExtrudeGeometry(shape,{depth:.18,bevelEnabled:false});
}