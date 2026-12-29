import * as THREE from 'three';
import { ACTIVE_DISPLAY_FONT } from '../config/fontTheme.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { canvasTexture } from '../textures.js';
import { batchFittings } from './italyAwards.js';

export const finish = (color, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness: .69, metalness });
const gold = finish(0xeeb758, .24), blue = finish(0x123d86), honey = finish(0xd39e65);
const ivory = finish(0xffedca), coral = finish(0xd44738), silver = finish(0xd3deea, .32);
const dark = finish(0x223346);
export function piece(parent, geometry, material, x=0, y=0, z=0) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x,y,z);
  parent.add(mesh);
  return mesh;
}
function box(g,m,w,h,d,x,y,z,r=.025) {
  return piece(g, new RoundedBoxGeometry(w,h,d,2,Math.min(r,h/2,d/2,w/2)), m,x,y,z);
}
function oval(g,m,x,y,z,w,h,d) {
  const part=piece(g,new THREE.SphereGeometry(1,20,14),m,x,y,z);
  part.scale.set(w,h,d);
  return part;
}
function cord(g,m,points,r) {
  const path=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
  return piece(g,new THREE.TubeGeometry(path,18,r,6,false),m);
}
function badge() {
  const c=document.createElement('canvas'); c.width=768; c.height=448;
  const ctx=c.getContext('2d'), grad=ctx.createLinearGradient(0,0,768,448);
  grad.addColorStop(0,'#0878b8'); grad.addColorStop(1,'#173770');
  ctx.fillStyle=grad; ctx.fillRect(0,0,768,448);
  ctx.save(); ctx.globalAlpha=.14; ctx.fillStyle='#a6e8fc';
  for(let i=-1;i<6;i++){ctx.beginPath();ctx.moveTo(i*220,448);ctx.lineTo(i*220+320,0);ctx.lineTo(i*220+380,0);ctx.lineTo(i*220+60,448);ctx.fill();}
  ctx.restore();
  ctx.strokeStyle='#edc478';ctx.lineWidth=3;ctx.strokeRect(10,10,748,428);
  ctx.save();ctx.translate(177,170);
  for(const [r,color] of [[98,'#f6d890'],[91,'#132748'],[73,'#fff5d6']]){ctx.beginPath();ctx.arc(0,0,r,0,2*Math.PI);ctx.fillStyle=color;ctx.fill();}
  ctx.strokeStyle='#967841';ctx.lineWidth=4;
  const vertex=(i,r)=>[Math.sin(i*2*Math.PI/5)*r,-Math.cos(i*2*Math.PI/5)*r];
  ctx.beginPath();for(let i=0;i<5;i++)ctx.lineTo(...vertex(i,29));ctx.closePath();ctx.fillStyle='#16304d';ctx.fill();
  for(let i=0;i<5;i++){ctx.beginPath();ctx.moveTo(...vertex(i,29));ctx.lineTo(...vertex(i+.18,70));ctx.stroke();}
  ctx.restore();
  ctx.fillStyle='#fff5d6';ctx.font='800 77px Georgia';ctx.fillText('BRAVA',306,149);
  ctx.font='bold 34px Arial';ctx.fillText('FOOTBALL',311,199);
  ctx.fillStyle='#f6d486';ctx.font='bold 31px ' + ACTIVE_DISPLAY_FONT;ctx.fillText('金靴  ·  MVP',311,253);
  return new THREE.MeshBasicMaterial({map:canvasTexture(c)});
}
export function awardStand(parent) {
  const g=new THREE.Group(); parent.add(g);g.position.set(3.16,0,-1.6);g.rotation.y=-.21;
  // A low continuous plinth, with the awards on separate shallow risers.
  box(g,gold,1.79,.07,.88,0,.055,0,.08);
  box(g,blue,1.77,.075,.86,0,.093,0,.08);
  box(g,gold,1.72,1.05,.072,0,.66,-.355,.038);
  box(g,blue,1.69,1.025,.078,0,.66,-.355,.035);
  piece(g,new THREE.PlaneGeometry(1.65,.98),badge(),0,.66,-.313);
  // A pair of empty risers awaits the awards. Each star records one of the nine wins.
  for (const [x,z,w,d] of [[-.39,.15,.75,.47],[.44,-.02,.53,.43]]) {
    box(g,gold,w,.036,d,x,.147,z,.016);
    box(g,dark,w-.032,.024,d-.032,x,.17,z,.012);
  }
  const star=new THREE.Shape();
  for (let i=0;i<10;i++) {
    const a=i*Math.PI/5, r=i%2 ? .04 : .081;
    if (i === 0) star.moveTo(0,r);
    else star.lineTo(Math.sin(a)*r,Math.cos(a)*r);
  }
  star.closePath();
  const stamp=new THREE.ShapeGeometry(star);
  for(let i=0;i<9;i++)piece(g,stamp,ivory,(i-4)*.177,1.156,-.305);
  batchFittings(g);
  const wins=new THREE.InstancedMesh(stamp,new THREE.MeshBasicMaterial({color:0xffb821}),9);
  const transform=new THREE.Matrix4();
  for(let i=0;i<9;i++)wins.setMatrixAt(i,transform.makeTranslation((i-4)*.177,1.156,-.301));
  wins.computeBoundingSphere();
  wins.count=0;
  g.add(wins);
  const bootDisplay=new THREE.Group();g.add(bootDisplay);bootDisplay.position.set(-.39,.13,.18);
  box(bootDisplay,dark,.70,.06,.39,0,.030,0);
  const boot=new THREE.Group();bootDisplay.add(boot);boot.position.set(0,.05,.02);boot.rotation.y=-.16;
  oval(boot,gold,0,.072,0,.315,.05,.138);
  oval(boot,gold,-.055,.145,0,.25,.10,.134);
  oval(boot,gold,.137,.192,0,.128,.156,.119);
  oval(boot,dark,.145,.302,.005,.083,.030,.077);
  const sky=finish(0x229cd3);
  oval(boot,sky,.080,.155,.119,.068,.054,.014);
  for(let i=0;i<3;i++) {
    cord(boot,ivory,[[-.119+i*.05,.205+i*.014,.084],[-.093+i*.05,.24+i*.016,0],[-.09+i*.05,.214+i*.013,-.072]],.009);
    for(const z of [-.079,.079])piece(boot,new THREE.CylinderGeometry(.025,.021,.047,10),gold,-.19+i*.17,.031,z);
  }
  batchFittings(bootDisplay);
  const cup=new THREE.Group();g.add(cup);cup.position.set(.44,.13,-.02);
  box(cup,finish(0x793237),.42,.11,.33,0,.060,0);
  box(cup,dark,.34,.065,.28,0,.139,0);
  box(cup,gold,.19,.045,.012,0,.071,.174,.004);
  const profile=[[0,.294],[.116,.294],[.13,.313],[.084,.345],[.044,.423],[.052,.454],[.105,.498],[.147,.581],[.177,.683],[.182,.74],[.175,.758],[.157,.747],[.151,.687],[.116,.584],[.076,.53],[0,.505]];
  piece(cup,new THREE.LatheGeometry(profile.map(p=>new THREE.Vector2(...p)),36),silver,0,-.13,0);
  for(const h of [.645,.706]){const ring=piece(cup,new THREE.TorusGeometry(h===.645?.165:.177,.009,7,32),silver,0,h-.13,0); ring.rotation.x=Math.PI/2;}
  batchFittings(cup);
  return {stand:g,boot:bootDisplay,cup,setWins(n) { wins.count=Math.floor(n); }};
}
export function supporterBench(parent) {
  const g=new THREE.Group(); parent.add(g);g.position.set(-2.22,0,-2.87);g.rotation.y=.09;
  for(const x of [-.88,.88]) for(const z of [-.18,.18]) box(g,honey,.115,.42,.12,x,.21,z);
  box(g,honey,2.06,.10,.18,0,.28,-.16);
  for(const z of [-.17,.04,.25]) box(g,ivory,2.11,.075,.19,0,.455,z);
  for(const x of [-.94,0,.94]) box(g,blue,.055,.36,.06,x,.615,-.22);
  box(g,honey,2.03,.064,.07,0,.769,-.22);
  for(const [x,m] of [[-.56,coral],[.04,blue]]) {
    box(g,m,.251,.026,.56,x,.506,.02);
    box(g,m,.252,.25,.033,x,.39,.298);
    for(const y of [.307,.353])box(g,ivory,.254,.021,.035,x,y,.30,.003);
    for(let j=0;j<5;j++)box(g,ivory,.022,.048,.023,x+(j-2)*.047,.249,.301,.005);
  }
  const horn=piece(g,new THREE.CylinderGeometry(.126,.061,.245,22),ivory,.61,.624,.04);horn.rotation.z=-1.22;
  const lip=piece(g,new THREE.TorusGeometry(.121,.014,7,24),coral,.725,.665,.04);lip.rotation.y=Math.PI/2;lip.rotation.x=.34;
  batchFittings(g);
  return g;
}
export function cannon(parent) {
  const g=new THREE.Group(); parent.add(g);g.position.set(2.04,0,-1.30);
  box(g,gold,.39,.04,.35,0,.029,0);
  box(g,blue,.376,.161,.338,0,.123,0);
  const barrel=new THREE.Group();g.add(barrel);barrel.position.y=.19;barrel.rotation.z=.34;
  piece(barrel,new THREE.CylinderGeometry(.082,.065,.35,18),blue,0,.165,0);
  piece(barrel,new THREE.CylinderGeometry(.093,.093,.026,18),gold,0,.344,0);
  piece(barrel,new THREE.CylinderGeometry(.074,.074,.014,18),dark,0,.36,0);
  const lever=new THREE.Group();g.add(lever);lever.position.set(-.165,.15,.14);
  box(lever,gold,.024,.18,.024,0,.09,0,.01);
  box(lever,coral,.10,.037,.047,0,.18,0,.012);
  return {stand:g,lever,barrel};
}
export function blueJersey() {
  const cloth=finish(0x155bc7);cloth.side=THREE.DoubleSide;
  const g=new THREE.Group(), shape=new THREE.Shape();
  const points=[[0,0],[.095,.05],[.135,.008],[.215,.04],[.32,.003],[.40,-.088],[.34,-.146],[.285,-.111],[.315,-.344],[.073,-.363],[.062,-.133],[.033,-.161],[-.041,-.102]];
  points.forEach(([x,y],i)=>i?shape.lineTo(x,y):shape.moveTo(x,y));shape.closePath();
  const geo=new THREE.ExtrudeGeometry(shape,{depth:.011,bevelEnabled:true,bevelSegments:2,bevelSize:.006,bevelThickness:.006,curveSegments:6});
  const p=geo.attributes.position;
  for(let i=0;i<p.count;i++)p.setZ(i,p.getZ(i)+.020*Math.sin(p.getX(i)*33)*(1+Math.max(0,-p.getY(i))));
  geo.computeVertexNormals();piece(g,geo,cloth);
  cord(g,ivory,[[.093,.05,.021],[.138,-.004,.013],[.183,.002,.012],[.215,.04,.02]],.008);
  cord(g,ivory,[[.075,-.339,.025],[.161,-.335,.001],[.241,-.33,.029],[.311,-.322,.007]],.006);
  return g;
}

