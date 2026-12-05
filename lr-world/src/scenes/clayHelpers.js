// ============================================================================
// 共享哑光黏土/软胶手账风建模与贴图工具（clayHelpers.js）
// 供全园模块化 Scene Cartridge 统一复用，保持画风、材质与接口 100% 一致
// ============================================================================
import * as THREE from 'three';
import {
  canvasTexture, crayonGrain, downArrowTexture,
  roughLine, rng, FONT,
} from '../textures.js';

export function easeOutBack(x) {
  const c1 = 1.78, c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

export function clayMat(hex, roughness = 0.85, metalness = 0.0) {
  return new THREE.MeshStandardMaterial({ color: hex, roughness, metalness });
}

export function roundedBoxGeo(w, h, d, r = 0.06) {
  const rad = Math.min(r, w * 0.42, h * 0.42, d * 0.42);
  const shape = new THREE.Shape();
  const x = -w / 2 + rad, y = -h / 2 + rad;
  const iw = w - rad * 2, ih = h - rad * 2;
  shape.moveTo(x, y - rad);
  shape.lineTo(x + iw, y - rad);
  shape.quadraticCurveTo(x + iw + rad, y - rad, x + iw + rad, y);
  shape.lineTo(x + iw + rad, y + ih);
  shape.quadraticCurveTo(x + iw + rad, y + ih + rad, x + iw, y + ih + rad);
  shape.lineTo(x, y + ih + rad);
  shape.quadraticCurveTo(x - rad, y + ih + rad, x - rad, y + ih);
  shape.lineTo(x - rad, y);
  shape.quadraticCurveTo(x - rad, y - rad, x, y - rad);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.01, d - rad * 2),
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
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');

  ctx.beginPath();
  ctx.roundRect(6, 6, w - 12, h - 12, radius);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.lineWidth = 8;
  ctx.strokeStyle = border;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (lines.length === 1) {
    ctx.fillStyle = fg;
    ctx.font = `700 ${fs}px ${FONT}`;
    ctx.fillText(lines[0], w / 2, h / 2);
  } else {
    ctx.fillStyle = fg;
    ctx.font = `700 ${fs}px ${FONT}`;
    ctx.fillText(lines[0], w / 2, h * 0.36);
    ctx.fillStyle = fg2;
    ctx.font = `600 ${fs2}px ${FONT}`;
    ctx.fillText(lines[1], w / 2, h * 0.72);
  }
  return canvasTexture(c);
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
  g.add(face);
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
    ctx.strokeStyle = '#EFE6D2';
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
      opacity: 0.58,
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
  const mat = new THREE.MeshBasicMaterial({ map: canvasTexture(c), side: THREE.DoubleSide, toneMapped: false });
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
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
      p.obj.visible = true;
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
      p.obj.visible = true;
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
