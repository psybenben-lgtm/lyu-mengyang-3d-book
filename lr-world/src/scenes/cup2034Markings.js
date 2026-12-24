import * as THREE from 'three';
import { piece } from './exhibitProps.js';
import { canvasTexture } from '../textures.js';
import { PITCH } from './starCupProps.js';
import { foldPitch } from './cup2034Transition.js';

const width=11.94, length=8.35, mid=-.71;
const inks=[
  ['#92b37c','#a0bf8a','#cb8d70'], ['#8aaea0','#98baac','#7a93a8'],
  ['#8cb078','#9abb86','#ca866c'], ['#89ae74','#97ba81','#ca846b'],
  ['#84ab78','#92b886','#c7826c'], ['#7fa382','#8db08f','#ad7878'],
];
// A cutaway half-pitch. Every white line, flag, post and shot is in the same local frame.
function paint(i){
  const c=document.createElement('canvas');c.width=1152;c.height=800;
  const g=c.getContext('2d'),[grass,stripe,track]=inks[i];
  g.scale(c.width/width,c.height/length);
  g.translate(width/2,length/2-mid);
  const {line,side}=PITCH, end=2.61;
  g.fillStyle=track;g.fillRect(-6,-5,12,9);
  g.strokeStyle='#ffedcb9f';g.lineWidth=.018;
  for(let j=0;j<4;j++){
    let k=j*.123;
    g.beginPath();g.roundRect(-3.70-k,line-.22-k,7.4+2*k,end-line+.44+2*k,.38+k);g.stroke();
  }
  g.fillStyle=grass;g.beginPath();g.roundRect(-3.65,line-.18,7.3,end-line+.35,.21);g.fill();
  g.save();
  g.beginPath();g.rect(-side,line,2*side,end-line);g.clip();
  g.fillStyle=stripe;
  for(let j=-9;j<13;j+=2) {
    if(i===0||i===3)g.fillRect(j*.68,line,.68,end-line);
    else if(i===1||i===4)g.fillRect(-side,j*.52,2*side,.52);
    else {
      g.beginPath();g.moveTo(j*.78,line);g.lineTo(j*.78+.78,line);
      g.lineTo(j*.78-1.44,end);g.lineTo(j*.78-2.22,end);g.fill();
    }
  }
  let seed=457;
  for(let j=0;j<8100;j++){
    seed=(seed*16807)%2147483647;const u=seed/2147483647;
    seed=(seed*16807)%2147483647;
    g.fillStyle=j%2?'#18533719':'#fffde517';
    g.fillRect((u-.5)*7,line+4.5*seed/2147483647,.032,.012);
  }
  g.restore();
  g.strokeStyle=g.fillStyle='#fff8dd';g.lineWidth=.041;
  g.strokeRect(-side,line,side*2,end-line);
  const spot=i===1?.86:line+1.55;
  for(const [half,d] of [[2.47,spot+.57-line],[1.85,.78]])g.strokeRect(-half,line,2*half,d);
  function arc(x,z,r,a,b,fill=false){g.beginPath();g.arc(x,z,r,a,b);if(fill)g.fill();else g.stroke();}
  arc(0,end,i===1 ? .66 : .91,Math.PI,2*Math.PI);
  arc(0,spot,.052,0,Math.PI*2,true);
  arc(0,spot,.91,.676,Math.PI-.676);
  arc(-side,line,.27,0,Math.PI/2);arc(side,line,.27,Math.PI/2,Math.PI);
  const mat=new THREE.MeshStandardMaterial({map:canvasTexture(c),roughness:.94,metalness:0});
  return {mat,sweep:foldPitch(mat)};
}
export function makeTurf(parent){
  const contour=new THREE.Shape();
  // A curved stadium edge at the back, clear room for the calendar in front.
  contour.moveTo(-5.92,0);
  contour.bezierCurveTo(-5.92,6.26,5.92,6.26,5.92,0);
  contour.bezierCurveTo(5.92,-2.35,4.94,-3.23,3.6,-3.23);
  contour.lineTo(-3.6,-3.23);contour.bezierCurveTo(-4.94,-3.23,-5.92,-2.35,-5.92,0);
  const base=piece(parent,new THREE.ExtrudeGeometry(contour,{depth:.22,bevelSize:.07,bevelThickness:.07,bevelSegments:3,curveSegments:24}),
    new THREE.MeshStandardMaterial({color:0x435a78,roughness:.88,metalness:0}),0,.09,0);
  base.castShadow=true;base.receiveShadow=true;
  base.rotation.x=-Math.PI/2;
  const trim=piece(parent,new THREE.ExtrudeGeometry(contour,{depth:.062,bevelSize:.033,bevelThickness:.031,bevelSegments:2,curveSegments:24}),
    new THREE.MeshStandardMaterial({color:0xdfae62,roughness:.86,metalness:0}),0,.275,0);
  trim.castShadow=true;trim.receiveShadow=true;
  trim.rotation.x=-Math.PI/2;
  // Subdivide the cap into a regular grid. Transparent corners stay outside the rounded base.
  const geo=new THREE.PlaneGeometry(width,length,96,56);
  const mask=document.createElement('canvas');mask.width=1024;mask.height=768;
  const g=mask.getContext('2d');g.scale(mask.width/width,mask.height/length);
  g.translate(width/2,length/2-mid);g.scale(1,-1);
  g.fillStyle='white';g.beginPath();
  contour.getPoints(56).forEach(({x,y},k)=>k?g.lineTo(x,y):g.moveTo(x,y));g.fill();
  const alpha=canvasTexture(mask);
  const sheets=[];
  function sheet(i){
    if(!sheets[i]){
      const {mat,sweep}=paint(i);
      mat.alphaMap=alpha;mat.alphaTest=.5;
      sheets[i]={mat,sweep};
    }
    return sheets[i];
  }
  const surface=piece(parent,geo,sheet(0).mat,0,PITCH.floor,mid);
  const previous=piece(parent,geo,surface.material,0,PITCH.floor-.012,mid);
  surface.receiveShadow=true;previous.receiveShadow=true;
  surface.rotation.x=previous.rotation.x=-Math.PI/2;
  let current=sheet(0);previous.visible=false;
  return {
    select(i){previous.material=surface.material;current=sheet(i);surface.material=current.mat;},
    sweep(p,d){previous.visible=p<1;current.sweep(p,d);},
    surface, previous, base, trim,
    getSheet(i){return sheet(i);},
    getCurrentIndex(){return sheets.indexOf(current);},
  };
}