import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneSkeleton } from 'three/addons/utils/SkeletonUtils.js';

const playerSources = new Map();
async function loadPlayerModel(url) {
  if (!playerSources.has(url)) {
    playerSources.set(url, new GLTFLoader().loadAsync(url).catch(error => {
      playerSources.delete(url);
      throw error;
    }));
  }
  const { scene } = await playerSources.get(url);
  const model = cloneSkeleton(scene);
  model.traverse(part => {
    if (!part.isMesh) return;
    const map = part.material.map;
    if (map) {
      map.colorSpace = THREE.SRGBColorSpace;
      map.anisotropy = 8;
    }
    part.material = new THREE.MeshStandardMaterial({
      color: 0xffffff, map, roughness: .86, metalness: 0,
      emissive: 0xfffcf6, emissiveMap: map, emissiveIntensity: .38,
    });
    part.frustumCulled = false;
  });
  return model;
}


export async function player(parent, version, height) {
  const root = new THREE.Group();
  parent.add(root);
  const model = await loadPlayerModel('./models/sigismondi-player-'+version+'.glb');
  root.add(model);
  model.scale.setScalar(height);
  const skin = model.getObjectByProperty('isSkinnedMesh',true);
  skin.material.emissiveIntensity = .13;
  const bone = name => skin.skeleton.getBoneByName(name);
  const limbs = ['L','R'].map((suffix,i) => ({
    side: i === 0 ? 1 : -1,
    arm: bone('Arm'+suffix), elbow: bone('Forearm'+suffix),
    thigh: bone('Leg'+suffix), shin: bone('Shin'+suffix), boot: bone('Foot'+suffix),
  }));
  return { root, head: bone('Head'), limbs };
}
export function pose(p, x,z,y,yaw, lean, stride, arms, tilt=0) {
  p.root.position.set(x,.40+y,z);
  p.root.rotation.set(lean,yaw,tilt,'YXZ');
  for (const {side,arm,elbow,thigh,shin,boot} of p.limbs) {
    arm.rotation.set(.17*side*stride, .53*stride-side*.20*arms, side*(.83*arms-.57),'YXZ');
    elbow.rotation.set(0,-side*(.21+.14*arms),side*.09*arms);
    thigh.rotation.x=side*stride;
    shin.rotation.x=Math.max(0,side*stride)*.58;
    boot.rotation.x=-.35*shin.rotation.x;
  }
  p.head.rotation.x=-lean*.35;
}