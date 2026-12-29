// 自由探索只提示玩家附近的一个建筑。边缘留出缓冲，避免在两区交界时跳动。
export function nearestLandmark(landmarks, position, previous = null) {
  let best = null, distance = Infinity;
  for (const entry of landmarks) {
    const { scene, radius } = entry;
    if (!scene?.root?.visible || scene.root.userData?.studioHidden ||
        scene.state === 'dormant' || scene.state === 'collapsing') continue;
    const center = entry.center || scene;
    const dx = position.x - (center.cx ?? center.x);
    const dz = position.z - (center.cz ?? center.z);
    const d = Math.hypot(dx, dz);
    const margin = previous === entry ? .55 : 0;
    if (d < radius + margin && d - margin < distance) {
      best = entry;
      distance = d - margin;
    }
  }
  return best;
}

// 仅在切换地标时查找建筑材质。借用现有自发光通道，不挂实时灯、描边或额外的渲染通道。
export function createLandmarkLight() {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const cache = new WeakMap();
  let target = null, materials = [], elapsed = 0;

  function gather(root) {
    if (cache.has(root)) return cache.get(root);
    const set = new Set();
    root.traverse(obj => {
      if (!obj.isMesh || obj.isSkinnedMesh || obj.isInstancedMesh || !obj.visible || set.size >= 72) return;
      const m = obj.material;
      if (m?.isMeshStandardMaterial && !m.transparent && m.visible && !m.emissiveMap && m.emissiveIntensity > 0) set.add(m);
    });
    const entries = Array.from(set, m => ({ m, saved: m.emissive.clone() }));
    cache.set(root, entries);
    return entries;
  }

  function update(landmark, dt) {
    const inst = landmark?.scene;
    // 海湾的 root 还包含水面、海床和群岛，只高亮可登船的船体。
    const root = inst && (inst.towerGroup || inst.boatHull || inst.house || inst.root);
    if (root !== target) {
      target = root;
      materials = root ? gather(root) : [];
      elapsed = 0;
    }
    elapsed += dt;
  }

  // 原始发光色可能由场景动画改变，逐帧在绘制前保存，完成后原样还原。
  function illuminate() {
    const wave = reduced.matches ? .48 : .5 - .5 * Math.cos(elapsed * Math.PI / 1.28);
    const light = .012 + .19 * wave * wave;
    for (const {m, saved} of materials) {
      saved.copy(m.emissive);
      const intensity = light / Math.max(.25, m.emissiveIntensity);
      m.emissive.r += intensity;
      m.emissive.g += intensity * .64;
      m.emissive.b += intensity * .18;
    }
  }

  function restore() {
    for (const {m, saved} of materials) m.emissive.copy(saved);
  }
  return { update, illuminate, restore };
}
