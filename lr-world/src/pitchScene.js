// 绿茵点球舞台：蜡笔草地触发区 → 3D 球门/聚光灯/小动物球迷有节奏生长 → 场边摄影机追拍射门
import * as THREE from 'three';
import {
  blobShadowTexture, crayonShadowTexture, downArrowTexture,
  bubbleTexture, shootIconTexture, canvasTexture
} from './textures.js';
import { makePenaltyPitchDecal } from './turfArt.js';
import { sfx } from './audio.js';

function easeOutBack(x) {
  const c1 = 1.9, c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}
function easeOutElastic(x) {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  return Math.pow(2, -9 * x) * Math.sin((x * 10 - 0.75) * (2 * Math.PI / 3)) + 1;
}
function easeOutBounce(x) {
  const n1 = 7.5625, d1 = 2.75;
  if (x < 1 / d1) return n1 * x * x;
  if (x < 2 / d1) return n1 * (x -= 1.5 / d1) * x + 0.75;
  if (x < 2.5 / d1) return n1 * (x -= 2.25 / d1) * x + 0.9375;
  return n1 * (x -= 2.625 / d1) * x + 0.984375;
}

// 哑光软胶材质工厂（无塑料高光、无粗黑描边）
function matte(hex, rough = 0.84, emissive = 0x000000, emissiveIntensity = 0) {
  return new THREE.MeshStandardMaterial({
    color: hex, roughness: rough, metalness: 0.0,
    emissive, emissiveIntensity,
  });
}

// 手绘感五边形足球纹理
function makeSoccerTexture() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#FAF8F2';
  ctx.fillRect(0, 0, 512, 256);
  ctx.fillStyle = '#363940';
  const pts = [[64, 72], [192, 72], [320, 72], [448, 72], [128, 184], [256, 184], [384, 184], [0, 184], [512, 184], [256, 18], [128, 242]];
  pts.forEach(([x, y]) => {
    ctx.beginPath();
    for (let k = 0; k < 5; k++) {
      const a = (k * 72 - 90) * Math.PI / 180;
      const px = x + 28 * Math.cos(a), py = y + 28 * Math.sin(a);
      k === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  });
  return canvasTexture(c);
}

// 小动物球迷圆润面部纹理（黑豆眼+红扑扑腮红+小鼻贴）
function makeFanFaceTexture(bodyHex, muzzleHex = '#FFFBF4', stripeHex = null) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bodyHex;
  ctx.fillRect(0, 0, 256, 128);
  const cx = 128, cy = 66;
  if (stripeHex) {
    // 额头可爱豹纹/虎斑小条纹
    ctx.fillStyle = stripeHex;
    [-14, 0, 14].forEach((dx, i) => {
      ctx.beginPath(); ctx.ellipse(cx + dx, 28 + (i === 1 ? 3 : 0), 4.5, 11, 0, 0, Math.PI * 2); ctx.fill();
    });
  }
  // 腮红
  ctx.fillStyle = 'rgba(242, 138, 128, 0.55)';
  ctx.beginPath(); ctx.ellipse(cx - 26, cy + 8, 9, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(cx + 26, cy + 8, 9, 6, 0, 0, Math.PI * 2); ctx.fill();
  // 白嘴套
  ctx.fillStyle = muzzleHex;
  ctx.beginPath(); ctx.ellipse(cx, cy + 7, 13, 9.5, 0, 0, Math.PI * 2); ctx.fill();
  // 黑豆眼
  ctx.fillStyle = '#2E2925';
  ctx.beginPath(); ctx.arc(cx - 15, cy - 3, 4.3, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(cx + 15, cy - 3, 4.3, 0, Math.PI * 2); ctx.fill();
  // 小鼻子
  ctx.fillStyle = '#4A3A31';
  ctx.beginPath(); ctx.ellipse(cx, cy + 3, 4, 3, 0, 0, Math.PI * 2); ctx.fill();
  return canvasTexture(c);
}

// 温暖光斑贴图
function makeGlowSpotTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 64);
  g.addColorStop(0, 'rgba(255, 240, 178, 0.46)');
  g.addColorStop(0.55, 'rgba(255, 232, 152, 0.18)');
  g.addColorStop(1, 'rgba(255, 232, 152, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return canvasTexture(c);
}

export class PitchScene {
  constructor(scene, world, cx = 10.5, cz = -5.5, groundArt) {
    this.scene = scene;
    this.world = world;
    this.groundArt = groundArt;
    this.cx = cx;
    this.cz = cz;
    this.rotY = 0.12; // 轻微手账自然歪角

    this.root = new THREE.Group();
    this.root.position.set(cx, 0, cz);
    this.root.rotation.y = this.rotY;
    scene.add(this.root);

    this.state = 'dormant'; // dormant | building | ready | shooting
    this.buildTime = 0;
    this.buildSpeed = 1.0;
    this.shootTime = 0;
    this.time = 0;
    this.netImpact = { active: false, t: 0, hitLocal: new THREE.Vector3(0.55, 1.05, -0.45) };
    this.sfxFlags = {};
    this.fans = [];
    this.confetti = [];
  }

  // 局部坐标 → 世界坐标
  toWorld(lx, ly, lz) {
    const v = new THREE.Vector3(lx, ly, lz);
    v.applyAxisAngle(new THREE.Vector3(0, 1, 0), this.rotY);
    v.x += this.cx; v.z += this.cz;
    return v;
  }

  get standSpot() { return this.toWorld(0, 0, 2.25); }
  get ballRestLocal() { return new THREE.Vector3(0, 0.20, 0.58); }
  get focusTarget() { return this.toWorld(0, 0.45, -0.25); }

  async init() {
    // 1. 与中央广场使用相同蜡笔笔触的禁区线，保留触发前的草地底垫。
    const fieldDecal = makePenaltyPitchDecal(this.groundArt);
    const fieldW = 7.4;
    const fieldMat = new THREE.MeshBasicMaterial({
      map: fieldDecal.tex, transparent: true, depthWrite: false, toneMapped: false,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    });
    const fieldMesh = new THREE.Mesh(new THREE.PlaneGeometry(fieldW, fieldW / fieldDecal.aspect), fieldMat);
    fieldMesh.rotation.x = -Math.PI / 2;
    fieldMesh.position.set(0, 0.003, -0.15);
    fieldMesh.renderOrder = 3;
    this.root.add(fieldMesh);

    // 2. 未触发前轻轻上下浮动的手绘小箭头 ⇩（严格对齐 ref_06 / ref_07）
    this.portalArrow = new THREE.Sprite(new THREE.SpriteMaterial({
      map: downArrowTexture(), transparent: true, depthTest: false, toneMapped: false,
    }));
    this.portalArrow.scale.set(0.56, 0.62, 1);
    this.portalArrow.position.set(0, 1.35, -0.35);
    this.portalArrow.renderOrder = 45;
    this.root.add(this.portalArrow);

    // 箭头点击热区
    this.portalHit = new THREE.Mesh(
      new THREE.CylinderGeometry(2.6, 2.6, 1.6, 16),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    this.portalHit.position.set(0, 0.8, 0.1);
    this.root.add(this.portalHit);

    // 3. 生长出来的蜡笔深灰阴影垫（对齐 ref_07 巴士底下的蜡笔阴影）
    this.crayonShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(4.6, 2.2),
      new THREE.MeshBasicMaterial({
        map: crayonShadowTexture(12), transparent: true, depthWrite: false, opacity: 0, toneMapped: false,
        polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3,
      })
    );
    this.crayonShadow.rotation.x = -Math.PI / 2;
    this.crayonShadow.position.set(-0.1, 0.005, -2.05);
    this.crayonShadow.renderOrder = 4;
    this.root.add(this.crayonShadow);

    // 4. 构建 3D 圆润哑光球门 + 三维弹性球网
    this.buildGoal();

    // 5. 构建两侧迷你 3D 球场聚光灯架 + 温暖体积光束
    this.buildSpotlights();

    // 6. 构建 5 只圆滚滚 3D 迷你小动物球迷团
    this.buildFans();

    // 7. 构建 3D 足球 + 极简手绘射门图标
    this.buildBall();

    // 8. 预建 60 片彩铅色庆祝纸片
    this.buildConfetti();

    // 初始全部隐藏 3D 舞台元素
    this.applyBuildProgress(0, false);

    // 球门柱碰撞体（仅在生长后启用）
    const pL = this.toWorld(-1.62, 0, -1.85);
    const pR = this.toWorld(1.62, 0, -1.85);
    this.colPostL = { x: pL.x, z: pL.z, r: 0.25, enabled: false };
    this.colPostR = { x: pR.x, z: pR.z, r: 0.25, enabled: false };
    this.world.circles.push(this.colPostL, this.colPostR);
  }

  buildGoal() {
    this.goalGroup = new THREE.Group();
    this.goalBasePos = new THREE.Vector3(0, 0, -1.85);
    this.goalGroup.position.copy(this.goalBasePos);
    this.root.add(this.goalGroup);

    const postMat = matte(0xFBF8F1, 0.80);
    const supportMat = matte(0xDCE4EC, 0.84);
    const W = 3.24, H = 1.68, D = 1.05, R = 0.075;

    const addCyl = (r, len, mat, pos, rot = [0, 0, 0]) => {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 18), mat);
      m.position.set(...pos); m.rotation.set(...rot);
      this.goalGroup.add(m);
      return m;
    };
    const addJoint = (r, mat, pos) => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 14), mat);
      m.position.set(...pos);
      this.goalGroup.add(m);
    };

    // 左右立柱 + 顶横梁 + 圆润球形转角
    addCyl(R, H, postMat, [-W / 2, H / 2, 0]);
    addCyl(R, H, postMat, [W / 2, H / 2, 0]);
    addCyl(R, W, postMat, [0, H, 0], [0, 0, Math.PI / 2]);
    addJoint(R * 1.04, postMat, [-W / 2, H, 0]);
    addJoint(R * 1.04, postMat, [W / 2, H, 0]);
    // 软萌底座胶套
    const padMat = matte(0x7DA7D9, 0.82);
    addCyl(R * 1.45, 0.10, padMat, [-W / 2, 0.05, 0]);
    addCyl(R * 1.45, 0.10, padMat, [W / 2, 0.05, 0]);

    // 后底框与两侧圆弧背杆
    const r2 = 0.045;
    addCyl(r2, W, supportMat, [0, r2, -D], [0, 0, Math.PI / 2]);
    addCyl(r2, D, supportMat, [-W / 2, r2, -D / 2], [Math.PI / 2, 0, 0]);
    addCyl(r2, D, supportMat, [W / 2, r2, -D / 2], [Math.PI / 2, 0, 0]);
    const diagLen = Math.hypot(H, D * 0.78);
    const diagAng = Math.atan2(D * 0.78, H);
    addCyl(r2, diagLen, supportMat, [-W / 2, H / 2, -D * 0.61], [diagAng, 0, 0]);
    addCyl(r2, diagLen, supportMat, [W / 2, H / 2, -D * 0.61], [diagAng, 0, 0]);
    addCyl(r2, D * 0.22, supportMat, [-W / 2, H, -D * 0.11], [Math.PI / 2, 0, 0]);
    addCyl(r2, D * 0.22, supportMat, [W / 2, H, -D * 0.11], [Math.PI / 2, 0, 0]);
    addCyl(r2, W, supportMat, [0, H, -D * 0.22], [0, 0, Math.PI / 2]);

    // 三维柔性网格球网（LineSegments，记录初始顶点以便撞网物理鼓包回弹！）
    const verts = [];
    const nx = 16, ny = 9, nz = 6;
    const zAtY = (v) => -D * (1 - 0.78 * v); // v=0 在底 -D，v=1 在顶 -0.22D

    // 后网横线与竖线
    for (let j = 0; j <= ny; j++) {
      const v = j / ny, y = v * H, z = zAtY(v);
      for (let i = 0; i < nx; i++) {
        const x0 = -W / 2 + (i / nx) * W, x1 = -W / 2 + ((i + 1) / nx) * W;
        verts.push(x0, y, z, x1, y, z);
      }
    }
    for (let i = 0; i <= nx; i++) {
      const x = -W / 2 + (i / nx) * W;
      for (let j = 0; j < ny; j++) {
        const v0 = j / ny, v1 = (j + 1) / ny;
        verts.push(x, v0 * H, zAtY(v0), x, v1 * H, zAtY(v1));
      }
    }
    // 顶网小窄带（0 → -0.22D）
    for (let i = 0; i <= nx; i++) {
      const x = -W / 2 + (i / nx) * W;
      verts.push(x, H, 0, x, H, -D * 0.22);
    }
    // 左右侧网
    for (const sx of [-W / 2, W / 2]) {
      for (let j = 1; j < ny; j++) {
        const v = j / ny, y = v * H, zEnd = zAtY(v);
        for (let k = 0; k < nz; k++) {
          verts.push(sx, y, (k / nz) * zEnd, sx, y, ((k + 1) / nz) * zEnd);
        }
      }
      for (let k = 1; k < nz; k++) {
        const u = k / nz;
        for (let j = 0; j < ny; j++) {
          const v0 = j / ny, v1 = (j + 1) / ny;
          verts.push(sx, v0 * H, u * zAtY(v0), sx, v1 * H, u * zAtY(v1));
        }
      }
    }

    const netGeo = new THREE.BufferGeometry();
    this.netBaseVerts = new Float32Array(verts);
    this.netWorkVerts = new Float32Array(verts);
    netGeo.setAttribute('position', new THREE.BufferAttribute(this.netWorkVerts, 3));
    const netMat = new THREE.LineBasicMaterial({ color: 0xC8D0D8, transparent: true, opacity: 0.78 });
    this.netLines = new THREE.LineSegments(netGeo, netMat);
    this.goalGroup.add(this.netLines);
  }

  buildSpotlights() {
    this.spots = [];
    const configs = [
      { x: -2.65, z: -1.55, aimX: -0.35, aimZ: 0.25 },
      { x: 2.65, z: -1.55, aimX: 0.35, aimZ: 0.25 },
    ];
    const poleMat = matte(0x6B88B4, 0.80);
    const baseMat = matte(0xF5EFE4, 0.84);
    const headMat = matte(0xF4C553, 0.76);
    const spotGlowTex = makeGlowSpotTexture();

    configs.forEach((cfg) => {
      const g = new THREE.Group();
      const basePos = new THREE.Vector3(cfg.x, 0, cfg.z);
      g.position.copy(basePos);
      this.root.add(g);

      // 接触影
      const sh = new THREE.Mesh(
        new THREE.PlaneGeometry(0.85, 0.65),
        new THREE.MeshBasicMaterial({ map: blobShadowTexture(), transparent: true, depthWrite: false, opacity: 0.45, toneMapped: false })
      );
      sh.rotation.x = -Math.PI / 2; sh.position.y = 0.008;
      g.add(sh);

      // 圆盘底座 + 立杆
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.33, 0.12, 20), baseMat);
      base.position.y = 0.06; g.add(base);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.062, 2.25, 16), poleMat);
      pole.position.y = 1.18; g.add(pole);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.09, 14, 12), headMat);
      cap.position.y = 2.32; g.add(cap);

      // 灯头朝向禁区中心
      const headPivot = new THREE.Group();
      headPivot.position.set(0, 2.28, 0);
      g.add(headPivot);

      const housing = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 0.30, 18), headMat);
      housing.rotation.x = Math.PI / 2;
      headPivot.add(housing);

      const bulbMat = matte(0xFFF6CC, 0.4, 0xFFE484, 0.0);
      const bulb = new THREE.Mesh(new THREE.CircleGeometry(0.21, 18), bulbMat);
      bulb.position.z = 0.155;
      headPivot.add(bulb);

      const targetLocal = new THREE.Vector3(cfg.aimX - cfg.x, -2.28, cfg.aimZ - cfg.z);
      const beamLen = targetLocal.length();
      headPivot.lookAt(this.toWorld(cfg.aimX, 0, cfg.aimZ));
      // 注意 root 有旋转，用局部矩阵对齐更稳
      const dummy = new THREE.Object3D();
      dummy.position.set(0, 2.28, 0);
      dummy.lookAt(cfg.aimX - cfg.x, 0, cfg.aimZ - cfg.z);
      headPivot.quaternion.copy(dummy.quaternion);

      // 温暖半透明体积光锥（Shader 柔和边缘衰减，绝不刺眼）
      const coneGeo = new THREE.ConeGeometry(0.95, beamLen, 24, 1, true);
      coneGeo.translate(0, -beamLen / 2, 0);
      coneGeo.rotateX(-Math.PI / 2); // 尖端在原点，向 +Z 张开
      const beamMat = new THREE.ShaderMaterial({
        uniforms: {
          uColor: { value: new THREE.Color('#FFE999') },
          uPower: { value: 0.0 },
        },
        transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
        blending: THREE.NormalBlending,
        vertexShader: /* glsl */`
          varying vec2 vUv; varying vec3 vNormalV; varying vec3 vViewPos;
          void main(){
            vUv = uv;
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            vViewPos = -mv.xyz;
            vNormalV = normalize(normalMatrix * normal);
            gl_Position = projectionMatrix * mv;
          }`,
        fragmentShader: /* glsl */`
          uniform vec3 uColor; uniform float uPower;
          varying vec2 vUv; varying vec3 vNormalV; varying vec3 vViewPos;
          void main(){
            // vUv.y: 1 在灯头尖端，0 在地面大口
            float along = smoothstep(0.0, 0.85, vUv.y) * (1.0 - smoothstep(0.92, 1.0, vUv.y));
            float rim = pow(abs(dot(normalize(vNormalV), normalize(vViewPos))), 1.35);
            float a = along * rim * 0.28 * uPower;
            gl_FragColor = vec4(uColor, a);
          }`,
      });
      const beam = new THREE.Mesh(coneGeo, beamMat);
      beam.position.z = 0.14;
      beam.renderOrder = 30;
      headPivot.add(beam);

      // 地面暖黄柔和光斑
      const groundGlow = new THREE.Mesh(
        new THREE.PlaneGeometry(2.5, 2.1),
        new THREE.MeshBasicMaterial({
          map: spotGlowTex, transparent: true, depthWrite: false, opacity: 0, toneMapped: false,
          polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
        })
      );
      groundGlow.rotation.x = -Math.PI / 2;
      groundGlow.position.set(cfg.aimX, 0.009, cfg.aimZ);
      groundGlow.renderOrder = 8;
      this.root.add(groundGlow);

      this.spots.push({ group: g, basePos, bulbMat, beamMat, groundGlow, power: 0 });
    });
  }

  buildFans() {
    // 5 只圆润哑光小动物球迷团，分列球场左右边线外，面向球场中心蹦跳打 Call
    const specs = [
      { x: -2.85, z: -0.55, body: '#F4C97A', bodyHex: 0xF4C97A, stripe: '#6E5239', shirt: 0x7BA9DC, earType: 'cat', prop: 'stick', bubble: ['heart', '#F27A86'] },
      { x: -2.95, z: 0.55,  body: '#F5EFE6', bodyHex: 0xF5EFE6, stripe: null,      shirt: 0xF28B7B, earType: 'bunny', prop: 'scarf', bubble: ['star', '#F5C44F'] },
      { x: 2.85,  z: -0.65, body: '#C89B74', bodyHex: 0xC89B74, stripe: null,      shirt: 0x7CC49E, earType: 'bear', prop: 'stick', bubble: ['star', '#F5C44F'] },
      { x: 2.98,  z: 0.35,  body: '#F7D4D8', bodyHex: 0xF7D4D8, stripe: null,      shirt: 0x6F96D1, earType: 'cat', prop: 'scarf', bubble: ['heart', '#F27A86'] },
      { x: 2.65,  z: 1.30,  body: '#DCE4EC', bodyHex: 0xDCE4EC, stripe: '#8D9AA8', shirt: 0xF4B95A, earType: 'bear', prop: 'stick', bubble: ['heart', '#E86B78'] },
    ];

    specs.forEach((sp, idx) => {
      const wrap = new THREE.Group();
      const basePos = new THREE.Vector3(sp.x, 0, sp.z);
      wrap.position.copy(basePos);
      // 面向禁区点球点
      wrap.rotation.y = Math.atan2(-sp.x, 0.25 - sp.z);
      this.root.add(wrap);

      // 接触阴影
      const sh = new THREE.Mesh(
        new THREE.PlaneGeometry(0.68, 0.54),
        new THREE.MeshBasicMaterial({ map: blobShadowTexture(), transparent: true, depthWrite: false, opacity: 0.48, toneMapped: false })
      );
      sh.rotation.x = -Math.PI / 2; sh.position.y = 0.008;
      wrap.add(sh);

      const mover = new THREE.Group();
      wrap.add(mover);

      const furMat = matte(sp.bodyHex, 0.84);
      const shirtMat = matte(sp.shirt, 0.82);
      const faceMat = new THREE.MeshStandardMaterial({
        map: makeFanFaceTexture(sp.body, '#FFFDF8', sp.stripe),
        roughness: 0.82, metalness: 0,
      });

      // 圆滚滚小身体 + 短脚丫
      const torso = new THREE.Mesh(new THREE.SphereGeometry(0.21, 20, 16), shirtMat);
      torso.scale.set(1, 0.95, 0.92);
      torso.position.y = 0.26;
      mover.add(torso);

      for (const sx of [-0.09, 0.09]) {
        const foot = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 10), furMat);
        foot.scale.set(1, 0.75, 1.25);
        foot.position.set(sx, 0.06, 0.03);
        mover.add(foot);
      }

      // 1.4 头身大圆头（对齐 Kakao 软胶团子比例）
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.265, 24, 20), faceMat);
      head.rotation.y = -Math.PI / 2; // 贴图中心朝 +Z
      head.scale.set(0.95, 0.92, 1.04);
      head.position.y = 0.60;
      mover.add(head);

      // 小耳朵
      for (const sx of [-1, 1]) {
        if (sp.earType === 'bunny') {
          const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.14, 8, 12), furMat);
          ear.position.set(sx * 0.11, 0.89, 0);
          ear.rotation.z = -sx * 0.14;
          mover.add(ear);
        } else if (sp.earType === 'cat') {
          const ear = new THREE.Mesh(new THREE.ConeGeometry(0.078, 0.14, 14), furMat);
          ear.position.set(sx * 0.16, 0.83, 0);
          ear.rotation.z = -sx * 0.35;
          mover.add(ear);
        } else {
          const ear = new THREE.Mesh(new THREE.SphereGeometry(0.075, 14, 12), furMat);
          ear.position.set(sx * 0.18, 0.82, 0);
          mover.add(ear);
        }
      }

      // 可摆动的小短手 + 应援棒/小围巾
      const armL = new THREE.Group(); armL.position.set(-0.20, 0.34, 0.04); mover.add(armL);
      const armR = new THREE.Group(); armR.position.set(0.20, 0.34, 0.04); mover.add(armR);
      [armL, armR].forEach((ag, side) => {
        const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.10, 8, 10), furMat);
        m.position.set((side ? 1 : -1) * 0.05, 0.05, 0.04);
        m.rotation.z = (side ? -1 : 1) * 0.55;
        ag.add(m);
      });

      if (sp.prop === 'stick') {
        const stick = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.18, 8, 10), matte(0xF6C94C, 0.72));
        stick.position.set(0.09, 0.16, 0.06);
        stick.rotation.z = -0.25;
        armR.add(stick);
      } else {
        // 手举蓝白迷你小围巾
        const scarf = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.09, 0.03), matte(0x6C98D6, 0.8));
        scarf.position.set(0, 0.16, 0.12);
        armR.position.y = 0.38; armL.position.y = 0.38;
        mover.add(scarf);
      }

      // 头顶纯图形小爱心/小星星圆泡（严禁废话文字！）
      const bub = new THREE.Sprite(new THREE.SpriteMaterial({
        map: bubbleTexture(sp.bubble[0], sp.bubble[1]),
        transparent: true, depthTest: false, toneMapped: false,
      }));
      bub.scale.set(0.38, 0.38, 1);
      bub.position.set(0, 1.15, 0);
      bub.renderOrder = 42;
      mover.add(bub);

      this.fans.push({ wrap, mover, armL, armR, bub, sh, basePos, phase: idx * 1.25 });
    });
  }

  buildBall() {
    this.ballWrap = new THREE.Group();
    this.root.add(this.ballWrap);

    this.ballShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(0.52, 0.42),
      new THREE.MeshBasicMaterial({ map: blobShadowTexture(), transparent: true, depthWrite: false, opacity: 0.5, toneMapped: false })
    );
    this.ballShadow.rotation.x = -Math.PI / 2;
    this.ballShadow.position.set(0, 0.01, 0.58);
    this.root.add(this.ballShadow);

    this.ballMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.20, 24, 20),
      new THREE.MeshStandardMaterial({ map: makeSoccerTexture(), roughness: 0.72, metalness: 0 })
    );
    this.ballWrap.position.copy(this.ballRestLocal);
    this.ballWrap.add(this.ballMesh);

    // 极简手绘射门圆图标（浮在足球上方，不写任何文字）
    this.shootSprite = new THREE.Sprite(new THREE.SpriteMaterial({
      map: shootIconTexture(), transparent: true, depthTest: false, toneMapped: false,
    }));
    this.shootSprite.scale.set(0.68, 0.68, 1);
    this.shootSprite.position.set(0, 0.88, 0.58);
    this.shootSprite.renderOrder = 48;
    this.root.add(this.shootSprite);

    // 射门点击热区
    this.shootHit = new THREE.Mesh(
      new THREE.SphereGeometry(0.95, 12, 10),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    this.shootHit.position.set(0, 0.55, 0.58);
    this.root.add(this.shootHit);
  }

  buildConfetti() {
    const colors = [0xF6C95E, 0x7EB3E6, 0xF2796B, 0x84CFA8, 0xF5A86C, 0xE68BB8];
    const geo = new THREE.PlaneGeometry(0.16, 0.095);
    for (let i = 0; i < 76; i++) {
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({
        color: colors[i % colors.length], side: THREE.DoubleSide, toneMapped: false,
      }));
      m.visible = false;
      this.root.add(m);
      this.confetti.push({
        mesh: m,
        vel: new THREE.Vector3(),
        rotSpd: new THREE.Vector3(),
      });
    }
  }

  spawnConfetti() {
    this.confetti.forEach((c, i) => {
      c.mesh.visible = true;
      c.mesh.position.set((Math.random() - 0.5) * 3.0, 1.55 + Math.random() * 0.65, -1.65 + (Math.random() - 0.5) * 0.9);
      c.vel.set((Math.random() - 0.5) * 3.8, 2.4 + Math.random() * 2.8, 0.9 + Math.random() * 2.6);
      c.rotSpd.set(4 + (i % 5), 5 + (i % 4), 3 + (i % 6));
    });
  }

  // 启动 0→1 生长动画
  triggerBuild() {
    if (this.state === 'building' || this.state === 'ready' || this.state === 'shooting') return;
    const wasCollapsing = this.state === 'collapsing';
    this.state = 'building';
    if (!wasCollapsing) {
      this.buildTime = 0;
      this.sfxFlags = {};
    }
    this.colPostL.enabled = true;
    this.colPostR.enabled = true;
  }

  triggerCollapse() {
    if (this.state !== 'ready' && this.state !== 'building') return;
    this.state = 'collapsing';
    this.colPostL.enabled = false;
    this.colPostR.enabled = false;
    this.shootSprite.visible = false;
    sfx.collapse();
  }

  // 创作者控制台专用：随时重播 0→1 生长节奏
  replayBuild(speed = 1.0) {
    this.buildSpeed = speed;
    this.state = 'building';
    this.buildTime = 0;
    this.sfxFlags = {};
    this.applyBuildProgress(0, false);
  }

  // 直接跳到已生长完成态（供 QA 测试钩子使用）
  forceBuilt() {
    this.state = 'ready';
    this.buildTime = 4.0;
    this.portalArrow.visible = false;
    this.colPostL.enabled = true;
    this.colPostR.enabled = true;
    this.applyBuildProgress(4.0, false);
  }

  triggerShoot(lyu) {
    if (this.state !== 'ready') return false;
    this.state = 'shooting';
    this.shootTime = 0;
    this.sfxFlags = {};
    this.shootSprite.visible = false;
    // 把吕孟洋放到禁区弧外助跑起点
    const startW = this.toWorld(-0.25, 0, 2.35);
    lyu.setPosition(startW.x, startW.z);
    const goalW = this.toWorld(0.35, 0, -1.85);
    lyu.faceTowards(goalW.x - startW.x, goalW.z - startW.z);
    return true;
  }

  applyBuildProgress(t, playSfx = true) {
    const once = (key, fn) => {
      if (playSfx && !this.sfxFlags[key]) { this.sfxFlags[key] = true; fn(); }
    };

    // 0.00 ~ 0.55s: 蜡笔涂抹灰影淡入
    const shP = THREE.MathUtils.clamp(t / 0.55, 0, 1);
    this.crayonShadow.visible = shP > 0;
    this.crayonShadow.material.opacity = shP * 0.68;

    // 0.35 ~ 1.15s: 3D 球门从纸面弹性升起
    const gP = THREE.MathUtils.clamp((t - 0.35) / 0.80, 0, 1);
    this.goalGroup.visible = gP > 0;
    if (gP > 0) {
      once('goal', () => sfx.rise());
      if (gP > 0.72) once('goalLand', () => sfx.clack(0));
      const e = easeOutBack(gP);
      this.goalGroup.position.set(this.goalBasePos.x, (e - 1) * 1.45, this.goalBasePos.z);
      const sy = Math.max(0.05, e);
      const sxz = 1 - (sy - 1) * 0.25;
      this.goalGroup.scale.set(sxz, sy, sxz);
    }

    // 1.05 ~ 1.95s: 左右两座聚光灯升起 + 「啪啪」依次亮灯
    this.spots.forEach((sp, i) => {
      const sP = THREE.MathUtils.clamp((t - (1.05 + i * 0.18)) / 0.58, 0, 1);
      sp.group.visible = sP > 0;
      if (sP > 0) {
        once('spot_' + i, () => sfx.pop(i * 2));
        const e = easeOutBack(sP);
        sp.group.position.set(sp.basePos.x, (e - 1) * 1.2, sp.basePos.z);
        sp.group.scale.set(1, Math.max(0.05, e), 1);
      }
      const onP = THREE.MathUtils.clamp((t - (1.68 + i * 0.24)) / 0.16, 0, 1);
      if (onP > 0.1) once('light_' + i, () => sfx.lightOn());
      sp.power = onP;
      sp.beamMat.uniforms.uPower.value = onP;
      sp.bulbMat.emissiveIntensity = onP * 0.85;
      sp.groundGlow.visible = onP > 0;
      sp.groundGlow.material.opacity = onP * 0.88;
    });

    // 2.05 ~ 2.95s: 5 只小动物球迷依次「啵啵啵」弹性冒出
    this.fans.forEach((f, i) => {
      const fP = THREE.MathUtils.clamp((t - (2.05 + i * 0.14)) / 0.56, 0, 1);
      f.wrap.visible = fP > 0;
      if (fP > 0) {
        once('fan_' + i, () => sfx.boing(i));
        const s = Math.max(0.001, easeOutElastic(fP));
        const wob = Math.sin(fP * Math.PI * 3) * (1 - fP) * 0.15;
        f.wrap.scale.set(s * (1 + wob), s * (1 - wob * 0.8), s * (1 + wob));
      }
    });

    // 2.92 ~ 3.45s: 3D 足球弹跳滚落到点球点
    const bP = THREE.MathUtils.clamp((t - 2.92) / 0.52, 0, 1);
    this.ballWrap.visible = bP > 0;
    this.ballShadow.visible = bP > 0;
    if (bP > 0) {
      once('ball', () => sfx.clack(2));
      const b = easeOutBounce(bP);
      const y = 0.20 + (1 - b) * 1.85;
      this.ballWrap.position.set(0, y, 0.58 + (1 - bP) * 0.45);
      this.ballMesh.rotation.x = -bP * 4.2;
      const hs = 1 - Math.min(0.55, (y - 0.2) * 0.35);
      this.ballShadow.scale.set(hs, hs, 1);
      this.ballShadow.position.set(0, 0.01, this.ballWrap.position.z);
    }

    const iconP = THREE.MathUtils.clamp((t - 3.32) / 0.25, 0, 1);
    this.shootSprite.visible = iconP > 0 && this.state !== 'shooting';
    this.shootSprite.material.opacity = iconP;
  }

  // 更新三维球网物理回弹鼓包
  updateNetPhysics(dt) {
    if (!this.netImpact.active) return;
    this.netImpact.t += dt;
    const t = this.netImpact.t;
    const env = Math.exp(-t * 3.8) * Math.sin(t * 22);
    const hit = this.netImpact.hitLocal;
    const src = this.netBaseVerts;
    const dst = this.netWorkVerts;
    for (let i = 0; i < src.length; i += 3) {
      const x = src[i], y = src[i + 1], z = src[i + 2];
      // 门框前沿 y=H, z=0 处钉死不动，越往网肚深处弹性越大
      const pin = Math.min(1, Math.abs(z) / 0.22);
      const d = Math.hypot(x - hit.x, y - hit.y, z - hit.z);
      const inf = Math.exp(-d * d * 1.65) * pin;
      dst[i] = x + (x - hit.x) * 0.12 * inf * env;
      dst[i + 1] = y + 0.08 * inf * env;
      dst[i + 2] = z - 0.52 * inf * env; // 往 -Z（球门后方）鼓包并回弹
    }
    this.netLines.geometry.attributes.position.needsUpdate = true;
    // 门框极轻微震颤
    this.goalGroup.rotation.x = -env * 0.035;
    if (t > 1.5) {
      this.netImpact.active = false;
      dst.set(src);
      this.netLines.geometry.attributes.position.needsUpdate = true;
      this.goalGroup.rotation.x = 0;
    }
  }

  // 每帧更新，若处于 shooting 状态则返回场边摄影机追拍参数 { target, pitchDeg, yawDeg, zoom }
  update(dt, lyu) {
    this.time += dt;

    // 未触发前：浮动 ⇩ 箭头
    if (this.state === 'dormant') {
      this.portalArrow.visible = true;
      this.portalArrow.position.y = 1.32 + Math.sin(this.time * 3.4) * 0.12;
      return null;
    }

    // 生长动画中：箭头快速弹缩退场
    if (this.portalArrow.visible) {
      const s = Math.max(0, this.portalArrow.scale.x - dt * 2.5);
      this.portalArrow.scale.set(s, s * 1.1, 1);
      if (s <= 0.01) this.portalArrow.visible = false;
    }

    if (this.state === 'building') {
      this.buildTime += dt * (this.buildSpeed || 1.0);
      this.applyBuildProgress(this.buildTime, true);
      if (this.buildTime >= 3.55) {
        this.state = 'ready';
        this.applyBuildProgress(4.0, false);
      }
    } else if (this.state === 'collapsing') {
      this.buildTime -= dt * (this.buildSpeed || 1.0) * 1.85;
      if (this.buildTime <= 0) {
        this.buildTime = 0;
        this.state = 'dormant';
        this.applyBuildProgress(0, false);
        this.portalArrow.visible = true;
        this.portalArrow.scale.set(0.68, 0.74, 1);
        return null;
      }
      this.applyBuildProgress(this.buildTime, false);
    }

    // 球迷日常欢快蹦跳打 Call（庆祝时跳得更高更快）
    const cheering = this.state === 'shooting' && this.shootTime > 1.30 && this.shootTime < 3.35;
    this.fans.forEach((f) => {
      if (!f.wrap.visible) return;
      const spd = cheering ? 11.5 : 5.2;
      const amp = cheering ? 0.28 : 0.08;
      const s = Math.abs(Math.sin(this.time * spd + f.phase));
      f.mover.position.y = s * amp;
      f.mover.rotation.z = Math.sin(this.time * (spd * 0.5) + f.phase) * (cheering ? 0.14 : 0.06);
      const wave = Math.sin(this.time * (cheering ? 18 : 8) + f.phase);
      f.armR.rotation.x = -0.7 - wave * 0.45;
      f.armL.rotation.x = -0.4 + wave * 0.35;
      f.bub.position.y = 1.14 + Math.sin(this.time * 4 + f.phase) * 0.04;
      const hs = 1 - s * amp * 0.85;
      f.sh.scale.set(hs, hs, 1);
    });

    // 射门图标呼吸动效
    if (this.state === 'ready' && this.shootSprite.visible) {
      const pulse = 0.66 + Math.sin(this.time * 4.2) * 0.05;
      this.shootSprite.scale.set(pulse, pulse, 1);
      this.shootSprite.position.y = 0.88 + Math.sin(this.time * 3.5) * 0.05;
    }

    // 球网回弹与彩纸飘落
    this.updateNetPhysics(dt);
    for (const c of this.confetti) {
      if (!c.mesh.visible) continue;
      c.vel.y -= 3.2 * dt;
      c.vel.multiplyScalar(1 - dt * 0.65);
      c.mesh.position.addScaledVector(c.vel, dt);
      c.mesh.rotation.x += c.rotSpd.x * dt;
      c.mesh.rotation.y += c.rotSpd.y * dt;
      c.mesh.rotation.z += c.rotSpd.z * dt;
      if (c.mesh.position.y <= 0.03) c.mesh.visible = false;
    }

    // ==================== 场边摄影机追拍射门状态机 ====================
    if (this.state === 'shooting') {
      this.shootTime += dt;
      const t = this.shootTime;
      const once = (k, fn) => { if (!this.sfxFlags[k]) { this.sfxFlags[k] = true; fn(); } };

      const runStart = this.toWorld(-0.25, 0, 2.35);
      const kickSpot = this.toWorld(-0.06, 0, 0.92);
      const ballStart = new THREE.Vector3(0, 0.20, 0.58);
      const ballEnd = new THREE.Vector3(0.68, 1.08, -2.32); // 右上死角入网！

      if (t < 0.62) {
        // 阶段 1：吕孟洋小步助跑，场边低机位推近跟拍
        const p = t / 0.62;
        const cur = new THREE.Vector3().lerpVectors(runStart, kickSpot, p);
        lyu.setPosition(cur.x, cur.z);
        const goalW = this.toWorld(0.55, 0, -1.85);
        lyu.faceTowards(goalW.x - cur.x, goalW.z - cur.z);
        lyu.forced = null;
        return {
          target: new THREE.Vector3(cur.x, 0.58, cur.z - 0.35),
          pitchDeg: 21,
          yawDeg: -56,
          zoom: 1.64,
          damp: 7.0,
        };
      } else if (t < 1.32) {
        // 阶段 2：跃起腾空抽射 + 足球弧线飞向死角 + 摄影机摇镜追球！
        once('kickAnim', () => {
          lyu.forced = { type: 'kick', t: 0 };
        });
        if (t > 0.78) {
          once('kickHit', () => { sfx.kick(); sfx.whoosh(); });
          const bp = THREE.MathUtils.clamp((t - 0.78) / (1.32 - 0.78), 0, 1);
          const bx = THREE.MathUtils.lerp(ballStart.x, ballEnd.x, bp) - Math.sin(bp * Math.PI) * 0.28;
          const by = THREE.MathUtils.lerp(ballStart.y, ballEnd.y, bp) + Math.sin(bp * Math.PI) * 0.52;
          const bz = THREE.MathUtils.lerp(ballStart.z, ballEnd.z, bp);
          this.ballWrap.position.set(bx, by, bz);
          this.ballMesh.rotation.x -= dt * 18;
          this.ballMesh.rotation.z += dt * 12;
          this.ballShadow.position.set(bx, 0.01, bz);
          const hs = Math.max(0.3, 1 - by * 0.35);
          this.ballShadow.scale.set(hs, hs, 1);
        }
        const ballW = this.toWorld(this.ballWrap.position.x * 0.6, 0.75, this.ballWrap.position.z * 0.55 - 0.4);
        return {
          target: ballW,
          pitchDeg: 20,
          yawDeg: -48,
          zoom: 1.62,
          damp: 8.5,
        };
      } else if (t < 3.20) {
        // 阶段 3：破门撞网 + 聚光灯闪烁 + 彩铅纸片飞舞 + 全场蹦跳打 Call！
        once('goalHit', () => {
          sfx.net();
          sfx.cheer();
          this.netImpact = { active: true, t: 0, hitLocal: ballEnd.clone().sub(this.goalBasePos) };
          this.spawnConfetti();
          lyu.forced = { type: 'cheer', t: 0 };
          lyu.faceTowards(-0.72, 0.68);
        });
        // 足球在球网内高光停留 0.25s 再顺网滑落，保证撞网瞬间极具视觉张力
        const dropP = THREE.MathUtils.clamp((t - 1.52) / 0.62, 0, 1);
        const by = dropP <= 0 ? ballEnd.y : 0.20 + (1 - easeOutBounce(dropP)) * (ballEnd.y - 0.20);
        const bz = THREE.MathUtils.lerp(ballEnd.z, -2.12, dropP);
        this.ballWrap.position.set(ballEnd.x * (1 - dropP * 0.22), by, bz);
        this.ballShadow.position.set(this.ballWrap.position.x, 0.01, bz);
        this.ballShadow.scale.set(0.85, 0.85, 1);

        // 聚光灯欢快呼吸闪烁
        this.spots.forEach((sp, i) => {
          const fl = 0.65 + 0.45 * Math.sin((t - 1.32) * 16 + i * Math.PI);
          sp.beamMat.uniforms.uPower.value = fl;
          sp.groundGlow.material.opacity = fl * 0.9;
        });

        // 前 0.65s 保持场边低机位追拍特写，随后缓缓升起摇回全景庆祝
        const holdCam = t < 1.95;
        return {
          target: this.toWorld(0.15, 0.82, -0.85),
          pitchDeg: holdCam ? 21 : 31,
          yawDeg: holdCam ? -46 : -30,
          zoom: holdCam ? 1.56 : 1.26,
          damp: holdCam ? 7.5 : 3.6,
        };
      } else {
        // 阶段 4：丝滑退回球场观赏视角，恢复自由探索
        this.spots.forEach((sp) => {
          sp.beamMat.uniforms.uPower.value = 1.0;
          sp.groundGlow.material.opacity = 0.88;
        });
        lyu.forced = null;
        if (t >= 3.95) {
          this.state = 'ready';
          this.ballWrap.position.copy(this.ballRestLocal);
          this.ballShadow.position.set(0, 0.01, this.ballRestLocal.z);
          this.ballShadow.scale.set(1, 1, 1);
          this.shootSprite.visible = true;
          this.shootSprite.material.opacity = 1;
          return null;
        }
        return {
          target: this.focusTarget,
          pitchDeg: 46,
          yawDeg: -24,
          zoom: 1.12,
          damp: 4.2,
        };
      }
    }

    return null;
  }
}
