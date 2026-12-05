import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { canvasTexture } from '../textures.js';
import { piece, batchFittings } from './exhibitProps.js';

const clay=color=>new THREE.MeshStandardMaterial({color,roughness:.84});
const cream=clay(0xffeed3), teal=clay(0x287e75), deep=clay(0x234e53), black=clay(0x382c2d);
const cheek=clay(0xed9980), coral=clay(0xf28060), gold=clay(0xf4bd57);
const sphere=new THREE.SphereGeometry(1,20,14);
function oval(parent,material,x,y,z,sx,sy,sz) {
  const part=piece(parent,sphere,material,x,y,z);
  part.scale.set(sx,sy,sz); return part;
}
function joint(parent,x,y,z) {
  const part=new THREE.Group();part.position.set(x,y,z);parent.add(part);return part;
}
function numberPatch(parent,number) {
  const c=document.createElement('canvas');c.width=128;c.height=128;
  const ctx=c.getContext('2d');ctx.fillStyle='#fff1d3';ctx.beginPath();ctx.roundRect(3,6,122,114,16);ctx.fill();
  ctx.fillStyle='#295a51';ctx.font='900 76px Arial';ctx.textAlign='center';ctx.fillText(number,64,89);
  return piece(parent,new THREE.PlaneGeometry(.188,.157),new THREE.MeshBasicMaterial({
    map:canvasTexture(c),transparent:true,depthWrite:false,toneMapped:false,
  }),0,.205,.17);
}
function face(head,index,hair,skin) {
  oval(head,skin,0,0,0,.297,.283,.268);
  for(const side of [-1,1]){
    oval(head,skin,side*.286,-.023,0,.058,.075,.055);
    oval(head,black,side*.110,.002,.25,.026,.040,.016);
    oval(head,cream,side*.110-.006,.012,.264,.009,.010,.005);
    oval(head,cheek,side*.175,-.063,.212,.044,.020,.012).rotation.y=side*.48;
    oval(head,hair,side*.11,.062,.239,.038,.010,.012).rotation.z=side*.11;
  }
  oval(head,skin,0,-.040,.263,.029,.024,.022);
  const smile=new THREE.CatmullRomCurve3([new THREE.Vector3(-.038,-.084,.252),
    new THREE.Vector3(0,-.098,.256),new THREE.Vector3(.04,-.081,.252)]);
  piece(head,new THREE.TubeGeometry(smile,9,.007,6,false),black,0,0,0);
  const cap=piece(head,new THREE.SphereGeometry(1,24,16,0,Math.PI*2,0,1.62),hair,0,.046,-.022);
  cap.scale.set(.309,.276,.275);cap.rotation.x=-.27;
  for(let strand=0;strand<4;strand++){
    const x=(strand-1.5)*.087;
    const bang=oval(head,hair,x,.14+.023*Math.abs(strand-1),.202-Math.abs(x)*.20,.084,.110,.054);
    bang.rotation.z=.39+(index%2)*.22;
  }
  for(const side of [-1,1]) oval(head,hair,side*.264,.001,-.01,.056,.123,.13);
  if(index===0 || index===2){
    const points=[];
    for(let k=0;k<=16;k++){
      const a=Math.PI*k/16;
      points.push(new THREE.Vector3(.307*Math.cos(a),.055+.255*Math.sin(a),.025+.076*Math.sin(a)));
    }
    piece(head,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),22,.017,7,false),index===0?cream:coral,0,0,0);
  }
}
export function createTryoutPlayer(parent,index) {
  const root=joint(parent,0,0,0);
  const pivot=joint(root,0,.54,0);
  const hair=clay([0x3c3031,0x51403a,0x312f32,0x65453a][index]);
  const skin=clay([0xf1bc93,0xd8a47e,0xf6c9a4,0xeab48c][index]);
  const jersey=index%2===0?teal:cream, sleeve=index%2===0?cream:teal;
  oval(pivot,deep,0,.002,0,.199,.105,.158);
  oval(pivot,jersey,0,.180,0,.210,.228,.168);
  oval(pivot,skin,0,.377,0,.093,.085,.088);
  oval(pivot,sleeve,0,.348,0,.124,.046,.106);
  numberPatch(pivot,['07','12','16','09'][index]);
  batchFittings(pivot);
  const head=joint(pivot,0,.598,0);
  face(head,index,hair,skin);
  batchFittings(head);
  const tails=[];
  const sides=index===1?[-1,1]:[index===0?-1:1];
  for(const side of sides){
    const high=index===2;
    const tie=joint(head,side*(high?.20:.265),high?.255:.127,-.088);
    oval(tie,index%2?gold:coral,0,0,0,.073,.064,.066);
    if(high){
      oval(tie,hair,side*.047,.069,-.080,.116,.118,.108);
    } else {
      const curl=oval(tie,hair,side*.069,-.074,-.046,.093,.139,.084);
      curl.rotation.z=side*.45;
      oval(tie,hair,side*.116,-.192,-.064,.074,.114,.065);
      oval(tie,index%2?gold:coral,side*.134,-.264,-.058,.046,.034,.047);
      oval(tie,hair,side*.145,-.303,-.049,.048,.063,.047);
    }
    batchFittings(tie);tails.push(tie);
  }
  const arms=[],legs=[];
  for(const side of [-1,1]){
    const upper=joint(pivot,side*.177,.278,.005);
    oval(upper,sleeve,side*.022,-.045,0,.079,.090,.077);
    oval(upper,skin,side*.035,-.102,0,.054,.081,.054);
    batchFittings(upper);
    const elbow=joint(upper,side*.035,-.151,0);
    oval(elbow,skin,0,-.032,.006,.055,.069,.056);
    oval(elbow,skin,0,-.092,.019,.058,.069,.062);
    batchFittings(elbow); arms.push({upper,elbow,side});
    const hip=joint(root,side*.104,.52,0);
    oval(hip,deep,0,-.067,0,.101,.120,.103);
    oval(hip,skin,0,-.156,0,.067,.091,.067);
    batchFittings(hip);
    const knee=joint(hip,0,-.215,0);
    oval(knee,skin,0,-.044,0,.068,.085,.067);
    oval(knee,cream,0,-.140,0,.071,.087,.071);
    oval(knee,teal,0,-.106,.001,.073,.019,.073);
    batchFittings(knee);
    const boot=joint(knee,0,-.215,0);
    oval(boot,deep,0,-.051,.038,.084,.048,.139);
    oval(boot,index%2?coral:cream,0,-.029,.043,.084,.060,.136);
    oval(boot,index%2?cream:coral,0,-.017,.101,.062,.032,.059);
    batchFittings(boot);legs.push({hip,knee,boot,side});
  }
  return {root,pivot,head,tails,arms,legs};
}

// Two-link legs keep the planted boot on the line while the hips lower into set position.
export function poseTryoutPlayer(player,ready,time,index) {
  if (player.isMiaomiao) {
    const breath = Math.sin(time * 2.7 + index * 1.23) * 0.012;
    const { Torso, Head, ArmL, ArmR, LegL, LegR, Tail } = player.bones;
    player.root.rotation.y = 0.14 + 0.42 * ready;
    player.pivot.position.set(0, breath - 0.08 * ready, 0.06 * ready);
    if (Torso) Torso.rotation.x = 0.04 + 0.46 * ready;
    if (Head) {
      Head.rotation.x = -0.34 * ready;
      Head.rotation.y = Math.sin(time * 1.5) * 0.07 * (1 - ready);
    }
    if (LegL) LegL.rotation.x = -0.45 * ready;
    if (LegR) LegR.rotation.x = 0.32 * ready;
    if (ArmL) {
      ArmL.rotation.x = -0.78 * ready;
      ArmL.rotation.z = 0.08 + 0.16 * ready;
    }
    if (ArmR) {
      ArmR.rotation.x = 0.56 * ready;
      ArmR.rotation.z = -0.08 - 0.16 * ready;
    }
    if (Tail) {
      Tail.rotation.z = Math.sin(time * 3.4) * (0.16 + 0.18 * ready);
    }
    return;
  }
  const breath=Math.sin(time*2.7+index*1.23)*.009;
  const pelvis=.512+breath-.124*ready;
  const forward=.065*ready;
  player.root.rotation.y=.16+index*.023+.43*ready;
  player.pivot.position.set(0,pelvis,forward);
  player.pivot.rotation.x=.025+.62*ready;
  player.head.rotation.x=-.39*ready;
  player.head.rotation.y=Math.sin(time*1.4+index)*.065*(1-ready);
  for(const {hip,knee,boot,side} of player.legs){
    const front=side===(index%2?-1:1);
    const footZ=(front?.194:-.202)*ready;
    const footY=.102+(front?0:.034)*ready;
    const dz=footZ-forward,drop=pelvis-footY;
    const bend=Math.acos(THREE.MathUtils.clamp(Math.hypot(dz,drop)/.43,0,1));
    hip.position.y=pelvis;hip.position.z=forward;
    hip.rotation.x=-Math.atan2(dz,drop)-bend;
    knee.rotation.x=bend*2;
    boot.rotation.x=-hip.rotation.x-knee.rotation.x+(front?0:.29)*ready;
  }
  for(const {upper,elbow,side} of player.arms){
    const leading=side===(index%2?1:-1);
    upper.rotation.set((leading?-.94:.64)*ready,0,side*(.11+.15*ready));
    elbow.rotation.x=-.27-(leading?.92:.52)*ready;
  }
  for(const tie of player.tails) tie.rotation.x=.16*Math.sin(time*3.6+index)+.42*ready;
}

export async function createMiaomiaoTryoutPlayer(parent) {
  const root = joint(parent, 0, 0, 0);
  const pivot = joint(root, 0, 0, 0);
  const bones = {};
  try {
    const gltf = await new GLTFLoader().loadAsync('./models/miaomiao-mouse.glb');
    const model = gltf.scene;
    model.traverse((obj) => {
      if (obj.isBone) {
        obj.rotation.order = 'XZY';
        bones[obj.name] = obj;
      }
      if (obj.isMesh) {
        const old = obj.material;
        if (old?.map) {
          old.map.colorSpace = THREE.SRGBColorSpace;
          old.map.anisotropy = 8;
        }
        obj.material = new THREE.MeshStandardMaterial({
          color: 0xffffff,
          map: old?.map || null,
          roughness: 0.84,
          metalness: 0.0,
          emissive: new THREE.Color(0xfffcf6),
          emissiveMap: old?.map || null,
          emissiveIntensity: 0.30,
        });
        obj.frustumCulled = false;
      }
    });
    const holder = new THREE.Group();
    holder.scale.setScalar(0.95);
    holder.add(model);
    pivot.add(holder);
    return { isMiaomiao: true, root, pivot, bones, tails: [], arms: [], legs: [] };
  } catch (e) {
    console.warn('Miaomiao GLB load fallback:', e);
    return createTryoutPlayer(parent, 0);
  }
}