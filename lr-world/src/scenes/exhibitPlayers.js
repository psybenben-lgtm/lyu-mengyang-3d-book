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


const MODEL_FILES = {
  v1: './models/sigismondi-player-v1.glb',
  v2: './models/sigismondi-player-v2.glb',
  lyu: './models/lyu.glb',
  lion: './models/brava-lion.glb',
  rabbit: './models/brava-rabbit.glb',
  mouse: './models/miaomiao-mouse.glb',
  player_v2: './models/player-v2.glb',
};

const DUMMY_BONE = () => ({ rotation: { x: 0, y: 0, z: 0, set() {} } });

export async function player(parent, version, height) {
  const root = new THREE.Group();
  parent.add(root);
  const url = MODEL_FILES[version] || `./models/sigismondi-player-${version}.glb`;
  const model = await loadPlayerModel(url);
  root.add(model);
  model.scale.setScalar(height);
  if (version === 'lyu') model.rotation.y = -Math.PI / 2;

  const skin = model.getObjectByProperty('isSkinnedMesh', true);
  if (skin?.material) skin.material.emissiveIntensity = 0.22;
  const bone = (name) => skin?.skeleton?.getBoneByName(name) || DUMMY_BONE();
  const isSigismondi = version === 'v1' || version === 'v2';
  const limbs = ['L', 'R'].map((suffix, i) => ({
    side: i === 0 ? 1 : -1,
    arm: bone('Arm' + suffix),
    elbow: bone('Forearm' + suffix),
    hand: bone('Hand' + suffix),
    thigh: bone('Leg' + suffix),
    shin: bone('Shin' + suffix),
    boot: bone('Foot' + suffix),
  }));
  return { root, head: bone('Head'), torso: bone('Torso'), limbs, isSigismondi, version };
}

export function pose(p, x, z, y, yaw, lean, stride, arms, tilt = 0) {
  p.root.position.set(x, 0.40 + y, z);
  p.root.rotation.set(lean, yaw, tilt, 'YXZ');
  if (p.isSigismondi) {
    for (const { side, arm, elbow, thigh, shin, boot } of p.limbs) {
      arm.rotation.set(0.17 * side * stride, 0.53 * stride - side * 0.20 * arms, side * (0.83 * arms - 0.57), 'YXZ');
      elbow.rotation.set(0, -side * (0.21 + 0.14 * arms), side * 0.09 * arms);
      thigh.rotation.x = side * stride;
      shin.rotation.x = Math.max(0, side * stride) * 0.58;
      boot.rotation.x = -0.35 * shin.rotation.x;
    }
  } else {
    for (const { side, arm, thigh, boot } of p.limbs) {
      arm.rotation.set(-0.68 * stride - arms * 0.92, 0, side * (0.06 + arms * 0.18), 'XZY');
      thigh.rotation.x = -side * stride * 0.85;
      boot.rotation.x = Math.max(0, side * stride) * 0.34;
    }
  }
  p.head.rotation.x = -lean * 0.35;
}