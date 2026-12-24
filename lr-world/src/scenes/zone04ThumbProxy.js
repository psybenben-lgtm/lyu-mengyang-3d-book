// ============================================================================
// 04 远征列车北弧 · 远/中景独立缩略展示模型代理（zone04ThumbProxy.js）
// 远景鸟瞰及自由探索靠近前仅显示轻量化新版缩略 GLB 底座（带柔和地面投影），
// 触发近景交互聚焦后平滑淡出并切换为各自完整实机交互展区。
// ============================================================================
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

export const THUMB_MODEL_URLS = {
  recruit: './models/thumb_recruit.glb',
  star_cup: './models/thumb_star_cup.glb',
  italy_flip: './models/thumb_italy_flip.glb',
  lamasia_2026: './models/thumb_lamasia_2026.glb',
  pitch: './models/thumb_pitch.glb',
  espanyol_2026: './models/thumb_espanyol_2026.glb',
  porta_festa: './models/thumb_porta_festa.glb',
  surf_cup: './models/thumb_surf_cup.glb',
};

const loader = new GLTFLoader();
loader.setMeshoptDecoder(MeshoptDecoder);

export async function createZone04ThumbProxy(
  scene,
  { id, x = 0, z = 0, rotDeg = 0, thumbScale = 1.48 } = {},
) {
  const url = THUMB_MODEL_URLS[id];
  const root = new THREE.Group();
  root.name = `Zone04Thumb_${id}`;
  root.position.set(x, 0, z);
  root.rotation.y = THREE.MathUtils.degToRad(-(rotDeg || 0));

  const body = new THREE.Group();
  body.scale.setScalar(thumbScale);
  root.add(body);

  const hitR = 1.15 * thumbScale;
  const hitMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(hitR, hitR, 2.5, 16),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitMesh.position.y = 1.2;
  hitMesh.userData.zone04ThumbId = id;
  hitMesh.userData.studioRef = { cat: 'sceneryProps', id: `thumb_${id}` };
  root.add(hitMesh);

  scene.add(root);

  if (url) {
    try {
      const gltf = await loader.loadAsync(url);
      const model = gltf.scene;
      model.traverse((obj) => {
        if (!obj.isMesh) return;
        const old = obj.material;
        const mats = Array.isArray(old) ? old : [old];
        const nextMats = mats.map((m) => {
          if (!m) return m;
          if (m.map) {
            m.map.colorSpace = THREE.SRGBColorSpace;
            m.map.anisotropy = 8;
          }
          const hasVertexColors = Boolean(m.vertexColors || obj.geometry?.attributes?.color);
          return new THREE.MeshStandardMaterial({
            color: m.color ? m.color.clone() : new THREE.Color(0xffffff),
            map: m.map || null,
            vertexColors: hasVertexColors,
            roughness: THREE.MathUtils.clamp(m.roughness ?? 0.82, 0.68, 0.90),
            metalness: m.metalness ? Math.min(m.metalness, 0.32) : 0.0,
            emissive: m.emissive ? m.emissive.clone() : new THREE.Color(0xfffaf0),
            emissiveMap: m.map || null,
            emissiveIntensity: m.map ? 0.16 : 0.03,
            transparent: Boolean(m.transparent),
            opacity: m.opacity ?? 1,
            side: m.side ?? THREE.FrontSide,
          });
        });
        obj.material = Array.isArray(old) ? nextMats : nextMats[0];
        obj.castShadow = true;
        obj.receiveShadow = true;
        obj.frustumCulled = false;
        obj.userData.zone04ThumbId = id;
        obj.userData.studioRef = { cat: 'sceneryProps', id: `thumb_${id}` };
      });

      // 以底座（Slot_Base / Base_PineRim）底部或整体包围盒底部严格贴地 y = 0
      model.updateMatrixWorld(true);
      const baseNode =
        model.getObjectByName('Base_PineRim') ||
        model.getObjectByName('Slot_Base') ||
        model;
      const box = new THREE.Box3().setFromObject(baseNode);
      if (!box.isEmpty()) {
        model.position.y -= box.min.y;
      }
      body.add(model);
    } catch (err) {
      console.warn(`Zone04 thumb GLB load error (${id}):`, err);
    }
  }

  let curAlpha = 1;
  let userScaleMul = 1;
  const setVisibilityFactor = (alpha = 1) => {
    curAlpha = THREE.MathUtils.clamp(alpha, 0, 1);
    root.visible = curAlpha > 0.02 && !root.userData.studioHidden;
    hitMesh.visible = curAlpha > 0.5 && !root.userData.studioHidden;
    const s = thumbScale * userScaleMul * (0.04 + 0.96 * curAlpha);
    body.scale.setScalar(s);
    body.position.y = (curAlpha - 1) * 0.45;
  };
  return {
    id,
    root,
    body,
    hitMesh,
    baseScale: thumbScale,
    get alpha() { return curAlpha; },
    setPosition(nx, nz, nRotDeg) {
      root.position.x = nx;
      root.position.z = nz;
      if (typeof nRotDeg === 'number') {
        root.rotation.y = THREE.MathUtils.degToRad(-nRotDeg);
      }
    },
    setScale(mul = 1) {
      userScaleMul = Math.max(0.15, Number(mul) || 1);
      setVisibilityFactor(curAlpha);
    },
    setVisibilityFactor,
  };
}
