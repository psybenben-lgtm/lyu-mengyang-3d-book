// ============================================================================
// externalModelLoader.js — 外部 .glb / .gltf 拖拽解析与 IndexedDB 本地持久化
// 规范约定：推荐单文件 .glb（内嵌贴图，Y 轴朝上），解析后自动水平居中、y=0 贴地、
// 并在极端过大/过小时自动归一化至适配高度，所有子网格默认开启阴影。
// ============================================================================
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { assembleExternalModelProtocol } from './externalModelProtocol.js';

const DB_NAME = 'lr_studio_glb_db';
const STORE_NAME = 'models';
const loader = new GLTFLoader();
loader.setMeshoptDecoder(MeshoptDecoder);

function openDb() {
  return new Promise((resolve) => {
    if (typeof indexedDB === 'undefined') {
      resolve(null);
      return;
    }
    try {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch (_) {
      resolve(null);
    }
  });
}

export async function saveGlbBuffer(id, fileName, arrayBuffer) {
  const db = await openDb();
  if (!db) return false;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put({
        id,
        fileName: fileName || `${id}.glb`,
        buffer: arrayBuffer,
        savedAt: Date.now(),
      });
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    } catch (_) {
      resolve(false);
    }
  });
}

export async function loadGlbBuffer(id) {
  const db = await openDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(id);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => resolve(null);
    } catch (_) {
      resolve(null);
    }
  });
}

export async function deleteGlbBuffer(id) {
  const db = await openDb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch (_) {
      resolve();
    }
  });
}

export async function clearAllGlbBuffers() {
  const db = await openDb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch (_) {
      resolve();
    }
  });
}

export function parseGlbArrayBuffer(arrayBuffer, { targetMaxHeight = 2.4, castShadow = false } = {}) {
  return new Promise((resolve, reject) => {
    loader.parse(
      arrayBuffer,
      '',
      (gltf) => {
        const raw = gltf.scene || gltf.scenes?.[0];
        if (!raw) {
          reject(new Error('GLB 文件中未找到有效 3D 场景节点'));
          return;
        }
        const wrapper = new THREE.Group();
        raw.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(raw);
        const origSize = new THREE.Vector3();
        const center = new THREE.Vector3();
        box.getSize(origSize);
        box.getCenter(center);

        const maxDim = Math.max(origSize.x, origSize.y, origSize.z, 0.001);
        let normScale = 1.0;
        if (maxDim < 0.25 || maxDim > 10.0) {
          normScale = targetMaxHeight / maxDim;
        }
        raw.scale.multiplyScalar(normScale);
        raw.updateMatrixWorld(true);

        const scaledBox = new THREE.Box3().setFromObject(raw);
        const scaledCenter = new THREE.Vector3();
        scaledBox.getCenter(scaledCenter);
        raw.position.set(-scaledCenter.x, -scaledBox.min.y, -scaledCenter.z);

        raw.traverse((o) => {
          if (o.isMesh) {
            o.castShadow = Boolean(castShadow);
            o.receiveShadow = true;
          }
        });
        wrapper.add(raw);
        const controller = assembleExternalModelProtocol(wrapper, raw, gltf);
        resolve({ group: wrapper, origSize, controller });
      },
      (err) => reject(err instanceof Error ? err : new Error(String(err || 'GLB parse failed')))
    );
  });
}

export async function loadGlbFromUrl(url, opts = {}) {
  const resp = await fetch(url);
  if (!resp.ok) throw new Error(`HTTP ${resp.status} loading ${url}`);
  const buf = await resp.arrayBuffer();
  return parseGlbArrayBuffer(buf, opts);
}
