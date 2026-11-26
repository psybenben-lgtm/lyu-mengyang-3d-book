// 吕孟洋 3D 角色：加载静态 GLB（无骨骼），用顶点着色器“程序化蒙皮”做走路 / 挥手 / 歪头 / 甩尾
// 模型原始坐标：Y 向上，高约 1；正面朝 +X，左右为 Z；尾巴在 -X 方向
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { blobShadowTexture, redMarkerTexture } from './textures.js';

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

export class Lyu {
  constructor(scene) {
    this.scene = scene;
    this.root = new THREE.Group();        // 地面位置 + 朝向
    this.body = new THREE.Group();        // 弹跳、压扁、摇摆
    this.root.add(this.body);
    scene.add(this.root);
    this.height = 1.25;
    this.heading = 0; this.targetHeading = 0;
    this.speed = 0;
    this.walkPhase = 0;
    this.time = 0;
    this.idleTime = 0;
    this.gesture = null; // {type, t, dur}
    this.nextGesture = 2.5;
    this.forced = null;  // 外部强制动作：cheer / kick / jump
    this.uniforms = {
      uLegL: { value: 0 }, uLegR: { value: 0 }, uLift: { value: 0.03 },
      uArmSwingL: { value: 0 }, uArmSwingR: { value: 0 },
      uArmRaiseL: { value: 0 }, uArmRaiseR: { value: 0 },
      uHeadRoll: { value: 0 }, uHeadNod: { value: 0 }, uTail: { value: 0 },
    };
    this.visibleScale = 1; // 出场弹出动画用

    // 接触阴影
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({ map: blobShadowTexture(), transparent: true, depthWrite: false, opacity: 0.55 }));
    sh.rotation.x = -Math.PI / 2; sh.position.y = 0.012; sh.scale.set(0.95, 0.75, 1);
    sh.renderOrder = 2;
    this.shadow = sh;
    this.root.add(sh);

    // 红色倒三角
    const mk = new THREE.Sprite(new THREE.SpriteMaterial({ map: redMarkerTexture(), depthTest: false, transparent: true }));
    mk.scale.set(0.22, 0.22, 1); mk.renderOrder = 50;
    this.marker = mk;
    this.root.add(mk);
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

  setPosition(x, z) { this.root.position.set(x, 0, z); }
  get position() { return this.root.position; }

  faceTowards(dx, dz) { this.targetHeading = Math.atan2(dx, dz); }

  playGesture(type, dur) { this.gesture = { type, t: 0, dur }; }

  update(dt, moving, speedNorm, camYaw) {
    this.time += dt;
    const U = this.uniforms;
    // 平滑转身
    let dh = this.targetHeading - this.heading;
    dh = Math.atan2(Math.sin(dh), Math.cos(dh));
    this.heading += dh * Math.min(1, dt * 10);
    this.root.rotation.y = this.heading;

    // 行走权重平滑
    this.walkW = THREE.MathUtils.damp(this.walkW || 0, moving ? 1 : 0, 10, dt);
    const w = this.walkW;
    if (moving) this.walkPhase += dt * (8.5 + speedNorm * 3.5);
    const s = Math.sin(this.walkPhase);
    const c = Math.cos(this.walkPhase);

    // 待机：一段时间后朝向镜头，并做歪头 / 挥手
    if (!moving && !this.forced) {
      this.idleTime += dt;
      if (this.idleTime > 1.1) this.targetHeading = camYaw; // 面向镜头
      this.nextGesture -= dt;
      if (this.nextGesture <= 0 && !this.gesture) {
        this.playGesture(Math.random() < 0.55 ? 'wave' : 'tilt', 2.2);
        this.nextGesture = 3.5 + Math.random() * 2.5;
      }
    } else {
      this.idleTime = 0;
      if (this.gesture && moving) this.gesture = null;
    }

    let armRaiseR = 0, armRaiseL = 0, headRoll = 0, headNod = 0, armSwingR = 0, armSwingL = 0;
    if (this.gesture) {
      const g = this.gesture; g.t += dt;
      const k = Math.min(1, g.t / 0.3) * Math.min(1, Math.max(0, (g.dur - g.t) / 0.35));
      if (g.type === 'wave') {
        armRaiseR = k * (1.62 + Math.sin(g.t * 13) * 0.28);
        armSwingR = k * (0.28 + Math.cos(g.t * 13) * 0.18);
        headRoll = k * 0.15;
      } else if (g.type === 'tilt') {
        headRoll = k * 0.26 * Math.sin(Math.min(1, g.t / 0.5) * Math.PI / 2) * (g.t < g.dur / 2 ? 1 : -0.6);
        headNod = k * 0.05;
      } else if (g.type === 'hello') { // 双手挥
        armRaiseR = k * (1.58 + Math.sin(g.t * 12) * 0.28);
        armRaiseL = k * (1.58 + Math.sin(g.t * 12 + 1.5) * 0.28);
      }
      if (g.t >= g.dur) this.gesture = null;
    }

    // 强制动作
    let bodyLean = w * 0.09, jumpY = 0, legKick = 0, squash = 0;
    if (this.forced) {
      const f = this.forced; f.t += dt;
      if (f.type === 'cheer') {
        const k = Math.min(1, f.t / 0.2);
        armRaiseL = armRaiseR = k * (1.3 + Math.sin(f.t * 16) * 0.22);
        jumpY = Math.abs(Math.sin(f.t * 7.5)) * 0.32 * k;
        headNod = -0.12 * k;
      } else if (f.type === 'kick') {
        // 0~0.25 预备后摆，0.25~0.45 抽射，之后收势
        const t = f.t;
        const back = t < 0.25 ? t / 0.25 : Math.max(0, 1 - (t - 0.25) / 0.08);
        const fwd = t < 0.25 ? 0 : (t < 0.45 ? (t - 0.25) / 0.2 : Math.max(0, 1 - (t - 0.45) / 0.35));
        legKick = -back * 0.7 + fwd * 1.15;
        bodyLean = -0.12 * fwd + 0.1 * back;
        jumpY = Math.sin(Math.min(1, Math.max(0, (t - 0.2) / 0.4)) * Math.PI) * 0.28;
        armRaiseL = fwd * 0.9; armRaiseR = back * 0.6;
      }
    }

    // 合成 uniform
    U.uLegL.value = s * 0.55 * w;
    U.uLegR.value = -s * 0.55 * w + legKick;
    U.uArmSwingL.value = -s * 0.5 * w + armSwingL;
    U.uArmSwingR.value = s * 0.5 * w + armSwingR;
    U.uArmRaiseL.value = armRaiseL;
    U.uArmRaiseR.value = armRaiseR;
    U.uHeadRoll.value = headRoll + s * 0.06 * w;
    U.uHeadNod.value = headNod;
    U.uTail.value = Math.sin(this.time * (moving ? 9 : 2.4)) * (moving ? 0.35 : 0.22);

    // 身体：颠步、左右摇摆、呼吸
    const breathe = Math.sin(this.time * 2.2) * 0.018 * (1 - w);
    const bob = Math.abs(c) * 0.075 * w;
    this.body.position.y = bob + jumpY;
    this.body.rotation.z = s * 0.075 * w;       // 摇摆（局部 Z 为侧倾）
    this.body.rotation.x = bodyLean;            // 前倾
    const sq = 1 + breathe - Math.max(0, -c) * 0.04 * w + squash;
    const vs = this.visibleScale;
    this.body.scale.set(vs * (2 - sq), vs * sq, vs * (2 - sq));
    // 阴影随跳跃缩放
    const hs = 1 - Math.min(0.45, (bob + jumpY) * 0.9);
    this.shadow.scale.set(0.95 * hs * vs, 0.75 * hs * vs, 1);
    this.shadow.material.opacity = 0.5 * hs;
    // 头顶标记浮动
    this.marker.position.y = (this.height + 0.36 + Math.sin(this.time * 3.2) * 0.05) * Math.max(0.01, vs) + jumpY;
  }
}
