// ============================================================================
// studioInspector.js — 伴随式 3D 全粒度造景排布台 & 外部 .glb 拖拽导入器
// 默认 0 UI 污染：按 F2 或 URL 携带 ?studio=1 呼出。
// V10.4 升级：
//   - 明确未保存红点 / 按钮状态提示 + Ctrl+S / 点击保存顶部绿色成功大横幅反馈
//   - 造景小仓库与导入模型默认生成于当前相机画面正中心地面位置并高亮选中
//   - 支持像 PS 拖图一样将本地 .glb/.gltf 直接拖入网页实时预览、拖拽与持久化
//   - 暴露 window.__LR_STUDIO__.importGLBUrl(url, opts) 网页编程导入接口
// ============================================================================
import * as THREE from 'three';
import {
  DEFAULT_MANIFEST,
  saveManifestOverrides,
  clearManifestOverrides,
} from '../config/bookManifest.js';
import { WAREHOUSE_CATALOG, createWarehousePropMesh } from './propWarehouse.js';
import {
  saveGlbBuffer,
  loadGlbBuffer,
  deleteGlbBuffer,
  clearAllGlbBuffers,
  parseGlbArrayBuffer,
  loadGlbFromUrl,
} from './externalModelLoader.js';

const FONT_STACK = '"ZCOOL KuaiLe","PingFang SC","Microsoft YaHei",sans-serif';

function round1(v) {
  return Math.round(Number(v || 0) * 10) / 10;
}

function round2(v) {
  return Math.round(Number(v || 0) * 100) / 100;
}

function degToRad(d) {
  return THREE.MathUtils.degToRad(d || 0);
}

export function mountStudioInspector({
  manifest,
  registry,
  scene,
  getActiveCamera,
  setOverviewMode,
  isOverviewMode,
  getOverviewTarget,
  getViewportCenterGround,
  onSyncSeaBay,
  getCamRig,
  onPreviewStageCam,
  isHubWorldVisible = () => true,
  onAfterApplyLayout,
  onCustomPropRemoved,
}) {
  const isStudioUrl =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('studio') === '1';
  const skipLocalOverrides =
    typeof window !== 'undefined' &&
    (() => {
      const p = new URLSearchParams(window.location.search);
      return p.has('qa') && p.get('studio') !== '1';
    })();

  let visible = isStudioUrl;
  if (typeof window !== 'undefined') window.__STUDIO_OPEN__ = () => visible;
  let dragEnabled = true;
  let previewingCam = false;
  let currentCat = 'stages';
  let currentId = manifest.stages[0]?.id || '';
  let draggingTarget = null;
  let hasUnsavedChanges = false;

  const raycaster = new THREE.Raycaster();
  const pointerNDC = new THREE.Vector2();
  const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const hitPt = new THREE.Vector3();

  if (!registry.customProps) registry.customProps = new Map();
  const studioCustomRoot = new THREE.Group();
  studioCustomRoot.name = 'StudioCustomProps';
  scene?.add(studioCustomRoot);

  // ---- 1. 采集全部层级初始坐标基准，支持单个精确还原 ----
  const initialStates = new Map();
  const keyOf = (cat, id) => `${cat}:${id}`;

  (DEFAULT_MANIFEST.stages || []).forEach((s) => {
    initialStates.set(keyOf('stages', s.id), {
      x: s.x,
      z: s.z,
      rotDeg: s.rotDeg || 0,
      scale: s.scale ?? 1.0,
      hidden: false,
      focusRadius: s.focusRadius ?? 6.0,
      cam: {
        pitchDeg: s.cam?.pitchDeg ?? 44,
        yawDeg: s.cam?.yawDeg ?? -30,
        zoom: s.cam?.zoom ?? 1.08,
        blend: s.cam?.blend ?? 0.6,
      },
    });
  });
  (DEFAULT_MANIFEST.outfitStations || []).forEach((o) => {
    initialStates.set(keyOf('outfitStations', o.id), { x: o.x, z: o.z, rotDeg: o.rotDeg || 0, scale: 1.0, hidden: false });
  });
  if (DEFAULT_MANIFEST.seaBay) {
    initialStates.set(keyOf('seaBay', 'sea_bay'), {
      x: DEFAULT_MANIFEST.seaBay.cx,
      z: DEFAULT_MANIFEST.seaBay.cz,
      rotDeg: DEFAULT_MANIFEST.seaBay.bayRadius ?? 20.0,
      scale: 1.0,
      hidden: false,
    });
  }
  (DEFAULT_MANIFEST.standees || []).forEach((s) => {
    initialStates.set(keyOf('standees', s.id), { x: s.x, z: s.z, rotDeg: 0, scale: 1.0, hidden: false });
  });
  (DEFAULT_MANIFEST.decals || []).forEach((d) => {
    initialStates.set(keyOf('decals', d.id), { x: d.x, z: d.z, rotDeg: d.rotDeg || 0, scale: 1.0, hidden: false });
  });

  const stationList = [];
  if (registry.stations) {
    for (const [id, st] of registry.stations.entries()) {
      const rec = {
        id,
        title: st.title || id,
        x: st.initX ?? st.stGrp?.position.x ?? 0,
        z: st.initZ ?? st.stGrp?.position.z ?? 0,
        rotDeg: st.initRotDeg ?? 0,
        scale: 1.0,
        hidden: false,
        initX: st.initX ?? st.stGrp?.position.x ?? 0,
        initZ: st.initZ ?? st.stGrp?.position.z ?? 0,
        initRotDeg: st.initRotDeg ?? 0,
        initScale: 1.0,
      };
      stationList.push(rec);
      initialStates.set(keyOf('stations', id), { x: rec.initX, z: rec.initZ, rotDeg: rec.initRotDeg, scale: 1.0, hidden: false });
    }
  }

  const groundTitleList = [];
  if (registry.groundTitles) {
    for (const [id, gt] of registry.groundTitles.entries()) {
      const rec = {
        id,
        title: gt.title || id,
        x: gt.initX ?? gt.x ?? 0,
        z: gt.initZ ?? gt.z ?? 0,
        rotDeg: gt.initRotDeg ?? gt.rotDeg ?? 0,
        scale: gt.initScale ?? 1.0,
        hidden: false,
        initX: gt.initX ?? gt.x ?? 0,
        initZ: gt.initZ ?? gt.z ?? 0,
        initRotDeg: gt.initRotDeg ?? gt.rotDeg ?? 0,
        initScale: gt.initScale ?? 1.0,
      };
      groundTitleList.push(rec);
      initialStates.set(keyOf('groundTitles', id), { x: rec.initX, z: rec.initZ, rotDeg: rec.initRotDeg, scale: rec.initScale, hidden: false });
    }
  }

  const sceneryPropList = [];
  if (registry.sceneryProps) {
    for (const [id, sp] of registry.sceneryProps.entries()) {
      const rec = {
        id,
        title: sp.title || id,
        x: sp.initX ?? sp.x ?? 0,
        z: sp.initZ ?? sp.z ?? 0,
        rotDeg: sp.initRotDeg ?? sp.rotDeg ?? 0,
        scale: sp.initScale ?? 1.0,
        hidden: false,
        initX: sp.initX ?? sp.x ?? 0,
        initZ: sp.initZ ?? sp.z ?? 0,
        initRotDeg: sp.initRotDeg ?? sp.rotDeg ?? 0,
        initScale: sp.initScale ?? 1.0,
      };
      sceneryPropList.push(rec);
      initialStates.set(keyOf('sceneryProps', id), { x: rec.initX, z: rec.initZ, rotDeg: rec.initRotDeg, scale: rec.initScale, hidden: false });
    }
  }

  const customPropList = Array.isArray(manifest.customProps) ? [...manifest.customProps] : [];
  manifest.customProps = customPropList;

  const tagObjTree = (obj, cat, id) => {
    if (!obj) return;
    obj.traverse?.((o) => {
      if (!o.userData.studioRef) o.userData.studioRef = { cat, id };
    });
  };
  registry.stages?.forEach((inst, id) => {
    if (id !== 'expedition' && id !== 'sea_bay') tagObjTree(inst.root || inst.group, 'stages', id);
  });
  registry.outfitStations?.forEach((entry, id) => {
    tagObjTree(entry.station?.root, 'outfitStations', id);
    tagObjTree(entry.backdrop?.root, 'outfitStations', id);
  });
  registry.standees?.forEach((obj, id) => tagObjTree(obj?.group || obj, 'standees', id));
  registry.decals?.forEach((obj, id) => tagObjTree(obj?.holder || obj?.mesh || obj, 'decals', id));

  // ---- 2. 3D 选中高亮光环（仅 Studio 打开时可见）----
  const selGroup = new THREE.Group();
  selGroup.name = 'StudioSelectionRing';
  selGroup.visible = false;
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xF5A623,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.92,
    depthTest: false,
  });
  const selRing = new THREE.Mesh(new THREE.RingGeometry(2.35, 2.58, 48), ringMat);
  selRing.rotation.x = -Math.PI / 2;
  selRing.position.y = 0.09;
  selRing.renderOrder = 999;

  const noseGeo = new THREE.ConeGeometry(0.32, 0.72, 3);
  noseGeo.rotateX(Math.PI / 2);
  noseGeo.scale(1, 0.16, 1);
  const selNose = new THREE.Mesh(noseGeo, ringMat);
  selNose.position.set(0, 0.11, 2.95);
  selNose.renderOrder = 999;
  selGroup.add(selRing, selNose);
  scene?.add(selGroup);

  // ---- 3. 视口中心落点与全层级数据同步 ----
  function getSpawnGroundPoint(clientX = null, clientY = null) {
    let pt = null;
    const cam = getActiveCamera?.();
    if (clientX !== null && clientY !== null && cam) {
      pointerNDC.x = (clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      pointerNDC.y = -(clientY / Math.max(1, window.innerHeight)) * 2 + 1;
      raycaster.setFromCamera(pointerNDC, cam);
      if (raycaster.ray.intersectPlane(groundPlane, hitPt)) {
        pt = { x: hitPt.x, z: hitPt.z };
      }
    }
    if (!pt && getViewportCenterGround) {
      pt = getViewportCenterGround();
    }
    if (!pt && cam) {
      pointerNDC.set(0, 0);
      raycaster.setFromCamera(pointerNDC, cam);
      if (raycaster.ray.intersectPlane(groundPlane, hitPt)) {
        pt = { x: hitPt.x, z: hitPt.z };
      }
    }
    if (!pt) {
      const ov = isOverviewMode?.() ? getOverviewTarget?.() : null;
      pt = { x: ov?.x ?? 0, z: ov?.z ?? 8 };
    }
    let sx = THREE.MathUtils.clamp(round1(pt.x), -50, 50);
    let sz = THREE.MathUtils.clamp(round1(pt.z), -50, 50);
    // 若同一处已有自建件，轻微错开 0.8u 防止重叠失踪
    for (let k = 0; k < 8; k++) {
      const clash = customPropList.some((cp) => Math.hypot((cp.x ?? 0) - sx, (cp.z ?? 0) - sz) < 0.7);
      if (!clash) break;
      const a = k * 0.9;
      sx = round1(sx + Math.cos(a) * 0.9);
      sz = round1(sz + Math.sin(a) * 0.9);
    }
    return { x: sx, z: sz };
  }

  function popInGroup(group, targetScale = 1.0) {
    if (!group) return;
    const s0 = performance.now();
    function tick(now) {
      const u = Math.min(1, (now - s0) / 260);
      const ease = 1 + 1.4 * Math.pow(u - 1, 3) + 0.4 * Math.pow(u - 1, 2);
      group.scale.setScalar(Math.max(0.15, targetScale * ease));
      if (u < 1) requestAnimationFrame(tick);
      else group.scale.setScalar(targetScale);
    }
    requestAnimationFrame(tick);
  }

  function getItemsForCategory(cat) {
    if (cat === 'seaBay') return manifest.seaBay ? [manifest.seaBay] : [];
    if (cat === 'stations') return stationList;
    if (cat === 'groundTitles') return groundTitleList;
    if (cat === 'sceneryProps') return sceneryPropList;
    if (cat === 'customProps') return customPropList;
    return manifest[cat] || [];
  }

  function getItemCoords(cat, item) {
    if (!item) return { x: 0, z: 0, rotDeg: 0, scale: 1, r: 2.0 };
    if (cat === 'seaBay') {
      return {
        x: item.cx ?? 45.2,
        z: item.cz ?? 35.8,
        rotDeg: item.bayRadius ?? 20.0,
        scale: 1,
        r: (item.bayRadius ?? 20.0) * 0.85,
      };
    }
    const w = item.footprint?.w || item.width || 2.8;
    const d = item.footprint?.d || item.width || 2.8;
    const defaultR = cat === 'stages' ? Math.max(2.4, Math.hypot(w * 0.5, d * 0.5)) : 1.75;
    return {
      x: item.x ?? 0,
      z: item.z ?? 0,
      rotDeg: item.rotDeg ?? 0,
      scale: item.scale ?? 1.0,
      r: defaultR * (item.scale ?? 1.0),
    };
  }

  function setItemXY(cat, item, nx, nz) {
    if (cat === 'seaBay') {
      item.cx = round1(nx);
      item.cz = round1(nz);
    } else {
      item.x = round1(nx);
      item.z = round1(nz);
    }
  }

  function disposeCustomGroup(group, id = null) {
    if (!group) return;
    try {
      group.userData?.interactiveController?.dispose?.();
    } catch (_) {}
    if (id) {
      onCustomPropRemoved?.(id);
    }
  }

  function mountPreparedCustomGroup(spec, group) {
    if (!spec?.id || !group) return null;
    const prev = registry.customProps.get(spec.id);
    if (prev) {
      disposeCustomGroup(prev, spec.id);
      studioCustomRoot.remove(prev);
    }
    group.position.set(spec.x ?? 0, 0, spec.z ?? 0);
    group.rotation.y = -degToRad(spec.rotDeg || 0);
    group.scale.setScalar(spec.scale ?? 1.0);
    group.visible = !spec.hidden;
    group.userData?.interactiveController?.setId?.(spec.id);
    group.traverse((o) => {
      o.userData.studioRef = { cat: 'customProps', id: spec.id };
      o.userData.customPropId = spec.id;
    });
    studioCustomRoot.add(group);
    registry.customProps.set(spec.id, group);
    return group;
  }

  function spawnCustomPropGroup(spec) {
    if (!spec?.id || !spec?.type) return null;
    if (registry.customProps.has(spec.id)) {
      return registry.customProps.get(spec.id);
    }
    if (spec.type === 'external_glb') return null; // 外部 GLB 由异步 loadGlbBuffer 挂载
    const group = createWarehousePropMesh(spec.type);
    return mountPreparedCustomGroup(spec, group);
  }

  function syncLiveObject(cat, item) {
    if (!item) return;
    if (cat === 'stages') {
      const obj = registry.stages?.get(item.id);
      if (obj) {
        obj.cx = item.x;
        obj.cz = item.z;
        if (item.id === 'expedition') {
          // 远征列车环线根节点必须锚定世界原点 (0,0,0)，(x,z) 仅代表北侧焦点锚点
          if (obj.root) {
            obj.root.position.set(0, 0, 0);
            obj.root.rotation.y = 0;
          }
          return;
        }
        if (typeof obj.setPosition === 'function') {
          obj.setPosition(item.x, item.z, item.rotDeg);
        }
        if (typeof item.rotDeg === 'number') obj.rotY = -degToRad(item.rotDeg);
        if (typeof item.scale === 'number') {
          obj.scale = item.scale;
          if (typeof obj.setScale === 'function') {
            obj.setScale(item.scale);
          } else if (obj.house) {
            obj.house.scale.setScalar(item.scale);
          } else if (obj.root) {
            obj.root.scale.setScalar(item.scale);
          }
        }
        if (obj.root && typeof obj.setPosition !== 'function') {
          obj.root.position.set(item.x, 0, item.z);
          if (typeof obj.rotY === 'number') obj.root.rotation.y = obj.rotY;
        }
        obj.root?.updateMatrixWorld?.(true);
        obj.syncColliders?.(obj.state === 'building' || obj.state === 'ready');
      }
    } else if (cat === 'stations') {
      const st = registry.stations?.get(item.id);
      if (st?.stGrp) {
        const sc = item.scale ?? 1.0;
        const hidden = Boolean(item.hidden);
        st.stGrp.position.set(item.x, 0, item.z);
        st.stGrp.rotation.y = -degToRad(item.rotDeg || 0);
        st.stGrp.scale.setScalar(sc);
        st.stGrp.userData.studioScale = sc;
        st.stGrp.userData.studioHidden = hidden;
        st.stGrp.visible = !hidden;
        st.hit?.position.set(item.x, 1.2, item.z);
      }
    } else if (cat === 'groundTitles') {
      const gt = registry.groundTitles?.get(item.id);
      if (gt?.mesh) {
        gt.mesh.position.set(item.x, gt.mesh.position.y, item.z);
        gt.mesh.rotation.y = -degToRad(item.rotDeg || 0);
        gt.mesh.scale.setScalar(item.scale ?? 1.0);
        gt.mesh.visible = !item.hidden;
      }
    } else if (cat === 'sceneryProps') {
      const sp = registry.sceneryProps?.get(item.id);
      if (typeof sp?.syncTransform === 'function') {
        sp.syncTransform(item);
      } else if (sp?.group) {
        sp.group.position.set(item.x, 0, item.z);
        sp.group.rotation.y = -degToRad(item.rotDeg || 0);
        sp.group.scale.setScalar(item.scale ?? 1.0);
        sp.group.visible = !item.hidden;
      }
    } else if (cat === 'customProps') {
      const group = registry.customProps.get(item.id) || spawnCustomPropGroup(item);
      if (group) {
        group.position.set(item.x, 0, item.z);
        group.rotation.y = -degToRad(item.rotDeg || 0);
        group.scale.setScalar(item.scale ?? 1.0);
        group.visible = !item.hidden;
      }
    } else if (cat === 'outfitStations') {
      const entry = registry.outfitStations?.get(item.id);
      const rotY = -degToRad(item.rotDeg || 0);
      if (entry?.station) {
        entry.station.x = item.x;
        entry.station.z = item.z;
        if (entry.station.root) {
          entry.station.root.position.set(item.x, 0, item.z);
          entry.station.root.rotation.y = rotY;
        }
      }
      if (entry?.backdrop) {
        entry.backdrop.cx = item.x - Math.sin(rotY) * 1.15;
        entry.backdrop.cz = item.z - Math.cos(rotY) * 1.15;
        entry.backdrop.rotY = rotY;
        if (entry.backdrop.root) {
          entry.backdrop.root.position.set(entry.backdrop.cx, 0, entry.backdrop.cz);
          entry.backdrop.root.rotation.y = rotY;
        }
      }
    } else if (cat === 'seaBay') {
      onSyncSeaBay?.(manifest.seaBay);
    } else if (cat === 'standees') {
      const obj = registry.standees?.get(item.id);
      if (obj) {
        const sc = item.scale ?? 1.0;
        const rotOffset = -degToRad(item.rotDeg || 0);
        const hidden = !!item.hidden;
        obj.x = item.x;
        obj.z = item.z;
        obj.rotOffset = rotOffset;
        obj.baseScale = sc;
        obj.hidden = hidden;
        const grp = obj.group || (obj.isObject3D ? obj : null);
        if (grp) {
          grp.position.set(item.x, grp.position.y || 0, item.z);
          grp.rotation.y = (obj.camYaw ?? 0) + rotOffset;
          grp.scale.setScalar(sc);
          grp.visible = isHubWorldVisible() && !hidden;
          grp.userData.studioHidden = hidden;
        }
        if (obj.collider) {
          obj.collider.x = item.x;
          obj.collider.z = item.z;
          obj.collider.r = (obj.baseColliderR || obj.collider.r) * sc;
          obj.collider.enabled = !hidden;
        }
      }
    } else if (cat === 'decals') {
      const obj = registry.decals?.get(item.id);
      if (obj) {
        const sc = item.scale ?? 1.0;
        const baseRot = -degToRad(item.rotDeg || 0);
        const hidden = !!item.hidden;
        obj.x = item.x;
        obj.z = item.z;
        obj.baseRot = baseRot;
        obj.baseScale = sc;
        obj.hidden = hidden;
        const holder = obj.holder || (obj.isObject3D ? obj : null);
        if (holder) {
          holder.position.set(item.x, holder.position.y || 0.002, item.z);
          holder.rotation.y = baseRot;
          holder.scale.set(sc, 1, sc);
          holder.visible = isHubWorldVisible() && !hidden;
          holder.userData.studioHidden = hidden;
        }
        if (obj.mesh) {
          obj.mesh.visible = isHubWorldVisible() && !hidden;
        }
      }
    }
  }

  async function uploadGlbToDisk(id, fileName, arrayBuffer) {
    try {
      const ext = String(fileName || '').toLowerCase().endsWith('.gltf') ? '.gltf' : '.glb';
      const resp = await fetch(`/__studio/upload-glb?id=${encodeURIComponent(id)}&ext=${encodeURIComponent(ext)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/octet-stream' },
        body: arrayBuffer,
      });
      if (!resp.ok) return null;
      const data = await resp.json();
      return data?.ok && data?.url ? data.url : null;
    } catch (_) {
      return null;
    }
  }

  async function restoreCustomProp(cp) {
    if (!cp?.id || !cp?.type) return;
    if (cp.type !== 'external_glb') {
      spawnCustomPropGroup(cp);
      return;
    }
    if (cp.url) {
      try {
        const { group } = await loadGlbFromUrl(cp.url);
        mountPreparedCustomGroup(cp, group);
        return;
      } catch (_) {}
    }
    const rec = await loadGlbBuffer(cp.id);
    if (!rec?.buffer) return;
    try {
      const { group } = await parseGlbArrayBuffer(rec.buffer);
      mountPreparedCustomGroup(cp, group);
    } catch (_) {}
  }

  function syncGranularManifestToStore() {
    const collectDiffs = (cat, list) =>
      list
        .filter((it) => {
          const base = initialStates.get(keyOf(cat, it.id));
          if (!base) return true;
          return (
            round1(it.x) !== round1(base.x) ||
            round1(it.z) !== round1(base.z) ||
            round1(it.rotDeg || 0) !== round1(base.rotDeg || 0) ||
            round2(it.scale ?? 1) !== round2(base.scale ?? 1) ||
            !!it.hidden
          );
        })
        .map((it) => ({
          id: it.id,
          x: round2(it.x),
          z: round2(it.z),
          rotDeg: round1(it.rotDeg || 0),
          scale: round2(it.scale ?? 1.0),
          ...(it.hidden ? { hidden: true } : {}),
        }));

    manifest.stations = collectDiffs('stations', stationList);
    manifest.groundTitles = collectDiffs('groundTitles', groundTitleList);
    manifest.sceneryProps = collectDiffs('sceneryProps', sceneryPropList);
    manifest.customProps = customPropList.map((it) => ({
      id: it.id,
      type: it.type,
      ...(it.fileName ? { fileName: it.fileName } : {}),
      ...(it.url ? { url: it.url } : {}),
      title: it.title,
      x: round2(it.x),
      z: round2(it.z),
      rotDeg: round1(it.rotDeg || 0),
      scale: round2(it.scale ?? 1.0),
      ...(it.hidden ? { hidden: true } : {}),
    }));
  }

  function persistManifest() {
    syncGranularManifestToStore();
    saveManifestOverrides(manifest);
  }

  const DISK_SIG_KEY = 'lyu_studio_disk_sig_v2';
  function hashLayoutText(str) {
    let h = 2166136261;
    const s = String(str || '');
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return `${s.length}:${(h >>> 0).toString(16)}`;
  }

  if (!skipLocalOverrides) {
    [
      ['stations', stationList, manifest.stations],
      ['groundTitles', groundTitleList, manifest.groundTitles],
      ['sceneryProps', sceneryPropList, manifest.sceneryProps],
    ].forEach(([cat, targetList, patchList]) => {
      if (!Array.isArray(patchList)) return;
      patchList.forEach((p) => {
        const t = targetList.find((it) => it.id === p?.id);
        if (!t) return;
        if (Number.isFinite(p.x)) t.x = p.x;
        if (Number.isFinite(p.z)) t.z = p.z;
        if (Number.isFinite(p.rotDeg)) t.rotDeg = p.rotDeg;
        if (Number.isFinite(p.scale)) t.scale = p.scale;
        if (typeof p.hidden === 'boolean') t.hidden = p.hidden;
        syncLiveObject(cat, t);
      });
    });
    (manifest.standees || []).forEach((s) => syncLiveObject('standees', s));
    (manifest.decals || []).forEach((d) => syncLiveObject('decals', d));
    customPropList.forEach((cp) => {
      restoreCustomProp(cp);
    });

    const studioMode =
      typeof location !== 'undefined' && new URLSearchParams(location.search).get('studio') === '1';
    if (studioMode) {
      const isLocalDev =
        typeof location !== 'undefined' && /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
      const hasLocalStorageOverride =
        typeof localStorage !== 'undefined' &&
        Object.keys(localStorage).some((k) => k.startsWith('lyu_book_manifest_overrides'));
      const prevDiskSig = typeof localStorage !== 'undefined' ? localStorage.getItem(DISK_SIG_KEY) : null;

      fetch('./studio-layout.json', { cache: 'no-store' })
        .then((r) => (r.ok ? r.text() : null))
        .then((rawText) => {
          if (!rawText) return;
          let diskData = null;
          try {
            diskData = JSON.parse(rawText);
          } catch (_) {
            return;
          }
          if (!diskData || typeof diskData !== 'object') return;
          if (diskData.version !== manifest.version) return;
          const diskSig = hashLayoutText(rawText);
          const shouldApplyDisk = !isLocalDev || !hasLocalStorageOverride || diskSig !== prevDiskSig;
          if (!shouldApplyDisk) return;

          applySnapshotObject(diskData, { resetDiffLists: true });
          try {
            localStorage.setItem(DISK_SIG_KEY, diskSig);
            if (!isLocalDev) {
              Object.keys(localStorage)
                .filter((k) => k.startsWith('lyu_book_manifest_overrides'))
                .forEach((k) => localStorage.removeItem(k));
            } else {
              persistManifest();
            }
          } catch (_) {}
          onAfterApplyLayout?.();
        })
        .catch(() => {});
    }
  }

  function updateSelectionRing() {
    if (!visible) {
      selGroup.visible = false;
      return;
    }
    const items = getItemsForCategory(currentCat);
    const item = items.find((it) => (it.id || 'sea_bay') === currentId);
    if (!item || item.hidden) {
      selGroup.visible = false;
      return;
    }
    const { x, z, rotDeg, r } = getItemCoords(currentCat, item);
    selGroup.visible = true;
    selGroup.position.set(x, 0, z);
    selGroup.rotation.y = currentCat === 'seaBay' ? 0 : -degToRad(rotDeg || 0);
    const s = Math.max(0.45, r / 2.45);
    selRing.scale.setScalar(s);
    selNose.position.z = 2.65 * s;
    selNose.visible = currentCat !== 'seaBay';
  }

  function buildCompactSnapshot() {
    syncGranularManifestToStore();
    return {
      version: manifest.version,
      seaBay: {
        cx: round2(manifest.seaBay?.cx),
        cz: round2(manifest.seaBay?.cz),
        bayRadius: round2(manifest.seaBay?.bayRadius),
      },
      stages: (manifest.stages || []).map((s) => ({
        id: s.id,
        x: round2(s.x),
        z: round2(s.z),
        rotDeg: round1(s.rotDeg || 0),
        scale: round2(s.scale ?? 1.0),
        focusRadius: round1(s.focusRadius ?? 6.0),
        cam: {
          pitchDeg: round1(s.cam?.pitchDeg ?? 44),
          yawDeg: round1(s.cam?.yawDeg ?? -30),
          zoom: round2(s.cam?.zoom ?? 1.08),
          blend: round2(s.cam?.blend ?? 0.6),
        },
      })),
      outfitStations: (manifest.outfitStations || []).map((o) => ({
        id: o.id, x: round2(o.x), z: round2(o.z), rotDeg: round1(o.rotDeg || 0),
      })),
      standees: (manifest.standees || []).map((s) => ({
        id: s.id,
        x: round2(s.x),
        z: round2(s.z),
        rotDeg: round1(s.rotDeg || 0),
        scale: round2(s.scale ?? 1.0),
        ...(s.hidden ? { hidden: true } : {}),
      })),
      decals: (manifest.decals || []).map((d) => ({
        id: d.id,
        x: round2(d.x),
        z: round2(d.z),
        rotDeg: round1(d.rotDeg || 0),
        scale: round2(d.scale ?? 1.0),
        ...(d.hidden ? { hidden: true } : {}),
      })),
      stations: manifest.stations,
      groundTitles: manifest.groundTitles,
      sceneryProps: manifest.sceneryProps,
      customProps: manifest.customProps,
    };
  }

  function applySnapshotObject(data, { resetDiffLists = false } = {}) {
    if (!data || typeof data !== 'object') return false;
    if (resetDiffLists) {
      ['stations', 'groundTitles', 'sceneryProps'].forEach((cat) => {
        const list = getItemsForCategory(cat);
        list.forEach((it) => {
          const base = initialStates.get(keyOf(cat, it.id));
          if (!base) return;
          it.x = base.x;
          it.z = base.z;
          it.rotDeg = base.rotDeg;
          it.scale = base.scale;
          it.hidden = !!base.hidden;
          syncLiveObject(cat, it);
        });
      });
    }
    if (data.seaBay && manifest.seaBay) {
      if (Number.isFinite(data.seaBay.cx)) manifest.seaBay.cx = data.seaBay.cx;
      if (Number.isFinite(data.seaBay.cz)) manifest.seaBay.cz = data.seaBay.cz;
      if (Number.isFinite(data.seaBay.bayRadius)) manifest.seaBay.bayRadius = data.seaBay.bayRadius;
      syncLiveObject('seaBay', manifest.seaBay);
    }
    ['stages', 'outfitStations', 'standees', 'decals', 'stations', 'groundTitles', 'sceneryProps'].forEach((cat) => {
      if (!Array.isArray(data[cat])) return;
      const list = getItemsForCategory(cat);
      data[cat].forEach((patch) => {
        const target = list.find((it) => it.id === patch?.id);
        if (!target) return;
        if (Number.isFinite(patch.x)) target.x = patch.x;
        if (Number.isFinite(patch.z)) target.z = patch.z;
        if (Number.isFinite(patch.rotDeg)) target.rotDeg = patch.rotDeg;
        if (Number.isFinite(patch.scale)) target.scale = patch.scale;
        if (typeof patch.hidden === 'boolean') target.hidden = patch.hidden;
        if (cat === 'stages') {
          if (Number.isFinite(patch.focusRadius)) target.focusRadius = patch.focusRadius;
          if (patch.cam && typeof patch.cam === 'object') {
            target.cam = { ...(target.cam || {}) };
            if (Number.isFinite(patch.cam.pitchDeg)) target.cam.pitchDeg = patch.cam.pitchDeg;
            if (Number.isFinite(patch.cam.yawDeg)) target.cam.yawDeg = patch.cam.yawDeg;
            if (Number.isFinite(patch.cam.zoom)) target.cam.zoom = patch.cam.zoom;
            if (Number.isFinite(patch.cam.blend)) target.cam.blend = patch.cam.blend;
          }
        }
        syncLiveObject(cat, target);
      });
    });
    if (Array.isArray(data.customProps)) {
      customPropList.length = 0;
      registry.customProps.forEach((grp, id) => {
        disposeCustomGroup(grp, id);
        studioCustomRoot.remove(grp);
      });
      registry.customProps.clear();
      data.customProps.forEach((cp) => {
        if (!cp?.id || !cp?.type) return;
        const copy = { ...cp };
        customPropList.push(copy);
        restoreCustomProp(copy);
      });
    }
    refreshCategoryLabels();
    populateItems();
    updateSelectionRing();
    return true;
  }

  // ---- 4. 构建顶部明显保存提示 & 全屏拖入遮罩 & Studio 面板 ----
  const saveToastEl = document.createElement('div');
  saveToastEl.id = 'studio-save-toast';
  saveToastEl.style.cssText = [
    'position:fixed',
    'top:18px',
    'left:50%',
    'transform:translateX(-50%) translateY(-10px)',
    'z-index:1350',
    'padding:9px 20px',
    'border-radius:999px',
    'border:2.5px solid #2E8B57',
    'background:rgba(244,253,246,0.97)',
    'color:#1D5E3A',
    `font-family:${FONT_STACK}`,
    'font-size:13px',
    'font-weight:800',
    'box-shadow:0 8px 24px rgba(0,0,0,0.22)',
    'opacity:0',
    'pointer-events:none',
    'transition:opacity 0.24s ease, transform 0.24s ease',
    'max-width:min(92vw, 720px)',
    'text-align:center',
  ].join(';');
  document.body.appendChild(saveToastEl);
  let saveToastTimer = null;

  function showSaveBanner(msg, ok = true) {
    saveToastEl.style.borderColor = ok ? '#2E8B57' : '#D9534F';
    saveToastEl.style.background = ok ? 'rgba(244,253,246,0.97)' : 'rgba(255,244,242,0.97)';
    saveToastEl.style.color = ok ? '#1D5E3A' : '#962E2A';
    saveToastEl.textContent = msg;
    saveToastEl.style.opacity = '1';
    saveToastEl.style.transform = 'translateX(-50%) translateY(0)';
    clearTimeout(saveToastTimer);
    saveToastTimer = setTimeout(() => {
      saveToastEl.style.opacity = '0';
      saveToastEl.style.transform = 'translateX(-50%) translateY(-10px)';
    }, 3400);
  }

  const dropOverlay = document.createElement('div');
  dropOverlay.id = 'studio-drop-overlay';
  dropOverlay.style.cssText = [
    'position:fixed',
    'inset:14px',
    'z-index:1320',
    'display:none',
    'align-items:center',
    'justify-content:center',
    'border:3px dashed #F5A623',
    'border-radius:20px',
    'background:rgba(24,23,28,0.68)',
    'backdrop-filter:blur(4px)',
    'pointer-events:none',
    `font-family:${FONT_STACK}`,
  ].join(';');
  dropOverlay.innerHTML = `
    <div style="background:#FFF8E2;color:#3A322C;border:3px solid #F5A623;border-radius:18px;padding:18px 28px;text-align:center;box-shadow:0 10px 30px rgba(0,0,0,0.35);">
      <div style="font-size:20px;font-weight:900;margin-bottom:4px;">📦 松手将 .glb 模型放入指针落点实时预览</div>
      <div style="font-size:12.5px;color:#6E5A49;">支持拖入多个 .glb/.gltf，自动贴地居中并可用左键直接拖拽调整位置</div>
    </div>
  `;
  document.body.appendChild(dropOverlay);

  const panel = document.createElement('div');
  panel.id = 'lr-studio-panel';
  panel.style.cssText = [
    'position:fixed',
    'top:62px',
    'right:14px',
    'z-index:1200',
    'width:336px',
    'max-height:calc(100vh - 80px)',
    'overflow-y:auto',
    'background:rgba(24,23,28,0.93)',
    'color:#F7F3E9',
    `font-family:${FONT_STACK}`,
    'font-size:12px',
    'padding:12px 13px',
    'border-radius:14px',
    'border:1.5px solid rgba(245,166,35,0.48)',
    'box-shadow:0 10px 30px rgba(0,0,0,0.42)',
    'backdrop-filter:blur(8px)',
    `display:${visible ? 'block' : 'none'}`,
  ].join(';');

  const btnCss = 'border:none;border-radius:8px;padding:6px 8px;color:#FFFDF8;cursor:pointer;font-size:11px;font-weight:700;';
  const numInputCss = 'width:58px;background:#2C2A32;color:#FFE79B;border:1px solid #555;border-radius:6px;padding:2px 5px;font-size:11px;text-align:right;';

  const whButtonsHtml = WAREHOUSE_CATALOG.map(
    (w) => `<button type="button" data-wh-type="${w.type}" style="${btnCss}background:#39433B;border:1px solid rgba(255,255,255,0.12);text-align:left;">${w.icon} ${w.name}</button>`
  ).join('');

  panel.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
      <strong style="font-size:13px;color:#FFD573;">🛠 创作者全粒度建造台 <span style="opacity:.65;font-size:10px;">(F2)</span>
        <span id="st-dirty-badge" style="display:none;margin-left:4px;padding:1px 6px;border-radius:999px;background:#D97B29;color:#FFF;font-size:10px;">● 未保存</span>
      </strong>
      <button id="st-close" style="border:none;background:#3A3742;color:#FFF;border-radius:6px;padding:2px 8px;cursor:pointer;">✕</button>
    </div>

    <div style="display:flex;gap:6px;align-items:center;margin-bottom:8px;padding:6px 8px;background:rgba(255,255,255,0.06);border-radius:8px;">
      <label style="display:flex;align-items:center;gap:5px;cursor:pointer;flex:1;font-size:11px;">
        <input id="st-drag-toggle" type="checkbox" checked />
        <span>🖱 视口直拖 (点任何车站/地标/物件)</span>
      </label>
      <button id="st-overview" style="${btnCss}background:#4D7EA8;">🗺 俯瞰</button>
    </div>

    <div style="margin-bottom:5px;">
      <input id="st-filter-input" type="search" placeholder="🔍 筛选板块/小亭子/路灯/花丛/雕塑..." style="width:100%;box-sizing:border-box;background:#2C2A32;color:#F7F3E9;border:1px solid #555;border-radius:7px;padding:4px 8px;font-size:11px;" />
    </div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:6px;">
      <select id="st-cat" style="background:#2C2A32;color:#F7F3E9;border:1px solid #555;border-radius:7px;padding:4px 6px;font-size:11px;"></select>
      <select id="st-item" style="background:#2C2A32;color:#F7F3E9;border:1px solid #555;border-radius:7px;padding:4px 6px;font-size:11px;"></select>
    </div>

    <div style="display:flex;flex-direction:column;gap:6px;margin-bottom:8px;">
      <div style="display:flex;align-items:center;gap:6px;">
        <span style="width:44px;">X 坐标</span>
        <input id="st-x" type="range" min="-55" max="55" step="0.2" style="flex:1;" />
        <input id="st-x-num" type="number" step="0.1" style="${numInputCss}" />
      </div>
      <div style="display:flex;align-items:center;gap:6px;">
        <span style="width:44px;">Z 坐标</span>
        <input id="st-z" type="range" min="-55" max="55" step="0.2" style="flex:1;" />
        <input id="st-z-num" type="number" step="0.1" style="${numInputCss}" />
      </div>
      <div style="display:flex;align-items:center;gap:6px;">
        <span id="st-rot-lbl" style="width:44px;">朝向°</span>
        <input id="st-rot" type="range" min="-180" max="180" step="1" style="flex:1;" />
        <input id="st-rot-num" type="number" step="1" style="${numInputCss}" />
      </div>
      <div id="st-scale-row" style="display:flex;align-items:center;gap:6px;">
        <span style="width:44px;">缩放</span>
        <input id="st-scale" type="range" min="0.20" max="3.00" step="0.02" style="flex:1;" />
        <input id="st-scale-num" type="number" step="0.02" style="${numInputCss}" />
      </div>
    </div>

    <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:6px;">
      <button id="st-rail-align" style="${btnCss}background:#8B6C42;">📐 平行铁轨自动对齐</button>
      <button id="st-reset-one" style="${btnCss}background:#3B7CA8;">↩ 还原当前初始坐标</button>
    </div>

    <div style="display:flex;gap:6px;margin-bottom:6px;">
      <button id="st-vis-toggle" style="${btnCss}flex:1;background:#4A5362;">👁 显示 / 隐藏当前</button>
      <button id="st-del-custom" style="${btnCss}flex:1;background:#9E4343;display:none;">🗑 删除此自建件</button>
    </div>

    <div id="st-cam-section" style="display:block;margin-bottom:7px;padding:7px 8px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.12);border-radius:9px;">
      <div style="font-size:11px;font-weight:700;color:#FFE79B;margin-bottom:6px;">🎥 触发状态相机视角</div>
      <div style="display:flex;flex-direction:column;gap:5px;margin-bottom:6px;">
        <div style="display:flex;align-items:center;gap:6px;">
          <span style="width:52px;">触发半径</span>
          <input id="st-cam-rad" type="range" min="2" max="16" step="0.2" style="flex:1;" />
          <input id="st-cam-rad-num" type="number" step="0.2" style="${numInputCss}" />
        </div>
        <div style="display:flex;align-items:center;gap:6px;">
          <span style="width:52px;">俯仰角°</span>
          <input id="st-cam-pitch" type="range" min="18" max="82" step="1" style="flex:1;" />
          <input id="st-cam-pitch-num" type="number" step="1" style="${numInputCss}" />
        </div>
        <div style="display:flex;align-items:center;gap:6px;">
          <span style="width:52px;">水平转向°</span>
          <input id="st-cam-yaw" type="range" min="-180" max="180" step="1" style="flex:1;" />
          <input id="st-cam-yaw-num" type="number" step="1" style="${numInputCss}" />
        </div>
        <div style="display:flex;align-items:center;gap:6px;">
          <span style="width:52px;">镜头缩放</span>
          <input id="st-cam-zoom" type="range" min="0.45" max="2.00" step="0.02" style="flex:1;" />
          <input id="st-cam-zoom-num" type="number" step="0.02" style="${numInputCss}" />
        </div>
        <div style="display:flex;align-items:center;gap:6px;">
          <span style="width:52px;">中心偏移</span>
          <input id="st-cam-blend" type="range" min="0" max="1" step="0.02" style="flex:1;" />
          <input id="st-cam-blend-num" type="number" step="0.02" style="${numInputCss}" />
        </div>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;">
        <button id="st-cam-preview" type="button" style="${btnCss}background:#4D7EA8;">👁 实时预览视角</button>
        <button id="st-cam-capture" type="button" style="${btnCss}background:#8B6C42;">📷 采纳当前视角</button>
      </div>
    </div>

    <div style="margin-bottom:7px;border:1px solid rgba(255,255,255,0.12);border-radius:9px;overflow:hidden;">
      <button id="st-wh-toggle" type="button" style="width:100%;border:none;background:rgba(255,255,255,0.08);color:#FFE79B;padding:6px 9px;text-align:left;font-size:11px;font-weight:700;cursor:pointer;display:flex;justify-content:space-between;">
        <span>🧱 造景小仓库（在视野中心生成 · 可拖外部 .glb）</span><span>▾</span>
      </button>
      <div id="st-wh-grid" style="display:none;flex-direction:column;gap:6px;padding:7px;background:rgba(0,0,0,0.22);">
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:5px;">
          ${whButtonsHtml}
        </div>
        <div style="border-top:1px dashed rgba(255,255,255,0.16);padding-top:6px;">
          <input id="st-glb-input" type="file" accept=".glb,.gltf" multiple style="display:none;" />
          <button id="st-glb-btn" type="button" style="${btnCss}width:100%;background:#3554A8;border:1px dashed rgba(255,231,155,0.55);">📂 导入外部 .glb 模型（支持直接拖入画面）</button>
          <div style="margin-top:4px;font-size:10px;color:#C8C2B4;line-height:1.35;">格式规范：推荐单文件 .glb（内嵌贴图，Y 轴朝上），拖入画面或点击生成后自动落在视野中心并贴地对齐。</div>
        </div>
      </div>
    </div>

    <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:6px;">
      <button id="st-copy-snap" style="${btnCss}background:#D97B29;">📋 复制单行快照 JSON</button>
      <button id="st-import-snap" style="${btnCss}background:#5F7A53;">📥 粘贴导入快照</button>
    </div>

    <textarea id="st-json-box" rows="2" placeholder="点击「复制单行快照 JSON」会生成单行坐标 JSON，可直接发给 AI 固化进源码；也可粘贴快照点「粘贴导入快照」。" style="width:100%;box-sizing:border-box;background:#19181D;color:#CBE8BA;border:1px solid #4A4652;border-radius:7px;padding:5px 7px;font-family:monospace;font-size:10px;resize:vertical;margin-bottom:6px;"></textarea>

    <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:5px;">
      <button id="st-save" style="${btnCss}background:#2E8B57;">💾 保存本地</button>
      <button id="st-export" style="${btnCss}background:#6E6880;">⬇ 下载文件</button>
      <button id="st-reset" style="${btnCss}background:#9C4242;">↺ 全部重置</button>
    </div>

    <div id="st-status" style="margin-top:6px;font-size:11px;color:#A5D6A7;min-height:15px;"></div>
  `;
  panel.addEventListener('pointerdown', (e) => e.stopPropagation());
  panel.addEventListener('wheel', (e) => e.stopPropagation());
  document.body.appendChild(panel);

  const $ = (id) => panel.querySelector(id);
  const elCat = $('#st-cat');
  const elItem = $('#st-item');
  const elX = $('#st-x');
  const elXNum = $('#st-x-num');
  const elZ = $('#st-z');
  const elZNum = $('#st-z-num');
  const elRot = $('#st-rot');
  const elRotNum = $('#st-rot-num');
  const elRotLbl = $('#st-rot-lbl');
  const elScaleRow = $('#st-scale-row');
  const elScale = $('#st-scale');
  const elScaleNum = $('#st-scale-num');
  const elJsonBox = $('#st-json-box');
  const elStatus = $('#st-status');
  const elDragToggle = $('#st-drag-toggle');
  const elVisToggle = $('#st-vis-toggle');
  const elDelCustom = $('#st-del-custom');
  const elWhGrid = $('#st-wh-grid');
  const elSaveBtn = $('#st-save');
  const elDirtyBadge = $('#st-dirty-badge');
  const elGlbInput = $('#st-glb-input');
  const elCamSection = $('#st-cam-section');
  const elCamRad = $('#st-cam-rad');
  const elCamRadNum = $('#st-cam-rad-num');
  const elCamPitch = $('#st-cam-pitch');
  const elCamPitchNum = $('#st-cam-pitch-num');
  const elCamYaw = $('#st-cam-yaw');
  const elCamYawNum = $('#st-cam-yaw-num');
  const elCamZoom = $('#st-cam-zoom');
  const elCamZoomNum = $('#st-cam-zoom-num');
  const elCamBlend = $('#st-cam-blend');
  const elCamBlendNum = $('#st-cam-blend-num');
  const elCamPreviewBtn = $('#st-cam-preview');
  const elCamCaptureBtn = $('#st-cam-capture');
  const elFilterInput = $('#st-filter-input');

  function syncCamPreview() {
    if (previewingCam && visible && currentCat === 'stages' && currentId) {
      elCamPreviewBtn.style.background = '#2E8B57';
      elCamPreviewBtn.textContent = '👁 退出视角预览';
      onPreviewStageCam?.(currentId);
    } else {
      elCamPreviewBtn.style.background = '#4D7EA8';
      elCamPreviewBtn.textContent = '👁 实时预览视角';
      onPreviewStageCam?.(null);
    }
  }

  function updateSaveUi() {
    if (hasUnsavedChanges) {
      elDirtyBadge.style.display = 'inline-block';
      elSaveBtn.style.background = '#D97B29';
      elSaveBtn.textContent = '💾 保存本地 *';
    } else {
      elDirtyBadge.style.display = 'none';
      elSaveBtn.style.background = '#2E8B57';
    }
  }

  function markDirty(msg = '') {
    hasUnsavedChanges = true;
    updateSaveUi();
    if (msg) setStatus(msg, true);
  }

  async function performExplicitSave() {
    for (const cp of customPropList) {
      if (cp.type === 'external_glb' && !cp.url) {
        const rec = await loadGlbBuffer(cp.id);
        if (rec?.buffer) {
          const url = await uploadGlbToDisk(cp.id, cp.fileName, rec.buffer);
          if (url) cp.url = url;
        }
      }
    }
    persistManifest();

    let savedToDisk = false;
    try {
      const snap = buildCompactSnapshot();
      const resp = await fetch('/__studio/save-layout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(snap),
      });
      savedToDisk = resp.ok;
      if (savedToDisk) {
        try {
          const diskResp = await fetch('./studio-layout.json', { cache: 'no-store' });
          if (diskResp.ok) {
            localStorage.setItem(DISK_SIG_KEY, hashLayoutText(await diskResp.text()));
          }
        } catch (_) {}
      }
    } catch (_) {}

    hasUnsavedChanges = false;
    updateSaveUi();
    const now = new Date();
    const hhmmss = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
    elSaveBtn.textContent = `✓ 已保存 ${hhmmss.slice(0, 5)}`;
    const glbCount = customPropList.filter((it) => it.type === 'external_glb').length;
    const toastMsg = savedToDisk
      ? `✅ 已写入本地项目文件 (${hhmmss})：public/studio-layout.json${glbCount ? ` + ${glbCount} 个 .glb 模型` : ''}，直接刷新页面即生效！`
      : `✅ 已保存到浏览器本地存储 (${hhmmss})，直接刷新当前页面即可恢复！`;
    setStatus(toastMsg);
    showSaveBanner(toastMsg, true);
  }

  function refreshCategoryLabels() {
    const defs = [
      ['stages', `大展区板块 (${manifest.stages?.length || 0})`],
      ['stations', `外环车站 (${stationList.length})`],
      ['groundTitles', `手绘地标 (${groundTitleList.length})`],
      ['sceneryProps', `远景缩略与园内造景 (${sceneryPropList.length})`],
      ['customProps', `仓库与外部件 (${customPropList.length})`],
      ['outfitStations', `里程碑站点 (${manifest.outfitStations?.length || 0})`],
      ['seaBay', '东南海湾 (1)'],
      ['standees', `立体立牌 (${manifest.standees?.length || 0})`],
      ['decals', `地面涂鸦 (${manifest.decals?.length || 0})`],
    ];
    elCat.innerHTML = defs.map(([v, t]) => `<option value="${v}">${t}</option>`).join('');
    elCat.value = currentCat;
  }

  function getSelectedItem() {
    const items = getItemsForCategory(currentCat);
    return items.find((it) => (it.id || 'sea_bay') === currentId) || items[0] || null;
  }

  function syncSlidersFromItem() {
    const item = getSelectedItem();
    const hasVis = ['stations', 'groundTitles', 'sceneryProps', 'customProps', 'standees', 'decals'].includes(currentCat);
    elVisToggle.style.display = hasVis ? 'block' : 'none';
    elDelCustom.style.display = currentCat === 'customProps' && item ? 'block' : 'none';
    if (!item) {
      updateSelectionRing();
      return;
    }
    const isBay = currentCat === 'seaBay';
    const x = isBay ? (item.cx ?? 45.2) : (item.x ?? 0);
    const z = isBay ? (item.cz ?? 35.8) : (item.z ?? 0);

    elX.value = x;
    elXNum.value = round1(x);
    elZ.value = z;
    elZNum.value = round1(z);

    if (isBay) {
      elRotLbl.textContent = '半径';
      elRot.min = '12';
      elRot.max = '26';
      elRot.step = '0.2';
      const br = item.bayRadius ?? 20.0;
      elRot.value = br;
      elRotNum.value = round1(br);
      elScaleRow.style.display = 'none';
    } else {
      elRotLbl.textContent = '朝向°';
      elRot.min = '-180';
      elRot.max = '180';
      elRot.step = '1';
      const rot = item.rotDeg ?? 0;
      elRot.value = rot;
      elRotNum.value = round1(rot);
      const hasScale = ['stages', 'stations', 'groundTitles', 'sceneryProps', 'customProps', 'standees', 'decals'].includes(currentCat);
      elScaleRow.style.display = hasScale ? 'flex' : 'none';
      if (hasScale) {
        const sc = item.scale ?? 1.0;
        elScale.value = sc;
        elScaleNum.value = round2(sc);
      }
    }
    if (hasVis) {
      elVisToggle.textContent = item.hidden ? '👁 恢复显示' : '🙈 临时隐藏';
    }
    if (currentCat === 'stages') {
      elCamSection.style.display = 'block';
      if (!item.cam) item.cam = { pitchDeg: 44, yawDeg: -30, zoom: 1.08, blend: 0.6 };
      const rad = item.focusRadius ?? 6.0;
      const pitch = item.cam.pitchDeg ?? 44;
      const yaw = item.cam.yawDeg ?? -30;
      const zoom = item.cam.zoom ?? 1.08;
      const blend = item.cam.blend ?? 0.6;
      elCamRad.value = rad; elCamRadNum.value = round1(rad);
      elCamPitch.value = pitch; elCamPitchNum.value = round1(pitch);
      elCamYaw.value = yaw; elCamYawNum.value = round1(yaw);
      elCamZoom.value = zoom; elCamZoomNum.value = round2(zoom);
      elCamBlend.value = blend; elCamBlendNum.value = round2(blend);
    } else {
      elCamSection.style.display = 'none';
    }
    syncCamPreview();
    updateSelectionRing();
  }

  function populateItems() {
    const q = (elFilterInput?.value || '').trim().toLowerCase();
    const allItems = getItemsForCategory(currentCat);
    const items = q
      ? allItems.filter((it) => (`${it.id || ''} ${it.title || ''} ${it.label || ''}`).toLowerCase().includes(q))
      : allItems;
    elItem.innerHTML = '';
    items.forEach((it) => {
      const opt = document.createElement('option');
      const id = it.id || 'sea_bay';
      opt.value = id;
      opt.textContent = it.title && it.title.startsWith(id) ? it.title : `${id} · ${it.title || it.label || id}`;
      elItem.appendChild(opt);
    });
    if (!items.some((it) => (it.id || 'sea_bay') === currentId)) {
      currentId = items[0]?.id || (currentCat === 'seaBay' ? 'sea_bay' : '');
    }
    elItem.value = currentId;
    syncSlidersFromItem();
  }

  if (elFilterInput) {
    elFilterInput.oninput = () => populateItems();
  }

  function setStatus(msg, ok = true) {
    elStatus.style.color = ok ? '#A5D6A7' : '#FFAB91';
    elStatus.textContent = msg;
  }

  function applySliderEdits() {
    const item = getSelectedItem();
    if (!item) return;
    const xVal = parseFloat(elX.value);
    const zVal = parseFloat(elZ.value);
    setItemXY(currentCat, item, xVal, zVal);
    elXNum.value = round1(xVal);
    elZNum.value = round1(zVal);

    if (currentCat === 'seaBay') {
      item.bayRadius = round1(parseFloat(elRot.value));
      elRotNum.value = item.bayRadius;
    } else {
      item.rotDeg = round1(parseFloat(elRot.value));
      elRotNum.value = item.rotDeg;
      if (['stages', 'stations', 'groundTitles', 'sceneryProps', 'customProps', 'standees', 'decals'].includes(currentCat)) {
        item.scale = round2(parseFloat(elScale.value));
        elScaleNum.value = item.scale;
      }
    }
    syncLiveObject(currentCat, item);
    updateSelectionRing();
    markDirty(`已调整 ${currentId} (${round1(xVal)}, ${round1(zVal)})，请点「保存本地」`);
  }

  function applyNumericEdits() {
    const item = getSelectedItem();
    if (!item) return;
    const xVal = parseFloat(elXNum.value);
    const zVal = parseFloat(elZNum.value);
    const cur = getItemCoords(currentCat, item);
    const nextX = Number.isFinite(xVal) ? xVal : cur.x;
    const nextZ = Number.isFinite(zVal) ? zVal : cur.z;
    setItemXY(currentCat, item, nextX, nextZ);
    elX.value = nextX;
    elZ.value = nextZ;
    elXNum.value = round1(nextX);
    elZNum.value = round1(nextZ);

    const rVal = parseFloat(elRotNum.value);
    if (currentCat === 'seaBay') {
      const nextR = Number.isFinite(rVal) ? Math.max(8, rVal) : (item.bayRadius ?? 20.0);
      item.bayRadius = round1(nextR);
      elRot.value = item.bayRadius;
      elRotNum.value = item.bayRadius;
    } else {
      const nextRot = Number.isFinite(rVal) ? rVal : (item.rotDeg ?? 0);
      item.rotDeg = round1(nextRot);
      elRot.value = item.rotDeg;
      elRotNum.value = item.rotDeg;
      if (['stages', 'stations', 'groundTitles', 'sceneryProps', 'customProps', 'standees', 'decals'].includes(currentCat)) {
        const sVal = parseFloat(elScaleNum.value);
        const nextScale = Number.isFinite(sVal) ? Math.max(0.05, sVal) : (item.scale ?? 1.0);
        item.scale = round2(nextScale);
        elScale.value = item.scale;
        elScaleNum.value = item.scale;
      }
    }
    syncLiveObject(currentCat, item);
    updateSelectionRing();
    markDirty(`已调整 ${currentId} (${round1(nextX)}, ${round1(nextZ)})，请点「保存本地」`);
  }

  elCat.onchange = () => {
    currentCat = elCat.value;
    populateItems();
  };
  elItem.onchange = () => {
    currentId = elItem.value;
    syncSlidersFromItem();
  };
  [elX, elZ, elRot, elScale].forEach((inp) => (inp.oninput = applySliderEdits));
  [elXNum, elZNum, elRotNum, elScaleNum].forEach((inp) => (inp.onchange = applyNumericEdits));

  function applyCamSliderEdits() {
    if (currentCat !== 'stages') return;
    const item = getSelectedItem();
    if (!item) return;
    if (!item.cam) item.cam = { pitchDeg: 44, yawDeg: -30, zoom: 1.08, blend: 0.6 };
    item.focusRadius = round1(parseFloat(elCamRad.value));
    item.cam.pitchDeg = round1(parseFloat(elCamPitch.value));
    item.cam.yawDeg = round1(parseFloat(elCamYaw.value));
    item.cam.zoom = round2(parseFloat(elCamZoom.value));
    item.cam.blend = round2(parseFloat(elCamBlend.value));
    elCamRadNum.value = item.focusRadius;
    elCamPitchNum.value = item.cam.pitchDeg;
    elCamYawNum.value = item.cam.yawDeg;
    elCamZoomNum.value = item.cam.zoom;
    elCamBlendNum.value = item.cam.blend;
    if (previewingCam) syncCamPreview();
    markDirty(`🎥 已调整 ${currentId} 触发视角，请点「保存本地」`);
  }

  function applyCamNumericEdits() {
    if (currentCat !== 'stages') return;
    const pairs = [
      [elCamRad, elCamRadNum],
      [elCamPitch, elCamPitchNum],
      [elCamYaw, elCamYawNum],
      [elCamZoom, elCamZoomNum],
      [elCamBlend, elCamBlendNum],
    ];
    pairs.forEach(([rangeEl, numEl]) => {
      const v = parseFloat(numEl.value);
      if (Number.isFinite(v)) rangeEl.value = v;
    });
    applyCamSliderEdits();
  }

  [elCamRad, elCamPitch, elCamYaw, elCamZoom, elCamBlend].forEach((inp) => (inp.oninput = applyCamSliderEdits));
  [elCamRadNum, elCamPitchNum, elCamYawNum, elCamZoomNum, elCamBlendNum].forEach((inp) => (inp.onchange = applyCamNumericEdits));

  elCamPreviewBtn.onclick = () => {
    if (currentCat !== 'stages') return;
    previewingCam = !previewingCam;
    if (previewingCam) setOverviewMode?.(false);
    syncCamPreview();
    setStatus(previewingCam ? `👁 正在预览 ${currentId} 触发相机视角` : '已退出视角预览');
  };

  elCamCaptureBtn.onclick = () => {
    if (currentCat !== 'stages') return;
    const item = getSelectedItem();
    const rig = getCamRig?.();
    if (!item || !rig) return;
    if (!item.cam) item.cam = { pitchDeg: 44, yawDeg: -30, zoom: 1.08, blend: 0.6 };
    item.cam.pitchDeg = round1(rig.curPitch);
    item.cam.yawDeg = round1(rig.curYaw);
    item.cam.zoom = round2(rig.curZoom);
    syncSlidersFromItem();
    markDirty(`📷 已采纳当前相机角度到 ${currentId}，请点「保存本地」`);
  };

  elDragToggle.onchange = () => {
    dragEnabled = !!elDragToggle.checked;
    setStatus(dragEnabled ? '视口直拖已开启：左键点击任意模型或文字地标拖动' : '视口直拖已关闭，仅滑杆编辑');
  };

  $('#st-overview').onclick = () => {
    if (!setOverviewMode) return;
    const next = !(isOverviewMode?.());
    setOverviewMode(next);
    setStatus(next ? '已切换俯瞰拖拽视图 (再次点击或按 M 返回)' : '已退出俯瞰视图');
  };

  $('#st-rail-align').onclick = () => {
    const item = getSelectedItem();
    if (!item || currentCat === 'seaBay') {
      setStatus('海湾无需铁轨朝向对齐', false);
      return;
    }
    const rx = manifest.railway?.rx ?? 32.8;
    const rz = manifest.railway?.rz ?? 30.2;
    const ix = item.x ?? 0;
    const iz = item.z ?? 0;
    const theta = Math.atan2(iz / rz, ix / rx);
    const inwardYaw = Math.atan2(-rz * Math.cos(theta), -rx * Math.sin(theta));
    item.rotDeg = Math.round(-THREE.MathUtils.radToDeg(inwardYaw));
    syncLiveObject(currentCat, item);
    syncSlidersFromItem();
    markDirty(`📐 ${currentId} 已对齐铁轨内向 (${item.rotDeg}°)，请点「保存本地」`);
  };

  $('#st-reset-one').onclick = () => {
    const item = getSelectedItem();
    if (!item) return;
    const base = initialStates.get(keyOf(currentCat, currentId));
    if (!base) {
      setStatus('仓库/外部导入件无初始坐标可还原', false);
      return;
    }
    if (currentCat === 'seaBay') {
      item.cx = base.x;
      item.cz = base.z;
      item.bayRadius = base.rotDeg;
    } else {
      item.x = base.x;
      item.z = base.z;
      item.rotDeg = base.rotDeg;
      item.scale = base.scale ?? 1.0;
      item.hidden = false;
      if (currentCat === 'stages' && base.cam) {
        item.focusRadius = base.focusRadius ?? item.focusRadius;
        item.cam = { ...base.cam };
      }
    }
    syncLiveObject(currentCat, item);
    syncSlidersFromItem();
    markDirty(`↩ 已还原 ${currentId} 至初始坐标 (${base.x}, ${base.z})，请点「保存本地」`);
  };

  elVisToggle.onclick = () => {
    const item = getSelectedItem();
    if (!item) return;
    item.hidden = !item.hidden;
    syncLiveObject(currentCat, item);
    syncSlidersFromItem();
    markDirty(item.hidden ? `🙈 已隐藏 ${currentId}，请点「保存本地」` : `👁 已显示 ${currentId}，请点「保存本地」`);
  };

  elDelCustom.onclick = () => {
    if (currentCat !== 'customProps' || !currentId) return;
    const idx = customPropList.findIndex((it) => it.id === currentId);
    if (idx < 0) return;
    const [removed] = customPropList.splice(idx, 1);
    const grp = registry.customProps.get(currentId);
    if (grp) {
      disposeCustomGroup(grp, currentId);
      studioCustomRoot.remove(grp);
      registry.customProps.delete(currentId);
    }
    if (removed?.type === 'external_glb') {
      deleteGlbBuffer(removed.id);
      fetch(`/__studio/delete-glb?id=${encodeURIComponent(removed.id)}`, { method: 'POST' }).catch(() => {});
    }
    refreshCategoryLabels();
    populateItems();
    markDirty(`🗑 已删除 ${removed?.id}，请点「保存本地」`);
  };

  $('#st-wh-toggle').onclick = () => {
    const open = elWhGrid.style.display === 'flex';
    elWhGrid.style.display = open ? 'none' : 'flex';
  };

  elWhGrid.querySelectorAll('button[data-wh-type]').forEach((btn) => {
    btn.onclick = () => {
      const type = btn.dataset.whType;
      const meta = WAREHOUSE_CATALOG.find((w) => w.type === type);
      let n = customPropList.filter((it) => it.type === type).length + 1;
      let id = `custom_${type}_${String(n).padStart(2, '0')}`;
      while (customPropList.some((it) => it.id === id)) {
        n += 1;
        id = `custom_${type}_${String(n).padStart(2, '0')}`;
      }
      const { x: sx, z: sz } = getSpawnGroundPoint();
      const spec = {
        id,
        type,
        title: `${id} · ${meta?.name || type}`,
        x: sx,
        z: sz,
        rotDeg: 0,
        scale: meta?.defaultScale ?? 1.0,
        hidden: false,
      };
      customPropList.push(spec);
      const grp = spawnCustomPropGroup(spec);
      popInGroup(grp, spec.scale);
      currentCat = 'customProps';
      currentId = id;
      refreshCategoryLabels();
      populateItems();
      markDirty(`🧱 已在视野中心 (${sx}, ${sz}) 生成 ${spec.title}！可直接拖动，记得点保存`);
    };
  });

  // ---- 5. 外部 .glb/.gltf 拖拽与选择器与 window.__LR_STUDIO__ 接口 ----
  async function importExternalBuffer(fileName, arrayBuffer, dropClientX = null, dropClientY = null) {
    const stem = (fileName || 'model')
      .replace(/\.[^.]+$/, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 14) || 'model';
    let n = 1;
    let id = `ext_${stem}_${String(n).padStart(2, '0')}`;
    while (customPropList.some((it) => it.id === id)) {
      n += 1;
      id = `ext_${stem}_${String(n).padStart(2, '0')}`;
    }

    const { group } = await parseGlbArrayBuffer(arrayBuffer.slice(0));
    await saveGlbBuffer(id, fileName, arrayBuffer.slice(0));
    const diskUrl = await uploadGlbToDisk(id, fileName, arrayBuffer);

    const { x: sx, z: sz } = getSpawnGroundPoint(dropClientX, dropClientY);
    const spec = {
      id,
      type: 'external_glb',
      fileName,
      ...(diskUrl ? { url: diskUrl } : {}),
      title: `${id} · 📦 ${fileName}`,
      x: sx,
      z: sz,
      rotDeg: 0,
      scale: 1.0,
      hidden: false,
    };
    customPropList.push(spec);
    mountPreparedCustomGroup(spec, group);
    popInGroup(group, 1.0);
    currentCat = 'customProps';
    currentId = id;
    refreshCategoryLabels();
    populateItems();
    markDirty(
      diskUrl
        ? `📦 模型已写入 ${diskUrl} 并放入 (${sx}, ${sz})！请点「保存本地」写入布局`
        : `📦 已导入外部模型 ${fileName} 到 (${sx}, ${sz})，请点「保存本地」`
    );
    return spec;
  }

  async function importFilesList(files, clientX = null, clientY = null) {
    const list = [...files].filter((f) => /\.(glb|gltf)$/i.test(f.name));
    if (list.length === 0) {
      showSaveBanner('仅支持 .glb / .gltf 格式的 3D 模型文件！', false);
      return;
    }
    for (const file of list) {
      try {
        const buf = await file.arrayBuffer();
        await importExternalBuffer(file.name, buf, clientX, clientY);
        showSaveBanner(`📦 已载入外部模型「${file.name}」，支持视口直接拖拽（记得点击保存本地）`, true);
      } catch (err) {
        showSaveBanner(`模型「${file.name}」解析失败：${err.message}`, false);
      }
    }
  }

  $('#st-glb-btn').onclick = () => elGlbInput.click();
  elGlbInput.onchange = () => {
    if (elGlbInput.files?.length) importFilesList(elGlbInput.files);
    elGlbInput.value = '';
  };

  window.addEventListener('dragover', (e) => {
    if (!visible) return;
    if (e.dataTransfer?.types?.includes('Files')) {
      e.preventDefault();
      dropOverlay.style.display = 'flex';
    }
  });
  window.addEventListener('dragleave', (e) => {
    if (e.clientX <= 0 || e.clientY <= 0 || e.clientX >= window.innerWidth || e.clientY >= window.innerHeight) {
      dropOverlay.style.display = 'none';
    }
  });
  window.addEventListener('drop', (e) => {
    if (!visible) return;
    dropOverlay.style.display = 'none';
    if (e.dataTransfer?.files?.length) {
      e.preventDefault();
      importFilesList(e.dataTransfer.files, e.clientX, e.clientY);
    }
  });

  if (typeof window !== 'undefined') {
    window.__LR_STUDIO__ = {
      async importGLBUrl(url, opts = {}) {
        const resp = await fetch(url);
        if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
        const buf = await resp.arrayBuffer();
        const name = opts.name || url.split('/').pop() || 'remote_model.glb';
        const spec = await importExternalBuffer(name, buf);
        if (typeof opts.x === 'number') spec.x = opts.x;
        if (typeof opts.z === 'number') spec.z = opts.z;
        if (typeof opts.rotDeg === 'number') spec.rotDeg = opts.rotDeg;
        if (typeof opts.scale === 'number') spec.scale = opts.scale;
        syncLiveObject('customProps', spec);
        syncSlidersFromItem();
        return spec;
      },
      exportSnapshot: () => buildCompactSnapshot(),
      importSnapshot: (obj) => {
        const parsed = typeof obj === 'string' ? JSON.parse(obj) : obj;
        const ok = applySnapshotObject(parsed);
        if (ok) markDirty('📥 通过接口导入快照成功，请点「保存本地」');
        return ok;
      },
      getCustomPropStates() {
        const out = [];
        registry.customProps.forEach((grp, id) => {
          const ctrl = grp?.userData?.interactiveController || null;
          out.push({
            id,
            visible: Boolean(grp?.visible),
            hasInteractions: Boolean(ctrl?.hasInteractions),
            state: ctrl?.state || 'static',
            toggled: Boolean(ctrl?.toggled),
            summary: ctrl?.summary || null,
          });
        });
        return out;
      },
      async saveLocalLayout() {
        await performExplicitSave();
        return true;
      },
    };
  }
  void loadGlbFromUrl;

  $('#st-copy-snap').onclick = async () => {
    const oneLine = JSON.stringify(buildCompactSnapshot());
    elJsonBox.value = oneLine;
    elJsonBox.select();
    let copied = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(oneLine);
        copied = true;
      }
    } catch (_) {}
    setStatus(copied ? '📋 已复制单行快照 JSON！可直接发给 AI' : '已生成单行快照于下方文本框，请按 Ctrl+C 复制');
  };

  $('#st-import-snap').onclick = () => {
    const raw = elJsonBox.value.trim();
    if (!raw) {
      setStatus('请先在文本框中粘贴单行快照 JSON', false);
      return;
    }
    try {
      const parsed = JSON.parse(raw);
      if (applySnapshotObject(parsed)) {
        performExplicitSave();
      } else {
        setStatus('快照格式无效', false);
      }
    } catch (err) {
      setStatus(`JSON 解析失败: ${err.message}`, false);
    }
  };

  elSaveBtn.onclick = performExplicitSave;

  $('#st-export').onclick = () => {
    const json = JSON.stringify(buildCompactSnapshot(), null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `lr-layout-snapshot-${manifest.version || 'v10.4'}.json`;
    a.click();
    setStatus('⬇ 已下载快照 JSON 文件');
  };

  $('#st-reset').onclick = async () => {
    clearManifestOverrides();
    await clearAllGlbBuffers();
    await fetch('/__studio/reset', { method: 'POST' }).catch(() => {});
    window.location.reload();
  };

  function setVisible(flag) {
    visible = !!flag;
    window.__STUDIO_OPEN__ = () => visible;
    panel.style.display = visible ? 'block' : 'none';
    if (!visible) {
      dropOverlay.style.display = 'none';
      previewingCam = false;
    }
    syncCamPreview();
    updateSelectionRing();
  }

  $('#st-close').onclick = () => setVisible(false);
  window.addEventListener('keydown', (e) => {
    if (e.code === 'F2') setVisible(!visible);
    if (visible && (e.ctrlKey || e.metaKey) && e.code === 'KeyS') {
      e.preventDefault();
      performExplicitSave();
    }
  });

  // ---- 6. 3D 视口全粒度射线拾取 + 直拖手势 ----
  function raycastGround(clientX, clientY, outVec) {
    const cam = getActiveCamera?.();
    if (!cam) return false;
    pointerNDC.x = (clientX / Math.max(1, window.innerWidth)) * 2 - 1;
    pointerNDC.y = -(clientY / Math.max(1, window.innerHeight)) * 2 + 1;
    raycaster.setFromCamera(pointerNDC, cam);
    return raycaster.ray.intersectPlane(groundPlane, outVec) !== null;
  }

  function findStudioRefUpward(obj) {
    for (let cur = obj; cur; cur = cur.parent) {
      if (cur.userData?.studioRef) return cur.userData.studioRef;
    }
    return null;
  }

  function collectRayRoots() {
    const roots = [];
    registry.customProps?.forEach((g) => { if (g?.visible) roots.push(g); });
    registry.sceneryProps?.forEach((sp) => { if (sp?.group?.visible) roots.push(sp.group); });
    registry.groundTitles?.forEach((gt) => { if (gt?.mesh?.visible) roots.push(gt.mesh); });
    registry.stations?.forEach((st) => { if (st?.stGrp?.visible) roots.push(st.stGrp); });
    registry.outfitStations?.forEach((entry) => {
      if (entry?.station?.root?.visible) roots.push(entry.station.root);
      if (entry?.backdrop?.root?.visible) roots.push(entry.backdrop.root);
    });
    registry.standees?.forEach((o) => {
      const g = o?.group || o;
      if (g?.visible) roots.push(g);
    });
    registry.decals?.forEach((o) => {
      const h = o?.holder || o?.mesh || o;
      if (h?.visible) roots.push(h);
    });
    registry.stages?.forEach((inst, id) => {
      if (id === 'expedition' || id === 'sea_bay') return;
      const r = inst.root || inst.group;
      if (r?.visible) roots.push(r);
    });
    return roots;
  }

  function pickTargetAtCursor(clientX, clientY, wx, wz) {
    const cam = getActiveCamera?.();
    if (cam) {
      pointerNDC.x = (clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      pointerNDC.y = -(clientY / Math.max(1, window.innerHeight)) * 2 + 1;
      raycaster.setFromCamera(pointerNDC, cam);
      const hits = raycaster.intersectObjects(collectRayRoots(), true);
      if (hits.length > 0) {
        const fineCats = new Set(['customProps', 'groundTitles', 'sceneryProps', 'stations', 'outfitStations', 'standees', 'decals']);
        let chosen = null;
        for (const h of hits) {
          const ref = findStudioRefUpward(h.object);
          if (!ref) continue;
          if (fineCats.has(ref.cat)) {
            chosen = ref;
            break;
          }
          if (!chosen) chosen = ref;
        }
        if (chosen) {
          const item = getItemsForCategory(chosen.cat).find((it) => it.id === chosen.id);
          if (item) {
            const { x, z } = getItemCoords(chosen.cat, item);
            return { cat: chosen.cat, item, x, z };
          }
        }
      }
    }

    let best = null;
    let bestScore = Infinity;
    const cats = ['customProps', 'groundTitles', 'sceneryProps', 'stations', 'outfitStations', 'standees', 'decals', 'stages'];
    for (const cat of cats) {
      for (const item of getItemsForCategory(cat)) {
        if (item.hidden) continue;
        const { x, z, r } = getItemCoords(cat, item);
        const dist = Math.hypot(wx - x, wz - z);
        const pickR = cat === 'stages' ? Math.max(3.6, r * 0.85) : 2.5;
        if (dist <= pickR) {
          const score = dist / pickR + (cat === 'stages' ? 0.25 : 0);
          if (score < bestScore) {
            bestScore = score;
            best = { cat, item, x, z };
          }
        }
      }
    }

    if (!best && manifest.seaBay) {
      const bay = manifest.seaBay;
      if (Math.hypot(wx - bay.cx, wz - bay.cz) <= (bay.bayRadius || 20.0) * 0.92) {
        best = { cat: 'seaBay', item: bay, x: bay.cx, z: bay.cz };
      }
    }
    return best;
  }

  function handlePointerDown(e) {
    if (!visible || !dragEnabled) return false;
    if (e.button !== 0 || e.shiftKey) return false;
    if (!raycastGround(e.clientX, e.clientY, hitPt)) return false;

    const hit = pickTargetAtCursor(e.clientX, e.clientY, hitPt.x, hitPt.z);
    if (!hit) return false;

    currentCat = hit.cat;
    currentId = hit.item.id || 'sea_bay';
    refreshCategoryLabels();
    populateItems();

    draggingTarget = {
      cat: hit.cat,
      item: hit.item,
      offsetX: hitPt.x - hit.x,
      offsetZ: hitPt.z - hit.z,
    };
    setStatus(`正在拖动 ${currentId}...`);
    return true;
  }

  function handlePointerMove(e) {
    if (!draggingTarget) return false;
    if (!raycastGround(e.clientX, e.clientY, hitPt)) return true;
    const { cat, item, offsetX, offsetZ } = draggingTarget;
    setItemXY(cat, item, hitPt.x - offsetX, hitPt.z - offsetZ);
    syncLiveObject(cat, item);
    syncSlidersFromItem();
    const { x, z } = getItemCoords(cat, item);
    setStatus(`拖动中 ${currentId}: (${x}, ${z})`);
    return true;
  }

  function handlePointerUp() {
    if (!draggingTarget) return false;
    const { cat, item } = draggingTarget;
    const { x, z } = getItemCoords(cat, item);
    draggingTarget = null;
    markDirty(`✓ 已移动 ${currentId} 到 (${x}, ${z})，请点击「保存本地」`);
    return true;
  }

  refreshCategoryLabels();
  populateItems();
  if (visible) updateSelectionRing();

  function updateCustomProps(dt) {
    if (!studioCustomRoot.visible) return;
    registry.customProps.forEach((grp) => {
      if (!grp?.visible) return;
      grp.userData?.interactiveController?.update?.(dt);
    });
  }

  function getCustomInteractiveMeshes() {
    if (!studioCustomRoot.visible) return [];
    if (visible && dragEnabled) return [];
    const list = [];
    registry.customProps.forEach((grp) => {
      if (!grp?.visible) return;
      const ctrl = grp.userData?.interactiveController;
      if (ctrl?.hasInteractions && ctrl.clickMeshes?.length) {
        list.push(...ctrl.clickMeshes);
      }
    });
    return list;
  }

  function getCustomControllerByObject(hitObj) {
    let cur = hitObj;
    while (cur) {
      const id = cur.userData?.customPropId;
      if (id && registry.customProps.has(id)) {
        return registry.customProps.get(id)?.userData?.interactiveController || null;
      }
      if (cur.userData?.interactiveController) {
        return cur.userData.interactiveController;
      }
      cur = cur.parent;
    }
    return null;
  }

  function getNearestCustomSeat(worldPos, maxDist = 2.6) {
    if (!studioCustomRoot.visible || !worldPos) return null;
    let best = null;
    registry.customProps.forEach((grp) => {
      if (!grp?.visible) return;
      const ctrl = grp.userData?.interactiveController;
      const seat = ctrl?.getNearestSeat?.(worldPos, maxDist);
      if (seat && (!best || seat.dist < best.dist)) {
        best = seat;
      }
    });
    return best;
  }

  return {
    isVisible: () => visible,
    isEditDragActive: () => Boolean(visible && dragEnabled),
    isDragging: () => Boolean(draggingTarget),
    customRoot: studioCustomRoot,
    setVisible,
    handlePointerDown,
    handlePointerMove,
    handlePointerUp,
    updateCustomProps,
    getCustomInteractiveMeshes,
    getCustomControllerByObject,
    getNearestCustomSeat,
    refreshSelection: syncSlidersFromItem,
  };
}
