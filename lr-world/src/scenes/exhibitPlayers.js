import * as THREE from 'three';
import { loadPlayerModel } from '../character.js';

const MODEL_FILES = {
  kuang: 'kuang-header',
  v1: 'sigismondi-player-v1',
  v2: 'sigismondi-player-v2',
  lyu: 'lyu',
  lion: 'brava-lion',
  rabbit: 'brava-rabbit',
  mouse: 'miaomiao-mouse',
  player_v2: 'player-v2',
};

const DUMMY_BONE = () => ({ rotation: { x: 0, y: 0, z: 0, set() {} } });

export async function player(parent, version, height) {
  const root = new THREE.Group();
  parent.add(root);
  const file = MODEL_FILES[version] || ('sigismondi-player-' + version);
  const model = await loadPlayerModel('./models/' + file + '.glb');
  root.add(model);
  model.scale.setScalar(height);
  if (version === 'lyu') model.rotation.y = -Math.PI / 2;
  const skin = model.getObjectByProperty('isSkinnedMesh', true);
  if (skin?.material) {
    if (version === 'kuang') skin.material.vertexColors = true;
    skin.material.emissiveIntensity = version === 'kuang' ? 0 : (version === 'v1' || version === 'v2' ? 0.13 : 0.22);
  }
  const bone = (name) => skin?.skeleton?.getBoneByName(name) || DUMMY_BONE();
  const isSigismondi = version === 'v1' || version === 'v2' || version === 'kuang';
  const limbs = ['L', 'R'].map((suffix, i) => ({
    side: i === 0 ? 1 : -1,
    arm: bone('Arm' + suffix), elbow: bone('Forearm' + suffix),
    thigh: bone('Leg' + suffix), shin: bone('Shin' + suffix), boot: bone('Foot' + suffix),
  }));
  return { root, head: bone('Head'), limbs, isSigismondi, version };
}
export function pose(p, x, z, y, yaw, lean, stride, arms, tilt = 0) {
  p.root.position.set(x, 0.40 + y, z);
  p.root.rotation.set(lean, yaw, tilt, 'YXZ');
  if (p.isSigismondi !== false) {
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
