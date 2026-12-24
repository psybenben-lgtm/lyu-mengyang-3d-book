import * as THREE from 'three';
import { rng } from '../textures.js';
import { lightTexture } from './italyCelebration.js';
import { starShape } from './starCupProps.js';
import { KICK, HEADER, GOAL, HIT } from './starCupPlay.js';

const {clamp}=THREE.MathUtils;
const colors=[0xffc84c,0xf95a45,0xfff2c8,0x2e9ba4,0xf98842];
const calm=matchMedia('(prefers-reduced-motion: reduce)');
function batch(parent,geometry,n){
  const m=new THREE.InstancedMesh(geometry,new THREE.MeshBasicMaterial({side:THREE.DoubleSide}),n);
  m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  m.frustumCulled=false;
  m.count=0;
  parent.add(m);
  return m;
}

export function matchEffects(parent,play) {
  const r=rng(82618),dummy=new THREE.Object3D();
  const star=lightTexture(true);
  const trail=batch(parent,new THREE.SphereGeometry(1,9,6),14);
  const stars=batch(parent,starShape(),24);
  const bits=batch(parent,new THREE.PlaneGeometry(.066,.165),138);
  const bursts=Array.from({length:bits.instanceMatrix.count},(_,i)=>({
    side:i%2?1:-1,delay:(i%3)*.24+r()*.28,spin:r()*6.28,
    vx:r()*2.2-.46,vz:r()*2.39-.22,vy:3.87+r()*2.62,size:.52+r()*.80,
  }));
  const tint=new THREE.Color();
  for(let i=0;i<bursts.length;i++) bits.setColorAt(i,tint.setHex(colors[i%colors.length]));
  for(let i=0;i<24;i++)stars.setColorAt(i,tint.setHex(i%2?0xffe283:0xffbb33));
  for(let i=0;i<14;i++)trail.setColorAt(i,tint.setHex(i%2?0xffce58:0xfff8cf));
  const flash=[play.contact,HIT].map(point=>{
    const part=new THREE.Sprite(new THREE.SpriteMaterial({map:star,transparent:true,depthWrite:false,toneMapped:false}));
    part.position.copy(point);
    parent.add(part);
    return part;
  });
  function stamp(mesh) {
    dummy.updateMatrix();mesh.setMatrixAt(mesh.count++,dummy.matrix);
  }
  return function animate(t,kind) {
    const goal=kind==='goal', bus=kind==='bus';
    const age=goal?t-GOAL:bus?t:-1;
    trail.count=stars.count=bits.count=0;
    if(goal && t>KICK && t<GOAL+.18 && !calm.matches){
      for(let i=0;i<14;i++){
        const s=t-(i+1)*.016;
        if(s<KICK||s>GOAL)continue;
        play.positionAt(s,dummy.position);
        dummy.scale.setScalar(.055*(1-i/15));
        stamp(trail);
      }
    }
    for(const [i,at] of [HEADER,GOAL].entries()) {
      const u=clamp((t-at)/.29,0,1);
      flash[i].visible=goal && u>0 && u<1;
      if(!flash[i].visible)continue;
      flash[i].material.opacity=(calm.matches?.32:.86)*(1-u);
      flash[i].scale.setScalar((i===0?.86:1.36)*Math.sin(Math.PI*u));
    }
    if(age>=0 && age<2.86){
      for (const [i,b] of bursts.entries()){
        const a=age-b.delay;
        if(a<=0 || (calm.matches && i>29))continue;
        const y=.64+a*(b.vy-3.76*a);
        const fade=clamp((y-.38)/.58,0,1);
        if(fade<=0)continue;
        dummy.position.set(b.side*(2.15-b.vx*a),y,-1.87+b.vz*a);
        dummy.rotation.set(b.spin+6*a,a*5,b.spin-a*7);
        dummy.scale.setScalar(b.size*fade);
        stamp(bits);
      }
      for(let i=0;i<24;i++){
        const side=i%2?1:-1, a=age-.12-(i%4)*.12;
        if(a<0 || a>1.23)continue;
        const rad=.22+1.25*a, angle=i*2.399;
        dummy.position.set(side*1.72+Math.sin(angle)*rad,2.09+Math.cos(angle)*rad+.22*Math.sin(a*4),-1.43+Math.sin(i)*a);
        dummy.rotation.set(-.38,.48*Math.sin(i),angle+a*4);
        dummy.scale.setScalar((i%4===0?.124:.079)*Math.sin(Math.PI*a/1.23));
        stamp(stars);
      }
    }
    for(const mesh of [trail,stars,bits])if(mesh.count)mesh.instanceMatrix.needsUpdate=true;
  };
}
