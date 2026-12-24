import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { makeCupChibiPlayer } from './chibiFigures.js';

// IDs describe stylised silhouettes, not portrait likenesses. Slots are in
// programme pose order, so the 2023 scorers and the 2025 coach keep their cues.
export const lineups = {
  2021: ['kuang', 'tabby'],
  2022: ['sprint', 'away'],
  2023: ['curl', 'sprint'],
  2024: ['shiba', 'tabby'],
  2025: ['coach', 'sprint', 'tabby'],
  2026: ['curl', 'shiba'],
};

const ivory=0xfff4da, gold=0xffc546, ink=0x2a2130;
const sphere=new THREE.SphereGeometry(1,16,12);
const bead=new THREE.SphereGeometry(1,9,7);
function pivot(parent,name,x=0,y=0,z=0){
  const joint=new THREE.Group();
  joint.name=name;joint.position.set(x,y,z);
  parent.add(joint);
  return joint;
}

// Bake painted pieces in joint space. Each actor owns its material so the cue
// glow never lights the crowd or another player wearing the same kit.
function sculpt(material,parent){
  const pieces=[], transform=new THREE.Object3D(), paint=new THREE.Color();
  function stamp(shape,tint,x,y,z,w=1,h=1,d=1,rz=0,rx=0,ry=0){
    const part=shape.clone();
    transform.position.set(x,y,z);transform.scale.set(w,h,d);
    transform.rotation.set(rx,ry,rz);transform.updateMatrix();
    part.applyMatrix4(transform.matrix);
    part.deleteAttribute('uv');
    const rgb=new Float32Array(part.attributes.position.count*3);
    paint.setHex(tint);
    for(let i=0;i<rgb.length;i+=3)paint.toArray(rgb,i);
    part.setAttribute('color',new THREE.BufferAttribute(rgb,3));
    pieces.push(part);
  }
  function ball(c,x,y,z,w,h,d,...angles){
    stamp(Math.max(w,h,d)<.085?bead:sphere,c,x,y,z,w,h,d,...angles);
  }
  function arc(c,r,...points){
    const path=new THREE.CatmullRomCurve3(points.map(x=>new THREE.Vector3(...x)));
    stamp(new THREE.TubeGeometry(path,10,r,6),c,0,0,0);
    for(const pos of [points[0],points.at(-1)])ball(c,...pos,r,r,r);
  }
  function end(){
    const mesh=new THREE.Mesh(mergeGeometries(pieces),material);
    mesh.name=parent.name+'Clay';parent.add(mesh);
    for(const g of pieces)g.dispose();
  }
  return {ball,arc,stamp,end};
}

function sculptBoy(material,head,id,skin){
  const coach=id==='coach',curly=id==='curl';
  const hair=coach?0x2c2931:curly?0x502f27:0x272430;
  const [w,h,d]=curly?[.359,.303,.309]:coach?[.321,.331,.283]:[.323,.316,.293];
  const {ball,arc,stamp,end}=sculpt(material,head);
  ball(skin,0,0,0,w,h,d);
  ball(hair,0,.05,-.104,w+.009,h+.009,id==='sprint'?.266:d-.063);
  stamp(new THREE.SphereGeometry(1,24,14,0,2*Math.PI,0,1.58),hair,0,.033,-.026,w+.022,h+.042,d+.045,0,-.42);
  const depth=(x,y)=>d*Math.sqrt(1-(x/w)**2-(y/h)**2);
  for(const s of [-1,1]){
    ball(skin,s*(w-.009),-.024,0,.072,.086,.069);
    ball(0xe09469,s*(w+.018),-.028,.05,.036,.042,.015);
    ball(hair,s*(w-.033),.059,.041,.05,curly||coach?.125:.103,.092,-.23*s);
    const stroke=(r,pts)=>arc(ink,r,...pts.map(([x,y])=>[s*x,y,depth(x,y)+.003]));
    if(curly){
      stroke(.018,[[.072,-.009],[.112,.02],[.152,.021],[.179,-.004]]);
      stroke(.014,[[.097,.077],[.136,.095],[.167,.09]]);
      ball(0xf48467,s*.195,-.067,depth(.195,-.067),.057,.029,.012,0,0,s*.57);
    }else{
      const x=coach?.117:.127;
      ball(ink,s*x,0,depth(x,0),coach?.036:.044,coach?.041:.058,.023,0,0,s*.4);
      ball(ivory,s*x-.01,.016,depth(x,0)+.022,.011,.012,.007);
      stroke(.017,coach?[[.081,.079],[.114,.085],[.157,.076]]:[[.061,.075],[.121,.101],[.167,.11]]);
      if(!coach)ball(0xe37756,s*.182,-.065,depth(.182,-.065),.043,.017,.01,0,0,s*.6);
    }
  }
  ball(skin,0,-.036,d,.031,.027,.025);
  if(curly){
    ball(0x792b2b,0,-.097,.293,.076,.046,.016,0,.33);
    ball(0xff9786,0,-.115,.302,.043,.02,.008,0,.33);
    ball(ivory,0,-.078,.309,.055,.013,.006,0,.3);
    // Rounded scallops read from the high game camera as well as from the front.
    for(let i=-3;i<=3;i++){
      const x=i*.095,z=.228-.016*i*i;
      ball(hair,x,.228+.021*Math.cos(2*i),z,.116,.104,.108,0,-.35,.28*i);
      if(i%2===0)ball(hair,x-.027,.317,z-.122,.111,.09,.117);
    }
    arc(0x794738,.012,[-.15,.301,.228],[-.12,.311,.239],[-.094,.309,.248]);
  }else{
    arc(0x8c4735,.012,[-.057,-.079,d-.015],[-.014,-.098,d-.011],[.039,-.087,d-.012],[.066,-.066,d-.013]);
    if(coach){
      const teal=0x155660;
      stamp(new THREE.SphereGeometry(1,26,14,0,2*Math.PI,0,1.65),teal,0,.091,-.033,.369,.309,.343,0,-.20);
      ball(teal,0,.141,.237,.347,.038,.225,0,.08);
      ball(0x39a798,0,.153,.244,.344,.038,.222,0,.08);
      ball(0x39a798,0,.395,-.051,.041,.027,.041);
      arc(ivory,.01,[0,.392,-.036],[0,.339,.168],[0,.243,.266]);
      ball(ivory,0,.235,.269,.066,.062,.021,0,-.41);
      ball(gold,0,.235,.289,.034,.034,.015,0,-.41);
    }else{
      // Sweep the fringe up and away from the eyebrows. A curved, tapered
      // profile keeps each lock rounded at the tip and readable from above.
      const lock=sphere.clone();
      const {position:pos,normal}=lock.attributes;
      for(let i=0;i<pos.count;i++){
        const x=pos.getX(i),t=(x+1)*.5,scale=1.13-.57*t*t;
        const y=pos.getY(i),z=pos.getZ(i);
        pos.setXYZ(i,x,y*scale+.49*x*x,z*scale);
        // Inverse transpose of the bend keeps the seam and poles smooth.
        normal.setXYZ(i,x*scale+.57*t*(y*y+z*z)-.98*x*y,y,z);
      }
      lock.normalizeNormals();
      stamp(lock,hair,-.17,.226,.119,.156,.085,.111,.87,-.19,.59);
      stamp(lock,0x302c39,-.065,.31,.107,.202,.109,.143,.48,-.14,.18);
      stamp(lock,hair,.101,.286,.08,.192,.11,.153,.31,-.10,.25);
      stamp(lock,0x322e39,-.002,.26,.201,.213,.087,.073,.34,-.30,.17);
      stamp(lock,hair,.205,.188,.103,.128,.082,.105,.17,-.16,.55);
      ball(0x504956,-.067,.301,.264,.039,.012,.014,.16,-.37,.14);
    }
  }
  end();
}

// 全部 6 名自建球员统一使用图 4 审定的一体化 Q 版毛绒比例（保留原骨骼命名兼容 perform/fitCupPose）
export function makeCupPlayer(id){
  return makeCupChibiPlayer(id);
}

// pose() starts from the original player's bind pose, with arms spread.
// These clay figures rest with arms down and look up towards the visitor.
export function fitCupPose(p,stride,arms,t){
  if(p.id==='kuang')return;
  p.head.rotation.x-=.28;
  for(const l of p.limbs){
    l.arm.rotation.z+=l.side*(.79+.17*arms);
    l.arm.rotation.x=-.18-l.side*.51*stride;
    l.elbow.rotation.x=-.24-.28*Math.abs(stride);
    l.thigh.rotation.x*=1.18;
  }
  if(p.tail){
    p.tail.rotation.set(-.11-.19*arms,.39*Math.sin(t*5.6)+stride*.37,.14*stride);
    p.ears.forEach((ear,i)=>ear.rotation.z=ear.userData.rest+.06*Math.sin(4.5*t+i)+.09*stride);
  }
}
