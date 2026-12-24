import * as THREE from 'three';
import { group } from './taoduStadium.js';


const TAU=Math.PI*2;
const palettes=[
  [0xffac47,0xffe9a2,0xd94d44,0xfff4ce],[0x8ce9fa,0xffda7e,0x70aeea,0xfff0ce],
  [0xfbd063,0xf96654,0xffe6a0,0xdd374a],[0xf4d67d,0x75cdba,0xf9a389,0xffeac0],
  [0xffb94e,0xff774e,0xffe7b4,0x93caca],[0x68d1b1,0xf5cd5d,0xede4ad,0xdd6849],
  [0xffe497,0xe7a0d1,0x9fbfff,0xffbd85],
];
export function createCupEffects(parent){
  const root=group(parent);
  const dustMat=new THREE.MeshBasicMaterial({color:0xffffff,side:THREE.DoubleSide,toneMapped:false});
  const pieces=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),dustMat,220);
  pieces.instanceMatrix.setUsage(THREE.DynamicDrawUsage);pieces.frustumCulled=false;root.add(pieces);
  const particles=[],rings=[],geom=new THREE.RingGeometry(.91,1,64);const dummy=new THREE.Object3D(),color=new THREE.Color();
  for(let i=0;i<6;i++){
    const r=new THREE.Mesh(geom,new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide,toneMapped:false}));
    r.rotation.x=-Math.PI/2;r.visible=false;root.add(r);rings.push({r,age:2,duration:1,size:1});
  }
  const pathMat=new THREE.LineBasicMaterial({color:0xfff0a8,transparent:true,opacity:.88,depthWrite:false,toneMapped:false});
  const pathGeometry=new THREE.BufferGeometry();const points=new Float32Array(84*3);
  pathGeometry.setAttribute('position',new THREE.BufferAttribute(points,3).setUsage(THREE.DynamicDrawUsage));pathGeometry.setDrawRange(0,0);
  const trail=new THREE.Line(pathGeometry,pathMat);trail.frustumCulled=false;root.add(trail);
  const history=[];let page=0;
  const atmosphere=new THREE.InstancedMesh(new THREE.SphereGeometry(1,6,4),new THREE.MeshBasicMaterial({color:0xbbdbe4,transparent:true,opacity:.58,depthWrite:false}),58);
  atmosphere.frustumCulled=false;root.add(atmosphere);
  function emit(x,y,z,type='paper',intensity=1){
    const flare=type==='flare',splash=type==='splash',smoke=type==='dust';
    const count=Math.round((flare?32:splash?19:smoke?10:47)*intensity);
    for(let i=0;i<count;i++){
      const a=2.39996*i+Math.random()*.5,rad=(.5+Math.random()*1.25)*(flare?1.8:1);
      const speed=smoke?.45:splash?.86:1;
      particles.push({x,y,z,dx:Math.cos(a)*rad*speed,dy:(smoke?.48:splash?1.0:1.6)+Math.random()*(flare?2.0:1.2),dz:Math.sin(a)*rad*speed,
        age:0,life:smoke?.55:splash?.66:.95+Math.random()*.48,turn:Math.random()*TAU,
        col:splash?0xb3e8e5:smoke?0xdecd9d:palettes[page][i%4],w:flare?.032:smoke?.056:.068,h:flare?.27:splash?.10:.14,gravity:flare?2.9:3.9});
    }
    if(particles.length>220)particles.splice(0,particles.length-220);
  }
  function ripple(x,z,size=1.5){
    const state=rings.find(n=>!n.r.visible)||rings[0];
    state.age=0;state.duration=.7;state.size=size;
    state.r.position.set(x,.415,z);state.r.material.color.setHex(palettes[page][0]);state.r.visible=true;
  }
  return {
    emit,ripple,
    reset(i){page=i;particles.length=history.length=0;rings.forEach(n=>n.r.visible=false);pathGeometry.setDrawRange(0,0);},
    trace(ball,on){
      if(!on){history.length=0;pathGeometry.setDrawRange(0,0);return;}
      const prev=history.at(-1);if(prev&&prev.distanceTo(ball)>2.6)history.length=0;
      if(!history.length||history.at(-1).distanceToSquared(ball)>.001)history.push(ball.clone());
      if(history.length>16)history.shift();
      history.forEach((pt,i)=>pt.toArray(points,i*3));
      pathGeometry.attributes.position.needsUpdate=true;pathGeometry.setDrawRange(0,history.length);
    },
    drawTrajectory(start,tx,tz,progress,lift){
      const count=26;
      for(let i=0;i<count;i++){
        const u=i/(count-1)*progress;
        points[i*3]=start.x+(tx-start.x)*u;
        points[i*3+1]=start.y+Math.sin(u*Math.PI)*lift;
        points[i*3+2]=start.z+(tz-start.z)*u;
      }
      pathGeometry.attributes.position.needsUpdate=true;pathGeometry.setDrawRange(0,count);
    },
    update(t,dt){
      pieces.count=0;
      for(let i=particles.length-1;i>=0;i--){
        const p=particles[i];p.age+=dt;if(p.age>=p.life){particles.splice(i,1);continue;}
        const a=p.age,u=a/p.life,fade=Math.min(1,(1-u)*4);
        dummy.position.set(p.x+p.dx*a,p.y+p.dy*a-.5*p.gravity*a*a,p.z+p.dz*a);
        dummy.rotation.set(p.turn+a*4,p.turn+a*3,p.turn+a*3.5);dummy.scale.set(p.w*fade,p.h*fade,1);dummy.updateMatrix();
        pieces.setMatrixAt(pieces.count,dummy.matrix);pieces.setColorAt(pieces.count,color.setHex(p.col));pieces.count++;
      }
      pieces.instanceMatrix.needsUpdate=true;if(pieces.instanceColor)pieces.instanceColor.needsUpdate=true;
      for(const n of rings){if(!n.r.visible)continue;n.age+=dt;const u=n.age/n.duration;n.r.visible=u<1;n.r.scale.setScalar(.12+u*n.size);n.r.material.opacity=.66*Math.max(0,1-u);}
      atmosphere.visible=page===1||page===6||page===3;
      if(atmosphere.visible){
        const rain=page===1,night=page===6;atmosphere.count=rain?58:night?39:14;
        atmosphere.material.color.setHex(rain?0xc2e5fa:night?0xffde94:0xf6db93);
        for(let i=0;i<atmosphere.count;i++){
          const u=(i*.618+t*(rain?.85:.20))%1;const x=Math.sin(i*16.7)*5.95;
          dummy.position.set(x+(rain?-.27*u:.17*Math.sin(t+i)),rain?2.78*(1-u):.54+u*1.70,Math.sin(i*7.31)*2.95);
          dummy.rotation.set(0,0,rain?-.14:0);dummy.scale.set(rain?.009:.030,rain?.105:.030,rain?.009:.030);dummy.updateMatrix();atmosphere.setMatrixAt(i,dummy.matrix);
        }atmosphere.instanceMatrix.needsUpdate=true;
      }
    },
  };
}
