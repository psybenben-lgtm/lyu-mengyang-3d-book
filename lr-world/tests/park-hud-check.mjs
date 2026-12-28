import { PerspectiveCamera, Vector3, MathUtils } from 'three';
import { DEFAULT_MANIFEST } from '../src/config/bookManifest.js';
import { placeLabel } from '../src/parkUI/labelLayout.js';
import assert from 'node:assert/strict';
const pos=Object.fromEntries(DEFAULT_MANIFEST.stages.map(d=>[d.id,d]));
// The map pin for the expedition uses the railway, not the first exhibit position.
delete pos.recruit;
// Anchor offsets and the default panorama camera follow main.js.
const pins=[['entrance',4.1],['gacha',4.6,-2.4],['stadium_2034',5,0,-1.8],['recruit',4.4,0,-18],['brand_reserved',4.3,0,-.5],['dream_space',5.05],['sea_bay',4.6,22.6,-.6],['trophy_gallery',3.1]];
function projected(w,h,zoomFactor=1){
 const ar=w/h,short=ar>1.45&&h<=500;
 const cam=new PerspectiveCamera(28,ar,.12,360);
 const zoom=Math.max(.19,.256*Math.min(1,ar/1.45))*(short?.94:1)*zoomFactor;
 const vh=(ar<1?Math.max(9.6,7.6/ar):9)/zoom;
 cam.rotation.set(MathUtils.degToRad(-37),MathUtils.degToRad(-7),0,'YXZ');
 cam.position.set(0,0,vh/2/Math.tan(MathUtils.degToRad(14))).applyQuaternion(cam.quaternion).add(new Vector3(2.8,.45,short?3.55:.4));
 cam.updateMatrixWorld();
 return pins.map(([id,y,x=0,z=0])=>{
   const p=new Vector3((pos[id]?.x||0)+x,y,(pos[id]?.z||0)+z).project(cam);
   return {id,x:Math.round(w*(p.x+1)/2),y:Math.round(h*(1-p.y)/2),visible:Math.max(Math.abs(p.x),Math.abs(p.y))<1.08};
 });
}
// Conservative estimates for the button edges. Real sizes are read in the renderer.
function hud(w,h){
 const m=h<=520||w<=820, t=m?39:Math.max(46,Math.min(56,.059*h)),g=m?8:Math.max(10,Math.min(16,.0086*w));
 const size=m?72:Math.max(98,Math.min(122,.126*h)),e=m?13:20;
 return [{left:0,top:0,right:e+(m?92:133),bottom:e+t+8},
   {left:w-e-4*(t+g)-(w<=580?50:m?72:108)-9,top:0,right:w,bottom:e+t+8},
   {left:0,right:size+e+10,top:h-size-e-10,bottom:h},
   {left:w-size-e-10,right:w,top:h-size-e-10,bottom:h}];
}
const screens=[[1920,1080],[1366,748],[1280,720],[1024,768],[844,390],[740,360],[667,375],[568,320],[390,844],[320,568]];
for(const [w,h] of screens){
 const used=hud(w,h), m=h<=520||w<=820,lh=m?34:Math.max(42,Math.min(52,.052*h));
 const stats=[];
 for(const {id,x,y,visible} of projected(w,h)) {
   assert(visible, w+'x'+h+' off screen: '+id);
   const spot=placeLabel(x,y,m?(id==='stadium_2034'?92:86):lh+85,lh,{w,h},used);
   assert(spot, w+'x'+h+' missing: '+id);
   const {box}=spot;
   assert(!used.some(r=>box.left<r.right&&box.right>r.left&&box.top<r.bottom&&box.bottom>r.top));
   used.push(box);
   assert(box.left>0 && box.right<w && box.top>0 && box.bottom<h);
   if(spot.compact)stats.push(id);
 }
 assert.deepEqual(stats, [], w+'x'+h+' must retain district names');
}
for(const [w,h] of screens){
 const used=hud(w,h);
 // Rank the current stop first, then place the remaining labels in a tight cluster.
 const height=(w<=820||h<=520)?34:44;
 const width=height+52;
 for(let i=0;i<8;i++){
   const spot=placeLabel(w/2,h/2,width,height,{w,h},used,i===0);
   assert(spot);
   if(!i) assert(!spot.compact);
   const {box}=spot;
   assert(!used.some(r=>box.left<r.right&&box.right>r.left&&box.top<r.bottom&&box.bottom>r.top));
   used.push(box);
 }
}
console.log('PASS: default camera and dense map pins at '+screens.length+' sizes (layout simulation)');
