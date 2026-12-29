// 双主角 3D 角色系统：
// 1. Lyu（吕孟洋）：加载静态 lyu.glb，用顶点着色器程序化蒙皮驱动走路 / 带球跑 / 挥手 / 歪头 / 甩尾 / 射门
// 2. RedPlayer（红衣小将新角色）：加载根据参考图 1 烘焙的分层关节 red_player.glb，零拉伸驱动全套同款动作与交互
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone as cloneSkeleton } from 'three/addons/utils/SkeletonUtils.js';
import { blobShadowTexture, redMarkerTexture } from './textures.js';
import { ENTRY_STOMP_TIMING, OUTFIT_SHOW_TIMING } from './config/bookManifest.js';

const DEFORM_GLSL = /* glsl */`
uniform float uLegL, uLegR, uLift;
uniform float uArmSwingL, uArmSwingR, uArmRaiseL, uArmRaiseR;
uniform float uHeadRoll, uHeadNod, uTail;
mat3 rX(float a){ float c=cos(a), s=sin(a); return mat3(1.,0.,0., 0.,c,s, 0.,-s,c); }
mat3 rY(float a){ float c=cos(a), s=sin(a); return mat3(c,0.,-s, 0.,1.,0., s,0.,c); }
mat3 rZ(float a){ float c=cos(a), s=sin(a); return mat3(c,s,0., -s,c,0., 0.,0.,1.); }
void applyRot(inout vec3 p, inout vec3 n, mat3 R, vec3 pivot, float w){
  if (w <= 0.0) return;
  vec3 rp = R * (p - pivot) + pivot;
  p = mix(p, rp, w);
  n = normalize(mix(n, R * n, w));
}
`;

const DEFORM_BODY = /* glsl */`
  vec3 dPos = position;
  vec3 dNor = objectNormal;
  {
    float x = position.x, y = position.y, z = position.z;
    // 尾巴
    float wt = smoothstep(-0.10, -0.20, x) * (1.0 - smoothstep(0.22, 0.30, y));
    applyRot(dPos, dNor, rY(uTail), vec3(-0.14, 0.12, 0.0), wt);
    // 腿（按 Z 分左右）
    float legBand = (1.0 - smoothstep(0.12, 0.20, y)) * (1.0 - wt);
    float sideL = smoothstep(0.015, -0.035, z);
    float sideR = smoothstep(-0.015, 0.035, z);
    applyRot(dPos, dNor, rZ(uLegL), vec3(0.0, 0.20, -0.10), legBand * sideL);
    applyRot(dPos, dNor, rZ(uLegR), vec3(0.0, 0.20,  0.10), legBand * sideR);
    dPos.y += legBand * (sideL * max(0.0, sin(uLegL*3.0)) + sideR * max(0.0, sin(uLegR*3.0))) * uLift;
    // 手臂
    float armBand = smoothstep(0.165, 0.235, abs(z)) * smoothstep(0.15, 0.21, y) * (1.0 - smoothstep(0.425, 0.455, y));
    float aL = armBand * step(z, 0.0);
    float aR = armBand * step(0.0, z);
    applyRot(dPos, dNor, rX( uArmRaiseL) * rZ(uArmSwingL), vec3(0.0, 0.40, -0.19), aL);
    applyRot(dPos, dNor, rX(-uArmRaiseR) * rZ(uArmSwingR), vec3(0.0, 0.40,  0.19), aR);
    // 头
    float wh = smoothstep(0.405, 0.47, y) * (1.0 - armBand);
    applyRot(dPos, dNor, rX(uHeadRoll) * rZ(uHeadNod), vec3(0.0, 0.43, 0.0), wh);
  }
`;

// 角色通用基类：封装朝向、待机微动作、挥手/欢呼/射门、带球跑姿态与头顶红色倒三角
class BaseCharacter {
  constructor(scene, { id, name, height = 1.25, footprintKind = 'paw' }) {
    this.scene = scene;
    this.id = id;
    this.name = name;
    this.height = height;
    this.footprintKind = footprintKind;

    this.root = new THREE.Group();
    this.root.visible = false; // 加载期间默认隐藏，防止在封面正中央 (0,0) 闪烁露馅
    this.body = new THREE.Group();
    this.root.add(this.body);
    scene.add(this.root);

    this.heading = 0;
    this.targetHeading = 0;
    this.walkPhase = 0;
    this.walkW = 0;
    this.dribbleW = 0;
    this.time = 0;
    this.idleTime = 0;
    this.gesture = null;       // { type, t, dur }
    this.nextGesture = 2.5;
    this.forced = null;        // { type: 'cheer' | 'kick' | 'outfit' | 'entryStomp', t }
    this.dribbleFlick = null;  // { side: 1 | -1, t, dur }
    this.visibleScale = 1;
    this.isMain = true;

    // 接触软阴影
    const sh = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({ map: blobShadowTexture(), transparent: true, depthWrite: false, opacity: 0.55 })
    );
    sh.rotation.x = -Math.PI / 2;
    sh.position.y = 0.012;
    sh.scale.set(0.95, 0.75, 1);
    sh.renderOrder = 2;
    this.shadow = sh;
    this.root.add(sh);

    // 主角专属头顶极简红色小倒三角 ▼（非主控伙伴态自动隐藏，严守 UI 清屏红线）
    const mk = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: redMarkerTexture(), depthTest: false, transparent: true })
    );
    mk.scale.set(0.22, 0.22, 1);
    mk.renderOrder = 50;
    this.marker = mk;
    this.root.add(mk);

    // 隐形点击拾取柱（支持直接点击场景中的伙伴互动或一键切换操控角色）
    const hitGeo = new THREE.CylinderGeometry(0.42, 0.42, height * 1.05, 12);
    const hitMat = new THREE.MeshBasicMaterial({ visible: false });
    this.hitMesh = new THREE.Mesh(hitGeo, hitMat);
    this.hitMesh.position.y = height * 0.52;
    this.hitMesh.userData.character = this;
    this.root.add(this.hitMesh);
  }

  setMainProtagonist(flag) {
    this.isMain = flag;
    this.marker.visible = flag;
  }

  setPosition(x, z) { this.root.position.set(x, 0, z); }
  get position() { return this.root.position; }

  faceTowards(dx, dz) {
    if (Math.abs(dx) > 1e-5 || Math.abs(dz) > 1e-5) {
      this.targetHeading = Math.atan2(dx, dz);
    }
  }

  playGesture(type, dur = 2.0) { this.gesture = { type, t: 0, dur }; }

  playDribbleFlick(side = 1, strength = 1) {
    this.dribbleFlick = { side, strength, t: 0, dur: 0.22 + Math.max(0, strength - 1) * 0.14 };
  }

  // 计算当前帧通用姿态参数，交由子类驱动 Shader 或骨骼节点
  computePose(dt, moving, speedNorm, camYaw, dribbleMode = false) {
    this.time += dt;
    let dh = this.targetHeading - this.heading;
    dh = Math.atan2(Math.sin(dh), Math.cos(dh));
    this.heading += dh * Math.min(1, dt * (dribbleMode ? 13 : 10));
    this.root.rotation.y = this.heading;

    this.walkW = THREE.MathUtils.damp(this.walkW || 0, moving ? 1 : 0, 11, dt);
    this.dribbleW = THREE.MathUtils.damp(this.dribbleW || 0, dribbleMode ? 1 : 0, 9, dt);
    const w = this.walkW;
    const dr = this.dribbleW;

    // 带球跑时步频明显加快，更有追球冲刺感
    const cadence = (8.5 + speedNorm * 3.5) * (1 - dr) + (10.6 + speedNorm * 5.2) * dr;
    if (moving) this.walkPhase += dt * cadence;
    const s = Math.sin(this.walkPhase);
    const c = Math.cos(this.walkPhase);

    if (!moving && !this.forced) {
      this.idleTime += dt;
      if (this.isMain && this.idleTime > 1.1 && !dribbleMode) {
        this.targetHeading = camYaw;
      }
      this.nextGesture -= dt;
      if (this.nextGesture <= 0 && !this.gesture && !dribbleMode) {
        this.playGesture(Math.random() < 0.55 ? 'wave' : 'tilt', 2.2);
        this.nextGesture = 3.6 + Math.random() * 2.6;
      }
    } else {
      this.idleTime = 0;
      if (this.gesture && moving) this.gesture = null;
    }

    let armRaiseR = 0, armRaiseL = 0, headRoll = 0, headNod = 0, armSwingR = 0, armSwingL = 0;
    if (this.gesture) {
      const g = this.gesture;
      g.t += dt;
      const k = Math.min(1, g.t / 0.28) * Math.min(1, Math.max(0, (g.dur - g.t) / 0.34));
      if (g.type === 'wave') {
        armRaiseR = k * (1.62 + Math.sin(g.t * 13) * 0.28);
        armSwingR = k * (0.28 + Math.cos(g.t * 13) * 0.18);
        headRoll = k * 0.15;
      } else if (g.type === 'tilt') {
        headRoll = k * 0.26 * Math.sin(Math.min(1, g.t / 0.5) * Math.PI / 2) * (g.t < g.dur / 2 ? 1 : -0.6);
        headNod = k * 0.05;
      } else if (g.type === 'hello') {
        armRaiseR = k * (1.58 + Math.sin(g.t * 12) * 0.28);
        armRaiseL = k * (1.58 + Math.sin(g.t * 12 + 1.5) * 0.28);
      }
      if (g.t >= g.dur) this.gesture = null;
    }

    // 带球跑冲刺微屈肘与前倾视线
    if (dr > 0.01 && !this.gesture && !this.forced) {
      armRaiseL += dr * (0.24 + 0.16 * w);
      armRaiseR += dr * (0.24 + 0.16 * w);
      headNod += dr * (0.06 + 0.05 * w);
    }

    // 带球触球瞬间的脚尖轻巧拨球动作
    let flickL = 0, flickR = 0, flickHop = 0;
    if (this.dribbleFlick) {
      const df = this.dribbleFlick;
      df.t += dt;
      const p = df.t / df.dur;
      if (p >= 1) {
        this.dribbleFlick = null;
      } else {
        const kickPulse = Math.sin(p * Math.PI) * df.strength;
        if (df.side > 0) flickR = kickPulse * 0.68;
        else flickL = kickPulse * 0.68;
        flickHop = kickPulse * 0.055;
      }
    }

    let bodyLean = w * (0.09 + dr * 0.10) + (1 - w) * dr * 0.05;
    let jumpY = flickHop;
    let legKick = 0;
    let squash = 0;

    if (this.forced) {
      const f = this.forced;
      if (f.type !== 'outfit' && f.type !== 'entryStomp') f.t += dt;
      if (f.type === 'cheer') {
        const k = Math.min(1, f.t / 0.2);
        armRaiseL = armRaiseR = k * (1.3 + Math.sin(f.t * 16) * 0.22);
        jumpY = Math.abs(Math.sin(f.t * 7.5)) * 0.32 * k;
        headNod = -0.12 * k;
      } else if (f.type === 'kick') {
        const t = f.t;
        const back = t < 0.25 ? t / 0.25 : Math.max(0, 1 - (t - 0.25) / 0.08);
        const fwd = t < 0.25 ? 0 : (t < 0.45 ? (t - 0.25) / 0.2 : Math.max(0, 1 - (t - 0.45) / 0.35));
        legKick = -back * 0.7 + fwd * 1.15;
        bodyLean = -0.12 * fwd + 0.1 * back;
        jumpY = Math.sin(Math.min(1, Math.max(0, (t - 0.2) / 0.4)) * Math.PI) * 0.28;
        armRaiseL = fwd * 0.9;
        armRaiseR = back * 0.6;
      } else if (f.type === 'entryStomp') {
        const { impact, release } = ENTRY_STOMP_TIMING;
        const ease = THREE.MathUtils.smoothstep;
        const crouch = ease(f.t, 0, 0.12) * (1 - ease(f.t, 0.12, 0.23));
        const lift = ease(f.t, 0.10, 0.24) * (1 - ease(f.t, 0.24, impact));
        const landing = ease(f.t, impact - 0.04, impact) * (1 - ease(f.t, impact, 0.46));
        const lookUp = ease(f.t, 0.40, 0.52) * (1 - ease(f.t, 0.52, release));
        jumpY = lift * 0.14;
        legKick = lift * 0.86;
        flickL = -lift * 0.16;
        bodyLean = 0.21 * (crouch + landing) - 0.07 * lookUp;
        squash = -0.12 * crouch - 0.15 * landing;
        headNod = 0.25 * (crouch + lift) - 0.19 * lookUp;
        armRaiseL = 0.54 * lift + 0.49 * lookUp;
        armRaiseR = 0.34 * lift + 0.68 * lookUp;
      } else if (f.type === 'outfit') {
        const t = f.t;
        const { takeoff, burst, land, duration } = OUTFIT_SHOW_TIMING;
        const ease = THREE.MathUtils.smoothstep;
        const prep = ease(t, 0.02, 0.13) * (1 - ease(t, 0.13, takeoff + 0.06));
        const flight = THREE.MathUtils.clamp((t - takeoff) / (land - takeoff), 0, 1);
        const hop = Math.sin(flight * Math.PI);
        const impact = ease(t, land - 0.025, land + 0.065) * (1 - ease(t, land + 0.065, land + 0.18));
        const salute = ease(t, land + 0.07, land + 0.20) * (1 - ease(t, duration - 0.28, duration - 0.03));
        const open = ease(t, burst - 0.055, burst + 0.07) * (1 - ease(t, burst + 0.08, land));
        const swing = Math.sin(t * 18);
        jumpY = hop * (f.reduced ? 0.17 : 0.49);
        squash = -0.16 * prep - 0.13 * impact + 0.045 * hop;
        bodyLean = 0.29 * prep - 0.15 * hop + 0.17 * impact;
        armRaiseL = 0.62 * prep + 0.60 * hop + 0.64 * open + (0.91 + 0.08 * swing) * salute;
        armRaiseR = 0.69 * prep + 0.68 * hop + 0.55 * open + (1.56 + 0.17 * swing) * salute;
        armSwingL = 0.33 * prep - 0.38 * hop + 0.26 * salute;
        armSwingR = -0.44 * prep + 0.21 * hop + 0.30 * salute;
        flickL -= 0.13 * hop;
        flickR += 0.32 * hop;
        headNod = 0.20 * prep - 0.14 * salute;
        headRoll = -0.06 * hop + 0.15 * salute;
        this.body.rotation.y = f.reduced ? 0.24 * hop : Math.PI * 2 * ease(t, takeoff, burst + 0.07);
      }
    }

    const strideAmp = 0.55 + dr * 0.25;
    const armAmp = 0.50 + dr * 0.24;
    const legL = s * strideAmp * w + flickL;
    const legR = -s * strideAmp * w + legKick + flickR;
    const swingL = -s * armAmp * w + armSwingL;
    const swingR = s * armAmp * w + armSwingR;

    // 身体颠步、摇摆、弹性呼吸
    const breathe = Math.sin(this.time * (2.2 + dr * 1.8)) * (0.018 + dr * 0.008) * (1 - w);
    const bobAmp = 0.075 + dr * 0.045;
    const bob = Math.abs(c) * bobAmp * w;
    this.body.position.y = bob + jumpY;
    this.body.rotation.z = s * (0.075 + dr * 0.02) * w;
    this.body.rotation.x = bodyLean;

    const sq = 1 + breathe - Math.max(0, -c) * (0.04 + dr * 0.02) * w + squash;
    const vs = this.visibleScale;
    this.body.scale.set(vs * (2 - sq), vs * sq, vs * (2 - sq));

    const hs = 1 - Math.min(0.45, (bob + jumpY) * 0.9);
    this.shadow.scale.set(0.95 * hs * vs, 0.75 * hs * vs, 1);
    this.shadow.material.opacity = 0.5 * hs;

    this.marker.position.y = (this.height + 0.36 + Math.sin(this.time * 3.2) * 0.05) * Math.max(0.01, vs) + jumpY;

    return {
      w, dr, s, c, moving,
      legL, legR, swingL, swingR,
      armRaiseL, armRaiseR,
      headRoll: headRoll + s * 0.06 * w,
      headNod,
    };
  }
}

export class Lyu extends BaseCharacter {
  constructor(scene) {
    super(scene, { id: 'lyu', name: '雪豹小将', height: 1.25, footprintKind: 'paw' });
    this.uniforms = {
      uLegL: { value: 0 }, uLegR: { value: 0 }, uLift: { value: 0.03 },
      uArmSwingL: { value: 0 }, uArmSwingR: { value: 0 },
      uArmRaiseL: { value: 0 }, uArmRaiseR: { value: 0 },
      uHeadRoll: { value: 0 }, uHeadNod: { value: 0 }, uTail: { value: 0 },
    };
  }

  async load(url) {
    const gltf = await new GLTFLoader().loadAsync(url);
    const mesh = gltf.scene.getObjectByProperty('isMesh', true);
    const old = mesh.material;
    const mat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: old.map,
      normalMap: old.normalMap,
      normalScale: new THREE.Vector2(0.22, 0.22),
      roughness: 0.86,
      metalness: 0.0,
      emissive: new THREE.Color(0xfffcf6),
      emissiveMap: old.map,
      emissiveIntensity: 0.46,
    });
    mat.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, this.uniforms);
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\n' + DEFORM_GLSL)
        .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n' + DEFORM_BODY + '\nobjectNormal = dNor;')
        .replace('#include <begin_vertex>', 'vec3 transformed = dPos;');
    };
    mesh.material = mat;
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    mesh.geometry.computeBoundingSphere();
    mesh.frustumCulled = false;

    const holder = new THREE.Group();
    holder.add(mesh);
    mesh.position.set(0, 0, 0);
    mesh.rotation.set(0, -Math.PI / 2, 0); // 正面 +X → +Z
    holder.scale.setScalar(this.height);
    this.mesh = mesh;
    this.body.add(holder);
    this.marker.position.y = this.height + 0.38;
  }

  update(dt, moving, speedNorm, camYaw, dribbleMode = false) {
    const P = this.computePose(dt, moving, speedNorm, camYaw, dribbleMode);
    const U = this.uniforms;
    U.uLift.value = 0.03 + P.dr * 0.026;
    U.uLegL.value = P.legL;
    U.uLegR.value = P.legR;
    U.uArmSwingL.value = P.swingL;
    U.uArmSwingR.value = P.swingR;
    U.uArmRaiseL.value = P.armRaiseL;
    U.uArmRaiseR.value = P.armRaiseR;
    U.uHeadRoll.value = P.headRoll;
    U.uHeadNod.value = P.headNod;
    U.uTail.value = Math.sin(this.time * (P.moving ? (9 + P.dr * 5) : 2.4)) * (P.moving ? 0.38 : 0.22);
  }
}

const playerSources = new Map();
export async function loadPlayerModel(url) {
  if (!playerSources.has(url)) {
    playerSources.set(url, new GLTFLoader().loadAsync(url).catch((error) => {
      playerSources.delete(url);
      throw error;
    }));
  }
  const { scene } = await playerSources.get(url);
  const model = cloneSkeleton(scene);
  model.traverse((part) => {
    if (!part.isMesh) return;
    const map = part.material?.map;
    if (map) {
      map.colorSpace = THREE.SRGBColorSpace;
      map.anisotropy = 8;
    }
    part.material = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map,
      roughness: 0.86,
      metalness: 0.0,
      emissive: new THREE.Color(0xfffcf6),
      emissiveMap: map,
      emissiveIntensity: 0.38,
    });
    part.frustumCulled = false;
  });
  return model;
}

export class RedPlayer extends BaseCharacter {
  constructor(scene) {
    super(scene, { id: 'red_player', name: '红衣小将', height: 1.24, footprintKind: 'shoe' });
    this.parts = {};
  }

  async load(url) {
    const gltf = await new GLTFLoader().loadAsync(url);
    const model = gltf.scene;
    model.traverse((obj) => {
      if (obj.isMesh) {
        const old = obj.material;
        if (old.map) {
          old.map.colorSpace = THREE.SRGBColorSpace;
          old.map.anisotropy = 8;
        }
        obj.material = new THREE.MeshStandardMaterial({
          color: 0xffffff,
          map: old.map,
          roughness: 0.86,
          metalness: 0.0,
          emissive: new THREE.Color(0xfffcf6),
          emissiveMap: old.map,
          emissiveIntensity: 0.38,
        });
        obj.frustumCulled = false;
      }
    });

    ['Torso', 'Head', 'ArmL', 'ArmR', 'LegL', 'LegR'].forEach((k) => {
      const node = model.getObjectByName(k);
      if (node) {
        node.rotation.order = 'XZY';
        this.parts[k] = node;
        if (k.startsWith('Leg')) node.userData.restY = node.position.y;
      }
    });

    const holder = new THREE.Group();
    holder.add(model);
    holder.scale.setScalar(this.height);
    this.model = model;
    this.body.add(holder);
    this.marker.position.y = this.height + 0.38;
  }

  update(dt, moving, speedNorm, camYaw, dribbleMode = false) {
    const P = this.computePose(dt, moving, speedNorm, camYaw, dribbleMode);
    const { Head, ArmL, ArmR, LegL, LegR } = this.parts;

    // 腿部绕 X 轴前后摆动：负角为向前迈腿踢球 (+Z)，正角为向后蹬地 (-Z)
    if (LegL) {
      LegL.rotation.x = -P.legL * 0.92;
      LegL.position.y = LegL.userData.restY + Math.max(0, Math.sin(P.legL * 2.4)) * (0.022 + P.dr * 0.02);
    }
    if (LegR) {
      LegR.rotation.x = -P.legR * 0.92;
      LegR.position.y = LegR.userData.restY + Math.max(0, Math.sin(P.legR * 2.4)) * (0.022 + P.dr * 0.02);
    }

    // 手臂前后摆臂 (rotation.x) + 高举挥手欢呼 (向外张开不遮挡脸颊腮红！)
    if (ArmL) {
      const raise = P.armRaiseL;
      ArmL.rotation.x = -P.swingL * 0.85 - raise * 1.18;
      ArmL.rotation.z = raise > 0.3 ? (0.12 + Math.sin(this.time * 12.5) * 0.22 * Math.min(1, raise)) : 0;
    }
    if (ArmR) {
      const raise = P.armRaiseR;
      ArmR.rotation.x = -P.swingR * 0.85 - raise * 1.18;
      ArmR.rotation.z = raise > 0.3 ? (-0.12 + Math.cos(this.time * 12.5) * 0.24 * Math.min(1, raise)) : 0;
    }

    if (Head) {
      Head.rotation.z = -P.headRoll;
      Head.rotation.x = P.headNod;
    }
  }
}

export class SkinnedMascotCharacter extends BaseCharacter {
  constructor(scene, { id, name, height = 1.22, footprintKind = 'paw' }) {
    super(scene, { id, name, height, footprintKind });
    this.bones = {};
  }

  async load(url) {
    const gltf = await new GLTFLoader().loadAsync(url);
    const model = gltf.scene;
    model.traverse((obj) => {
      if (obj.isBone) {
        obj.rotation.order = 'XZY';
        this.bones[obj.name] = obj;
      }
      if (obj.isMesh) {
        const old = obj.material;
        if (old?.map) {
          old.map.colorSpace = THREE.SRGBColorSpace;
          old.map.anisotropy = 8;
        }
        obj.material = new THREE.MeshStandardMaterial({
          color: 0xffffff,
          map: old?.map || null,
          roughness: 0.85,
          metalness: 0.0,
          emissive: new THREE.Color(0xfffcf6),
          emissiveMap: old?.map || null,
          emissiveIntensity: 0.34,
        });
        obj.castShadow = false;
        obj.receiveShadow = false;
        obj.frustumCulled = false;
      }
    });

    const holder = new THREE.Group();
    holder.add(model);
    holder.scale.setScalar(this.height);
    this.model = model;
    this.body.add(holder);
    this.marker.position.y = this.height + 0.38;
  }

  update(dt, moving, speedNorm, camYaw, dribbleMode = false) {
    const P = this.computePose(dt, moving, speedNorm, camYaw, dribbleMode);
    const { Torso, Head, ArmL, ArmR, HandL, HandR, LegL, LegR, FootL, FootR, Tail } = this.bones;

    if (LegL) LegL.rotation.x = -P.legL * 0.82;
    if (LegR) LegR.rotation.x = -P.legR * 0.82;
    if (FootL) FootL.rotation.x = Math.max(0, P.legL) * 0.34;
    if (FootR) FootR.rotation.x = Math.max(0, P.legR) * 0.34;

    if (ArmL) {
      const raise = P.armRaiseL;
      ArmL.rotation.x = -P.swingL * 0.78 - raise * 1.12;
      ArmL.rotation.z = raise > 0.25 ? (0.14 + Math.sin(this.time * 12.5) * 0.20 * Math.min(1, raise)) : 0.04;
    }
    if (ArmR) {
      const raise = P.armRaiseR;
      ArmR.rotation.x = -P.swingR * 0.78 - raise * 1.12;
      ArmR.rotation.z = raise > 0.25 ? (-0.14 + Math.cos(this.time * 12.5) * 0.22 * Math.min(1, raise)) : -0.04;
    }
    if (HandL) HandL.rotation.x = -0.08 * P.w;
    if (HandR) HandR.rotation.x = -0.08 * P.w;

    if (Torso) Torso.rotation.x = P.w * 0.05;
    if (Head) {
      Head.rotation.z = -P.headRoll;
      Head.rotation.x = P.headNod;
    }
    if (Tail) {
      Tail.rotation.x = Math.abs(P.c) * 0.16 * P.w;
      Tail.rotation.z = Math.sin(this.time * (P.moving ? (9 + P.dr * 5) : 2.5)) * (P.moving ? 0.28 : 0.14);
    }
  }
}

// 轻量自由漫游骨骼 NPC（不进入选将列表、无主角三角标、不支持点击切换操控）
export class RiggedMascotNpc {
  constructor(scene, { id, name, height = 1.22, frontYaw = 0, footprintKind = 'paw' }) {
    this.scene = scene;
    this.id = id;
    this.name = name;
    this.height = height;
    this.frontYaw = frontYaw;
    this.footprintKind = footprintKind;
    this.loaded = false;
    this.bones = {};

    this.root = new THREE.Group();
    this.root.name = `Npc_${id}`;
    this.root.visible = false;
    this.body = new THREE.Group();
    this.root.add(this.body);
    scene.add(this.root);

    this.heading = 0;
    this.targetHeading = 0;
    this.time = 0;
    this.walkPhase = 0;
    this.walkW = 0;
    this.waveTimer = 0;
    this.waveDur = 1.8;
    this.waveW = 0;
    this.nextIdleWave = 3.2;
    this.visibleScale = 1;

    const sh = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({ map: blobShadowTexture(), transparent: true, depthWrite: false, opacity: 0.55 })
    );
    sh.rotation.x = -Math.PI / 2;
    sh.position.y = 0.012;
    sh.scale.set(0.92, 0.78, 1);
    sh.renderOrder = 2;
    this.shadow = sh;
    this.root.add(sh);
  }

  setPosition(x, z) { this.root.position.set(x, 0, z); }
  get position() { return this.root.position; }

  faceTowards(dx, dz) {
    if (Math.abs(dx) > 1e-5 || Math.abs(dz) > 1e-5) {
      this.targetHeading = Math.atan2(dx, dz);
    }
  }

  playHello(dur = 1.9) {
    this.waveDur = Math.max(1.0, dur);
    this.waveTimer = Math.max(this.waveTimer, dur);
  }

  async load(url) {
    const gltf = await new GLTFLoader().loadAsync(url);
    const model = gltf.scene;
    model.traverse((obj) => {
      if (obj.isBone) {
        obj.rotation.order = 'XZY';
        this.bones[obj.name] = obj;
      }
      if (!obj.isMesh) return;
      const old = obj.material;
      if (old?.map) {
        old.map.colorSpace = THREE.SRGBColorSpace;
        old.map.anisotropy = 8;
      }
      obj.material = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: old?.map || null,
        roughness: 0.85,
        metalness: 0.0,
        emissive: new THREE.Color(0xfffcf6),
        emissiveMap: old?.map || null,
        emissiveIntensity: 0.34,
      });
      obj.castShadow = false;
      obj.receiveShadow = false;
      obj.frustumCulled = false;
    });
    const holder = new THREE.Group();
    if (this.frontYaw) model.rotation.set(0, this.frontYaw, 0);
    holder.add(model);
    holder.scale.setScalar(this.height);
    this.model = model;
    this.body.add(holder);
    this.loaded = true;
  }

  update(dt, moving, speedNorm = 0.5) {
    this.time += dt;
    let dh = this.targetHeading - this.heading;
    dh = Math.atan2(Math.sin(dh), Math.cos(dh));
    this.heading += dh * Math.min(1, dt * 8.0);
    this.root.rotation.y = this.heading;

    this.walkW = THREE.MathUtils.damp(this.walkW, moving ? 1 : 0, 10, dt);
    const w = this.walkW;
    if (moving) {
      this.walkPhase += dt * (7.2 + speedNorm * 2.8);
      if (this.waveTimer > 0) this.waveTimer = Math.max(0, this.waveTimer - dt * 2.2);
    } else {
      this.nextIdleWave -= dt;
      if (this.nextIdleWave <= 0 && this.waveTimer <= 0) {
        this.playHello(1.8);
        this.nextIdleWave = 4.6 + Math.random() * 3.0;
      }
    }

    if (this.waveTimer > 0) this.waveTimer = Math.max(0, this.waveTimer - dt);
    const waveTarget = this.waveTimer > 0 && !moving ? 1 : 0;
    this.waveW = THREE.MathUtils.damp(this.waveW, waveTarget, 9, dt);
    const wk = this.waveW;

    const s = Math.sin(this.walkPhase);
    const c = Math.cos(this.walkPhase);
    const { Torso, Head, ArmL, ArmR, LegL, LegR, Tail } = this.bones;

    // 双腿交替前后迈步（不僵硬蹦跳）
    if (LegL) LegL.rotation.x = -s * 0.44 * w;
    if (LegR) LegR.rotation.x =  s * 0.44 * w;

    // 双臂前后自然摆动；挥手时右臂前伸轻摆打招呼，左臂微张平衡
    if (ArmR) {
      ArmR.rotation.x = THREE.MathUtils.lerp(s * 0.50 * w, -1.25, wk);
      ArmR.rotation.z = (-0.40 + Math.sin(this.time * 10.5) * 0.28) * wk - 0.04 * (1 - wk);
    }
    if (ArmL) {
      ArmL.rotation.x = THREE.MathUtils.lerp(-s * 0.50 * w, 0.22, wk);
      ArmL.rotation.z = 0.12 * wk + 0.04 * (1 - wk);
    }

    if (Torso) {
      Torso.rotation.x = 0.06 * w;
      Torso.rotation.z = s * 0.04 * w;
    }
    if (Head) {
      Head.rotation.z = 0.14 * wk + (1 - wk) * Math.sin(this.time * 1.9) * 0.03;
      Head.rotation.x = -0.04 * wk + c * 0.03 * w;
    }
    if (Tail) {
      const tailFreq = moving ? 8.5 : (wk > 0.2 ? 10.0 : 2.8);
      const tailAmp = moving ? 0.36 : (wk > 0.2 ? 0.44 : 0.18);
      Tail.rotation.y = Math.sin(this.time * tailFreq) * tailAmp;
      Tail.rotation.x = Math.abs(c) * 0.08 * w;
    }

    // 轻微自然步幅起伏与待机呼吸，保持双脚贴地感
    const strideBob = Math.abs(s) * 0.026 * w;
    const breath = (1 - w) * Math.sin(this.time * 2.4) * 0.016;
    this.body.position.y = strideBob;
    this.body.rotation.x = 0;
    this.body.rotation.z = 0;
    const sy = (1 + breath) * this.visibleScale;
    const sxz = (1 - breath * 0.55) * this.visibleScale;
    this.body.scale.set(sxz, sy, sxz);
    this.shadow.scale.set(
      0.92 * this.visibleScale * (1 - strideBob * 0.4),
      0.78 * this.visibleScale * (1 - strideBob * 0.4),
      1
    );
  }
}
