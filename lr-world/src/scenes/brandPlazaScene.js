// ============================================================================
// 同行者大道 · 十周年品牌荣誉广场（brandPlazaScene.js）
// 接入 12.10 优化版 Honor Plaza GLB：
//   - 隐藏外圈矩形底垫、围栏、角部灯塔与溢出树冠
//   - 收拢左右奖杯翼廊与品牌展板间距，调窄大道垫并放大中央小狮子雕像
//   - 仅保留中央小狮子雕像本体点击触发 GLTF active 跳跃动画与彩带礼花，无多余弹窗
// ============================================================================
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { makeCrayonPadSprite, makePortalArrow } from './clayHelpers.js';
import { sfx } from '../audio.js';

const HONOR_PLAZA_URL = './models/brand_honor_plaza.glb';
const HIDE_NODE_RE = /^(DioramaTableBase|DioramaLawnTop|ClayTree_|OptBatch_opt_fence_white|OptBatch_opt_tower_|OptBatch_opt_glow_flood|DaisyBush_[4567]_)/;
const WING_NODE_RE = /^(TrophyWing_|Trophy_[LR]|TrophySign|TrophyBunting_)/;
const SPONSOR_NODE_RE = /^Sponsor_[LR]/;
const WING_INWARD_DX = 2.35;
const SPONSOR_INWARD_DX = 0.45;
const MASCOT_BOOST = 1.32;

function getMeshCenterX(mesh) {
  const pos = mesh.geometry?.attributes?.position;
  if (!pos) return 0;
  if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
  const c = new THREE.Vector3();
  mesh.geometry.boundingBox.getCenter(c);
  mesh.updateMatrixWorld(true);
  c.applyMatrix4(mesh.matrixWorld);
  return c.x;
}

function getMeshCenterZ(mesh) {
  const pos = mesh.geometry?.attributes?.position;
  if (!pos) return 0;
  if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
  const c = new THREE.Vector3();
  mesh.geometry.boundingBox.getCenter(c);
  mesh.updateMatrixWorld(true);
  c.applyMatrix4(mesh.matrixWorld);
  return c.z;
}

// 使用连通分量（Union-Find）按完整子部件整块平移/裁切 OptBatch_* 几何体，杜绝单三角形撕裂
function adjustOptBatchGeometry(mesh, mode) {
  const geo = mesh.geometry;
  const pos = geo?.attributes?.position;
  if (!pos || !geo.index) return;
  const arr = pos.array;
  const idxArr = geo.index.array;
  const vCount = pos.count;

  const parent = new Int32Array(vCount);
  for (let i = 0; i < vCount; i++) parent[i] = i;
  const find = (x) => {
    while (parent[x] !== x) {
      parent[x] = parent[parent[x]];
      x = parent[x];
    }
    return x;
  };
  const union = (a, b) => {
    const ra = find(a);
    const rb = find(b);
    if (ra !== rb) parent[rb] = ra;
  };
  for (let i = 0; i + 2 < idxArr.length; i += 3) {
    union(idxArr[i], idxArr[i + 1]);
    union(idxArr[i], idxArr[i + 2]);
  }

  const islands = new Map();
  for (let i = 0; i < vCount; i++) {
    const r = find(i);
    let b = islands.get(r);
    if (!b) {
      b = { minX: 1e9, maxX: -1e9, minY: 1e9, maxY: -1e9, minZ: 1e9, maxZ: -1e9, verts: [] };
      islands.set(r, b);
    }
    const x = arr[i * 3];
    const y = arr[i * 3 + 1];
    const z = arr[i * 3 + 2];
    if (x < b.minX) b.minX = x;
    if (x > b.maxX) b.maxX = x;
    if (y < b.minY) b.minY = y;
    if (y > b.maxY) b.maxY = y;
    if (z < b.minZ) b.minZ = z;
    if (z > b.maxZ) b.maxZ = z;
    b.verts.push(i);
  }

  const hideIsland = (verts) => {
    for (const vi of verts) {
      arr[vi * 3] = 0;
      arr[vi * 3 + 1] = 0.01;
      arr[vi * 3 + 2] = 0;
    }
  };

  for (const b of islands.values()) {
    const cx = (b.minX + b.maxX) * 0.5;
    const cy = (b.minY + b.maxY) * 0.5;
    const cz = (b.minZ + b.maxZ) * 0.5;
    const spanX = b.maxX - b.minX;

    if (mode === 'hide_outer') {
      if (Math.abs(cx) > 10.6) {
        hideIsland(b.verts);
      } else if (spanX < 4.5 && Math.abs(cx) > 8.1 && cz > 3.6) {
        const dx = cx > 0 ? -WING_INWARD_DX : WING_INWARD_DX;
        for (const vi of b.verts) arr[vi * 3] += dx;
      }
      continue;
    }

    if (mode === 'carpet') {
      if (Math.abs(cx) < 2.8 && cz > 1.0) {
        for (const vi of b.verts) {
          arr[vi * 3] *= 0.86;
          arr[vi * 3 + 2] = (arr[vi * 3 + 2] - 11.8) * 0.90 + 10.9;
        }
      } else if (Math.abs(cx) > 11.2) {
        hideIsland(b.verts);
      }
      continue;
    }

    if (spanX < 6.5 && Math.abs(cx) > 8.1 && cz > 3.6 && cy < 3.6) {
      const dx = cx > 0 ? -WING_INWARD_DX : WING_INWARD_DX;
      for (const vi of b.verts) arr[vi * 3] += dx;
    } else if (spanX < 5.5 && Math.abs(cx) > 11.2 && cz <= 3.6) {
      hideIsland(b.verts);
    }
  }
  pos.needsUpdate = true;
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
}

export class BrandPlazaScene {
  constructor(scene, world, cx = 12.1, cz = -8.8, { rotDeg = 59, scale = 1.0, buildSpeed = 1.0 } = {}) {
    this.scene = scene;
    this.world = world;
    this.cx = cx;
    this.cz = cz;
    this.rotY = THREE.MathUtils.degToRad(-rotDeg);
    this.scale = scale;
    this.buildSpeed = buildSpeed;
    this.state = 'ready';
    this.time = 0;
    this.buildTime = 1.0;

    this.root = new THREE.Group();
    this.root.position.set(cx, 0, cz);
    this.root.rotation.y = this.rotY;
    this.house = new THREE.Group();
    this.house.scale.setScalar(scale);
    this.root.add(this.house);
    this.scene.add(this.root);

    this.modelGroup = null;
    this.mascotGroup = null;
    this.mixer = null;
    this.idleAction = null;
    this.activeAction = null;
    this.activeRevertT = 0;
    this.beams = [];
    this.confetti = [];
    this.balloons = [];
    this.flags = [];
    this.clickables = [];
    this.portalArrow = null;
    this.celebT = 0;

    this.colliders = [
      { x: cx, z: cz, r: 1.55 * scale, enabled: true, lx: 0, lz: -1.65 },
      { x: cx, z: cz, r: 0.90 * scale, enabled: true, lx: -2.6, lz: 0.9 },
      { x: cx, z: cz, r: 0.90 * scale, enabled: true, lx: 2.6, lz: 0.9 },
    ];
    this.colliders.forEach((c) => world?.circles?.push(c));
  }

  get standSpot() {
    const local = new THREE.Vector3(0, 0, 4.9 * this.scale).applyAxisAngle(new THREE.Vector3(0, 1, 0), this.rotY);
    return new THREE.Vector3(this.cx + local.x, 0, this.cz + local.z);
  }

  get focusTarget() {
    return new THREE.Vector3(this.cx, 1.45 * this.scale, this.cz);
  }

  syncColliders(enabled) {
    const radii = [1.55, 0.90, 0.90];
    this.colliders.forEach((c, idx) => {
      const wp = new THREE.Vector3(c.lx * this.scale, 0, c.lz * this.scale)
        .applyAxisAngle(new THREE.Vector3(0, 1, 0), this.rotY);
      c.x = this.cx + wp.x;
      c.z = this.cz + wp.z;
      c.r = radii[idx] * this.scale;
      c.enabled = enabled;
    });
  }

  async init() {
    this.root.add(makeCrayonPadSprite(6.8, '#EFE6D2', 505));

    this.portalArrow = makePortalArrow(1.25);
    this.portalArrow.visible = false;
    this.root.add(this.portalArrow);

    let mascotCenterLocal = new THREE.Vector3(0, 1.6, -1.65);

    try {
      const gltf = await new GLTFLoader().loadAsync(HONOR_PLAZA_URL);
      const raw = gltf.scene;
      raw.updateMatrixWorld(true);

      // 1. 隐藏外圈矩形底垫/围栏/灯塔/溢出灌木，并定位/放大中央小狮子雕像
      raw.traverse((obj) => {
        const name = obj.name || '';
        if (HIDE_NODE_RE.test(name)) {
          obj.visible = false;
          return;
        }
        if (name.startsWith('CenterMascotMonument') && !this.mascotGroup) {
          this.mascotGroup = obj;
          obj.scale.multiplyScalar(MASCOT_BOOST);
          obj.position.y = 0.18;
        }
      });

      // 2. 调整路宽与奖杯/展板间距，保持造型紧凑合理
      raw.updateMatrixWorld(true);
      raw.traverse((obj) => {
        if (!obj.isMesh || !obj.visible) return;
        for (let p = obj.parent; p; p = p.parent) {
          if (!p.visible) return;
        }

        const name = obj.name || '';
        if (name.startsWith('OptBatch_')) {
          if (/shrub|flower/.test(name)) adjustOptBatchGeometry(obj, 'hide_outer');
          else if (name.includes('red_carpet')) adjustOptBatchGeometry(obj, 'carpet');
          else adjustOptBatchGeometry(obj, 'wing_shift');
        } else if (name.startsWith('CeremonialAvenue') || name.startsWith('AvenueDash')) {
          obj.scale.x *= 0.86;
          if (name.startsWith('CeremonialAvenue')) {
            obj.scale.z *= 0.90;
            obj.position.z -= 0.9;
          }
        } else if (WING_NODE_RE.test(name)) {
          const cx = getMeshCenterX(obj);
          if (Math.abs(cx) > 1.0) {
            obj.position.x += cx > 0 ? -WING_INWARD_DX : WING_INWARD_DX;
          }
        } else if (SPONSOR_NODE_RE.test(name)) {
          const cx = getMeshCenterX(obj);
          if (Math.abs(cx) > 1.0) {
            obj.position.x += cx > 0 ? -SPONSOR_INWARD_DX : SPONSOR_INWARD_DX;
          }
        } else if (/^Bench_Plaza/.test(name)) {
          const cx = getMeshCenterX(obj);
          obj.position.x += cx > 0 ? -0.9 : 0.9;
          obj.position.z -= 1.0;
        }

        const old = obj.material;
        if (name.startsWith('CenterSpotlightBeam_')) {
          obj.material = new THREE.MeshStandardMaterial({
            color: old?.color ? old.color.clone() : new THREE.Color(0xFFE79C),
            emissive: new THREE.Color(0xFFE18E),
            emissiveIntensity: 0.35,
            roughness: 0.85,
            metalness: 0.0,
            transparent: true,
            opacity: 0.22,
            depthWrite: false,
            side: THREE.DoubleSide,
          });
          this.beams.push(obj);
        } else {
          if (old?.map) {
            old.map.colorSpace = THREE.SRGBColorSpace;
            old.map.anisotropy = 8;
          }
          obj.material = new THREE.MeshStandardMaterial({
            color: old?.color ? old.color.clone() : new THREE.Color(0xffffff),
            map: old?.map || null,
            roughness: THREE.MathUtils.clamp(old?.roughness ?? 0.84, 0.80, 0.86),
            metalness: 0.0,
            emissive: old?.emissive ? old.emissive.clone() : new THREE.Color(0xfffaf0),
            emissiveMap: old?.map || null,
            emissiveIntensity: old?.emissiveIntensity > 0.2 ? 0.45 : (old?.map ? 0.16 : 0.04),
            side: old?.side ?? THREE.FrontSide,
          });
        }
        obj.castShadow = false;
        obj.receiveShadow = false;
        obj.frustumCulled = false;

        if (name.startsWith('Confetti_')) {
          this.confetti.push({
            mesh: obj,
            baseY: obj.position.y,
            phase: this.confetti.length * 0.47,
          });
        } else if (/^(ArchBalloons_|PlazaBalloons_)/.test(name)) {
          this.balloons.push({
            mesh: obj,
            baseY: obj.position.y,
            phase: this.balloons.length * 0.63,
          });
        } else if (/^(RearPlazaBunting_Flag_|TrophyBunting_|Flag_)/.test(name)) {
          this.flags.push({
            mesh: obj,
            baseRotZ: obj.rotation.z,
            phase: this.flags.length * 0.55,
          });
        }
      });

      // 3. 绑定 GLB 内置 idle 与 active 跳跃动画
      if (gltf.animations && gltf.animations.length > 0) {
        this.mixer = new THREE.AnimationMixer(raw);
        const idleClip = gltf.animations.find((c) => c.name === 'idle') || gltf.animations[0];
        const activeClip = gltf.animations.find((c) => c.name === 'active') || gltf.animations[0];
        this.idleAction = this.mixer.clipAction(idleClip);
        this.activeAction = this.mixer.clipAction(activeClip);
        this.idleAction.play();
      }

      // 4. 基于调整后的可见网格计算真实包围盒并缩放到合理尺度
      raw.updateMatrixWorld(true);
      const visBox = new THREE.Box3();
      const meshBox = new THREE.Box3();
      raw.traverse((obj) => {
        if (!obj.isMesh || !obj.visible) return;
        for (let p = obj; p; p = p.parent) {
          if (!p.visible) return;
        }
        // 排除为裁切溢出灌木设定的 -99 隐藏三角形
        const pos = obj.geometry?.attributes?.position;
        if (pos && obj.name?.startsWith('OptBatch_') && /shrub|flower/.test(obj.name)) {
          return;
        }
        meshBox.setFromObject(obj);
        if (!meshBox.isEmpty()) visBox.union(meshBox);
      });

      const size = visBox.getSize(new THREE.Vector3());
      const center = visBox.getCenter(new THREE.Vector3());
      const targetSpan = 10.6;
      const fitScale = size.x > 0.1 || size.z > 0.1
        ? targetSpan / Math.max(size.x, size.z)
        : 0.31;

      const wrap = new THREE.Group();
      raw.scale.setScalar(fitScale);
      raw.position.set(
        -center.x * fitScale,
        -visBox.min.y * fitScale + 0.015,
        -center.z * fitScale,
      );
      wrap.add(raw);
      this.modelGroup = wrap;
      this.house.add(wrap);

      if (this.mascotGroup) {
        wrap.updateMatrixWorld(true);
        const mBox = new THREE.Box3().setFromObject(this.mascotGroup);
        mascotCenterLocal = mBox.getCenter(new THREE.Vector3());
      }
    } catch (err) {
      console.warn('BrandHonorPlaza GLB load fallback:', err);
    }

    // 仅在中央小狮子雕像本体上绑定点击跳跃触发体，点击广场其余空白/展板不弹窗
    const mascotHit = new THREE.Mesh(
      new THREE.CylinderGeometry(1.42, 1.42, 3.4, 12),
      new THREE.MeshBasicMaterial({ visible: false }),
    );
    mascotHit.position.set(mascotCenterLocal.x, 1.7, mascotCenterLocal.z);
    mascotHit.userData.brandAction = 'mascot_jump';
    this.house.add(mascotHit);
    this.clickables.push(mascotHit);

    this.colliders[0].lx = mascotCenterLocal.x;
    this.colliders[0].lz = mascotCenterLocal.z;
    this.syncColliders(true);
  }

  triggerBuild() {
    this.state = 'ready';
    this.buildTime = 1.0;
    if (this.portalArrow) this.portalArrow.visible = false;
    this.syncColliders(true);
    sfx.rise?.();
  }

  triggerCollapse() {}

  replayBuild(speed = this.buildSpeed) {
    this.buildSpeed = speed;
    this.triggerBuild();
  }

  forceBuilt() {
    this.state = 'ready';
    this.buildTime = 1.0;
    if (this.portalArrow) this.portalArrow.visible = false;
    this.syncColliders(true);
  }

  playMascotJump() {
    this.celebT = 2.0;
    sfx.cheer?.();
    if (this.activeAction && this.idleAction) {
      this.activeAction.reset();
      this.activeAction.setLoop(THREE.LoopRepeat, 2);
      this.activeAction.clampWhenFinished = false;
      this.activeAction.play();
      this.idleAction.crossFadeTo(this.activeAction, 0.16, false);
      this.activeRevertT = Math.max(1.8, (this.activeAction.getClip()?.duration || 1.1) * 1.8);
    }
  }

  handleClick(hitObj) {
    if (hitObj?.userData?.brandAction === 'mascot_jump') {
      this.playMascotJump();
      return true;
    }
    return false;
  }

  update(dt) {
    this.time += dt;
    this.root.position.set(this.cx, 0, this.cz);
    this.root.rotation.y = this.rotY;
    this.house.scale.setScalar(this.scale);
    this.syncColliders(this.state === 'building' || this.state === 'ready');

    if (this.mixer) {
      this.mixer.update(dt);
      if (this.activeRevertT > 0) {
        this.activeRevertT -= dt;
        if (this.activeRevertT <= 0 && this.idleAction && this.activeAction) {
          this.idleAction.reset().play();
          this.activeAction.crossFadeTo(this.idleAction, 0.28, false);
        }
      }
    }

    if (this.celebT > 0) this.celebT = Math.max(0, this.celebT - dt);
    const pulse = this.celebT > 0 ? Math.sin(this.celebT * 10) * 0.14 * Math.min(1, this.celebT) : 0;

    for (const c of this.confetti) {
      c.mesh.position.y = c.baseY + Math.sin(this.time * 2.4 + c.phase) * 0.08 + Math.max(0, pulse) * 0.5;
      c.mesh.rotation.y += dt * 1.4;
    }
    for (const b of this.balloons) {
      b.mesh.position.y = b.baseY + Math.sin(this.time * 1.8 + b.phase) * 0.05;
    }
    for (const f of this.flags) {
      f.mesh.rotation.z = f.baseRotZ + Math.sin(this.time * 3.1 + f.phase) * 0.06;
    }
    for (const beam of this.beams) {
      if (beam.material) {
        beam.material.opacity = 0.18 + 0.07 * Math.sin(this.time * 2.2) + (this.celebT > 0 ? 0.12 : 0);
      }
    }
    return null;
  }
}
