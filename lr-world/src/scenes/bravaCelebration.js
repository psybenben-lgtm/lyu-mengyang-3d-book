import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { blobShadowTexture, rng } from '../textures.js';
import { sfx } from '../audio.js';
import { pressCamera, lightTexture, streamerGeometry } from './celebrationProps.js';
import { awardStand, supporterBench, cannon, blueJersey, piece, finish } from './bravaProps.js';

import { BravaGoalFestivities, popIn } from './bravaGoalFestivities.js';

export const GOAL_TIME = 1.32;
const mix=THREE.MathUtils.lerp;
const phase=(t,a,b)=>THREE.MathUtils.clamp((t-a)/(b-a),0,1);
const ease=(t,a,b)=>THREE.MathUtils.smoothstep(t,a,b);
const lap=new THREE.CatmullRomCurve3([[-2.59,-.54],[-2.82,.46],[-2.38,1.14],[-1.24,1.48],[.47,1.46],[2.05,1.20],[2.32,.43],[1.95,-.49],[1.13,-.65],[.30,-.33]].map(([x,z])=>new THREE.Vector3(x,0,z)),false,'centripetal');
export const FLASH_TIME=6.83, PHOTO_TIME=7.54;
const SETTLED_TIME=PHOTO_TIME+3.25;
const BURST=2.09;
const FLASH_LENGTH=.15;
const PALETTE=[0xfcbd4c,0xf75d45,0x2773b2,0x43ae9f,0xffe1a9];
const SIDELINE={x:-2.48,z:-.60};

async function loadMascot(parent,id,height,shadowMap) {
  const {scene}=await new GLTFLoader().loadAsync('./models/brava-'+id+'.glb');
  const root=new THREE.Group();root.name='brava-'+id;parent.add(root);
  const actor=new THREE.Group();root.add(actor);actor.add(scene);scene.scale.setScalar(height);
  const bones={};
  scene.traverse(o=>{if(o.isBone)bones[o.name]=o;if(o.isSkinnedMesh)o.frustumCulled=false;});
  const shadow=piece(root,new THREE.PlaneGeometry(.8,.56),new THREE.MeshBasicMaterial({map:shadowMap,transparent:true,opacity:.36,depthWrite:false}),0,.012,0);
  shadow.rotation.x=-Math.PI/2;
  return {root,actor,bones,shadow, shoulderX:bones.ArmL.position.x, shoulderY:bones.ArmL.position.y, hipWidth:bones.LegL.position.x};
}

function stance({bones},stride,armSwing=stride) {
  bones.LegL.rotation.x=stride*.72; bones.LegR.rotation.x=-stride*.72;
  bones.FootL.rotation.x=-Math.max(0,stride)*.38; bones.FootR.rotation.x=-Math.max(0,-stride)*.38;
  bones.ArmL.rotation.set(-armSwing*.68,0,0); bones.ArmR.rotation.set(armSwing*.68,0,0);
}

export class BravaCelebration {
  constructor(parent) {
    this.root=new THREE.Group(); parent.add(this.root);
    this.root.visible=false;
    this.time=0;
    this.setTime=0;
    this.replaying=false;
    this.asideAt=null;
    this.awards=awardStand(this.root);
    this.bench=supporterBench(this.root);
    this.rightCannon=cannon(this.root);
    this.leftCannon=cannon(this.root);
    this.leftCannon.stand.position.set(-1.98,0,-1.31);
    this.leftCannon.stand.rotation.y=Math.PI;
    this.festivities=new BravaGoalFestivities(this.root);
    const star=lightTexture(true);
    this.awardGlints=[[-.39,.45,.23],[.43,.74,-.04]].map(([x,y,z])=>{
      const glint=new THREE.Sprite(new THREE.SpriteMaterial({map:star,transparent:true,depthWrite:false,toneMapped:false}));
      this.awards.stand.add(glint);glint.position.set(x,y,z);
      return glint;
    });
    this.camera=pressCamera(this.root,-.83,1.99,star,{dark:finish(0x284873),steel:finish(0xc99b5a),glass:finish(0x28698b),cream:finish(0xffe5b5)},1);
    this.camera.base.position.set(this.camera.x,0,this.camera.z);
    this.camera.base.rotation.y=2.70;
    this.camera.base.scale.setScalar(.78);
    this.camera.flash.visible=false;
    const panel=finish(0x253043), screen=finish(0x78a7b7), metal=finish(0xe4bd78);
    piece(this.camera.head,new THREE.BoxGeometry(.24,.15,.012),panel,-.036,.115,-.111);
    piece(this.camera.head,new THREE.BoxGeometry(.211,.119,.015),screen,-.036,.115,-.12);
    piece(this.camera.head,new THREE.BoxGeometry(.18,.074,.014),metal,.12,.36,-.064);
    piece(this.camera.head,new THREE.CylinderGeometry(.028,.028,.018,12),metal,-.14,.253,-.022);
    this.albumHit=piece(this.camera.head,new THREE.BoxGeometry(.78,.62,.76),new THREE.MeshBasicMaterial({visible:false}),0,.16,.04);
    this.clickables=[this.albumHit];
    this.camera.flash.position.set(.12,.39,-.074);
    // The LED is on the back panel, so it reads from the spectator's position.
    this.led=piece(this.camera.head,new THREE.SphereGeometry(.027,12,10),new THREE.MeshStandardMaterial({color:0x805832,emissive:0xffad5e}),.16,.17,-.114);
    this.flashlight=new THREE.PointLight(0xffedcf,0,7,1.4);
    this.root.add(this.flashlight);this.flashlight.position.set(-.72,1.46,1.23);
    const random=rng(11270),geo=streamerGeometry(),mat=finish(0xffffff);
    this.strips=Array.from({length:25},(_,i)=>({
      dx:(i%2?-1:1)*(.7+random()*(i%2?3.55:1.10)),dz:(random()-.35)*2.35,peak:1.48+random()*1.25,
      life:3.3+random()*2.55,spin:2+random()*4,size:.46+random()*.44,delay:random()*.18,
    }));
    const stripCount=this.strips.length;
    this.confetti=new THREE.InstancedMesh(geo,mat,stripCount*2);this.root.add(this.confetti);this.confetti.frustumCulled=false;
    this.confetti.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    for (let i=0;i<stripCount;i++) {
      const color=new THREE.Color(PALETTE[i%PALETTE.length]);
      this.confetti.setColorAt(i,color);
      this.confetti.setColorAt(i+stripCount,color);
    }
    this.confetti.count=0;
    this.dummy=new THREE.Object3D(); this.tangent=new THREE.Vector3();
    this.jersey=blueJersey();
    this.reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
  }

  async init() {
    const shadow=blobShadowTexture();
    [this.lion,this.rabbit]=await Promise.all([loadMascot(this.root,'lion',1.15,shadow),loadMascot(this.root,'rabbit',1.03,shadow)]);
    this.rabbit.bones.HandL.add(this.jersey);
    this.jersey.position.set(.037,-.012,.025);
    const materials=new Map();
    const copyMaterial=original=>{
      if (!materials.has(original)) {
        materials.set(original,{
          material:original.clone(), opacity:original.opacity,
          transparent:original.transparent, depthWrite:original.depthWrite,
        });
      }
      return materials.get(original).material;
    };
    for (const {actor} of [this.lion,this.rabbit]) {
      actor.traverse(object=>{
        if (!object.isMesh) return;
        object.material=Array.isArray(object.material) ? object.material.map(copyMaterial) : copyMaterial(object.material);
      });
    }
    this.mascotMaterials=[...materials.values()];
  }

  fadeMascots(opacity) {
    const fading=opacity<1;
    for (const entry of this.mascotMaterials) {
      const {material}=entry;
      material.opacity=entry.opacity*opacity;
      material.depthWrite=entry.depthWrite && !fading;
      const transparent=entry.transparent || fading;
      if (material.transparent!==transparent) {
        material.transparent=transparent;
        material.needsUpdate=true;
      }
    }
    this.lion.shadow.material.opacity=.36*opacity;
    this.rabbit.shadow.material.opacity*=opacity;
    if (opacity===0) this.lion.root.visible=this.rabbit.root.visible=false;
  }

  start(t) {
    this.replaying=this.root.visible;
    if (this.replaying) this.fadeMascots(1);
    this.asideAt=null;
    this.root.visible=true;
    this.frame(t);
  }

  moveAside() {
    this.asideAt=this.time;
  }

  advance(dt) {
    if (this.root.visible && dt) this.frame(this.time+dt,dt);
  }

  reveal(age,setAge) {
    const reduced=this.reduced.matches;
    const enter=(object, start, duration, size=1)=>popIn(object,setAge,start,duration,size,reduced);
    enter(this.leftCannon.stand,0,.22,.88);
    enter(this.rightCannon.stand,0,.31);
    popIn(this.lion.root,age,.02,.34,1,reduced);
    popIn(this.rabbit.root,age,.08,.36,1,reduced);
    enter(this.bench,.34,.58);
    const stage=enter(this.awards.stand,.47,.63);
    this.awards.stand.position.y=(stage-1)*.18;
    const boot=enter(this.awards.boot,.87,.45);
    const cup=enter(this.awards.cup,1.07,.48);
    this.awards.boot.position.y=.13+.10*Math.sin(boot*Math.PI);
    this.awards.cup.position.y=.13+.13*Math.sin(cup*Math.PI);
    this.awardGlints.forEach((glint,i)=>{
      const u=Math.max(0,setAge-1.14-.56*i)%1.85;
      const shine=u<.45 ? Math.sin(Math.PI*u/.45) : 0;
      glint.visible=shine>0;
      glint.scale.setScalar(shine*(reduced ? .12 : .30));
      glint.material.opacity=shine*.82;
    });
    const camera=enter(this.camera.base,1.23,.61,.78);
    this.camera.base.position.y=.15*Math.sin(camera*Math.PI);
    this.camera.tripod.scale.set(1,camera,1);
    this.camera.head.position.y=this.camera.height*camera;
    this.camera.head.rotation.z=(1-camera)*-.24;
  }

  drawRibbons(t,setTime) {
    const stripCount=this.strips.length;
    const draw=(time,offset,keepOnPitch)=>{
      const part=this.dummy;
      for(const [i,r] of this.strips.entries()) {
        const progress=(time-BURST-r.delay)/r.life;
        if(progress<0 || (!keepOnPitch && progress>=1)) part.scale.setScalar(0);
        else {
          const u=Math.min(1,progress);
          const drift=1-Math.exp(-4.6*u), rise=1-Math.exp(-11*u);
          const landing=ease(u,.92,1);
          const h=.074+(.396+r.peak*rise)*(1-u*u);
          part.position.set(2.10+r.dx*drift+.11*Math.sin(u*14+i)*u,h,-1.30+r.dz*drift+.12*Math.cos(i+u*12)*u);
          part.rotation.set(mix(u*r.spin+i,0,landing),u*6+i*.5,mix(u*r.spin-i,Math.PI/2,landing));
          part.scale.set(r.size,r.size*(.7+.4*Math.sin(i+u*8)),r.size);
        }
        part.updateMatrix();
        this.confetti.setMatrixAt(offset+i,part.matrix);
      }
    };
    const replay=t<setTime;
    draw(setTime,0,true);
    if (replay) draw(t,stripCount,false);
    this.confetti.count=stripCount*(replay ? 2 : 1);
    this.confetti.instanceMatrix.needsUpdate=true;
  }

  frame(t,dt=0) {
    const settling=t<=SETTLED_TIME || this.time<SETTLED_TIME;
    this.time=t;
    // Replays advance the original decorations independently of the new shot.
    this.setTime=this.replaying ? this.setTime+dt : t;
    const age=t-GOAL_TIME, setAge=this.setTime-GOAL_TIME, reduced=this.reduced.matches;
    this.reveal(age,setAge);
    this.festivities.updateDecorations(setAge,reduced);
    if (settling) {
      this.festivities.drawEffects(age,setAge,reduced);
      this.drawRibbons(t,this.setTime);
    }
    const lion=this.lion,rabbit=this.rabbit;
    const idle=ease(t,7.24,PHOTO_TIME+.36)*(reduced ? .22 : 1);
    const breath=idle*Math.sin(t*3.1);
    const idleWave=idle*Math.sin(t*4.8);
    const exit=this.asideAt===null ? 0 : t-this.asideAt;
    const asideWalk=phase(exit,.27,1.86);
    const asideTravel=ease(asideWalk,0,1);
    // Two short steps to the handle, a tug, then turn towards the returning runner.
    const approach=ease(t,GOAL_TIME,1.98), cross=ease(t,2.34,4.42);
    const squat=ease(t,4.39,5.17)*(1-ease(t,5.65,6.22));
    const tug=Math.sin(Math.PI*phase(t,1.88,2.36));
    lion.root.position.set(mix(mix(2.47,1.83,approach),.02,cross),0,mix(mix(-.57,-1.00,approach),-.70,cross));
    lion.root.position.x=mix(lion.root.position.x,SIDELINE.x,asideTravel);
    lion.root.position.z=mix(lion.root.position.z,SIDELINE.z,asideTravel);
    const exitSteps=Math.sin(asideWalk*Math.PI*6)*Math.sin(asideWalk*Math.PI);
    const steps=Math.sin(approach*Math.PI*2)*(1-cross)+Math.sin(cross*Math.PI*7)+exitSteps;
    lion.actor.position.y=Math.abs(steps)*.064;
    lion.actor.rotation.y=mix(mix(-1.91,-1.32,cross),-.17,ease(t,4.28,5.15));
    lion.actor.rotation.y=mix(lion.actor.rotation.y,-1.53,ease(exit,.08,.42));
    lion.actor.rotation.y=mix(lion.actor.rotation.y,-.17,ease(exit,1.65,2.06));
    lion.actor.scale.set(1+.045*squat,1-.19*squat+.013*breath,1+.05*squat);
    stance(lion,steps);
    lion.bones.Torso.rotation.x=.22*squat+.08*tug;
    lion.bones.Head.rotation.x=.12*squat;
    lion.bones.Head.rotation.z=.038*breath;
    const brace=ease(t,5.17,5.97);
    lion.bones.ArmR.rotation.x-=1.18*tug+1.02*brace;
    lion.bones.ArmL.rotation.x-=1.02*brace;
    lion.bones.ArmR.rotation.z=-.55*brace;
    lion.bones.ArmL.rotation.z=.55*brace;
    this.rightCannon.lever.rotation.x=-.86*tug;
    const recoil=age=>age<0||age>.34?0:Math.sin(Math.PI*age/.34)*Math.exp(-age*5);
    this.rightCannon.barrel.rotation.z=.34+.31*recoil(t-BURST);
    this.leftCannon.barrel.rotation.z=.34+.31*recoil(t-GOAL_TIME-.08);

    // Arc-length travel keeps the run even. The last stretch is two slower footfalls.
    const fast=phase(t,1.39,4.19), slow=phase(t,4.19,5.18);
    const distance=.89*fast+.11*(1-(1-slow)**2);
    const run=lap.getPointAt(distance);
    lap.getTangentAt(distance,this.tangent);
    const stride=Math.sin(Math.PI*(fast*14+slow*2))*(1-.5*slow);
    const jump=phase(t,5.18,5.80);
    const seat=ease(t,5.49,5.88);
    const wave=ease(t,6.12,FLASH_TIME);
    const land=Math.sin(Math.PI*phase(t,5.80,6.11));
    rabbit.root.position.set(mix(run.x,-.090,jump),0,mix(run.z,-.81,jump));
    rabbit.actor.rotation.y=mix(Math.atan2(this.tangent.x,this.tangent.z),-.15,ease(t,5.05,5.85));
    const seatHeight=(.78+.11*ease(t,5.7,6.22))*(1-.16*squat);
    rabbit.actor.position.y=Math.abs(stride)*.089 + seatHeight*jump + .41*Math.sin(Math.PI*jump)-.065*land+.013*breath;
    rabbit.actor.rotation.z=-.07*stride+.06*land-.055*wave;
    rabbit.shadow.material.opacity=.36*(1-jump);
    if (exit>0) {
      // Turn and translate the rider with the lion's shoulders as they walk off together.
      const turn=lion.actor.rotation.y+.17;
      rabbit.root.position.x=lion.root.position.x-.11*(Math.cos(turn)+Math.sin(turn));
      rabbit.root.position.z=lion.root.position.z-.11*(Math.cos(turn)-Math.sin(turn));
      rabbit.actor.rotation.y=lion.actor.rotation.y+.02;
      rabbit.actor.position.y+=lion.actor.position.y;
      rabbit.actor.rotation.z+=.04*exitSteps;
    }
    stance(rabbit,stride);
    rabbit.bones.LegL.position.x=rabbit.hipWidth+.105*seat;
    rabbit.bones.LegR.position.x=-rabbit.hipWidth-.105*seat;
    rabbit.bones.LegL.rotation.set(-.88*seat,0,.66*seat);
    rabbit.bones.LegR.rotation.set(-.88*seat,0,-.66*seat);
    rabbit.bones.LegL.rotation.x+=stride*.72; rabbit.bones.LegR.rotation.x-=stride*.72;
    rabbit.bones.Torso.rotation.x=.10*Math.sin(Math.PI*jump)-.08*wave;
    // Bring the sleeve clear of the wide cheek before lifting it. The paw and
    // sleeve travel together, while the hem trails each change of direction.
    const sweep=Math.sin(wave*Math.PI*2)*.14;
    rabbit.bones.ArmL.position.x=rabbit.shoulderX+.082*wave;
    rabbit.bones.ArmL.position.y=rabbit.shoulderY+.075*wave;
    rabbit.bones.ArmL.rotation.z=.26*seat+.94*wave+sweep+.11*idleWave;
    rabbit.bones.Head.rotation.z=.10*wave+.041*breath;
    rabbit.bones.ArmR.rotation.z=-.85*seat-.23*wave;
    // Keep the sleeve held at the paw, with the hem hanging under gravity.
    this.jersey.visible=t>=5.18;
    this.jersey.scale.setScalar(.70+.55*wave);
    this.jersey.rotation.set(.05*Math.sin(wave*Math.PI*3),-.12+.09*idleWave,-rabbit.bones.ArmL.rotation.z+.16+.39*Math.sin(wave*Math.PI*2-.45)*wave+.19*idleWave);
    const focus=Math.sin(Math.PI*phase(t,5.38,5.78));
    this.camera.head.rotation.x=.06-.36*ease(t,5.18,5.81);
    this.led.material.emissiveIntensity=focus*3;
    const flash=1-phase(t,FLASH_TIME,FLASH_TIME+FLASH_LENGTH);
    const fired=t>=FLASH_TIME&&flash>0;
    this.camera.flash.visible=fired;
    this.camera.flash.material.opacity=fired?flash*(reduced ? .45 : 1):0;
    this.camera.flash.scale.setScalar(.38+flash*1.22);
    this.flashlight.intensity=fired?flash*(reduced ? 2.2 : 7):0;
  }
  sound(previous,t) {
    if(previous<BURST&&t>=BURST)sfx.confettiPop();
    if(previous<GOAL_TIME+2.65&&t>=GOAL_TIME+2.65)sfx.confettiPop();
    if(previous<GOAL_TIME+3.98&&t>=GOAL_TIME+3.98)sfx.confettiPop();
    if(previous<FLASH_TIME&&t>=FLASH_TIME)sfx.pressShutter(0);
  }
}
