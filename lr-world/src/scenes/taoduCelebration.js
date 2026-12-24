import * as THREE from 'three';
import { lightTexture, streamerGeometry } from './italyCelebration.js';
import { group } from './taoduStadium.js';
import { piece } from './exhibitProps.js';

const colors=[0xffc744,0xf45057,0xffe7a0,0x50cdae,0x619ee8,0xff92b5];
const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
const clamp=THREE.MathUtils.clamp;
function starGeometry(){
  const shape=new THREE.Shape();
  for(let i=0;i<10;i++){
    const a=Math.PI/2+i*Math.PI/5,r=i%2?.44:1;
    if(i)shape.lineTo(r*Math.cos(a),r*Math.sin(a));else shape.moveTo(0,1);
  }
  shape.closePath();return new THREE.ShapeGeometry(shape);
}
function streamerStrip(){
  const v=[],idx=[];
  for(let i=0;i<=16;i++){
    const t=i/16,a=t*6.8;
    for(const side of [-1,1])v.push(.082*Math.sin(a)+side*.032*Math.cos(a),t*.80,.065*Math.cos(a)+side*.032*Math.sin(a));
    if(i<16){const n=i*2;idx.push(n,n+1,n+2,n+1,n+3,n+2);}
  }
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(v,3));geo.setIndex(idx);return geo;
}
export function awardArrow(parent){
  const root=group(parent),s=new THREE.Shape();
  s.moveTo(-.13,.23);s.quadraticCurveTo(-.13,.27,-.085,.27);s.lineTo(.085,.27);s.quadraticCurveTo(.13,.27,.13,.22);
  s.lineTo(.13,.055);s.lineTo(.24,.055);s.quadraticCurveTo(.29,.055,.253,.012);
  s.lineTo(.042,-.219);s.quadraticCurveTo(0,-.256,-.042,-.219);s.lineTo(-.253,.012);
  s.quadraticCurveTo(-.29,.055,-.24,.055);s.lineTo(-.13,.055);s.closePath();
  const geo=new THREE.ExtrudeGeometry(s,{depth:.052,bevelEnabled:true,bevelSegments:3,bevelSize:.021,bevelThickness:.018});
  const back=piece(root,geo,new THREE.MeshStandardMaterial({color:0xa36331}),0,-.012,-.042);back.scale.set(1.17,1.14,1);
  piece(root,geo,new THREE.MeshBasicMaterial({color:0xffda63,toneMapped:false}),0,0,0);
  for(const x of [-.061,.061]){
    const eye=piece(root,new THREE.SphereGeometry(.014,8,6),new THREE.MeshBasicMaterial({color:0x53392d}),x,.077,.075);
    eye.scale.y=1.3;
  }
  return root;
}

// The same coiled paper shapes and photographer glints as the seven-win ceremony.
export function matchCelebration(parent){
  const root=group(parent),dummy=new THREE.Object3D(),color=new THREE.Color();
  const cap=[320,75,95,100];
  const meshes=[new THREE.PlaneGeometry(1,1),streamerGeometry(),streamerStrip(),starGeometry()].map((g,i)=>{
    const b=new THREE.InstancedMesh(g,new THREE.MeshBasicMaterial({side:THREE.DoubleSide,toneMapped:false}),cap[i]);
    b.count=0;b.frustumCulled=false;b.instanceMatrix.setUsage(THREE.DynamicDrawUsage);root.add(b);return b;
  });
  const particles=[];
  const glints=Array.from({length:4},()=>{
    const s=new THREE.Sprite(new THREE.SpriteMaterial({map:lightTexture(true),depthWrite:false,toneMapped:false,transparent:true}));
    s.visible=false;root.add(s);return s;
  });
  let shakeLeft=0,strength=0;
  function burst(x,y,z,amount,inward=0,gold=false){
    const count=reduced.matches?Math.ceil(amount*.48):amount;
    for(let i=0;i<count;i++){
      const n=Math.random(),type=n<.55?0:n<.68?1:n<.84?2:3,a=Math.random()*Math.PI*2;
      const spread=.65+Math.random()*2.25, speed=1.1+Math.random()*1.7;
      particles.push({type,x,y,z,vx:Math.cos(a)*spread+inward*(.7+Math.random()*1.2),vz:Math.sin(a)*speed*.66,
        vy:2.1+Math.random()*3.7,age:0,life:1.30+Math.random()*1.7,phase:Math.random()*6.28,
        spin:1.4+Math.random()*6,sz:.72+Math.random()*.7,color:gold&&i%3?colors[i%2?0:2]:colors[i%colors.length]});
    }
    if(particles.length>750)particles.splice(0,particles.length-750);
  }
  function flash(x,y,z,size){
    const s=glints.find(g=>!g.visible)||glints[0];s.position.set(x,y,z);s.visible=true;s.userData.age=0;s.userData.size=size;
  }
  return {
    burst,flash,
    hit(amplitude){shakeLeft=.40;strength=amplitude;},
    shake(camera){
      if(shakeLeft<=0||reduced.matches)return;
      const t=.4-shakeLeft,amp=strength*(shakeLeft/.4)**2;
      camera.translateX(amp*Math.sin(t*75));camera.translateY(amp*Math.cos(t*61));
    },
    clear(){particles.length=0;shakeLeft=0;glints.forEach(s=>s.visible=false);meshes.forEach(b=>b.count=0);},
    update(dt){
      shakeLeft=Math.max(0,shakeLeft-dt);meshes.forEach(b=>b.count=0);
      for(let i=particles.length-1;i>=0;i--){
        const p=particles[i];p.age+=dt;const t=p.age,u=t/p.life;
        if(u>=1){particles.splice(i,1);continue;}
        const b=meshes[p.type];if(b.count>=cap[p.type])continue;
        const drag=t/(1+.42*t),sway=.17*t*Math.sin(t*4+p.phase);
        const h=p.y+p.vy*t-2.55*t*t,land=h<.425;
        dummy.position.set(p.x+p.vx*drag+sway,Math.max(.425,h),p.z+p.vz*drag);
        dummy.rotation.set(land?-Math.PI/2:t*p.spin,p.phase+t*2,t*p.spin*.6);
        const size=p.sz*clamp((1-u)*5,0,1);
        if(p.type===0)dummy.scale.set(.089*size,.177*size,1);
        else if(p.type===3)dummy.scale.setScalar(.088*size);
        else dummy.scale.setScalar(size*(p.type===1?.86:1.15));
        dummy.updateMatrix();b.setMatrixAt(b.count,dummy.matrix);b.setColorAt(b.count++,color.setHex(p.color));
      }
      for(const b of meshes){b.instanceMatrix.needsUpdate=true;if(b.instanceColor)b.instanceColor.needsUpdate=true;}
      for(const s of glints){
        if(!s.visible)continue;s.userData.age+=dt;const u=s.userData.age/.39;
        s.visible=u<1;s.scale.setScalar(s.userData.size*(.48+.71*Math.sin(Math.PI*Math.min(u,1))));s.material.opacity=Math.max(0,1-u);
      }
    }
  };
}
