import * as THREE from 'three';
import { group } from './cup2034Art.js';
import { box, piece } from './exhibitProps.js';
import { canvasTexture, blobShadowTexture, FONT } from '../textures.js';
import { programme } from './cup2034Program.js';
import { batchFittings } from './italyAwards.js';
import { enableClayShadows } from './chibiFigures.js';

// World-space album on a grassy strip between the pitch and the visitor.
export const bookSpot={x:-1.68,z:5.35};
const W=2.52,H=1.69;
const clay=color=>new THREE.MeshStandardMaterial({color,roughness:.88,metalness:0});
const leather=clay(0xb06652),edge=clay(0x814e3d),tea=clay(0xdfb272),ivory=clay(0xf6eedb);
const gold=clay(0xe5b868),sage=clay(0x6b9d8b);
const ink='#394f68',red='#c2594a';
function text(c,str,x,y,size,color,maxWidth,weight=3){
  c.font='normal '+size+'px '+FONT;
  c.fillStyle=c.strokeStyle=color;c.lineJoin='round';c.lineWidth=weight;
  if(weight)c.strokeText(str,x,y,maxWidth);
  c.fillText(str,x,y,maxWidth);
}
function star(c,x,y,s,color){
  c.fillStyle=color;c.beginPath();
  for(let i=0;i<10;i++){
    const a=i*Math.PI/5-.5*Math.PI,r=i%2?s*.45:s;
    c.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r);
  }
  c.closePath();c.fill();
}
function printPage(canvas,ch,side){
  const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
  c.save();c.clearRect(0,0,w,h);
  c.textAlign='center';c.textBaseline='middle';
  c.beginPath();c.roundRect(0,0,w,h,side<0?[53,4,4,49]:[4,53,49,4]);c.clip();
  c.fillStyle='#fff6e1';c.fillRect(0,0,w,h);
  const grad=c.createLinearGradient(side<0?w:0,0,side<0?0:w,0);
  grad.addColorStop(0,'#703f2252');grad.addColorStop(.14,'#f2d7a617');
  grad.addColorStop(.63,'#fffdf462');grad.addColorStop(1,'#f4d6a72b');
  c.fillStyle=grad;c.fillRect(0,0,w,h);
  c.fillStyle='#bc8b5825';
  for(let x=17;x<w;x+=23)for(let y=13;y<h;y+=23)c.fillRect(x,y,3.2,3.2);
  c.save();c.setLineDash([12,10]);c.lineWidth=3.5;c.strokeStyle='#d6ad79';
  c.beginPath();c.roundRect(side<0?21:-56,20,w+35,h-40,33);c.stroke();c.restore();
  if(side<0){
    // Painted sports numerals on cream paper, with a pencil underline.
    text(c,'2034 杯',365,119,89,ink,457,4);
    for(const d of [-1,1])star(c,365+d*234,110,22,'#e7aa48');
    c.save();c.translate(367,298);c.rotate(-.047);
    c.strokeStyle='#f9d37b';c.lineWidth=26;c.lineCap='round';
    c.beginPath();c.moveTo(-234,83);c.quadraticCurveTo(-120,65,246,78);c.stroke();
    const year=String(ch.year);
    for(let j=0;j<4;j++){
      c.save();c.translate((j-1.5)*136,j%2?4:-4);c.rotate(j%2?.04:-.025);
      c.font='900 211px "Arial Black", Arial, sans-serif';
      c.strokeStyle='#ffe6b4';c.lineWidth=18;c.strokeText(year[j],0,9,133);
      c.strokeStyle=c.fillStyle=red;c.lineWidth=6;c.strokeText(year[j],0,0,133);c.fillText(year[j],0,0,133);
      c.restore();
    }
    c.restore();
    for(let j=0;j<programme.length;j++){
      c.fillStyle=programme[j]===ch?red:'#e6cca1';c.beginPath();c.arc(384+(j-(programme.length-1)/2)*48,443,programme[j]===ch?13:8,0,Math.PI*2);c.fill();
    }
  }else{
    const [subject,result]=ch.title;
    c.save();c.translate(388,125);c.rotate(-.025);
    c.fillStyle=ch.tint;c.beginPath();c.roundRect(-157,-59,314,110,42);c.fill();
    text(c,ch.edition,0,2,76,'#fff5d9',263,3);c.restore();
    text(c,subject,391,266,109,ink,645,5);
    c.lineWidth=24;c.strokeStyle='#ffda83';c.lineCap='round';c.beginPath();
    c.moveTo(236,429);c.lineTo(547,420);c.stroke();
    text(c,result,389,395,138,red,442,6);
    star(c,183,365,24,'#e6af5d');star(c,600,392,18,'#e6af5d');
  }
  c.restore();
}
function page(ch,side){
  const canvas=document.createElement('canvas');canvas.width=768;canvas.height=516;
  printPage(canvas,ch,side);
  const map=canvasTexture(canvas);
  // U runs outwards from the spine. Reverse the left page once, including
  // when it is the reverse of a travelling right-hand leaf.
  if(side<0){map.offset.x=1;map.repeat.x=-1;}
  map.anisotropy=4;
  document.fonts.ready.then(()=>{printPage(canvas,ch,side);map.needsUpdate=true;});
  return new THREE.MeshBasicMaterial({map,toneMapped:false,alphaTest:.5});
}
function mouldLeaf(geo,side,angle,extra=0){
  const {position,uv}=geo.attributes;
  const halfway=Math.sin(angle);
  for(let k=0;k<position.count;k++){
    const u=uv.getX(k),v=uv.getY(k);
    const theta=angle+halfway*(.24*u+.13*(v-.5));
    const x=u*Math.cos(theta);
    // Match the curvature of the resting spread at both ends of the turn.
    const dome=.095*Math.sin(Math.PI*Math.abs(x))+.018*Math.abs(x);
    const arc=.90*u*Math.sin(theta);
    position.setXYZ(k,side*W*x,(v-.5)*H+.08*u*halfway,dome+arc+extra);
  }
  position.needsUpdate=true;
}
export function makeYearbook(parent){
  const stand=group(parent,bookSpot.x,0,bookSpot.z);
  const portrait=matchMedia('(orientation:portrait)');
  const frame=group(stand,0,.74,0);
  frame.rotation.set(-.79,.035,-.012);
  const shell=group(frame);
  const shade=piece(stand,new THREE.PlaneGeometry(6.42,2.97),
    new THREE.MeshBasicMaterial({map:blobShadowTexture(),transparent:true,opacity:.22,depthWrite:false}),0,.035,.02);
  shade.rotation.x=-Math.PI/2;
  for(const side of [-1,1]){
    const x=side*W*.51;
    box(shell,edge,x,0,-.25,W+.14,H+.22,.16,.077);
    box(shell,leather,x,.032,-.188,W+.14,H+.20,.13,.063);
    box(shell,tea,x,.01,-.117,W+.02,H+.01,.084,.042);
    box(shell,ivory,x,.02,-.062,W+.015,H,.093,.046);
    box(shell,edge,side*1.74,.14,-.85,.16,.14,1.05,.06).rotation.x=.78;
  }
  box(shell,leather,0,0,-.20,.33,H+.21,.29,.115);
  for(const y of [-.64,-.36,.36,.64]){
    for(const side of [-1,1]){
      piece(shell,new THREE.SphereGeometry(.047,12,8),edge,.103*side,y,.018);
    }
    piece(shell,new THREE.TorusGeometry(.115,.032,10,20,Math.PI),gold,0,y,.02).rotation.x=Math.PI/2;
  }
  const ribbon=group(shell,1.68,-.89,-.13);
  box(ribbon,sage,0,0,0,.244,.49,.055,.023);
  for(const side of [-1,1]){
    box(ribbon,sage,.055*side,-.224,0,.137,.097,.047,.016).rotation.z=-side*.61;
  }
  batchFittings(shell);
  const arrowTabs=[-1,1].map(side=>{
    const tab=group(frame,0,0,-.15);
    // Rounded leather thumb tabs with an inset ivory arrow and topstitch.
    const shape=new THREE.Shape();
    shape.moveTo(-.57,-.47);shape.lineTo(.02,-.47);
    shape.bezierCurveTo(.61,-.47,.61,.47,.02,.47);
    shape.lineTo(-.57,.47);shape.closePath();
    const form=(material,amount,z,depth)=>{
      const plate=piece(tab,new THREE.ExtrudeGeometry(shape,{depth,bevelSize:.032,
        bevelThickness:.031,bevelSegments:2,curveSegments:24}),material,0,0,z);
      plate.scale.set(side*amount,amount,1);
    };
    form(edge,1,-.12,.123);form(tea,.95,.015,.043);form(leather,.88,.066,.033);
    const curve=new THREE.CatmullRomCurve3([
      new THREE.Vector3(-.068*side,.187,.115),new THREE.Vector3(.113*side,0,.115),
      new THREE.Vector3(-.068*side,-.187,.115)
    ]);
    piece(tab,new THREE.TubeGeometry(curve,15,.061,8),ivory,0,0,0);
    for(const d of [-1,1])piece(tab,new THREE.SphereGeometry(.061,10,8),ivory,-.068*side,.187*d,.115);
    batchFittings(tab);return tab;
  });
  const papers=programme.map(ch=>[page(ch,-1),page(ch,1)]);
  const leftPaper=new THREE.PlaneGeometry(W,H,22,3);
  mouldLeaf(leftPaper,-1,0);
  papers.forEach(pair=>{pair[0].side=THREE.BackSide;});
  const rightPaper=new THREE.PlaneGeometry(W,H,22,3);
  mouldLeaf(rightPaper,1,0);
  const l=piece(frame,leftPaper,papers[0][0],0,0,0);
  const r=piece(frame,rightPaper,papers[0][1],0,0,0);
  const leaf=piece(frame,new THREE.PlaneGeometry(W,H,32,8),papers[0][1],0,0,0);
  const verso=piece(frame,leaf.geometry,papers[1][0],0,0,0);
  leaf.frustumCulled=verso.frustumCulled=false;
  leaf.visible=verso.visible=false;
  function hit(x,w,key){
    const m=piece(frame,new THREE.BoxGeometry(w,H,.25),new THREE.MeshBasicMaterial({visible:false}),x,0,.04);
    m.userData.cupAction=key;return m;
  }
  const left=hit(-2.99,1.25,'previousPage'),right=hit(2.99,1.25,'nextPage');
  const center=hit(0,4.69,'turnPage');
  let dir=1,progression=0;
  function show(i){
    const safe=Math.max(0,Math.min(papers.length-1,i|0));
    l.material=papers[safe][0];r.material=papers[safe][1];
    leaf.visible=verso.visible=false;progression=0;frame.rotation.z=-.012;
  }
  function progress(p){
    progression=p;mouldLeaf(leaf.geometry,dir,Math.PI*p,.013);
    if(p>=1){
      (dir>0?l:r).material=verso.material;
      leaf.visible=verso.visible=false;
    }
    frame.rotation.z=-.012+.025*dir*Math.sin(Math.PI*2*p);
  }
  function layout(){
    const small=portrait.matches;
    stand.scale.setScalar(small?1.04:.80);
    stand.position.x=small?-1.94:bookSpot.x;
    stand.position.z=small?9.79:bookSpot.z;
  }
  layout();
  enableClayShadows(stand,{cast:true,receive:true});
  return {left,right,center,show,finish:show,stand,layout,portrait,
    start(i,j,s){
      dir=s;const turnRight=dir===1;
      leaf.material=papers[i][turnRight?1:0];verso.material=papers[j][turnRight?0:1];
      if(turnRight)r.material=papers[j][1];else l.material=papers[j][0];
      leaf.visible=verso.visible=true;progress(0);
    },
    progress,
    idle(t){
      arrowTabs.forEach((g,i)=>{
        const s=i?1:-1;
        g.position.x=s*(2.92+.041*Math.sin(t*3.24)-.11*Math.sin(progression*Math.PI));
        g.rotation.z=s*.021*Math.sin(t*3);
      });
    },
  };
}
