// 纸面世界：地面涂鸦贴纸、立起来的纸牌（倒影+阴影）、渐隐猫爪印/球鞋印、碰撞体
import * as THREE from 'three';
import { pawTexture, shoeprintTexture, blobShadowTexture, canvasTexture } from './textures.js';

const loader = new THREE.TextureLoader();
const texCache = new Map();
export function tex(name) {
  if (!texCache.has(name)) {
    const t = loader.load(`./stickers/${name}.png`);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    texCache.set(name, t);
  }
  return texCache.get(name);
}

// 异步预加载贴图并确保首帧立即可渲染（消除冷启动首帧贴图未就绪问题）
export function preloadTex(name) {
  if (texCache.has(name) && texCache.get(name).image) {
    return Promise.resolve(texCache.get(name));
  }
  return new Promise((resolve) => {
    const t = loader.load(
      `./stickers/${name}.png`,
      (loaded) => {
        loaded.colorSpace = THREE.SRGBColorSpace;
        loaded.anisotropy = 8;
        texCache.set(name, loaded);
        resolve(loaded);
      },
      undefined,
      () => resolve(tex(name))
    );
    t.colorSpace = THREE.SRGBColorSpace;
    texCache.set(name, t);
  });
}
// 预读取图片宽高比
const aspectCache = new Map();
export function loadAspect(name) {
  if (aspectCache.has(name)) return Promise.resolve(aspectCache.get(name));
  return new Promise((res) => {
    const img = new Image();
    img.onload = () => { aspectCache.set(name, img.width / img.height); res(img.width / img.height); };
    img.onerror = () => res(1);
    img.src = `./stickers/${name}.png`;
  });
}

let decalOrder = 1;
export class World {
  constructor(scene) {
    this.scene = scene;
    this.decals = [];
    this.standees = [];
    this.circles = [];   // {x,z,r,enabled}
    this.boxes = [];     // {minX,maxX,minZ,maxZ,enabled}
    this.time = 0;
    this.camYaw = 0;
    this.initFootprints();
  }

  // 平铺在纸面上的涂鸦（像直接画在纸上）
  async addDecal(name, x, z, width, rotDeg = 0, opts = {}) {
    const asp = opts.aspect || (typeof name === 'string' ? await loadAspect(name) : name.image.width / name.image.height);
    const map = typeof name === 'string' ? tex(name) : name;
    const mat = new THREE.MeshBasicMaterial({
      map, transparent: true, depthWrite: false, toneMapped: false,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, opacity: opts.opacity ?? 1,
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(width, width / asp), mat);
    m.rotation.x = -Math.PI / 2;
    const holder = new THREE.Group();
    holder.position.set(x, 0.002 + (opts.lift || 0), z);
    holder.rotation.y = THREE.MathUtils.degToRad(-rotDeg);
    holder.add(m);
    m.renderOrder = opts.order ?? (decalOrder++);
    this.scene.add(holder);
    const d = { holder, mesh: m, x, z, baseWidth: width, react: opts.react ?? true, radius: opts.radius ?? width * 0.6, wig: 0, baseRot: holder.rotation.y, baseScale: 1.0, hidden: false, inside: false };
    this.decals.push(d);
    return d;
  }

  // 立起来的纸牌：正对镜头，脚下软阴影 + 地面倒影
  async addStandee(name, x, z, height, opts = {}) {
    const isTex = typeof name !== 'string';
    const mapTex = isTex ? name : tex(name);
    const asp = opts.aspect || (isTex ? (name.image.width / name.image.height) : await loadAspect(name));
    const w = height * asp;
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    const pivot = new THREE.Group(); // 用于弹跳
    g.add(pivot);
    const mat = new THREE.MeshBasicMaterial({ map: mapTex, transparent: true, alphaTest: 0.04, side: THREE.DoubleSide, toneMapped: false });
    const card = new THREE.Mesh(new THREE.PlaneGeometry(w, height), mat);
    card.position.set(0, height * 0.46, -height * 0.18);
    card.rotation.x = -0.38; // 微仰迎向斜俯视相机，立体书折立纸牌感
    card.renderOrder = 20;
    pivot.add(card);
    // 纸板厚度：背后错位一层浅色剪影，制造一点立体感
    const back = new THREE.Mesh(card.geometry, new THREE.MeshBasicMaterial({ map: mapTex, transparent: true, alphaTest: 0.04, color: 0xd9d2c6, toneMapped: false }));
    back.position.set(0.025, height * 0.46 - 0.01, -height * 0.18 - 0.035);
    back.rotation.x = -0.38;
    pivot.add(back);
    // 倒影：铺在地面、朝镜头方向延伸的翻转图（等效视觉倒影）
    const reflLen = height * 0.82;
    const reflMat = new THREE.ShaderMaterial({
      uniforms: { map: { value: mapTex }, uOpacity: { value: 0.28 } },
      transparent: true, depthWrite: false, toneMapped: false,
      vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);} `,
      fragmentShader: `uniform sampler2D map; uniform float uOpacity; varying vec2 vUv;
        void main(){ vec4 c = texture2D(map, vec2(vUv.x, vUv.y)); float fade = smoothstep(0.0, 0.85, vUv.y);
        gl_FragColor = vec4(c.rgb, c.a * uOpacity * fade);
#include <colorspace_fragment>
}`,
      polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3,
    });
    const refl = new THREE.Mesh(new THREE.PlaneGeometry(w, reflLen), reflMat);
    refl.rotation.x = -Math.PI / 2;
    refl.position.set(0, 0.004, reflLen / 2);
    refl.renderOrder = 6;
    g.add(refl);
    // 软阴影
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.05, w * 0.42),
      new THREE.MeshBasicMaterial({ map: blobShadowTexture(), transparent: true, depthWrite: false, opacity: 0.5, toneMapped: false }));
    sh.rotation.x = -Math.PI / 2; sh.position.set(-w * 0.12, 0.005, -0.05);
    sh.renderOrder = 7;
    g.add(sh);
    this.scene.add(g);
    const baseColliderR = Math.max(0.25, w * 0.32);
    let collider = null;
    if (opts.collide !== false) {
      collider = { x, z, r: baseColliderR, enabled: true };
      this.circles.push(collider);
    }
    const s = {
      group: g, pivot, x, z, height, baseHeight: height, bounce: 0, inside: false,
      radius: opts.radius ?? 1.1, collider, baseColliderR, rotOffset: 0, baseScale: 1.0,
      camYaw: this.camYaw || 0, hidden: false,
    };
    this.standees.push(s);
    return s;
  }

  setCamYaw(yaw) {
    this.camYaw = yaw;
    for (const s of this.standees) {
      s.camYaw = yaw;
      s.group.rotation.y = yaw + (s.rotOffset || 0);
    }
  }

  setStandeesVisible(v) {
    for (const s of this.standees) s.group.visible = v && !s.hidden;
  }

  // ---------- 猫爪印 / 小球鞋脚印 ----------
  initFootprints() {
    this.pawTex = pawTexture();
    this.shoeTex = shoeprintTexture();
    this.paws = [];
    const geo = new THREE.PlaneGeometry(0.24, 0.24);
    for (let i = 0; i < 64; i++) {
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: this.pawTex, transparent: true, depthWrite: false, opacity: 0, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
      m.rotation.order = 'YXZ';
      m.rotation.x = -Math.PI / 2;
      m.renderOrder = 6;
      m.visible = false;
      this.scene.add(m);
      this.paws.push({ m, age: 99 });
    }
    this.pawIdx = 0; this.pawSide = 1; this.distAcc = 0;
  }
  stepFootprints(pos, heading, moved, kind = 'paw', strideDist = 0.34) {
    this.distAcc += moved;
    if (this.distAcc < strideDist) return false;
    this.distAcc = 0;
    this.pawSide *= -1;
    const p = this.paws[this.pawIdx++ % this.paws.length];
    p.m.material.map = kind === 'shoe' ? this.shoeTex : this.pawTex;
    const off = 0.12 * this.pawSide;
    p.m.position.set(pos.x + Math.cos(heading) * off, 0.004, pos.z - Math.sin(heading) * off);
    p.m.rotation.y = heading + Math.PI; // 脚趾朝前
    p.m.visible = true; p.age = 0;
    return true;
  }

  update(dt, charPos) {
    this.time += dt;
    for (const p of this.paws) {
      if (!p.m.visible) continue;
      p.age += dt;
      // 停留约 1.6s 后在 0.9s 内柔和渐隐（总计约 2.5s）
      const o = p.age < 1.6 ? 0.78 : 0.78 * Math.max(0, 1 - (p.age - 1.6) / 0.9);
      p.m.material.opacity = o;
      if (o <= 0) p.m.visible = false;
    }
    if (!charPos) return;
    // 涂鸦靠近时轻轻抖动
    for (const d of this.decals) {
      if (!d.react) continue;
      const dist = Math.hypot(charPos.x - d.x, charPos.z - d.z);
      const inside = dist < d.radius;
      if (inside && !d.inside) d.wig = 1;
      d.inside = inside;
      if (d.wig > 0) {
        d.wig = Math.max(0, d.wig - dt * 1.4);
        const k = d.wig;
        d.holder.rotation.y = d.baseRot + Math.sin(this.time * 28) * 0.05 * k;
        const sc = (d.baseScale || 1) * (1 + Math.sin(k * Math.PI) * 0.06);
        d.holder.scale.set(sc, 1, sc);
      }
    }
    // 纸牌靠近时弹一下
    for (const s of this.standees) {
      const dist = Math.hypot(charPos.x - s.x, charPos.z - s.z);
      const inside = dist < s.radius + 0.6;
      if (inside && !s.inside) s.bounce = 1;
      s.inside = inside;
      if (s.bounce > 0) {
        s.bounce = Math.max(0, s.bounce - dt * 1.8);
        const k = s.bounce;
        const sq = Math.sin((1 - k) * Math.PI * 3) * k * 0.12;
        s.pivot.scale.set(1 + sq, 1 - sq, 1);
        s.pivot.rotation.z = Math.sin((1 - k) * Math.PI * 4) * k * 0.08;
      }
    }
  }

  // 圆形 + 矩形碰撞的推出
  resolve(pos, r = 0.3) {
    for (const c of this.circles) {
      if (!c.enabled) continue;
      const dx = pos.x - c.x, dz = pos.z - c.z;
      const d = Math.hypot(dx, dz), min = c.r + r;
      if (d < min && d > 1e-5) { pos.x = c.x + dx / d * min; pos.z = c.z + dz / d * min; }
    }
    for (const b of this.boxes) {
      if (!b.enabled) continue;
      const cx = THREE.MathUtils.clamp(pos.x, b.minX, b.maxX);
      const cz = THREE.MathUtils.clamp(pos.z, b.minZ, b.maxZ);
      const dx = pos.x - cx, dz = pos.z - cz;
      const d = Math.hypot(dx, dz);
      if (d < r) {
        if (d > 1e-5) { pos.x = cx + dx / d * r; pos.z = cz + dz / d * r; }
        else { // 在盒内：沿最近边推出
          const opts = [[b.minX - r - pos.x, 0], [b.maxX + r - pos.x, 0], [0, b.minZ - r - pos.z], [0, b.maxZ + r - pos.z]];
          opts.sort((a, c) => Math.abs(a[0] + a[1]) - Math.abs(c[0] + c[1]));
          pos.x += opts[0][0]; pos.z += opts[0][1];
        }
      }
    }
  }
}

export { canvasTexture };
