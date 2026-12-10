// ============================================================================
// stylizedWaterCore.js
// 东南军工外海风格化卡通水体核心模块（Three.js r187+）
// 核心能力：
//   1. CPU / GPU 100% 同源 4 组 Gerstner 解析波（波浪更鲜活，船体浮力零脱节）
//   2. 与 paper.js 100% 同源的有机海岸线 SDF，实时沿不规则海岸/码头桩/礁石拍出明显白沫浪花
//   3. 256×256 世界空间动态弯曲尾迹与碰撞涟漪画布
//   4. Stencil Buffer 船舱防穿模遮罩工厂（彻底杜绝海水穿进船底）
// ============================================================================
import * as THREE from 'three';

export const DEFAULT_WAVE_PARAMS = [
  { dx: 0.86,  dz: 0.51,  amp: 0.44, len: 11.5, spd: 1.45, q: 0.25 },
  { dx: -0.45, dz: 0.89,  amp: 0.30, len: 7.4,  spd: 1.75, q: 0.20 },
  { dx: 0.28,  dz: -0.96, amp: 0.20, len: 4.8,  spd: 2.05, q: 0.16 },
  { dx: -0.92, dz: -0.39, amp: 0.14, len: 3.2,  spd: 2.35, q: 0.12 },
];

export function bayWobbleOffset(dx, dz) {
  const a = Math.atan2(dz, dx);
  return Math.sin(a * 3.0 + 0.6) * 1.15 + Math.cos(a * 5.0 - 0.9) * 0.55 + Math.sin(a * 2.0 - 0.8) * 1.25;
}

function smoothstepJS(e0, e1, x) {
  const t = Math.max(0, Math.min(1, (x - e0) / Math.max(1e-5, e1 - e0)));
  return t * t * (3 - 2 * t);
}

/**
 * 与 Shader 顶点公式 100% 同源的波高采样函数（局部坐标系 x, z）
 */
export function sampleGerstnerHeight(x, z, t, waveScale = 0.165, bayRadius = 20.0) {
  const radial = Math.hypot(x, z);
  const shoreR = bayRadius + bayWobbleOffset(x, z);
  const edgeDamp = 1.0 - smoothstepJS(shoreR - 2.2, shoreR - 0.35, radial);
  let y = 0;
  for (let i = 0; i < DEFAULT_WAVE_PARAMS.length; i++) {
    const w = DEFAULT_WAVE_PARAMS[i];
    const k = (Math.PI * 2) / w.len;
    const phase = k * (w.dx * x + w.dz * z) + t * w.spd;
    y += Math.sin(phase) * w.amp * waveScale * edgeDamp;
  }
  return y;
}

/**
 * 创建船舱防穿模 Stencil 遮罩材质（renderOrder 必须小于水面的 renderOrder）
 */
export function createHullStencilMask(width = 1.1, length = 2.0, renderOrder = 1) {
  const mat = new THREE.MeshBasicMaterial({
    colorWrite: false,
    depthWrite: false,
    stencilWrite: true,
    stencilRef: 1,
    stencilFunc: THREE.AlwaysStencilFunc,
    stencilZPass: THREE.ReplaceStencilOp,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, length), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.renderOrder = renderOrder;
  return mesh;
}

/**
 * 创建 256×256 动态尾迹与涟漪离屏画布纹理
 */
export function createWakeTrailSystem(bayRadius = 20.0, size = 256) {
  const extent = (bayRadius + 3.2) * 2.1;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, size, size);

  const texture = new THREE.CanvasTexture(canvas);
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;

  const ripples = [];

  function toUV(lx, lz) {
    return {
      x: ((lx / extent) + 0.5) * size,
      y: ((lz / extent) + 0.5) * size,
    };
  }

  function spawnRipple(lx, lz, maxR = 1.9, strength = 0.9, speed = 2.2) {
    if (ripples.length > 40) ripples.shift();
    ripples.push({ lx, lz, r: 0.2, maxR, strength, speed });
  }

  function update(dt, boat, floaters = [], wakeDecay = 0.968) {
    const fade = Math.min(0.24, Math.max(0.012, (1.0 - wakeDecay) * (dt * 60)));
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = `rgba(0, 0, 0, ${fade.toFixed(4)})`;
    ctx.fillRect(0, 0, size, size);

    ctx.globalCompositeOperation = 'lighter';

    if (boat) {
      const spd = Math.abs(boat.speed || 0);
      const fwdX = Math.sin(boat.yaw);
      const fwdZ = Math.cos(boat.yaw);
      const rightX = Math.cos(boat.yaw);
      const rightZ = -Math.sin(boat.yaw);

      if (spd > 0.18) {
        const k = Math.min(1.0, spd / 5.2);
        const stern = toUV(boat.x - fwdX * 0.85, boat.z - fwdZ * 0.85);
        const r0 = 4.2 + k * 4.5;
        const g0 = ctx.createRadialGradient(stern.x, stern.y, 0.4, stern.x, stern.y, r0);
        g0.addColorStop(0, `rgba(255,255,255,${(0.38 * k).toFixed(3)})`);
        g0.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g0;
        ctx.beginPath(); ctx.arc(stern.x, stern.y, r0, 0, Math.PI * 2); ctx.fill();

        [-0.52, 0.52].forEach((side) => {
          const p = toUV(boat.x - fwdX * 0.35 + rightX * side, boat.z - fwdZ * 0.35 + rightZ * side);
          const rw = 3.0 + k * 2.6;
          const gw = ctx.createRadialGradient(p.x, p.y, 0.3, p.x, p.y, rw);
          gw.addColorStop(0, `rgba(255,255,255,${(0.28 * k).toFixed(3)})`);
          gw.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = gw;
          ctx.beginPath(); ctx.arc(p.x, p.y, rw, 0, Math.PI * 2); ctx.fill();
        });
      }
    }

    for (let i = ripples.length - 1; i >= 0; i--) {
      const rp = ripples[i];
      rp.r += rp.speed * dt;
      const life = 1.0 - rp.r / rp.maxR;
      if (life <= 0) {
        ripples.splice(i, 1);
        continue;
      }
      const p = toUV(rp.lx, rp.lz);
      const pxR = (rp.r / extent) * size;
      ctx.strokeStyle = `rgba(255,255,255,${(life * rp.strength * 0.36).toFixed(3)})`;
      ctx.lineWidth = 1.6 + life * 1.4;
      ctx.beginPath();
      ctx.arc(p.x, p.y, pxR, 0, Math.PI * 2);
      ctx.stroke();
    }

    floaters.forEach((fl) => {
      if (Math.hypot(fl.vx || 0, fl.vz || 0) > 0.25) {
        const p = toUV(fl.x, fl.z);
        const gf = ctx.createRadialGradient(p.x, p.y, 0.2, p.x, p.y, 3.6);
        gf.addColorStop(0, 'rgba(255,255,255,0.22)');
        gf.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = gf;
        ctx.beginPath(); ctx.arc(p.x, p.y, 3.6, 0, Math.PI * 2); ctx.fill();
      }
    });

    texture.needsUpdate = true;
  }

  return { texture, extent, spawnRipple, update, dispose: () => texture.dispose() };
}

const WATER_VERT = /* glsl */`
  uniform float uTime;
  uniform float uWaveScale;
  uniform float uGrow;
  uniform float uBayRadius;
  uniform float uWakeExtent;

  varying vec3 vLocalPos;
  varying vec3 vWorldPos;
  varying vec3 vNormalW;
  varying float vCrest;
  varying vec2 vWakeUv;

  float bayWob(vec2 xz) {
    float a = atan(xz.y, xz.x);
    return sin(a * 3.0 + 0.6) * 1.15 + cos(a * 5.0 - 0.9) * 0.55 + sin(a * 2.0 - 0.8) * 1.25;
  }

  void addGerstner(vec2 xz, vec2 dir, float amp, float len, float spd, float q, inout vec3 disp, inout vec3 tangX, inout vec3 tangZ) {
    float k = 6.2831853 / len;
    float phase = k * dot(dir, xz) + uTime * spd;
    float s = sin(phase);
    float c = cos(phase);
    float a = amp * uWaveScale * uGrow;
    disp.x += dir.x * (q * a) * c;
    disp.z += dir.y * (q * a) * c;
    disp.y += a * s;

    float wa = k * a;
    tangX += vec3(-dir.x * dir.x * q * wa * s, dir.x * wa * c, -dir.x * dir.y * q * wa * s);
    tangZ += vec3(-dir.x * dir.y * q * wa * s, dir.y * wa * c, -dir.y * dir.y * q * wa * s);
  }

  void main() {
    vec3 lp = position;
    vec2 xz = lp.xz;
    float radial = length(xz);
    float shoreR = uBayRadius + bayWob(xz);
    float edgeDamp = 1.0 - smoothstep(shoreR - 2.2, shoreR - 0.35, radial);

    vec3 disp = vec3(0.0);
    vec3 tangX = vec3(1.0, 0.0, 0.0);
    vec3 tangZ = vec3(0.0, 0.0, 1.0);

    addGerstner(xz, vec2(0.86, 0.51),  0.44 * edgeDamp, 11.5, 1.45, 0.25, disp, tangX, tangZ);
    addGerstner(xz, vec2(-0.45, 0.89), 0.30 * edgeDamp, 7.4,  1.75, 0.20, disp, tangX, tangZ);
    addGerstner(xz, vec2(0.28, -0.96), 0.20 * edgeDamp, 4.8,  2.05, 0.16, disp, tangX, tangZ);
    addGerstner(xz, vec2(-0.92, -0.39),0.14 * edgeDamp, 3.2,  2.35, 0.12, disp, tangX, tangZ);

    lp += disp;
    vec4 wp4 = modelMatrix * vec4(lp, 1.0);

    vLocalPos = lp;
    vWorldPos = wp4.xyz;
    vNormalW = normalize(mat3(modelMatrix) * cross(tangZ, tangX));
    vCrest = clamp(disp.y / max(0.001, uWaveScale) * 0.5 + 0.5, 0.0, 1.0);
    vWakeUv = xz / uWakeExtent + 0.5;

    gl_Position = projectionMatrix * viewMatrix * wp4;
  }
`;

const WATER_FRAG = /* glsl */`
  precision highp float;

  uniform float uTime;
  uniform float uFoamStrength;
  uniform float uCausticStrength;
  uniform float uBayRadius;
  uniform vec3 uDeepColor;
  uniform vec3 uMidColor;
  uniform vec3 uShallowColor;
  uniform vec3 uFoamColor;
  uniform vec3 uSunDir;
  uniform vec3 uSunColor;
  uniform vec3 uSkyColor;
  uniform sampler2D uWakeTex;
  uniform vec4 uIslands[6];

  varying vec3 vLocalPos;
  varying vec3 vWorldPos;
  varying vec3 vNormalW;
  varying float vCrest;
  varying vec2 vWakeUv;

  float bayWob(vec2 xz) {
    float a = atan(xz.y, xz.x);
    return sin(a * 3.0 + 0.6) * 1.15 + cos(a * 5.0 - 0.9) * 0.55 + sin(a * 2.0 - 0.8) * 1.25;
  }

  vec2 hash22(vec2 p) {
    p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
    return fract(sin(p) * 43758.5453);
  }

  float voronoi(vec2 x, float t) {
    vec2 n = floor(x);
    vec2 f = fract(x);
    float md = 8.0;
    for (int j = -1; j <= 1; j++) {
      for (int i = -1; i <= 1; i++) {
        vec2 g = vec2(float(i), float(j));
        vec2 o = hash22(n + g);
        o = 0.5 + 0.45 * sin(t + 6.2831 * o);
        vec2 r = g + o - f;
        float d = dot(r, r);
        if (d < md) md = d;
      }
    }
    return sqrt(md);
  }

  void main() {
    vec2 xz = vLocalPos.xz;
    float radial = length(xz);
    float shoreR = uBayRadius + bayWob(xz);
    if (radial > shoreR + 0.45) discard;

    float dIslands = 99.0;
    for (int i = 0; i < 6; i++) {
      if (uIslands[i].z > 0.01) {
        dIslands = min(dIslands, length(xz - uIslands[i].xy) - uIslands[i].z);
      }
    }
    float dOuter = max(0.0, shoreR - radial);
    float dShore = min(dIslands, dOuter);

    float shallowFactor = 1.0 - smoothstep(0.0, 3.2, dShore);

    float v1 = voronoi(xz * 0.68 + vec2(uTime * 0.16, uTime * 0.10), uTime * 1.25);
    float v2 = voronoi(xz * 1.08 - vec2(uTime * 0.12, -uTime * 0.14), uTime * 1.05);
    float causticNet = smoothstep(0.54, 0.90, v1) * 0.65 + smoothstep(0.58, 0.94, v2) * 0.35;

    float midT = smoothstep(0.14, 0.86, vCrest * 0.55 + shallowFactor * 0.65);
    vec3 waterCol = mix(uDeepColor, uMidColor, midT);
    waterCol = mix(waterCol, uShallowColor, smoothstep(0.20, 0.90, shallowFactor));
    waterCol += vec3(0.42, 0.94, 0.90) * causticNet * (0.28 + shallowFactor * 0.72) * uCausticStrength;

    // 明显且富有节奏感的拍岸浪花：紧贴海岸翻涌白沫 + 向岸推进的双层波浪白线 + 波峰碎沫
    float shoreWave = sin(dShore * 4.4 - uTime * 3.1 + v1 * 3.0) * 0.5 + 0.5;
    float innerFoam = 1.0 - smoothstep(0.0, 0.68, dShore + (v1 - 0.5) * 0.32);
    float outerRipple = (1.0 - smoothstep(0.32, 2.25, dShore)) * smoothstep(0.48, 0.78, shoreWave * 0.78 + v2 * 0.36);
    float shoreFoam = clamp(innerFoam * 1.05 + outerRipple * 0.85, 0.0, 1.0);
    float crestFoam = smoothstep(0.68, 0.92, vCrest + (v1 - 0.5) * 0.24) * 0.44;

    float wakeVal = 0.0;
    if (vWakeUv.x > 0.01 && vWakeUv.x < 0.99 && vWakeUv.y > 0.01 && vWakeUv.y < 0.99) {
      wakeVal = texture2D(uWakeTex, vWakeUv).r;
    }
    float wakeFoam = smoothstep(0.10, 0.54, wakeVal + (v2 - 0.45) * 0.26 * smoothstep(0.04, 0.24, wakeVal));

    float totalFoam = clamp((shoreFoam + crestFoam) * uFoamStrength + wakeFoam * 0.98, 0.0, 1.0);

    vec3 viewDir = normalize(cameraPosition - vWorldPos);
    vec3 n = normalize(vNormalW + vec3((v1 - 0.5) * 0.09, 0.0, (v2 - 0.5) * 0.09));
    float fresnel = pow(1.0 - max(dot(viewDir, n), 0.0), 3.0);
    waterCol = mix(waterCol, uSkyColor, fresnel * 0.26);

    vec3 halfVec = normalize(viewDir + normalize(uSunDir));
    float spec = pow(max(dot(n, halfVec), 0.0), 56.0);
    waterCol += uSunColor * smoothstep(0.35, 0.66, spec * (0.68 + causticNet * 0.7)) * 0.42;

    vec3 finalCol = mix(waterCol, uFoamColor, totalFoam * 0.94);
    float edgeAlpha = 1.0 - smoothstep(shoreR - 0.30, shoreR + 0.35, radial);
    float depthAlpha = mix(0.90, 0.76, shallowFactor * 0.65);
    float alpha = clamp(max(depthAlpha, totalFoam * 0.97), 0.0, 0.98) * edgeAlpha;

    gl_FragColor = vec4(finalCol, alpha);
    #include <colorspace_fragment>
  }
`;

/**
 * 创建风格化卡通水体 Mesh 与 Uniforms 句柄
 */
export function createStylizedWater({
  bayRadius = 20.0,
  segments = 112,
  waveScale = 0.165,
  foamStrength = 1.28,
  causticStrength = 0.44,
  wakeSystem,
  islands = [],
  renderOrder = 2,
} = {}) {
  const geoSize = (bayRadius + 4.4) * 2.2;
  const geo = new THREE.PlaneGeometry(geoSize, geoSize, segments, segments);
  geo.rotateX(-Math.PI / 2);

  const islandVecs = [];
  for (let i = 0; i < 6; i++) {
    const isl = islands[i];
    islandVecs.push(isl ? new THREE.Vector4(isl.x, isl.z, isl.r, 0) : new THREE.Vector4(0, 0, 0, 0));
  }

  const uniforms = {
    uTime: { value: 0 },
    uWaveScale: { value: waveScale },
    uGrow: { value: 0 },
    uFoamStrength: { value: foamStrength },
    uCausticStrength: { value: causticStrength },
    uBayRadius: { value: bayRadius },
    uWakeExtent: { value: wakeSystem ? wakeSystem.extent : (bayRadius + 3.2) * 2.1 },
    uDeepColor: { value: new THREE.Color('#1A6D8F') },
    uMidColor: { value: new THREE.Color('#2FA0B8') },
    uShallowColor: { value: new THREE.Color('#66D4CA') },
    uFoamColor: { value: new THREE.Color('#FFFDF6') },
    uSunDir: { value: new THREE.Vector3(-0.45, 0.78, 0.42) },
    uSunColor: { value: new THREE.Color('#FFF7D6') },
    uSkyColor: { value: new THREE.Color('#DDF6FA') },
    uWakeTex: { value: wakeSystem ? wakeSystem.texture : null },
    uIslands: { value: islandVecs },
  };

  const material = new THREE.ShaderMaterial({
    vertexShader: WATER_VERT,
    fragmentShader: WATER_FRAG,
    uniforms,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    side: THREE.DoubleSide,
    stencilWrite: true,
    stencilRef: 1,
    stencilFunc: THREE.NotEqualStencilFunc,
  });

  const mesh = new THREE.Mesh(geo, material);
  mesh.renderOrder = renderOrder;
  return { mesh, uniforms, material };
}
