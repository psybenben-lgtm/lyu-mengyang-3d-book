import * as THREE from 'three';
import { piece, box, tube, batchFittings } from './exhibitProps.js';
import { netGoal, cupSculpture, starShape } from './exhibitFootballProps.js';
import { canvasTexture, blobShadowTexture } from '../textures.js';
import { makeDribbleBallTexture } from '../dribbleSystem.js';

const clay=(color,metalness=0)=>new THREE.MeshStandardMaterial({color,metalness,roughness:.76});
const ink=clay(0x163e43), jade=clay(0x298b76), mint=clay(0x99d2b3), cream=clay(0xffedc9);
const coral=clay(0xcb5044), brass=clay(0xddaa58,.19), bronze=clay(0xc98343,.28);
const white=clay(0xfff7e2);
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
function line(c,text,x,y,size,color,maxWidth,font='sans-serif') {
  c.textAlign='center'; c.textBaseline='middle'; c.fillStyle=color;
  c.font='bold '+size+'px '+font; c.fillText(text,x,y,maxWidth);
}
function badge(parent,x,y,z,label,baseColor,inkColor,w,h) {
  return face(parent,x,y,z,w,h,(c,W,H)=>{
    c.fillStyle=baseColor;c.fillRect(0,0,W,H);
    line(c,label,W/2,H*.53,H*.72,inkColor,W*.94);
  },512,96).m;
}
export function scoreboard(g,small=false) {
  const w=small?1.4:2.38,h=small?.69:1.18;
  for(const s of [-1,1]) tube(g,brass,[s*w*.33,0,0],[s*w*.33,.52,0],.046);
  box(g,ink,0,.42+h/2,0,w,h,.14,.085);
  const {m,redraw}=face(g,0,.42+h/2,.076,w*.95,h*.90,(c,W,H,score='',label='')=>{
    c.fillStyle='#163d42';c.fillRect(0,0,W,H);
    c.strokeStyle='#48726d';c.lineWidth=3;c.strokeRect(9,9,W-18,H-18);
    c.fillStyle='#e96e53';c.fillRect(24,26,8,33);
    line(c,label,W/2,H*.23,H*.20,'#f1d6a4',W*.87);
    line(c,score,W/2,H*.66,H*.55,'#fff3c4',W*.90,'Georgia, serif');
  });
  m.material.transparent=true;
  const ticker=face(g,0,.26,.086,w*.96,.20,(c,W,H,text='')=>{
    c.fillStyle='#254f4d';c.fillRect(0,0,W,H);line(c,text,W/2,H*.53,H*.68,'#f8e1b2',W*.97);
  },800,90);
  let last='';
  let lastLine='';
  return {face:m,set(score,label){const k=score+'|'+label;if(k!==last){redraw(score,label);last=k;}},
    caption(text){if(text!==lastLine){ticker.redraw(text);lastLine=text;}}};
}
export function stadiumModel(g) {
  const shell=group(g);
  const podium=cylinder(shell,ink,0,.07,0,1.14,.14);podium.scale.set(1.18,1,.75);
  const bowl=cylinder(shell,cream,0,.27,0,1.04,.35);bowl.scale.set(1.18,1,.75);
  const track=cylinder(shell,coral,0,.46,0,.90,.04);track.scale.set(1.16,1,.70);
  const pitch=face(shell,0,.487,0,1.49,.75,(c,w,h)=>{
    c.fillStyle='#66a88b';c.fillRect(0,0,w,h);c.strokeStyle='#f3dfaf';c.lineWidth=6;c.strokeRect(9,9,w-18,h-18);
    c.strokeRect(10,h*.25,w*.14,h*.50);c.strokeRect(w*.86-10,h*.25,w*.14,h*.50);
    c.beginPath();c.moveTo(w*.5,8);c.lineTo(w*.5,h-8);c.stroke();c.beginPath();c.arc(w*.5,h*.5,h*.16,0,TAU);c.stroke();
  },512,256).m;pitch.rotation.x=-Math.PI/2;
  // Two sweeping canopy wings leave the pitch visible through the roof opening.
  const roofMaterial=clay(0xf6eace);roofMaterial.side=THREE.DoubleSide;
  for(let side=0;side<2;side++){
    const vertices=[],faces=[];
    for(let i=0;i<=36;i++){
      const p=i/36,a=side*Math.PI+.08+(Math.PI-.16)*p;
      const crest=.15*Math.sin(p*Math.PI)**1.2;
      vertices.push(1.25*Math.cos(a),.64+crest,.80*Math.sin(a),
        .91*Math.cos(a),.53+crest,.50*Math.sin(a));
      if(i>0){const k=i*2;faces.push(k-2,k-1,k,k,k-1,k+1);}
      if(i%4===0)tube(shell,cream,vertices.slice(-6,-3),vertices.slice(-3),.016);
    }
    const roof=new THREE.BufferGeometry();roof.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
    roof.setIndex(faces);roof.computeVertexNormals();
    roof.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(vertices.length/3*2),2));
    piece(shell,roof,roofMaterial,0,0,0);
  }
  const seam=ring(shell,brass,0,.52,0,1,.065);
  seam.rotation.x=Math.PI/2;seam.scale.set(1.18,.72,1);
  const lamps=[];
  for(let i=0;i<24;i++){
    const a=TAU*i/24;
    const x=1.17*Math.cos(a),z=.72*Math.sin(a);
    const rib=tube(shell,cream,[.89*x,.11,.89*z],[x,.57+.10*Math.cos(a*2),z],.040);
    rib.castShadow=true;
    if(i%2===0) lamps.push(sphere(g,clay(0x799d95),x*.99,.44,z*.99,.086,.066,.089));
  }
  // Small gateway souvenir on the front of the architecture plinth.
  box(shell,brass,0,.15,.79,.65,.29,.046);
  badge(shell,0,.15,.817,'苏州奥体','#9e713e','#fff1c5',.59,.22);
  const gateway=group(shell,-.79,.07,.67);
  const pin=cylinder(gateway,jade,0,.018,0,.19,.045);pin.scale.z=.78;
  for(const s of [-1,1]){
    box(gateway,brass,s*.086,.16,0,.092,.28,.085);
    const arch=box(gateway,brass,s*.057,.295,0,.10,.10,.086);arch.rotation.z=s*.52;
  }
  batchFittings(shell);return lamps;
}
function signingTable(g) {
  box(g,ink,0,.08,0,1.78,.14,.84);box(g,jade,0,.38,0,1.42,.59,.65);
  box(g,brass,0,.71,0,1.86,.11,.90);badge(g,0,.40,.33,'签  约  台','#217260','#fff0c2',1.17,.30);
  const document=group(g,-.45,.781,.04);
  box(document,white,.47,0,0,.94,.024,.60,.01);
  const inkStroke=group(document,.15,.019,.07);
  const pts=[[0,0],[.12,-.09],[.17,.03],[.23,-.10],[.27,-.01],[.33,-.06],[.40,-.04],[.48,-.09]];
  for(let i=1;i<pts.length;i++) tube(inkStroke,ink,[pts[i-1][0],0,pts[i-1][1]],[pts[i][0],0,pts[i][1]],.014);
  const pen=group(g);
  tube(pen,ink,[0,0,0],[.20,.26,-.05],.035);
  tube(pen,brass,[0,0,0],[.04,.05,-.01],.025);
  return {document,inkStroke,pen};
}
function eventLogo(g) {
  cylinder(g,brass,0,.05,0,.41,.10);
  box(g,jade,0,.61,0,.16,1.14,.12);
  const disc=cylinder(g,cream,0,1.04,0,.54,.15);disc.rotation.x=Math.PI/2;
  const rim=ring(g,brass,0,1.04,.076,.48,.030);
  rim.rotation.z=.2;
  badge(g,0,1.04,.10,'2034 杯','#177661','#fff4cf',.82,.32);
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
function romeCup(g) {
  cylinder(g,ink,0,.10,0,.35,.20);
  cylinder(g,brass,0,.24,0,.27,.10);
  const body=clay(0xdfb469,.35);
  piece(g,new THREE.LatheGeometry([[.14,.29],[.09,.44],[.19,.61],[.30,.82],[.27,1.0],[.18,1.06]].map(([x,y])=>new THREE.Vector2(x,y)),40),body,0,0,0);
  sphere(g,cream,0,1.13,0,.21,.21,.21);
  const meridian=ring(g,brass,0,1.13,0,.226,.022);meridian.rotation.y=.42;
  badge(g,0,.12,.35,'ROMA','#183c3e','#ffe3a4',.43,.12);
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
function stands(g) {
  const fixed=group(g), fans=[];
  for(let row=0;row<4;row++){
    const y=.14+row*.23,z=.44-row*.30,n=12;
    box(fixed,row%2?jade:ink,0,y-.025,z,3.28,.21,.42);
    box(fixed,cream,0,y+.067,z+.18,3.22,.042,.045);
    for(let col=0;col<n;col++) fans.push({x:(col-5.5)*.25+.035*(row%2),y:y+.21,z,phase:col*.52+row*.37});
  }
  for(const x of [-1.52,1.52]){
    tube(fixed,cream,[x,.14,.66],[x,.53,.66],.019);
    tube(fixed,cream,[x,.53,.66],[x,1.19,-.59],.019);
  }
  badge(fixed,0,.13,.665,'苏 州 加 油','#226c60','#fff1c8',1.77,.15);
  batchFittings(fixed);
  const geometry=new THREE.SphereGeometry(1,10,7),dummy=new THREE.Object3D();
  const colors=[0xf5b34e,0xe87662,0x579b94,0xf5e5ba,0x648aa9],skin=[0xf0c297,0xffdab0,0xd69c78];
  const layers=[
    {s:[.095,.13,.080],dy:0,colors}, {s:[.087,.088,.080],dy:.151,colors:skin},
    {s:[.089,.052,.082],dy:.206,colors:[0x453b37,0x664738,0x303836]},
  ];
  for(const side of [-1,1]){
    layers.push({s:[.030,.075,.032],dx:side*.099,dy:.032,dz:.018,arm:side,colors});
    layers.push({s:[.014,.018,.009],dx:side*.037,dy:.152,dz:.071,colors:[0x40362f]});
  }
  layers.forEach(l=>{
    l.mesh=new THREE.InstancedMesh(geometry,clay(0xffffff),fans.length);
    l.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);l.mesh.frustumCulled=false;g.add(l.mesh);
    l.base=fans.map((f,i)=>new THREE.Color(l.colors[(i*7+Math.floor(i/12))%l.colors.length]));
    l.base.forEach((color,i)=>l.mesh.setColorAt(i,color));
  });
  const light=new THREE.Color(),glow=new THREE.Color(0xffd293);
  return (time,strength,flash)=>{
    for(const l of layers) {
      fans.forEach(({x,y,z,phase},i)=>{
        const wave=Math.max(0,Math.sin(time*7-phase));
        const raise=l.arm?wave*strength:0;
        dummy.position.set(x+(l.dx||0),y+l.dy+wave*(.015+.27*strength)+.085*raise,z+(l.dz||0));
        dummy.rotation.z=.14*strength*Math.sin(time*7-phase)+(l.arm||0)*(.32+raise*1.66);
        dummy.scale.set(...l.s);dummy.updateMatrix();
        l.mesh.setMatrixAt(i,dummy.matrix);
      });
      l.mesh.instanceMatrix.needsUpdate=true;
      if(l===layers[0]){
        l.base.forEach((base,i)=>l.mesh.setColorAt(i,light.copy(base).lerp(glow,clampLight(flash,time,fans[i].phase))));
        l.mesh.instanceColor.needsUpdate=true;
      }
    }
  };
}
function clampLight(amount,time,phase){
  return Math.min(.90,amount*Math.max(0,Math.cos(time*5-phase))**3);
}
export function makeProps(parent) {
  const props={};
  for(const name of ['board','penaltyBoard','goal','ball','spot','cup','medal','stadium','desk','logo','crowd','rome','scarf']) props[name]=group(parent);
  const board=scoreboard(props.board), penaltyBoard=scoreboard(props.penaltyBoard,true);
  penaltyBoard.set('3 : 5','点球决胜');
  const net=netGoal(props.goal);
  const ball=piece(props.ball,new THREE.SphereGeometry(.22,26,18),new THREE.MeshStandardMaterial({map:makeDribbleBallTexture(),roughness:.72}),0,0,0);
  const spot=ring(props.spot,cream,0,.012,0,.34,.041);spot.rotation.x=-Math.PI/2;
  cylinder(props.spot,white,0,.011,0,.095,.018);
  const cupGold=cupSculpture(props.cup,'2034 CUP');
  ribbonMedal(props.medal);
  const stadiumLights=stadiumModel(props.stadium),table=signingTable(props.desk);
  eventLogo(props.logo);
  const west=stands(props.crowd),eastWing=group(props.crowd,2.98,0,.19);
  eastWing.scale.setScalar(.85);eastWing.rotation.y=-.09;
  const east=stands(eastWing);
  const crowd=(time,strength,flash=0)=>{
    west(time,strength,flash);
    if(eastWing.visible)east(time-.38,strength,flash);
  };
  const romeGold=romeCup(props.rome);scarf(props.scarf);
  const stars=group(parent),geometry=starShape();
  for(let i=0;i<18;i++) piece(stars,geometry,i%3===0?coral:brass,0,0,0);
  const medal=group(parent);
  const disk=cylinder(medal,brass,0,0,0,.155,.045);disk.rotation.x=Math.PI/2;
  for(const side of [-1,1]) box(medal,coral,side*.078,.14,0,.060,.28,.032).rotation.z=-side*.42;
  const tactics=group(parent);
  box(tactics,brass,0,.33,0,.08,.66,.08);
  box(tactics,cream,0,.85,0,1.11,.69,.075);
  face(tactics,0,.85,.042,1.05,.61,(c,w,h)=>{
    c.fillStyle='#367e72'; c.fillRect(0,0,w,h); c.strokeStyle='#e6deb0'; c.lineWidth=4;
    c.strokeRect(18,14,w-36,h-28); c.strokeRect(w*.76,h*.20,w*.20,h*.60);
    const path=[[.12,.72],[.39,.32],[.56,.60],[.86,.37]];
    c.beginPath();path.forEach(([x,y],i)=>i?c.lineTo(w*x,h*y):c.moveTo(w*x,h*y));c.stroke();
    for(const [x,y] of path){c.beginPath();c.fillStyle='#ffbb69';c.arc(w*x,h*y,11,0,TAU);c.fill();}
  });
  const wish=group(parent);
  {
    for(const x of [-2.75,-.28])tube(props.crowd,brass,[x+.92,0,1.04],[x+.92,.9,1.04],.027);
    box(wish,cream,1.22,0,0,2.42,.36,.025);
    badge(wish,1.22,0,.017,'带着梦想上场','#80566c','#ffedc6',2.36,.32);
    wish.position.set(-2.75,1.13,-.48);
  }
  const shade=new THREE.MeshBasicMaterial({map:blobShadowTexture(),transparent:true,opacity:.57,depthWrite:false,toneMapped:false});
  const shadows=Array.from({length:4},()=>{const m=piece(parent,new THREE.PlaneGeometry(.85,.64),shade,0,.405,0);m.rotation.x=-Math.PI/2;return m;});
  return {props,board,penaltyBoard,net,ball,cupGold,romeGold,stadiumLights,table,crowd,eastWing,stars,medal,tactics,wish,shadows};
}