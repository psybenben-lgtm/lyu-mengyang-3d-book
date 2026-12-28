import {PerspectiveCamera,Vector3,MathUtils} from 'three';
import {DEFAULT_MANIFEST as manifest} from '../src/config/bookManifest.js';
import {createTourLens,tourBounds} from '../src/parkUI/tourLens.js';
import assert from 'node:assert/strict';

const stages=Object.fromEntries(manifest.stages.map(s=>[s.id,s]));
const stops=['entrance','gacha','stadium_2034','recruit','trophy_gallery','brand_reserved','sea_bay','dream_space'];
const screens=[[1920,1080],[1366,749],[1024,768],[844,390],[667,375],[568,320],[390,844],[320,568]];
const ticks=(lens,camera,w,h,n=110)=>{
  for(let i=0;i<n;i++) lens.update(camera,1/60,w,h);
};
function configureCamera(camera,w,h) {
  const ar=w/h,short=ar>1.45&&h<=500;
  const zoom=Math.max(.19,.256*Math.min(1,ar/1.45))*(short?.94:1);
  const vh=(ar<1?Math.max(9.6,7.6/ar):9)/zoom;
  camera.aspect=ar;
  camera.updateProjectionMatrix();
  const target=new Vector3(2.8,.45,short?3.55:.4);
  camera.position.set(0,0,vh/2/Math.tan(MathUtils.degToRad(14))).applyQuaternion(camera.quaternion).add(target);
  camera.updateMatrixWorld();
  return target;
}
function card(w,h) {
  const small=h<=520||w<=740;
  const top=small?59:85;
  return {left:w-(small?260:330),top,bottom:top+(small?172:230)};
}
function contains(camera, bounds, w,h, rect){
  const {x,z,width,depth,height}=bounds;
  for(const dx of [-width/2,width/2]) for (const dz of [-depth/2,depth/2]) for (const y of [0,height]){
    const p=new Vector3(x+dx,y,z+dz).project(camera);
    const sx=(1+p.x)*w/2, sy=(1-p.y)*h/2;
    assert(sx>0 && sx<w && sy>0 && sy<h, JSON.stringify({sx,sy,w,h}));
    assert(sx<rect.left||sy>rect.bottom, 'card occlusion');
  }
}
for(const [w,h] of screens) {
  const camera=new PerspectiveCamera(28,w/h,.12,360);
  camera.rotation.set(MathUtils.degToRad(-37),MathUtils.degToRad(-7),0,'YXZ');
  const target=configureCamera(camera,w,h);
  const base=camera.projectionMatrix.clone();
  const position=camera.position.clone(),rotation=camera.quaternion.clone();
  const lens=createTourLens();
  let rect=card(w,h);
  const panel={getBoundingClientRect:()=>rect};
  lens.start(camera,target,1);
  const zooms=[];
  for(const id of stops){
    const bounds=tourBounds(id,stages,manifest.seaBay);
    lens.focus(bounds,panel);
    const before=camera.projectionMatrix.clone();
    ticks(lens,camera,w,h,1);
    assert(camera.projectionMatrix.elements.every((v,i)=>Math.abs(v-before.elements[i])<.005));
    for(let i=0;i<110;i++){
      ticks(lens,camera,w,h,1);
      assert(rotation.equals(camera.quaternion) && position.equals(camera.position));
    }
    contains(camera,bounds,w,h,rect);
    zooms.push(+(w/camera.view.width).toFixed(2));
  }
  assert(zooms.every(z=>z>=1.5), 'each stop needs a close-up');
  const last=tourBounds('dream_space',stages,manifest.seaBay);
  lens.focus(tourBounds('gacha',stages,manifest.seaBay),panel);
  ticks(lens,camera,w,h,8);
  lens.focus(last,panel);
  ticks(lens,camera,w,h);
  contains(camera,last,w,h,rect);
  lens.end();
  ticks(lens,camera,w,h);
  assert(!lens.active && !camera.view.enabled && camera.projectionMatrix.equals(base));
  lens.start(camera,target,1);
  lens.focus(last,panel);
  ticks(lens,camera,w,h,20);
  rect=card(h,w);
  configureCamera(camera,h,w);
  ticks(lens,camera,h,w);
  contains(camera,last,h,w,rect);
  lens.end();
  ticks(lens,camera,h,w);
  assert(!camera.view.enabled);
}
console.log('PASS: Three.js framing, steady angle, rapid switching, resize, return to panorama');
