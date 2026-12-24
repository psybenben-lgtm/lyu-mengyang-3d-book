import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { pose } from './exhibitPlayers.js';
import { poseAnimal } from './taoduAnimals.js';
import { makeChibiAnimalPlayer, enableClayShadows } from './chibiFigures.js';
import { PITCH, piece } from './starCupProps.js';
import { makeDribbleBallTexture } from '../dribbleSystem.js';
import { blobShadowTexture } from '../textures.js';

export const KICK=.59, HEADER=1.83, GOAL=2.33, END=5.22;
export const HIT=new THREE.Vector3(1.15,1.38,PITCH.line-.35);
const RADIUS=.167;
const start=new THREE.Vector3(-PITCH.side+.256,PITCH.floor+RADIUS,PITCH.line+.158);
const {smoothstep:ease,lerp:mix,clamp}=THREE.MathUtils;
const phase=(t,a,b)=>clamp((t-a)/(b-a),0,1);
const arc=(t,a,b)=>Math.sin(Math.PI*phase(t,a,b));
const red=0xc84e42;

async function kuangPlayer(parent) {
  const {scene:model}=await new GLTFLoader().loadAsync('./models/kuang-header.glb');
  const root=new THREE.Group();parent.add(root);root.add(model);
  model.scale.setScalar(1.26);
  const skin=model.getObjectByProperty('isSkinnedMesh',true);
  skin.frustumCulled=false;
  if(skin.material)skin.material.roughness=Math.max(skin.material.roughness??0,.88);
  enableClayShadows(root,{cast:true,receive:true});
  const bone=name=>skin.skeleton.getBoneByName(name);
  const limbs=['L','R'].map((id,i)=>({
    side:i===0?1:-1,arm:bone('Arm'+id),elbow:bone('Forearm'+id),
    thigh:bone('Leg'+id),shin:bone('Shin'+id),boot:bone('Foot'+id),
  }));
  return {root,limbs,head:bone('Head'),torso:bone('Torso')};
}

function headerPose(p,t,clock=0) {
  const turn=ease(t,.02,.60), run=ease(t,.43,1.59);
  const load=arc(t,1.06,1.44), lift=phase(t,1.39,2.25);
  const up=4*lift*(1-lift);
  const arch=arc(t,1.36,HEADER-.03);
  const drive=ease(t,HEADER-.15,HEADER+.043)*(1-ease(t,HEADER+.043,2.11));
  const catchStep=arc(t,2.24,2.53), cheer=ease(t,2.4,2.98);
  const returnRun=ease(t,2.65,3.48), settle=ease(t,4.28,END);
  const bounce=arc(t,3.35,3.85)+.63*arc(t,3.96,4.36);
  const stride=Math.sin(run*Math.PI*6)*(1-ease(t,1.25,1.49))+.84*Math.sin(returnRun*4*Math.PI);
  const breathing=(1-turn+settle)*Math.sin(clock*2.68);
  const x=.68-.32*run+.32*returnRun;
  const z=1.59-1.64*run-.25*up+1.64*returnRun;
  const rise=.625*up+.057*Math.abs(stride)+.27*bounce+.01*(1+breathing);
  const turnThrough=ease(t,HEADER-.07,HEADER+.19);
  const yaw=-.39-1.43*turn-.92*turnThrough+2.58*cheer-.23*settle;
  pose(p,x,z,rise,yaw,.06*run*(1-cheer),.82*stride,.14+.86*up+1.93*(cheer-settle),-.12*up+.08*bounce);
  // Bend at the hips and neck. The forehead snaps through the ball just before the apex.
  const crouch=load+.76*catchStep;
  p.torso.rotation.x=.29*crouch-.39*arch+.21*drive-.10*(cheer-settle);
  p.head.rotation.set(-.18-.22*arch+.025*drive-.08*bounce,.24*(turn-cheer),.07*breathing+.05*up);
  p.root.scale.set(1+.064*crouch,1-.17*crouch,1+.064*crouch);
  for (const {side,thigh,shin,arm,elbow} of p.limbs) {
    thigh.rotation.x+=up*(side===1?-1.09:.57)-.37*crouch;
    shin.rotation.x+=up*(side===1?.76:.88)+.65*crouch;
    arm.rotation.x+=side*(.52*arch-.78*drive);
    // Opposite arm and knee lead. The trailing hand opens as the chest rotates.
    arm.rotation.y+=up*(side===1?1.08:.58);
    arm.rotation.z+=side*(.16*load+.15*bounce-.36*up);
    elbow.rotation.z+=side*.35*up;
  }
}

function teamPose({kicker,keeper,defender,wing},t,clock,paradeWave) {
  const cheer=paradeWave || (ease(t,2.46,2.96)-ease(t,4.29,END));
  const turn=ease(t,.02,.40)-ease(t,3.93,END);
  const idle=Math.sin(clock*2.57);
  const approach=ease(t,.15,KICK);
  const follow=ease(t,.55,.79), reset=ease(t,3.79,END);
  const kick=arc(t,.13,.47)*.68-arc(t,.42,.86)*1.16;
  const cheerHop=(offset)=>.20*cheer*Math.max(0,Math.sin((t-offset)*8.2));
  poseAnimal(kicker,-3.74+.24*(approach-reset),-1.17-.39*(approach-reset),
    .012*(1+idle)+cheerHop(.06),.81+.85*turn-.91*cheer,
    .11*kick,kick,.15+.32*(follow-reset)+.95*cheer,-.13*kick);
  kicker.head.rotation.y+=.19*turn;
  // Plant the foot farther from the corner arc. Only the striking leg swings through.
  kicker.limbs[0].leg.rotation.x=-.12*kick;
  kicker.limbs[1].leg.rotation.x=kick;

  const press=ease(t,.52,1.80)-ease(t,3.23,END);
  const trackCross=ease(t,.27,.88)-ease(t,3.10,4.57);
  const lookBack=ease(t,.86,1.72)-ease(t,3.10,4.57);
  const miss=arc(t,1.59,2.08);
  poseAnimal(defender,-1.77+1.06*press,-.32+.61*press,.013*(1-idle)+.27*miss,
    1.10+2.68*trackCross-1.51*lookBack,.08*miss+.20*cheer,.64*Math.sin(press*3*Math.PI),.17+.4*miss,-.12*miss);
  defender.head.rotation.x-=.3*press-.4*cheer;
  defender.head.rotation.y+=.21*lookBack;
  const move=ease(t,.54,1.93)-ease(t,3.08,END);
  poseAnimal(wing,2.63-.63*move,.09-.28*move,.012*(1+idle)+cheerHop(.2),
    -.96-.78*turn+1.21*cheer,-.11*cheer,.56*Math.sin(move*4*Math.PI),.17+1.12*cheer,.056*idle);
  // Read the cross, set both feet, push across the line and land after the ball.
  const track=ease(t,.48,1.61)-ease(t,1.64,2.10);
  const dive=ease(t,1.96,2.61), recover=ease(t,2.84,3.83);
  const airborne=arc(t,1.94,2.64);
  const crouch=arc(t,1.62,1.99);
  poseAnimal(keeper,-.36-.18*track+1.08*(dive-recover),PITCH.line+.34+.17*(dive-recover),
    .01*(1+idle)+.33*airborne+.28*(dive-recover),-.12-.55*track+.45*airborne,
    .26*crouch,.31*Math.sin(track*2*Math.PI)+.24*airborne,
    .32+.12*track+.56*airborne,-1.37*(dive-recover));
  keeper.head.rotation.x-=.19*track-.18*cheer;
  keeper.head.rotation.y+=.56*arc(t,1.41,2.42);
  keeper.root.scale.y=keeper.root.scale.x*(1-.18*crouch);
}

export async function makePlay(parent) {
  const striker=await kuangPlayer(parent);
  const team={
    striker, kicker:makeChibiAnimalPlayer(parent,'cat',.98,red), keeper:makeChibiAnimalPlayer(parent,'bear',.99,0x5f967a),
    defender:makeChibiAnimalPlayer(parent,'dog',.96,0xe5b858),wing:makeChibiAnimalPlayer(parent,'rabbit',1.04,red),
  };
  const ball=piece(parent,new THREE.SphereGeometry(RADIUS,32,20),
    new THREE.MeshStandardMaterial({map:makeDribbleBallTexture(),roughness:.88}),0,0,0);
  ball.castShadow=true;ball.receiveShadow=true;
  // Solve both trajectories against the live rig in pitch space, including model scale.
  headerPose(striker,HEADER);
  // Two points along the normal of the left forehead in head-bone space.
  const forehead=striker.head.localToWorld(new THREE.Vector3(-.210,.337,.195));
  parent.worldToLocal(forehead);
  const normal=parent.worldToLocal(striker.head.localToWorld(new THREE.Vector3(-.262,.371,.255))).sub(forehead).normalize();
  const contact=forehead.clone().addScaledVector(normal,RADIUS);
  const cross=new THREE.CubicBezierCurve3(start,
    new THREE.Vector3(-2.69,2.34,-1.04),new THREE.Vector3(-1.64,2.87,-.93),contact);
  const shot=new THREE.QuadraticBezierCurve3(contact,
    new THREE.Vector3(.32,contact.y-.20,-1.78),HIT);
  const texture=blobShadowTexture(), disk=new THREE.PlaneGeometry(1,.78);
  const shadows=[...Object.values(team).map(o=>o.root),ball].map(target=>{
    const shadow=piece(parent,disk,new THREE.MeshBasicMaterial({
      map:texture,transparent:true,opacity:.20,depthWrite:false,toneMapped:false,
    }),0,PITCH.floor+.012,0);
    shadow.rotation.x=-Math.PI/2;
    shadow.renderOrder=4;
    return {shadow,target};
  });
  function positionAt(t,out){
    if(t<=KICK)return out.copy(start);
    if(t<=HEADER){
      const u=phase(t,KICK,HEADER);
      return cross.getPoint(u+.28*u*(1-u),out);
    }
    if(t<=GOAL)return shot.getPoint(phase(t,HEADER,GOAL),out);
    const drop=phase(t,GOAL,GOAL+.54), settle=ease(t,GOAL,GOAL+1.05);
    const bounce=.19*arc(t,GOAL+.54,GOAL+.86)+.064*arc(t,GOAL+.86,GOAL+1.07);
    return out.set(HIT.x-.41*settle,mix(HIT.y,start.y,drop*drop)+bounce,HIT.z+.36*ease(t,GOAL+.07,GOAL+.56)-.14*arc(t,GOAL,GOAL+.17));
  }
  function update(t,clock,parade=false){
    headerPose(striker,parade?0:t,clock);
    if(parade){
      const lift=arc(t,.12,.64)+arc(t,.94,1.46);
      pose(striker,.68,1.59,.23*lift,-.39+.27*arc(t,0,2.28),-.08*lift,0,.14+2.2*arc(t,0,2.28),.07*lift);
    }
    teamPose(team,parade?0:t,clock,parade?arc(t,0,2.28):0);
    if(parade) {
      for(const p of [team.kicker,team.wing]){
        const wave=arc(t,0,2.28);
        p.root.position.y+=wave*.22*Math.abs(Math.sin(6*t));
        for(const l of p.limbs)l.arm.rotation.z+=l.side*.4*wave;
      }
    }
    positionAt(parade?0:t,ball.position);
    const spin=clamp((parade?0:t)-KICK,0,GOAL+1-KICK);
    ball.rotation.set(spin*7,-spin*4,-spin*8);
    for(const {shadow,target} of shadows){
      const y=target===ball?start.y:PITCH.floor;
      const height=Math.max(0,target.position.y-y);
      shadow.position.x=target.position.x;shadow.position.z=target.position.z;
      shadow.scale.setScalar((target===ball?.44:.81)+.19*height);
      shadow.material.opacity=.22/(1+1.8*height);
    }
  }
  return {...team,ball,update,contact,positionAt};
}
