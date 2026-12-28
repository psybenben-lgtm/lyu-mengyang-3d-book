import * as THREE from 'three';
import { piece } from './exhibitProps.js';
import { canvasTexture } from '../textures.js';
import { PITCH } from './starCupProps.js';
import { foldPitch } from './cup2034Transition.js';

const width=11.94, length=8.35, mid=-.71;
// Both venues share the surface and fold. Harmonized matte clay turf and tracks
// receive directional shadows and warm contact AO from clayPostPass.
function paint(i){
  const c=document.createElement('canvas');c.width=1152;c.height=800;
  const g=c.getContext('2d');
  g.scale(c.width/width,c.height/length);
  g.translate(width/2,length/2-mid);
  const debut=i===0;
  const w=debut?4.32:3.21,h=debut?2.53:1.80,z0=debut?.24:.018;
  g.fillStyle=debut?'#c98c6b':'#455f7d';g.fillRect(-6,-5,12,9);
  g.translate(0,z0);
  g.strokeStyle=debut?'#f7e2b6a8':'#7fa0be8a';g.lineWidth=.022;
  for(let j=1;j<=4;j++){
    const r=.168*j;
    g.beginPath();g.roundRect(-w-r,-h-r,2*(w+r),2*(h+r),r+.19);g.stroke();
  }
  g.fillStyle=debut?'#8db278':'#5c8c7b';
  g.beginPath();g.roundRect(-w-.15,-h-.15,2*w+.30,2*h+.30,.15);g.fill();
  g.fillStyle=debut?'#9bbf85':'#6a9b8a';
  for(let j=-5;j<5;j+=2)g.fillRect(j*w/5,-h,w/5,h*2);
  let seed=113;
  for(let j=0;j<4000;j++){
    seed=seed*16807%2147483647;const u=seed/2147483647;
    seed=seed*16807%2147483647;
    g.fillStyle=j%3?'#1d4a3614':'#fffbe21c';g.fillRect((u*2-1)*w,(seed/1073741824-1)*h,.024,.016);
  }
  g.strokeStyle=debut?'#fbf3dcb8':'#ecf5e6';g.lineWidth=.033;
  g.strokeRect(-w,-h,2*w,2*h);
  g.beginPath();g.moveTo(0,-h);g.lineTo(0,h);g.stroke();
  g.beginPath();g.arc(0,debut?.3:0,debut?1.16:.53,0,Math.PI*2);g.stroke();
  for(const side of [-1,1]){
    g.strokeRect(side*w,-.89,-side*.86,1.78);g.strokeRect(side*w,-.56,-side*.366,1.12);
    g.beginPath();g.arc(side*(w-.64),0,.386,side===1?2.18:-.96,side===1?4.10:.96);g.stroke();
  }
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
    surface, previous, base, trim,
    select(i){previous.material=surface.material;current=sheet(i);surface.material=current.mat;},
    sweep(p,d){previous.visible=p<1;current.sweep(p,d);},
  };
}
