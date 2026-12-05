import * as THREE from 'three';
import { group } from './cup2034Art.js';
import { box, piece } from './exhibitProps.js';
import { canvasTexture } from '../textures.js';
import { programme } from './cup2034Program.js';

const titles=['红队夺冠','点球决胜','逆转夺冠','落户苏州','万人决赛','混编队夺冠','三万目光'];
const tones=['#a14d38','#406777','#a34c43','#417b68','#a66443','#3b7462','#705d84'];
const PW=2.05,PH=1.50;
export const bookSpot = { x: 5.55, z: 3.95 };
const clay=color=>new THREE.MeshStandardMaterial({color,roughness:.77});
function paper(index,side,reverse=false){
  const canvas=document.createElement('canvas');canvas.width=640;canvas.height=468;
  const c=canvas.getContext('2d'),W=canvas.width,H=canvas.height;
  if(reverse){c.translate(W,0);c.scale(-1,1);}
  const ch=programme[index],next=(index+1)%programme.length;
  const base=c.createLinearGradient(0,0,W,0);base.addColorStop(0,side<0?'#fbefd2':'#dac7a7');
  base.addColorStop(.12,'#fff4d9');base.addColorStop(.86,'#fff3d6');base.addColorStop(1,side<0?'#e5d1af':'#f1e1c5');
  c.fillStyle=base;c.fillRect(0,0,W,H);
  function line(text,x,y,size,color,font='sans-serif'){
    c.textAlign='center';c.textBaseline='middle';c.font='bold '+size+'px '+font;c.fillStyle=color;c.fillText(text,x,y,W*.88);
  }
  if(side<0){
    line('2034 杯赛历',W/2,64,52,'#3d5344');
    c.fillStyle=tones[index];c.fillRect(48,104,W-96,5);
    line(String(ch.year),W/2,193,150,tones[index],'Georgia');
    line(titles[index],W/2,292,70,'#36483d');
    if(index>0)line('‹  '+programme[index-1].year+' '+titles[index-1],W/2,401,43,'#6f5c47');
    else line('第一届  ·  苏州',W/2,397,45,'#785e46');
  }else{
    line('翻页换届',W/2,64,55,'#72583e');
    c.fillStyle=tones[next];c.fillRect(54,99,W-108,6);
    line(String(programme[next].year),W/2,185,115,tones[next],'Georgia');
    line(titles[next],W/2,282,74,'#3e5145');
    line(next===0?'翻回首届   ›':'点页角或拖动   ›',W*.48,394,43,'#845439');
    c.beginPath();c.moveTo(W-97,H);c.quadraticCurveTo(W-58,H-19,W-1,H-94);c.lineTo(W-1,H-1);c.closePath();c.fillStyle='#dac19c';c.fill();
  }
  const material=new THREE.MeshBasicMaterial({map:canvasTexture(canvas),toneMapped:false});
  return material;
}
export function makeYearbook(parent){
  const stand=group(parent,bookSpot.x,0,bookSpot.z);
  const green=clay('#23594d'),wood=clay('#bf8b59'),cream=clay('#f1ddaf'),gold=clay('#d9a954');
  const portrait=window.matchMedia('(orientation: portrait)');
  const pad=piece(stand,new THREE.CylinderGeometry(1,1,.065,48),clay('#a3b49c'),0,.043,-.03);
  pad.scale.set(2.45,1,1.02);
  for(const x of [-1.28,1.28]){
    box(stand,wood,x,.34,-.27,.20,.58,.23);
    box(stand,green,x,.12,-.27,.53,.13,.52);
  }
  box(stand,wood,0,.38,-.35,3.25,.12,.42);
  const lectern=group(stand,0,.73,0);lectern.rotation.x=-.74;
  box(lectern,green,0,0,-.13,4.35,1.72,.17,.08);
  const materials=new Map();
  function face(index,side,reverse=false){
    const key=index+':'+side+':'+reverse;
    if(!materials.has(key))materials.set(key,paper(index,side,reverse));return materials.get(key);
  }
  for(const s of [-1,1]){
    box(lectern,cream,s*PW*.50,0,-.035,PW,PH,.14,.032);
    for(let k=0;k<3;k++)box(lectern,wood,s*PW*.50,-PH/2-.010,-.064+.034*k,PW-.055,.014,.009);
  }
  const mesh=(x,mat)=>piece(lectern,new THREE.PlaneGeometry(PW,PH),mat,x,0,.049);
  const left=mesh(-PW/2,face(0,-1)),right=mesh(PW/2,face(0,1));
  left.userData.cupAction='previousPage';right.userData.cupAction='nextPage';
  box(lectern,gold,0,0,.066,.060,PH*.99,.057,.022);
  const bookmark=box(lectern,clay('#ab5641'),-.15,-PH*.51,.055,.135,.38,.025);
  const geom=new THREE.PlaneGeometry(PW,PH,28,5);geom.translate(PW/2,0,0);
  const rest=geom.attributes.position.array.slice();
  const front=piece(lectern,geom,face(0,1).clone(),0,0,.078);
  const back=piece(lectern,geom,face(0,-1,true).clone(),0,0,.078);
  front.frustumCulled=back.frustumCulled=false;front.visible=back.visible=false;
  let from=0,to=0,dir=1;
  function show(i){left.material=face(i,-1);right.material=face(i,1);left.userData.pageAvailable=i>0;}
  function start(current,next,step){
    from=current;to=next;dir=step;front.visible=back.visible=true;
    front.material.map=face(from,dir,dir<0).map;back.material.map=face(to,-dir,dir>0).map;
    front.material.side=THREE.FrontSide;back.material.side=THREE.BackSide;
    if(dir===1)right.material=face(to,1);else left.material=face(to,-1);
  }
  function progress(p){
    const a=p*Math.PI,attr=geom.attributes.position;
    for(let i=0;i<attr.count;i++){
      const x=rest[i*3],y=rest[i*3+1],u=x/PW;
      const curl=Math.sin(a)*(.43*u+.12*y/PH);
      const angle=a+curl;
      attr.setXYZ(i,dir*x*Math.cos(angle),y+.04*Math.sin(a)*u,x*Math.sin(angle)*.78+.054*Math.sin(u*Math.PI));
    }
    attr.needsUpdate=true;geom.computeVertexNormals();
    // A reverse turn mirrors the geometry; swap the facing sides as it crosses the spine.
    front.material.side=dir===1?THREE.FrontSide:THREE.BackSide;
    back.material.side=dir===1?THREE.BackSide:THREE.FrontSide;
  }
  return {left,right,show,start,progress,finish(i){front.visible=back.visible=false;show(i);},
    idle(t){stand.scale.setScalar(portrait.matches?1.15:1);bookmark.rotation.z=.038*Math.sin(t*2.65);}};
}