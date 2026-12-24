// ============================================================================
// 共享哑光黏土/软胶手账风建模与贴图工具（clayHelpers.js）
// 供全园模块化 Scene Cartridge 统一复用，保持画风、材质与接口 100% 一致
// ============================================================================
import * as THREE from 'three';
import {
  canvasTexture, crayonGrain, downArrowTexture,
  roughLine, rng, FONT,
} from '../textures.js';

// 唯一全园比例尺锚点常量（对齐 character.js 中 5 位真实角色 1.22u–1.25u 身高）
export const SCALE_SPEC = Object.freeze({
  HERO_H: 1.25,
  IMPORT_110_TO_125: 1.25 / 1.10,
  MAX_S_H: 2.5,
  MAX_M_H: 3.6,
  MAX_L_H: 5.2,
});

export function easeOutBack(x) {
  const c1 = 1.78, c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

export function clayMat(hex, roughness = 0.85, metalness = 0.0) {
  return new THREE.MeshStandardMaterial({ color: hex, roughness, metalness });
}

export function roundedBoxGeo(w, h, d, r = 0.06) {
  const rad = Math.min(r, w * 0.42, h * 0.42, d * 0.42);
  // 2D 轮廓预扣 bevelSize（rad），确保挤压斜角后实际三维尺寸严格等于 (w, h, d)，贴地不沉陷
  const hw = Math.max(0.004, w * 0.5 - rad);
  const hh = Math.max(0.004, h * 0.5 - rad);
  const cr = Math.min(rad * 0.35, hw * 0.45, hh * 0.45);
  const shape = new THREE.Shape();
  shape.moveTo(-hw + cr, -hh);
  shape.lineTo(hw - cr, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + cr);
  shape.lineTo(hw, hh - cr);
  shape.quadraticCurveTo(hw, hh, hw - cr, hh);
  shape.lineTo(-hw + cr, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - cr);
  shape.lineTo(-hw, -hh + cr);
  shape.quadraticCurveTo(-hw, -hh, -hw + cr, -hh);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.008, d - rad * 2),
    bevelEnabled: true,
    bevelThickness: rad,
    bevelSize: rad,
    bevelSegments: 2,
    curveSegments: 4,
  });
  geo.center();
  return geo;
}

export function makeSignTex(lines, {
  w = 512, h = 220, bg = '#FCF8EE', fg = '#3A322C', fg2 = '#6B5D52',
  border = '#D6C8B0', fs = 54, fs2 = 30, radius = 28,
} = {}) {
  const dpr = w < 512 ? 2 : 1;
  const c = document.createElement('canvas');
  c.width = Math.round(w * dpr);
  c.height = Math.round(h * dpr);
  const ctx = c.getContext('2d');
  ctx.scale(dpr, dpr);

  const strokeW = Math.max(5, Math.min(10, Math.round(Math.min(w, h) * 0.05)));
  const inset = Math.ceil(strokeW * 0.5) + 2;
  ctx.beginPath();
  ctx.roundRect(inset, inset, w - inset * 2, h - inset * 2, Math.min(radius, Math.floor(Math.min(w, h) * 0.45)));
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.lineWidth = strokeW;
  ctx.strokeStyle = border;
  ctx.stroke();

  const padX = Math.max(18, Math.round(w * 0.065));
  const maxTextW = Math.max(40, w - padX * 2);
  const fitFontSize = (text, weight, targetPx, minPx) => {
    let cur = Math.max(minPx, Math.round(targetPx));
    ctx.font = `${weight} ${cur}px ${FONT}`;
    const measured = ctx.measureText(String(text || '')).width;
    if (measured > maxTextW && measured > 0) {
      cur = Math.max(minPx, Math.floor(cur * (maxTextW / measured)));
      ctx.font = `${weight} ${cur}px ${FONT}`;
    }
    return cur;
  };

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (lines.length === 1) {
    ctx.fillStyle = fg;
    const target = Math.min(Math.round(h * 0.60), Math.max(fs, Math.round(h * 0.46)));
    fitFontSize(lines[0], 800, target, 14);
    ctx.fillText(lines[0], w / 2, h / 2);
  } else {
    ctx.fillStyle = fg;
    const target1 = Math.min(Math.round(h * 0.40), Math.max(fs, Math.round(h * 0.34)));
    const actual1 = fitFontSize(lines[0], 800, target1, 14);
    ctx.fillText(lines[0], w / 2, h * 0.35);

    ctx.fillStyle = fg2;
    const target2 = Math.min(Math.round(actual1 * 0.78), Math.max(fs2, Math.round(h * 0.22)));
    fitFontSize(lines[1], 700, target2, 12);
    ctx.fillText(lines[1], w / 2, h * 0.72);
  }
  const tex = canvasTexture(c);
  tex.anisotropy = 4;
  return tex;
}

export function makeSignBoard(lines, opts = {}) {
  const { w = 1.8, h = 0.78, postH = 0.65, postColor = 0x9C7A5C, texW = 512, texH, ...rest } = opts;
  const g = new THREE.Group();
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, postH, 10), clayMat(postColor, 0.88));
  post.position.y = postH * 0.5;
  g.add(post);

  const boardMesh = new THREE.Mesh(roundedBoxGeo(w + 0.08, h + 0.08, 0.08, 0.03), clayMat(0xEFE5D4, 0.86));
  boardMesh.position.y = postH + h * 0.5;
  g.add(boardMesh);

  const pxH = texH || Math.max(128, Math.round(texW * (h / Math.max(0.2, w))));
  const tex = makeSignTex(lines, { ...rest, w: texW, h: pxH });
  const face = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.05, toneMapped: false })
  );
  face.position.set(0, postH + h * 0.5, 0.046);
  const faceBack = face.clone();
  faceBack.position.set(0, postH + h * 0.5, -0.046);
  faceBack.rotation.y = Math.PI;
  g.add(face, faceBack);
  return g;
}

export function makeCrayonPadSprite(radius, colorHex = '#EFE6D2', seed = 42) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 512;
  const ctx = c.getContext('2d');
  const rand = rng(seed);
  ctx.save();
  ctx.translate(256, 256);

  ctx.beginPath();
  for (let i = 0; i <= 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    const r = 212 + Math.sin(a * 3 + seed) * 14 + Math.cos(a * 5) * 8;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.clip();

  // 统一使用温和浅暖沙米色软垫，彻底废除地面五彩补丁与地面大字
  ctx.lineCap = 'round';
  for (let i = -20; i < 48; i++) {
    ctx.strokeStyle = '#D8C39E';
    ctx.globalAlpha = 0.20 + rand() * 0.14;
    ctx.lineWidth = 14 + rand() * 10;
    const y0 = i * 11;
    ctx.beginPath();
    ctx.moveTo(-240, y0 + 40);
    ctx.lineTo(240, y0 - 40);
    ctx.stroke();
  }
  ctx.restore();

  crayonGrain(ctx, 512, 512, 0.10, seed + 5);
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(radius * 2, radius * 2),
    new THREE.MeshBasicMaterial({
      map: canvasTexture(c),
      transparent: true,
      depthWrite: false,
      opacity: 0.26,
      toneMapped: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    })
  );
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.008;
  m.renderOrder = 3;
  m.userData.isCrayonPad = true;
  return m;
}

const WHITE_CLAY_COLOR = new THREE.Color(0xF3EFE6);

/**
 * 未探索白模常驻 → 走近色彩晕染点亮 (factor: 0 = 奶油白模 #F3EFE6, 1 = 完整原色)
 */
export function applyDormantClayState(rootGroup, factor = 1) {
  if (!rootGroup) return;
  const t = THREE.MathUtils.clamp(factor, 0, 1);
  rootGroup.traverse((obj) => {
    if (!obj.isMesh) return;
    if (obj.userData.isCrayonPad || obj.userData.skipWhiteClay) return;
    const mat = obj.material;
    if (!mat || Array.isArray(mat) || mat.visible === false) return;
    if (!obj.userData._origMatState) {
      // Clone shared material once per mesh so individual scenes tint cleanly without mutating siblings
      const cloned = mat.clone();
      obj.material = cloned;
      obj.userData._origMatState = {
        color: cloned.color ? cloned.color.clone() : null,
        emissive: cloned.emissive ? cloned.emissive.clone() : null,
        emissiveIntensity: cloned.emissiveIntensity ?? 0,
        map: cloned.map || null,
      };
    }
    const curMat = obj.material;
    const orig = obj.userData._origMatState;
    if (curMat.color && orig.color) {
      curMat.color.copy(WHITE_CLAY_COLOR).lerp(orig.color, t);
    }
    if (curMat.emissive && orig.emissive) {
      curMat.emissive.copy(orig.emissive);
      curMat.emissiveIntensity = orig.emissiveIntensity * t;
    }
    if (orig.map && curMat.isMeshStandardMaterial) {
      const nextMap = t > 0.35 ? orig.map : null;
      if (curMat.map !== nextMap) {
        curMat.map = nextMap;
        curMat.needsUpdate = true;
      }
    }
  });
}

export function makePortalArrow(y = 1.15) {
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({
    map: downArrowTexture(),
    transparent: true,
    depthWrite: false,
    toneMapped: false,
  }));
  sp.scale.set(0.76, 0.84, 1);
  sp.position.set(0, y, 0);
  sp.renderOrder = 24;
  return sp;
}

export function makeMiniCritter(kind = 'bear', jerseyHex = 0xE0675A, scale = 0.55) {
  const g = new THREE.Group();
  const headColors = {
    bear: 0xC9925E,
    greybear: 0xB8BCC2,
    rabbit: 0xF4E9DA,
    lion: 0xF2C56B,
    cat: 0xF2EAD8,
  };
  const hCol = headColors[kind] || 0xC9925E;

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.52, 14), clayMat(jerseyHex, 0.85));
  torso.position.y = 0.28;
  g.add(torso);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 14), clayMat(hCol, 0.84));
  head.position.y = 0.72;
  g.add(head);

  if (kind === 'rabbit') {
    [-0.10, 0.10].forEach((x) => {
      const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.22, 6, 8), clayMat(hCol, 0.84));
      ear.position.set(x, 1.08, 0);
      g.add(ear);
    });
  } else {
    [-0.18, 0.18].forEach((x) => {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), clayMat(hCol, 0.84));
      ear.position.set(x, 0.94, 0);
      g.add(ear);
    });
  }

  const eyeMat = clayMat(0x2B241E, 0.6);
  [-0.09, 0.09].forEach((x) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), eyeMat);
    eye.position.set(x, 0.74, 0.25);
    g.add(eye);
  });
  const blushMat = clayMat(0xF2A7A0, 0.86);
  [-0.15, 0.15].forEach((x) => {
    const bl = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), blushMat);
    bl.position.set(x, 0.68, 0.23);
    g.add(bl);
  });

  g.scale.setScalar(scale);
  return g;
}

export function makeMiniTrophy(scale = 1.0) {
  const g = new THREE.Group();
  const gold = clayMat(0xF2C85B, 0.58, 0.15);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.24, 0.12, 16), clayMat(0x6E5340, 0.85));
  base.position.y = 0.06;
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.22, 12), gold);
  stem.position.y = 0.22;
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.10, 0.28, 16), gold);
  cup.position.y = 0.44;
  g.add(base, stem, cup);
  g.scale.setScalar(scale);
  return g;
}

export function makeFlagMesh(type = 'cn', w = 0.48, h = 0.32) {
  const c = document.createElement('canvas');
  c.width = 160; c.height = 104;
  const ctx = c.getContext('2d');
  if (type === 'cn') {
    ctx.fillStyle = '#D9473A';
    ctx.fillRect(0, 0, 160, 104);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.fillRect(0, 0, 160, 24);
  } else if (type === 'es') {
    ctx.fillStyle = '#D9473A'; ctx.fillRect(0, 0, 160, 26);
    ctx.fillStyle = '#F2C866'; ctx.fillRect(0, 26, 160, 52);
    ctx.fillStyle = '#D9473A'; ctx.fillRect(0, 78, 160, 26);
  } else if (type === 'pink') {
    ctx.fillStyle = '#EE88A4'; ctx.fillRect(0, 0, 160, 104);
    ctx.fillStyle = '#FFFDF9'; ctx.font = `700 28px ${FONT}`; ctx.textAlign = 'center';
    ctx.fillText('女足小将', 80, 62);
  } else {
    ctx.fillStyle = '#3554A8'; ctx.fillRect(0, 0, 54, 104);
    ctx.fillStyle = '#FFFFFF'; ctx.fillRect(54, 0, 52, 104);
    ctx.fillStyle = '#D9473A'; ctx.fillRect(106, 0, 54, 104);
  }
  const geo = new THREE.PlaneGeometry(w, h);
  const mat = new THREE.MeshBasicMaterial({ map: canvasTexture(c), toneMapped: false });
  const front = new THREE.Mesh(geo, mat);
  const back = new THREE.Mesh(geo, mat);
  back.rotation.y = Math.PI;
  back.position.z = -0.002;
  front.add(back);
  return front;
}

// 统一 Scene Cartridge 动画推进器（L1/L2 白模常驻 → 走近色彩晕染点亮 + L3 小道具弹跳生长）
export class CartridgeAnimator {
  constructor(sceneObj) {
    this.host = sceneObj;
    this.parts = [];
  }

  reg(obj, delay = 0, dur = 0.44, mode = 'pop', layer = null) {
    const restPos = obj.position.clone();
    const restScale = obj.scale.clone();
    // 默认前两批（delay <= 0.18）视为主体地标白模常驻，其余为 L3 小道具弹跳生长
    const isLandmark = layer ? layer === 'landmark' : delay <= 0.18;
    if (isLandmark) {
      obj.visible = true;
      obj.scale.copy(restScale);
      applyDormantClayState(obj, 0);
    } else {
      obj.scale.set(0.001, 0.001, 0.001);
      obj.visible = false;
    }
    this.parts.push({ obj, delay, dur, mode, isLandmark, restPos, restScale, played: false });
    return obj;
  }

  triggerBuild(sfxFn) {
    if (this.host.state === 'building' || this.host.state === 'ready') return;
    this.host.state = 'building';
    this.host.buildTime = 0;
    if (this.host.portalArrow) this.host.portalArrow.visible = false;
    this.parts.forEach((p) => {
      p.obj.visible = !p.obj.userData?.studioHidden;
      if (p.isLandmark) {
        p.obj.scale.copy(p.restScale);
        applyDormantClayState(p.obj, 0);
      } else {
        p.obj.scale.set(0.001, 0.001, 0.001);
      }
      p.played = false;
    });
    sfxFn?.();
  }

  forceBuilt() {
    this.host.state = 'ready';
    if (this.host.portalArrow) this.host.portalArrow.visible = false;
    this.parts.forEach((p) => {
      p.obj.visible = !p.obj.userData?.studioHidden;
      p.obj.scale.copy(p.restScale);
      p.obj.position.copy(p.restPos);
      if (p.isLandmark) applyDormantClayState(p.obj, 1);
      p.played = true;
    });
  }

  step(dt, sfxStepFn) {
    const h = this.host;
    if (h.portalArrow && h.state === 'dormant') {
      h.portalArrow.visible = true;
      h.portalArrow.position.y = 1.15 + Math.sin(h.time * 3.2) * 0.14;
    }
    if (h.state !== 'building') return false;
    h.buildTime += dt * (h.buildSpeed || 1);
    let done = true;
    this.parts.forEach((p, i) => {
      if (p.obj.userData?.studioHidden) {
        p.obj.visible = false;
      }
      if (p.isLandmark) {
        const colorP = THREE.MathUtils.clamp((h.buildTime - p.delay * 0.5) / 0.65, 0, 1);
        applyDormantClayState(p.obj, colorP);
        p.obj.scale.copy(p.restScale);
        p.obj.position.copy(p.restPos);
        if (colorP < 1) done = false;
        else if (!p.played) { p.played = true; sfxStepFn?.(i); }
        return;
      }
      const local = (h.buildTime - p.delay) / p.dur;
      if (local <= 0) {
        done = false;
        p.obj.scale.set(0.001, 0.001, 0.001);
      } else if (local < 1) {
        done = false;
        if (!p.played) {
          p.played = true;
          sfxStepFn?.(i);
        }
        const e = easeOutBack(local);
        if (p.mode === 'rise') {
          p.obj.scale.set(p.restScale.x, Math.max(0.01, p.restScale.y * e), p.restScale.z);
          p.obj.position.y = p.restPos.y - (1 - Math.min(1, local)) * 0.42;
        } else {
          const s = Math.max(0.01, e);
          p.obj.scale.set(p.restScale.x * s, p.restScale.y * s, p.restScale.z * s);
        }
      } else {
        p.obj.scale.copy(p.restScale);
        p.obj.position.copy(p.restPos);
      }
    });
    if (done) h.state = 'ready';
    return done;
  }
}

/**
 * 按 userData.growStep 批量注册到现有 CartridgeAnimator（不重复注册子节点）
 * 每个带 userData.growStep 的节点可附带 growDelay / growDur / growMode / growLayer
 */
export function registerGrowSteps(anim, rootGroup, opts = {}) {
  if (!anim || !rootGroup) return [];
  const stepInterval = opts.stepInterval ?? 0.085;
  const defaultDur = opts.defaultDur ?? 0.44;
  const landmarkMaxStep = opts.landmarkMaxStep ?? 1;
  const collected = [];

  const walk = (node) => {
    if (!node) return;
    if (node !== rootGroup && node.userData && node.userData.growStep !== undefined) {
      collected.push(node);
      return; // 不递归进已注册节点的子级，避免重复缩放/涂白
    }
    if (node.children) {
      for (const ch of node.children) walk(ch);
    }
  };
  walk(rootGroup);

  collected.sort((a, b) => (Number(a.userData.growStep) || 0) - (Number(b.userData.growStep) || 0));
  collected.forEach((obj) => {
    const step = Number(obj.userData.growStep) || 0;
    const delay = obj.userData.growDelay ?? step * stepInterval;
    const dur = obj.userData.growDur ?? defaultDur;
    const mode = obj.userData.growMode ?? (step <= 1 ? 'rise' : 'pop');
    const layer = obj.userData.growLayer ?? (step <= landmarkMaxStep ? 'landmark' : 'prop');
    anim.reg(obj, delay, dur, mode, layer);
  });
  return collected;
}

/**
 * F3 调试线框覆盖层（默认关闭 0 污染）：
 * - 按 F3 切换所有 stage 的 THREE.Box3 包围盒线框 + 声明 footprint 贴地虚框 + 主角旁 1.25u 比例标尺
 */
export function mountScaleDebugOverlay({ scene, getStages, getHero }) {
  const debugGroup = new THREE.Group();
  debugGroup.name = 'f3_scale_debug_overlay';
  debugGroup.visible = false;
  scene.add(debugGroup);

  const stageBoxesGroup = new THREE.Group();
  debugGroup.add(stageBoxesGroup);

  // 主角旁 1.25u 比例标尺（含 0 / 0.5 / 1.0 / 1.25u 刻度横条）
  const rulerGroup = new THREE.Group();
  const poleMat = new THREE.MeshBasicMaterial({ color: 0xFF3366, toneMapped: false });
  const tickMat = new THREE.MeshBasicMaterial({ color: 0xFFCC00, toneMapped: false });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, SCALE_SPEC.HERO_H, 8), poleMat);
  pole.position.y = SCALE_SPEC.HERO_H * 0.5;
  rulerGroup.add(pole);

  [0, 0.5, 1.0, SCALE_SPEC.HERO_H].forEach((yTick, idx) => {
    const isTop = idx === 3;
    const tick = new THREE.Mesh(
      new THREE.BoxGeometry(isTop ? 0.42 : 0.24, 0.025, 0.025),
      isTop ? poleMat : tickMat
    );
    tick.position.set(isTop ? 0.18 : 0.10, yTick, 0);
    rulerGroup.add(tick);
  });
  const baseRing = new THREE.Mesh(
    new THREE.RingGeometry(0.45, 0.52, 24),
    new THREE.MeshBasicMaterial({ color: 0xFF3366, side: THREE.DoubleSide, toneMapped: false })
  );
  baseRing.rotation.x = -Math.PI / 2;
  baseRing.position.y = 0.03;
  rulerGroup.add(baseRing);
  debugGroup.add(rulerGroup);

  let enabled = false;
  let badgeEl = null;

  function ensureBadge() {
    if (badgeEl || typeof document === 'undefined') return;
    badgeEl = document.createElement('div');
    badgeEl.id = 'f3-debug-badge';
    badgeEl.style.cssText = [
      'position:fixed;left:50%;bottom:14px;transform:translateX(-50%);z-index:9999;',
      'background:rgba(30,28,32,0.86);color:#FFE066;border:1.5px solid #FF4D6D;',
      'border-radius:999px;padding:4px 14px;font:700 12px/1.4 monospace;pointer-events:none;',
      'display:none;',
    ].join('');
    badgeEl.textContent = `F3 DEBUG · HERO_H=${SCALE_SPEC.HERO_H.toFixed(2)}u · Stage BBox Wireframes`;
    document.body.appendChild(badgeEl);
  }

  function clearBoxes() {
    while (stageBoxesGroup.children.length > 0) {
      const child = stageBoxesGroup.children[0];
      stageBoxesGroup.remove(child);
      child.geometry?.dispose?.();
      if (Array.isArray(child.material)) child.material.forEach((m) => m.dispose?.());
      else child.material?.dispose?.();
    }
  }

  const TIER_COLORS = {
    XL: 0xFF3B30,
    L: 0xFF9500,
    M: 0x007AFF,
    S: 0x34C759,
  };

  function computeTightWorldBox(rootObj) {
    const out = new THREE.Box3();
    rootObj.updateWorldMatrix(true, true);
    const instMat = new THREE.Matrix4();
    const corner = new THREE.Vector3();
    const expandGeo = (geo, mat4) => {
      if (!geo) return;
      if (!geo.boundingBox) geo.computeBoundingBox();
      const gb = geo.boundingBox;
      if (!gb || gb.isEmpty()) return;
      const xs = [gb.min.x, gb.max.x];
      const ys = [gb.min.y, gb.max.y];
      const zs = [gb.min.z, gb.max.z];
      for (let ix = 0; ix < 2; ix++) {
        for (let iy = 0; iy < 2; iy++) {
          for (let iz = 0; iz < 2; iz++) {
            corner.set(xs[ix], ys[iy], zs[iz]).applyMatrix4(mat4);
            out.expandByPoint(corner);
          }
        }
      }
    };
    rootObj.traverse((obj) => {
      if (!obj.visible || (!obj.isMesh && !obj.isInstancedMesh)) return;
      if (obj.userData?.isCrayonPad || obj.userData?.skipMeasure) return;
      const mat = Array.isArray(obj.material) ? obj.material[0] : obj.material;
      if (mat && mat.visible === false) return;
      for (let p = obj.parent; p && p !== rootObj; p = p.parent) {
        if (!p.visible) return;
      }
      if (obj.isInstancedMesh) {
        const cnt = obj.count ?? 0;
        for (let i = 0; i < cnt; i++) {
          obj.getMatrixAt(i, instMat);
          instMat.premultiply(obj.matrixWorld);
          expandGeo(obj.geometry, instMat);
        }
      } else {
        expandGeo(obj.geometry, obj.matrixWorld);
      }
    });
    return out;
  }

  function rebuildBoxes() {
    clearBoxes();
    const entries = getStages?.() || [];
    for (const entry of entries) {
      const inst = entry?.inst;
      const cfg = entry?.cfg;
      if (cfg?.id === 'expedition' || cfg?.id === 'cup2034') continue;
      const targetRoot = inst?.root || inst?.group;
      if (!targetRoot) continue;
      const box = computeTightWorldBox(targetRoot);
      if (box.isEmpty()) continue;
      const color = TIER_COLORS[cfg?.tier] || 0x00C2FF;
      const helper = new THREE.Box3Helper(box, color);
      helper.renderOrder = 999;
      stageBoxesGroup.add(helper);

      // 若 manifest 声明了 footprint，在地面同步绘制金色旋转 OBB 轮廓
      if (cfg?.footprint?.w && cfg?.footprint?.d) {
        const hw = cfg.footprint.w * 0.5;
        const hd = cfg.footprint.d * 0.5;
        const pts = [
          new THREE.Vector3(-hw, 0.08, -hd),
          new THREE.Vector3(hw, 0.08, -hd),
          new THREE.Vector3(hw, 0.08, hd),
          new THREE.Vector3(-hw, 0.08, hd),
          new THREE.Vector3(-hw, 0.08, -hd),
        ];
        const lineGeo = new THREE.BufferGeometry().setFromPoints(pts);
        const lineMat = new THREE.LineBasicMaterial({ color: 0xFFE600, toneMapped: false });
        const obbLine = new THREE.Line(lineGeo, lineMat);
        obbLine.position.set(cfg.x || 0, 0, cfg.z || 0);
        obbLine.rotation.y = THREE.MathUtils.degToRad(-(cfg.rotDeg || 0));
        obbLine.renderOrder = 1000;
        stageBoxesGroup.add(obbLine);
      }
    }
  }

  function setEnabled(next) {
    enabled = !!next;
    debugGroup.visible = enabled;
    ensureBadge();
    if (badgeEl) badgeEl.style.display = enabled ? 'block' : 'none';
    if (enabled) rebuildBoxes();
    else clearBoxes();
  }

  function toggle() {
    setEnabled(!enabled);
    return enabled;
  }

  function update() {
    if (!enabled) return;
    const hero = getHero?.();
    if (hero?.position) {
      rulerGroup.position.set(hero.position.x + 0.85, 0, hero.position.z);
    }
  }

  const onKeyDown = (e) => {
    if (e.code === 'F3') {
      e.preventDefault();
      toggle();
    }
  };
  if (typeof window !== 'undefined') {
    window.addEventListener('keydown', onKeyDown);
    window.__toggleF3Debug = (force) => (typeof force === 'boolean' ? (setEnabled(force), enabled) : toggle());
  }

  return {
    toggle,
    setEnabled,
    rebuildBoxes,
    update,
    isEnabled: () => enabled,
    dispose() {
      clearBoxes();
      scene.remove(debugGroup);
      if (typeof window !== 'undefined') window.removeEventListener('keydown', onKeyDown);
      badgeEl?.remove?.();
    },
  };
}
