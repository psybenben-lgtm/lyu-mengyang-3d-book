// ============================================================================
// 开机穿越加载动画（portalBootIntro.js · 透明叠层 + 真实3D鸟瞰游乐园版）
// 改编自 开机加载穿越动画.html，全面升级至 Three.js r187（SRGBColorSpace）：
//   - 透明 WebGL Canvas + 半透明径向深蓝暗幕，底图直连实时 3D 鸟瞰游乐园
//   - 6 幕穿越演出：球体跃入传送门 → 能量涟漪与130粒子涡旋 → 狮子小将钻出传送门
//     → 落地扬尘与好奇张望 → 第5~6幕暗幕与传送门消散，露出完整的真实 3D 游乐园！
//   - 暴露 play(), skip(), pauseAtActForQA(), isActive()
// ============================================================================
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { createSoccerBallGeometry, FONT } from '../textures.js';
import { makeDribbleBallTexture } from '../dribbleSystem.js';

export function createPortalBootIntro({ onComplete } = {}) {
  const style = document.createElement('style');
  style.textContent = `
    .portal-boot-overlay {
      position: fixed;
      inset: 0;
      z-index: 95;
      pointer-events: auto;
      opacity: 0;
      visibility: hidden;
      transition: opacity 0.55s ease, visibility 0.55s ease;
      font-family: ${FONT};
    }
    .portal-boot-overlay.active {
      opacity: 1;
      visibility: visible;
    }
    .portal-boot-veil {
      position: absolute;
      inset: 0;
      background: radial-gradient(circle at 50% 48%, rgba(20, 28, 46, 0.36) 0%, rgba(14, 18, 28, 0.68) 62%, rgba(10, 14, 24, 0.80) 100%);
      backdrop-filter: blur(2.5px);
      transition: opacity 0.65s ease;
    }
    .portal-boot-canvas {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      display: block;
    }
    .portal-boot-hud {
      position: absolute;
      left: 50%;
      bottom: max(30px, env(safe-area-inset-bottom, 30px));
      transform: translateX(-50%);
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 10px;
      pointer-events: none;
    }
    .portal-boot-title {
      padding: 10px 28px;
      border-radius: 999px;
      background: rgba(255, 250, 238, 0.96);
      border: 2.5px solid #D9B77B;
      color: #3D2E20;
      font-size: 20px;
      font-weight: 800;
      letter-spacing: 1.4px;
      box-shadow: 0 5px 0 #8F6D3F, 0 10px 26px rgba(15, 20, 36, 0.30);
    }
    .portal-burst-title {
      position: absolute;
      left: 50%;
      top: 15%;
      transform: translateX(-50%) scale(0.12);
      opacity: 0;
      pointer-events: none;
      text-align: center;
      padding: 12px 30px;
      border-radius: 999px;
      background: linear-gradient(135deg, #FFFDF5 0%, #FFF2C2 100%);
      border: 3.5px solid #3A322C;
      color: #C94435;
      font-family: ${FONT};
      font-size: clamp(22px, 3.2vw, 34px);
      font-weight: 900;
      letter-spacing: 2px;
      white-space: nowrap;
      text-shadow: 0 2px 0 #FFFDF8;
      box-shadow: 0 6px 0 #3A322C, 0 0 42px rgba(254, 224, 108, 0.82);
    }
    .portal-boot-skip {
      pointer-events: auto;
      position: absolute;
      top: max(20px, env(safe-area-inset-top, 20px));
      right: max(20px, env(safe-area-inset-right, 20px));
      padding: 6px 16px;
      border-radius: 999px;
      border: 2px solid rgba(255, 245, 224, 0.72);
      background: rgba(24, 30, 48, 0.56);
      color: #FFF7E4;
      font-family: ${FONT};
      font-size: 13px;
      font-weight: 700;
      cursor: pointer;
      transition: transform 0.16s ease, background 0.16s ease;
    }
    .portal-boot-skip:hover {
      background: rgba(42, 54, 86, 0.82);
      transform: scale(1.04);
    }
  `;
  document.head.appendChild(style);

  const rootEl = document.createElement('div');
  rootEl.className = 'portal-boot-overlay';
  rootEl.innerHTML = `
    <div class="portal-boot-veil" id="portal-boot-veil"></div>
    <canvas class="portal-boot-canvas"></canvas>
    <button type="button" class="portal-boot-skip">跳过穿越 ▸</button>
    <div class="portal-burst-title" id="portal-burst-title">⚽ 欢迎来到中国足球小将十周年探索乐园！</div>
    <div class="portal-boot-hud">
      <div class="portal-boot-title" id="portal-boot-title">✨ 一阵时空旋风…</div>
    </div>
  `;
  document.body.appendChild(rootEl);

  const veilEl = rootEl.querySelector('#portal-boot-veil');
  const titleEl = rootEl.querySelector('#portal-boot-title');
  const burstTitleEl = rootEl.querySelector('#portal-burst-title');
  const canvas = rootEl.querySelector('canvas');
  const skipBtn = rootEl.querySelector('.portal-boot-skip');

  let renderer = null;
  let scene = null;
  let camera = null;
  let portalMat = null;
  let portalMesh = null;
  let ringMesh = null;
  let particles = null;
  let particleSeeds = [];
  let ball = null;
  let lionPivot = null;
  let lionLoaded = false;

  const PORTAL_TILT_X = -0.48;
  const PORTAL_TILT_Z = 0.08;
  const portalClipPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 10);
  const lionBones = {};
  const lionRestRot = {};
  let portalPivot = null;
  let dustBurstGroup = null;
  let dizzyGroup = null;
  let questionSprite = null;

  let active = false;
  let qaPaused = false;
  let rafId = 0;
  let elapsed = 0;
  let lastNow = 0;
  const TOTAL_DUR = 6.0;

  function ensureScene() {
    if (renderer) return;
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.localClippingEnabled = true;

    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(40, window.innerWidth / Math.max(1, window.innerHeight), 0.1, 100);
    camera.position.set(0, 1.35, 7.6);
    camera.lookAt(0, 0.75, 0);

    const hemi = new THREE.HemisphereLight(0xFFFDF8, 0xDCE4F5, 1.85);
    const key = new THREE.DirectionalLight(0xFFF5E2, 1.45);
    key.position.set(4, 7, 6);
    scene.add(hemi, key);

    // 1. 炫彩星云传送门 Shader 圆盘
    portalMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uOpen: { value: 0 },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uOpen;
        varying vec2 vUv;
        void main() {
          vec2 p = (vUv - 0.5) * 2.0;
          float r = length(p);
          if (r > 1.0) discard;
          float ang = atan(p.y, p.x);
          float swirl = sin(ang * 5.0 - uTime * 4.5 + r * 8.0) * 0.5 + 0.5;
          float core = smoothstep(1.0, 0.12, r);
          float rim = smoothstep(0.62, 0.92, r) * (1.0 - smoothstep(0.92, 1.0, r));
          vec3 cCore = mix(vec3(0.24, 0.48, 0.96), vec3(0.56, 0.78, 1.0), swirl);
          vec3 cRim  = mix(vec3(1.0, 0.84, 0.36), vec3(1.0, 0.56, 0.44), swirl);
          vec3 col = mix(cCore, cRim, smoothstep(0.58, 0.92, r));
          col += rim * vec3(1.0, 0.94, 0.70) * 1.15;
          float alpha = (core * 0.88 + rim * 0.95) * uOpen;
          gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.96));
        }
      `,
    });
    portalMesh = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 3.6), portalMat);
    portalMesh.position.set(0, 1.05, -0.35);
    scene.add(portalMesh);

    ringMesh = new THREE.Mesh(
      new THREE.TorusGeometry(1.76, 0.065, 14, 64),
      new THREE.MeshBasicMaterial({ color: 0xFFE38A, transparent: true, opacity: 0.9 })
    );
    ringMesh.position.copy(portalMesh.position);
    scene.add(ringMesh);

    // 2. 130 颗涡旋传送门星光粒子
    const P_COUNT = 130;
    const pPos = new Float32Array(P_COUNT * 3);
    const pCol = new Float32Array(P_COUNT * 3);
    const palette = [new THREE.Color(0xFFE27A), new THREE.Color(0x88CCFF), new THREE.Color(0xFF9E8A), new THREE.Color(0xFFFFFF)];
    particleSeeds = [];
    for (let i = 0; i < P_COUNT; i++) {
      const a = Math.random() * Math.PI * 2;
      const rad = 0.75 + Math.random() * 1.35;
      particleSeeds.push({ a, rad, sp: 0.9 + Math.random() * 1.8, zOff: (Math.random() - 0.5) * 1.4 });
      pPos[i * 3] = Math.cos(a) * rad;
      pPos[i * 3 + 1] = 1.05 + Math.sin(a) * rad;
      pPos[i * 3 + 2] = -0.25;
      const c = palette[i % palette.length];
      pCol[i * 3] = c.r; pCol[i * 3 + 1] = c.g; pCol[i * 3 + 2] = c.b;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    pGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
    particles = new THREE.Points(
      pGeo,
      new THREE.PointsMaterial({ size: 0.09, vertexColors: true, transparent: true, opacity: 0.92, depthWrite: false })
    );
    scene.add(particles);

    // 3. 穿越先锋足球
    ball = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 20, 16),
      new THREE.MeshStandardMaterial({ map: makeDribbleBallTexture(), roughness: 0.75 })
    );
    ball.position.set(0, 1.05, -2.5);
    scene.add(ball);

    // 4. 钻出传送门的小狮子主角（./models/brava-lion.glb + 裁切平面实现由内而外钻出感）
    lionPivot = new THREE.Group();
    lionPivot.position.set(0, -0.08, -1.2);
    scene.add(lionPivot);

    new GLTFLoader().load('./models/brava-lion.glb', (gltf) => {
      const m = gltf.scene;
      m.traverse((obj) => {
        if (obj.isBone) {
          lionBones[obj.name] = obj;
          lionBones[obj.name.toLowerCase()] = obj;
          lionRestRot[obj.name] = { x: obj.rotation.x, y: obj.rotation.y, z: obj.rotation.z };
        }
        if (obj.isMesh) {
          const old = obj.material;
          if (old?.map) old.map.colorSpace = THREE.SRGBColorSpace;
          obj.material = new THREE.MeshStandardMaterial({
            color: 0xffffff,
            map: old?.map || null,
            roughness: 0.82,
            metalness: 0,
            clippingPlanes: [portalClipPlane],
            emissive: new THREE.Color(0xfff9ee),
            emissiveMap: old?.map || null,
            emissiveIntensity: 0.28,
          });
        }
      });
      m.scale.setScalar(1.55);
      lionPivot.add(m);
      lionLoaded = true;
    }, undefined, () => {
      // 极速兜底 Q 版金狮球体，确保任何环境都不黑屏
      const fallback = new THREE.Mesh(
        new THREE.SphereGeometry(0.65, 16, 14),
        new THREE.MeshStandardMaterial({ color: 0xF2B94B, roughness: 0.8, clippingPlanes: [portalClipPlane] })
      );
      fallback.position.y = 0.85;
      lionPivot.add(fallback);
      lionLoaded = true;
    });

    if (renderer) renderer.localClippingEnabled = true;

    // 倾斜时空传送门与裁切面
    portalPivot = new THREE.Group();
    portalPivot.position.set(0, 1.32, -0.35);
    portalPivot.rotation.set(PORTAL_TILT_X, 0, PORTAL_TILT_Z);
    scene.add(portalPivot);
    if (portalMesh) {
      portalMesh.position.set(0, 0, 0);
      portalMesh.rotation.set(0, 0, 0);
      portalPivot.add(portalMesh);
    }
    if (ringMesh) {
      ringMesh.position.set(0, 0, 0.02);
      ringMesh.rotation.set(0, 0, 0);
      portalPivot.add(ringMesh);
    }
    const portalNormal = new THREE.Vector3(0, 0, 1).applyEuler(portalPivot.rotation).normalize();
    portalClipPlane.setFromNormalAndCoplanarPoint(portalNormal, portalPivot.position);

    // 替换为真实 3D 黑白五边形顶点着色足球
    if (ball) {
      ball.geometry?.dispose?.();
      ball.geometry = createSoccerBallGeometry(0.32);
      ball.material?.dispose?.();
      ball.material = new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.62,
        metalness: 0.04,
      });
      ball.castShadow = true;
    }

    // 落地小烟尘簇 & 头顶眩晕星 & 问号气泡
    dustBurstGroup = new THREE.Group();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const puff = new THREE.Mesh(
        new THREE.SphereGeometry(0.14 + (i % 2) * 0.05, 10, 8),
        new THREE.MeshBasicMaterial({ color: 0xFFFDF6, transparent: true, opacity: 0, depthWrite: false })
      );
      puff.userData = { angle: a, speed: 1.2 + (i % 3) * 0.35 };
      dustBurstGroup.add(puff);
    }
    scene.add(dustBurstGroup);

    dizzyGroup = new THREE.Group();
    const starMat = new THREE.MeshBasicMaterial({ color: 0xFACC15, transparent: true, opacity: 0 });
    for (let i = 0; i < 4; i++) {
      const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.08, 0), starMat.clone());
      s.userData = { phase: (i / 4) * Math.PI * 2 };
      dizzyGroup.add(s);
    }
    scene.add(dizzyGroup);

    const qCanv = document.createElement('canvas');
    qCanv.width = 128; qCanv.height = 128;
    const qCtx = qCanv.getContext('2d');
    qCtx.fillStyle = '#FFFDF8';
    qCtx.beginPath(); qCtx.arc(64, 58, 42, 0, Math.PI * 2); qCtx.fill();
    qCtx.lineWidth = 6; qCtx.strokeStyle = '#3A322C'; qCtx.stroke();
    qCtx.fillStyle = '#E0675A';
    qCtx.font = 'bold 56px sans-serif';
    qCtx.textAlign = 'center'; qCtx.textBaseline = 'middle';
    qCtx.fillText('?', 64, 60);
    const qTex = new THREE.CanvasTexture(qCanv);
    qTex.colorSpace = THREE.SRGBColorSpace;
    questionSprite = new THREE.Group();
    [
      { x: -0.52, y: 1.56, s: 0.42, delay: 0.0 },
      { x: 0.04,  y: 1.88, s: 0.50, delay: 0.14 },
      { x: 0.56,  y: 1.60, s: 0.44, delay: 0.28 },
    ].forEach((cfg) => {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: qTex, transparent: true, opacity: 0, depthTest: false }));
      sp.scale.set(cfg.s, cfg.s, 1);
      sp.userData = cfg;
      questionSprite.add(sp);
    });
    scene.add(questionSprite);

    window.addEventListener('resize', () => {
      if (!renderer || !camera) return;
      camera.aspect = window.innerWidth / Math.max(1, window.innerHeight);
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight, false);
    });
  }

  function setBone(name, rx = 0, ry = 0, rz = 0, clampArm = false) {
    const b = lionBones[name] || lionBones[name.toLowerCase()];
    if (!b) return;
    const rest = lionRestRot[b.name] || { x: 0, y: 0, z: 0 };
    let cx = rest.x + rx;
    let cy = rest.y + ry;
    let cz = rest.z + rz;
    if (clampArm) {
      cz = Math.max(-0.28, Math.min(0.28, cz));
      cx = Math.max(-0.28, Math.min(0.28, cx));
    }
    b.rotation.set(cx, cy, cz);
  }

  function applyLionPose(phase, p, t) {
    // phase: 'emerge' | 'fall' | 'squash' | 'confused' | 'amazed' | 'cheer'
    setBone('Torso', 0, 0, 0);
    setBone('Head', 0, 0, 0);
    setBone('ArmL', 0, 0, 0, true);
    setBone('ArmR', 0, 0, 0, true);
    setBone('LegL', 0, 0, 0);
    setBone('LegR', 0, 0, 0);

    if (phase === 'emerge') {
      setBone('Torso', 0.25 * (1 - p), 0, 0);
      setBone('Head', -0.18 * (1 - p), Math.sin(t * 6) * 0.1, 0);
      setBone('ArmL', -0.22, 0, 0.24, true);
      setBone('ArmR', -0.22, 0, -0.24, true);
    } else if (phase === 'fall') {
      const flail = Math.sin(t * 22);
      setBone('Torso', 0.32 + flail * 0.12, 0, flail * 0.08);
      setBone('Head', -0.24, 0, flail * 0.1);
      setBone('ArmL', -0.24 * flail, 0, 0.26, true);
      setBone('ArmR', 0.24 * flail, 0, -0.26, true);
      setBone('LegL', 0.45 * flail, 0, 0);
      setBone('LegR', -0.45 * flail, 0, 0);
    } else if (phase === 'squash') {
      setBone('Torso', 0.35 * (1 - p), 0, 0);
      setBone('Head', 0.28 * (1 - p), Math.sin(t * 14) * 0.22, 0);
      setBone('ArmL', 0.12, 0, 0.2, true);
      setBone('ArmR', 0.12, 0, -0.2, true);
    } else if (phase === 'confused') {
      const look = Math.sin(p * Math.PI * 2);
      setBone('Head', 0.06, look * 0.42, look * 0.14);
      setBone('Torso', 0.04, look * 0.12, 0);
      setBone('ArmL', 0.08, 0, 0.18, true);
      setBone('ArmR', -0.14, 0, -0.24, true);
    } else if (phase === 'amazed') {
      setBone('Head', -0.24 * Math.sin(p * Math.PI), 0, 0);
      setBone('Torso', -0.12 * Math.sin(p * Math.PI), 0, 0);
      setBone('ArmL', -0.2, 0, 0.26, true);
      setBone('ArmR', -0.2, 0, -0.26, true);
    } else if (phase === 'cheer') {
      const nod = Math.sin(t * 8.5);
      setBone('Head', nod * 0.18, 0, 0);
      setBone('Torso', -0.06 + Math.abs(nod) * 0.05, 0, 0);
      setBone('ArmL', -0.26, 0, 0.26 + nod * 0.02, true);
      setBone('ArmR', -0.26, 0, -0.26 - nod * 0.02, true);
    }
  }

  function renderAt(t) {
    if (!renderer) return;
    // 6 幕精准节奏：
    //   0.00 - 0.72: 倾斜时空传送门开启 + 漩涡粒子聚拢
    //   0.65 - 1.75: 黑白五边形真实足球高速飞出弹跳
    //   1.35 - 2.35: 小狮从时空门探身跌落 (emerge -> fall)
    //   2.35 - 2.95: 落地挤压 + 尘雾爆散 + 头顶晕星 (squash)
    //   2.95 - 3.85: 疑惑左顾右盼 + ? 气泡 -> 惊喜仰望 (confused -> amazed)
    //   3.85 - 5.40: 欢呼点头致意 + 传送门与幕布消散 (cheer -> park reveal)
    const openIn = THREE.MathUtils.smoothstep(t, 0.0, 0.72);
    const closeOut = 1.0 - THREE.MathUtils.smoothstep(t, 5.05, 5.92);
    const portalOpen = openIn * closeOut;

    portalMat.uniforms.uTime.value = t;
    portalMat.uniforms.uOpen.value = portalOpen;
    const portalS = Math.max(0.001, 0.25 + 0.75 * portalOpen);
    portalMesh.scale.setScalar(portalS);
    ringMesh.scale.setScalar(portalS);
    ringMesh.rotation.z = t * 1.45;
    ringMesh.material.opacity = portalOpen * 0.92;

    if (portalPivot) {
      const nrm = new THREE.Vector3(0, 0, 1).applyEuler(portalPivot.rotation).normalize();
      if (t < 2.25) {
        portalClipPlane.setFromNormalAndCoplanarPoint(nrm, portalPivot.position);
      } else {
        portalClipPlane.set(new THREE.Vector3(0, 0, 1), 100);
      }
    }

    const posAttr = particles.geometry.attributes.position;
    for (let i = 0; i < particleSeeds.length; i++) {
      const s = particleSeeds[i];
      const ang = s.a + t * s.sp;
      const rad = s.rad * (0.45 + 0.55 * portalOpen);
      posAttr.setXYZ(i, Math.cos(ang) * rad, 1.25 + Math.sin(ang) * rad, -0.35 + Math.sin(t * 2 + i) * 0.45 * portalOpen);
    }
    posAttr.needsUpdate = true;
    particles.material.opacity = portalOpen * 0.9;

    // 足球高速飞出弹跳
    const ballU = THREE.MathUtils.clamp((t - 0.65) / 1.15, 0, 1);
    if (ballU > 0) {
      ball.visible = closeOut > 0.05;
      ball.position.set(
        THREE.MathUtils.lerp(0.0, 1.38, ballU),
        0.32 + Math.abs(Math.sin(ballU * Math.PI * 2.2)) * (1.28 * (1 - ballU * 0.55)),
        THREE.MathUtils.lerp(-0.4, 2.28, ballU)
      );
      ball.rotation.x = ballU * 14;
      ball.rotation.z = -ballU * 6;
    } else {
      ball.visible = false;
    }

    // 小狮 6 段演出 + 疑惑特写镜头拉近 + 头顶大字爆发
    const lionU = THREE.MathUtils.clamp((t - 1.25) / 0.95, 0, 1);
    lionPivot.visible = lionU > 0.01 && closeOut > 0.02;
    let squashX = 1, squashY = 1, squashZ = 1;
    let lz = THREE.MathUtils.lerp(-0.95, 1.38, THREE.MathUtils.smoothstep(lionU, 0, 1));
    let ly = 0.02;
    if (t < 1.72) {
      const ep = THREE.MathUtils.clamp((t - 1.25) / 0.47, 0, 1);
      ly = 0.72 * (1 - ep) + Math.sin(ep * Math.PI) * 0.25;
      applyLionPose('emerge', ep, t);
    } else if (t < 2.20) {
      const fp = THREE.MathUtils.clamp((t - 1.72) / 0.48, 0, 1);
      ly = 0.65 * (1 - fp * fp);
      applyLionPose('fall', fp, t);
    } else if (t < 2.68) {
      const sp = THREE.MathUtils.clamp((t - 2.20) / 0.48, 0, 1);
      const impact = Math.sin(Math.min(1, sp * 2.2) * Math.PI);
      squashY = 1 - impact * 0.24;
      squashX = 1 + impact * 0.16;
      squashZ = 1 + impact * 0.16;
      applyLionPose('squash', sp, t);
    } else if (t < 3.85) {
      const cp = THREE.MathUtils.clamp((t - 2.68) / 1.17, 0, 1);
      lionPivot.rotation.y = Math.sin(cp * Math.PI * 2.5) * 0.48;
      applyLionPose('confused', cp, t);
    } else if (t < 4.28) {
      const ap = THREE.MathUtils.clamp((t - 3.85) / 0.43, 0, 1);
      lionPivot.rotation.y *= 0.75;
      applyLionPose('amazed', ap, t);
    } else {
      const chp = THREE.MathUtils.clamp((t - 4.28) / 1.5, 0, 1);
      lionPivot.rotation.y = Math.sin(t * 3.2) * 0.10;
      ly = Math.abs(Math.sin(t * 7.8)) * 0.16 * closeOut;
      applyLionPose('cheer', chp, t);
    }
    lionPivot.position.set(0, ly, lz);
    const sc = Math.max(0.001, closeOut);
    lionPivot.scale.set(squashX * sc, squashY * sc, squashZ * sc);

    // 镜头节奏：疑惑阶段拉近至小狮模型特写，随后略微拉远让出头顶大字爆发空间
    const zoomIn = THREE.MathUtils.smoothstep(t, 2.45, 3.05);
    const zoomBack = THREE.MathUtils.smoothstep(t, 3.85, 4.35);
    const camZ = THREE.MathUtils.lerp(5.55, 3.55, zoomIn) + zoomBack * 0.85;
    const camY = THREE.MathUtils.lerp(1.42, 1.12, zoomIn) + zoomBack * 0.22;
    camera.position.set(0, camY, camZ);
    camera.lookAt(0, THREE.MathUtils.lerp(1.05, 0.96, zoomIn), lz * zoomIn * 0.65);

    // 尘雾与头顶眩晕星 & 多个问号气泡
    if (dustBurstGroup) {
      const dp = THREE.MathUtils.clamp((t - 2.20) / 0.65, 0, 1);
      dustBurstGroup.visible = dp > 0 && dp < 1;
      dustBurstGroup.position.set(0, 0.12, lz);
      dustBurstGroup.children.forEach((puff) => {
        const dist = dp * puff.userData.speed;
        puff.position.set(Math.cos(puff.userData.angle) * dist, dp * 0.28, Math.sin(puff.userData.angle) * dist);
        puff.scale.setScalar(0.6 + dp * 0.8);
        puff.material.opacity = (1 - dp) * 0.72;
      });
    }
    if (dizzyGroup) {
      const dzShow = t > 2.25 && t < 2.95 ? Math.sin(((t - 2.25) / 0.70) * Math.PI) : 0;
      dizzyGroup.visible = dzShow > 0.02;
      dizzyGroup.position.set(0, 1.52, lz);
      dizzyGroup.children.forEach((s) => {
        const ang = s.userData.phase + t * 5.2;
        s.position.set(Math.cos(ang) * 0.42, Math.sin(ang * 2) * 0.05, Math.sin(ang) * 0.25);
        s.rotation.y = t * 4;
        s.material.opacity = dzShow * 0.95;
      });
    }
    if (questionSprite) {
      const showQ = t > 2.68 && t < 3.90;
      questionSprite.visible = showQ;
      if (showQ) {
        questionSprite.children.forEach((sp) => {
          const { x, y, s, delay } = sp.userData;
          const localP = THREE.MathUtils.clamp((t - 2.68 - delay) / 0.28, 0, 1);
          const fadeOut = 1 - THREE.MathUtils.smoothstep(t, 3.55, 3.88);
          const pop = localP < 1 ? (1 + 0.25 * Math.sin(localP * Math.PI)) * localP : 1;
          sp.position.set(x, y + Math.sin(t * 5 + delay * 6) * 0.08, lz + 0.16);
          sp.scale.set(s * pop, s * pop, 1);
          sp.material.opacity = Math.min(1, localP * 1.4) * fadeOut;
        });
      }
    }

    // 底部大字与头顶爆发主标题（由小到大弹出至模型头顶！）
    const veilAlpha = 1.0 - THREE.MathUtils.smoothstep(t, 4.95, 5.92);
    if (t < 2.55) {
      titleEl.textContent = '✨ 一阵时空旋风…';
      titleEl.style.opacity = String(veilAlpha);
    } else if (t < 3.85) {
      titleEl.textContent = '💫 咦？这是哪里？';
      titleEl.style.opacity = String(veilAlpha);
    } else {
      titleEl.textContent = '🎉 准备出发，一起逛十周年探索乐园！';
      titleEl.style.opacity = String(veilAlpha * 0.92);
    }

    if (burstTitleEl) {
      const bp = THREE.MathUtils.clamp((t - 3.85) / 0.48, 0, 1);
      if (bp > 0.001) {
        // 弹性爆发缩放：0.12 -> 1.14 -> 1.0
        const c1 = 1.70158, c3 = c1 + 1;
        const easeBack = 1 + c3 * Math.pow(bp - 1, 3) + c1 * Math.pow(bp - 1, 2);
        const burstScale = 0.14 + 0.86 * easeBack;
        burstTitleEl.style.opacity = String(Math.min(1, bp * 2.4) * veilAlpha);
        burstTitleEl.style.transform = `translateX(-50%) scale(${burstScale.toFixed(3)})`;
      } else {
        burstTitleEl.style.opacity = '0';
        burstTitleEl.style.transform = 'translateX(-50%) scale(0.12)';
      }
    }

    veilEl.style.opacity = String(veilAlpha);

    renderer.render(scene, camera);
  }

  function finish() {
    if (!active) return;
    active = false;
    qaPaused = false;
    cancelAnimationFrame(rafId);
    rootEl.classList.remove('active');
    onComplete?.();
  }

  function tick(now) {
    if (!active) return;
    const dt = Math.min(0.05, (now - lastNow) / 1000);
    lastNow = now;
    if (!qaPaused) {
      elapsed += dt * 0.62;
      if (elapsed >= TOTAL_DUR) {
        finish();
        return;
      }
    }
    renderAt(elapsed);
    rafId = requestAnimationFrame(tick);
  }

  skipBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    finish();
  });

  function play() {
    ensureScene();
    active = true;
    qaPaused = false;
    elapsed = 0;
    lastNow = performance.now();
    veilEl.style.opacity = '1';
    titleEl.style.opacity = '1';
    rootEl.classList.add('active');
    cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(tick);
  }

  function pauseAtActForQA(sec = 2.75) {
    ensureScene();
    active = true;
    qaPaused = true;
    elapsed = sec;
    lastNow = performance.now();
    rootEl.classList.add('active');
    cancelAnimationFrame(rafId);
    const loop = (now) => {
      if (!active) return;
      renderAt(elapsed);
      if (lionLoaded) {
        renderAt(elapsed);
      }
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);
  }

  return {
    play,
    skip: finish,
    pauseAtActForQA,
    isActive: () => active,
  };
}
