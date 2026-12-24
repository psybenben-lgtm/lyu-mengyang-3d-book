// ============================================================================
// 统一黏土微缩画风后期管线（clayPostPass.js）
// 正式常驻版本（无试验切换面板），在 2034 杯、2018 星空杯、意大利夺冠、西班牙冲浪杯
// 近景聚焦时自动启用：
//   - HalfFloat16 离屏颜色缓冲 + DepthTexture（samples: 0，兼容 WebGL2 / 软件渲染）
//   - 深度校验保护掩膜（保护 toneMapped:false 文字/记分牌/照片/手账及地面 paper shader）
//   - 柔和暖调深度接触 AO（无黑边/脏灰/颗粒/暗角/边缘模糊）
//   - CreamMiniatureTM 奶油暖光映射（取代 ACES，避免双重映射，只做一次 sRGB 编码）
// ============================================================================
import * as THREE from 'three';

const UNIFIED_EXHIBITS = new Set(['cup2034', 'star_cup', 'italy_flip', 'surf_cup']);

export function createClayPostPass({ renderer, scene, stages = {}, keyLight = null }) {
  const dims = new THREE.Vector2(1, 1);
  const canHalfFloat = renderer.capabilities.isWebGL2 || renderer.extensions.has('OES_texture_half_float');
  const bufferType = canHalfFloat ? THREE.HalfFloatType : THREE.UnsignedByteType;
  const depth = new THREE.DepthTexture(1, 1, THREE.UnsignedInt248Type);
  depth.format = THREE.DepthStencilFormat;

  const sceneTarget = new THREE.WebGLRenderTarget(1, 1, {
    type: bufferType,
    format: THREE.RGBAFormat,
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    depthTexture: depth,
    depthBuffer: true,
    stencilBuffer: true,
    samples: 0,
  });

  const maskTarget = new THREE.WebGLRenderTarget(1, 1, {
    type: THREE.UnsignedByteType,
    format: THREE.RGBAFormat,
    minFilter: THREE.NearestFilter,
    magFilter: THREE.NearestFilter,
    depthBuffer: false,
    stencilBuffer: false,
    samples: 0,
  });

  const maskScene = new THREE.Scene();
  const maskMatCache = new Map();
  const dummyTex = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
  dummyTex.needsUpdate = true;

  function getMaskMaterial(maskVal, alphaSource, side) {
    const key = `${maskVal}|${alphaSource?.uuid || 'none'}|${side}`;
    if (maskMatCache.has(key)) return maskMatCache.get(key);
    const hasAlpha = Boolean(alphaSource && (alphaSource.map || alphaSource.alphaMap) && alphaSource.alphaTest > 0);
    const mat = new THREE.ShaderMaterial({
      uniforms: {
        zMap: { value: depth },
        size: { value: dims },
        lens: { value: new THREE.Vector4() },
        uMask: { value: maskVal },
        uUseMapAlpha: { value: hasAlpha && alphaSource?.map ? 1 : 0 },
        uUseAlphaMap: { value: hasAlpha && alphaSource?.alphaMap ? 1 : 0 },
        uMap: { value: alphaSource?.map || dummyTex },
        uAlphaMap: { value: alphaSource?.alphaMap || dummyTex },
        uAlphaTest: { value: hasAlpha ? alphaSource.alphaTest : 0 },
        uUvMat: { value: new THREE.Matrix3() },
      },
      side,
      depthTest: false,
      depthWrite: false,
      transparent: false,
      toneMapped: false,
      vertexShader: /* glsl */`
        uniform mat3 uUvMat;
        varying vec2 vUv;
        void main() {
          vUv = (uUvMat * vec3(uv, 1.0)).xy;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */`
        uniform sampler2D zMap, uMap, uAlphaMap;
        uniform vec2 size;
        uniform vec4 lens;
        uniform float uMask, uUseMapAlpha, uUseAlphaMap, uAlphaTest;
        varying vec2 vUv;
        float viewZFromRaw(float raw) {
          return lens.x / (lens.y - raw * lens.z);
        }
        void main() {
          if (uUseMapAlpha > 0.5 && texture2D(uMap, vUv).a < uAlphaTest) discard;
          if (uUseAlphaMap > 0.5 && texture2D(uAlphaMap, vUv).g < uAlphaTest) discard;
          vec2 suv = gl_FragCoord.xy / size;
          float sceneD = viewZFromRaw(texture2D(zMap, suv).x);
          float myD = viewZFromRaw(gl_FragCoord.z);
          if (abs(myD - sceneD) > max(0.018, sceneD * 0.0028)) discard;
          gl_FragColor = vec4(uMask, 0.0, 0.0, 1.0);
        }
      `,
    });
    maskMatCache.set(key, mat);
    return mat;
  }

  const uniforms = {
    ink: { value: sceneTarget.texture },
    zMap: { value: depth },
    maskMap: { value: maskTarget.texture },
    size: { value: dims },
    lens: { value: new THREE.Vector4() },
    toneMappingExposure: { value: 1.14 },
    uAOStrength: { value: 0.125 },
    uAORadius: { value: 0.56 },
    uAOColor: { value: new THREE.Vector3(0.76, 0.71, 0.67) },
    uOutputSRGB: { value: 1 },
  };

  const compositeMat = new THREE.ShaderMaterial({
    uniforms,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
    vertexShader: /* glsl */`
      varying vec2 v;
      void main() { v = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
    `,
    fragmentShader: /* glsl */`
      uniform sampler2D ink, zMap, maskMap;
      uniform vec2 size;
      uniform vec4 lens;
      uniform float toneMappingExposure;
      uniform float uAOStrength, uAORadius, uOutputSRGB;
      uniform vec3 uAOColor;
      varying vec2 v;

      float viewZ(vec2 p) {
        return lens.x / (lens.y - texture2D(zMap, p).x * lens.z);
      }
      float hash(vec2 p) {
        return fract(52.982 * fract(dot(p, vec2(0.06711056, 0.00583715))));
      }

      // 参考图奶油暖光定制曲线（替代 ACES，避免双重映射；无颗粒/暗角/模糊）
      vec3 CreamMiniatureTM(vec3 color) {
        vec3 c = max(color, vec3(0.0)) * (toneMappingExposure * 0.98);
        c *= vec3(1.028, 1.008, 0.962);
        float x = min(c.r, min(c.g, c.b));
        float offset = x < 0.08 ? x - 6.25 * x * x : 0.04;
        c = max(c - offset, vec3(0.0));
        float startC = 0.72;
        float peak = max(c.r, max(c.g, c.b));
        if (peak >= startC) {
          float d = 1.0 - startC;
          float newPeak = 1.0 - (d * d) / (peak + d - startC);
          c *= newPeak / peak;
          float g = 1.0 - 1.0 / (0.14 * (peak - newPeak) + 1.0);
          c = mix(c, vec3(newPeak), g);
        }
        c = mix(c, pow(clamp(c, 0.0, 1.0), vec3(0.955)), 0.72);
        c = c * 0.945 + vec3(0.019, 0.017, 0.014);
        float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
        c = mix(vec3(lum), c, 0.935);
        return clamp(c, 0.0, 1.0);
      }

      vec3 linearToSRGBExact(vec3 lin) {
        vec3 lo = lin * 12.92;
        vec3 hi = 1.055 * pow(max(lin, vec3(0.0)), vec3(1.0 / 2.4)) - 0.055;
        return mix(lo, hi, step(vec3(0.0031308), lin));
      }

      void main() {
        vec2 px = 1.0 / size;
        float mask = texture2D(maskMap, v).r; // 0=受光3D, ~0.5=paper地面(保留轻AO), ~1.0=文字/照片/手账(全保护)
        vec3 c = texture2D(ink, v).rgb;

        float shade = 0.0;
        if (mask < 0.75) {
          float d = viewZ(v);
          float unit = d * lens.w;
          if (d < 88.0 && unit > 0.0) {
            vec2 east = vec2(px.x, 0.0);
            vec2 north = vec2(0.0, px.y);
            vec2 f = vec2(viewZ(v + east), viewZ(v + north)) - d;
            vec2 b = d - vec2(viewZ(v - east), viewZ(v - north));
            vec2 slope = mix(b, f, step(abs(f), abs(b)));
            float radius = uAORadius;
            float spread = clamp(radius / unit, 4.0, 30.0);
            float angle = hash(gl_FragCoord.xy) * 6.283185;
            vec2 dir = vec2(cos(angle), sin(angle));
            for (int i = 0; i < 14; i++) {
              float t = (float(i) + 0.5) / 14.0;
              vec2 off = dir * (1.0 + spread * t * t);
              float delta = d - viewZ(v + off * px);
              float h = delta + dot(slope, off);
              if (length(slope) > unit * 4.0) h = 0.0;
              float dist = length(vec3(off * unit, delta));
              float occ = clamp((h - 0.036 * dist - unit * 0.45) / max(dist, 0.0001), 0.0, 1.0);
              shade += occ * (1.0 - smoothstep(radius * 0.22, radius * 1.75, dist));
              dir = mat2(-0.73737, 0.67549, -0.67549, -0.73737) * dir;
            }
            float aoAmt = min(0.34, shade * uAOStrength) * (mask > 0.25 ? 0.80 : 1.0);
            c *= mix(vec3(1.0), uAOColor, aoAmt);
          }
        }

        if (mask < 0.25) {
          c = CreamMiniatureTM(c);
        } else {
          c = clamp(c, 0.0, 1.0);
        }

        if (uOutputSRGB > 0.5) {
          c = linearToSRGBExact(c);
        }
        gl_FragColor = vec4(c, 1.0);
      }
    `,
  });

  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), compositeMat);
  quad.frustumCulled = false;
  const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  const maskProxies = [];
  const entries = [];
  const prevShadow = keyLight
    ? { bias: keyLight.shadow.bias, normalBias: keyLight.shadow.normalBias, radius: keyLight.shadow.radius }
    : null;
  let shadowTuned = false;

  // 收集当前可见的 paper 地面（maskVal=0.5）与目标展区内的文字/照片/手账（maskVal=1.0）
  let cachedPaper = null;
  function findPaperMesh() {
    if (cachedPaper && cachedPaper.parent) return cachedPaper;
    cachedPaper = null;
    for (const child of scene.children) {
      if (child.isMesh && child.material?.isShaderMaterial && child.material.toneMapped === false && child.geometry?.parameters?.width >= 200) {
        cachedPaper = child;
        break;
      }
    }
    return cachedPaper;
  }

  function isEffectivelyVisible(obj) {
    let cur = obj;
    while (cur) {
      if (!cur.visible) return false;
      cur = cur.parent;
    }
    return true;
  }

  function collectMaskEntries(focusedId) {
    entries.length = 0;
    const paper = findPaperMesh();
    if (paper && isEffectivelyVisible(paper)) {
      entries.push({ mesh: paper, maskVal: 0.5 });
    }
    const inst = stages[focusedId];
    const root = inst?.root;
    if (!root) return entries;
    root.traverse((obj) => {
      if (!obj.isMesh || obj.isInstancedMesh || !obj.visible) return;
      const mat = obj.material;
      if (!mat || Array.isArray(mat)) return;
      if ((mat.isMeshBasicMaterial || mat.isShaderMaterial) && mat.toneMapped === false && !mat.transparent) {
        if (isEffectivelyVisible(obj)) {
          entries.push({ mesh: obj, maskVal: 1.0 });
        }
      }
    });
    return entries;
  }

  function syncMaskMeshes(list) {
    while (maskProxies.length) {
      maskScene.remove(maskProxies.pop());
    }
    for (const { mesh, maskVal } of list) {
      const srcMat = mesh.material;
      const mat = getMaskMaterial(maskVal, srcMat, srcMat.side ?? THREE.FrontSide);
      if (srcMat.map) {
        srcMat.map.updateMatrix?.();
        mat.uniforms.uUvMat.value.copy(srcMat.map.matrix);
        mat.uniforms.uMap.value = srcMat.map;
      } else if (srcMat.alphaMap) {
        srcMat.alphaMap.updateMatrix?.();
        mat.uniforms.uUvMat.value.copy(srcMat.alphaMap.matrix);
        mat.uniforms.uAlphaMap.value = srcMat.alphaMap;
      } else {
        mat.uniforms.uUvMat.value.identity();
      }
      const proxy = new THREE.Mesh(mesh.geometry, mat);
      proxy.matrixAutoUpdate = false;
      mesh.updateWorldMatrix(true, false);
      proxy.matrix.copy(mesh.matrixWorld);
      proxy.matrixWorld.copy(mesh.matrixWorld);
      proxy.frustumCulled = false;
      maskScene.add(proxy);
      maskProxies.push(proxy);
    }
  }

  function setSoftShadows(on) {
    if (!keyLight || !prevShadow || shadowTuned === on) return;
    shadowTuned = on;
    if (on) {
      keyLight.shadow.bias = -0.00045;
      keyLight.shadow.normalBias = 0.024;
      keyLight.shadow.radius = 2.8;
    } else {
      keyLight.shadow.bias = prevShadow.bias;
      keyLight.shadow.normalBias = prevShadow.normalBias;
      keyLight.shadow.radius = prevShadow.radius;
    }
  }

  function render(camera, { focusedId = null, enabled = true } = {}) {
    const usePost = Boolean(enabled && focusedId && UNIFIED_EXHIBITS.has(focusedId) && camera?.isPerspectiveCamera);
    setSoftShadows(usePost);
    if (!usePost) {
      renderer.render(scene, camera);
      return;
    }

    renderer.getDrawingBufferSize(dims);
    if (sceneTarget.width !== dims.x || sceneTarget.height !== dims.y) {
      sceneTarget.setSize(dims.x, dims.y);
      maskTarget.setSize(dims.x, dims.y);
    }
    const { near, far, fov } = camera;
    const lensVec = uniforms.lens.value;
    lensVec.set(near * far, far, far - near, (2 * Math.tan((fov * Math.PI) / 360)) / Math.max(1, dims.y));
    uniforms.toneMappingExposure.value = renderer.toneMappingExposure;

    // 1. 离屏 HDR 主渲染
    renderer.setRenderTarget(sceneTarget);
    renderer.render(scene, camera);

    // 2. 深度校验保护掩膜
    collectMaskEntries(focusedId);
    syncMaskMeshes(entries);
    for (const proxy of maskProxies) {
      proxy.material.uniforms.lens.value.copy(lensVec);
      proxy.material.uniforms.size.value.copy(dims);
    }
    const prevAutoClear = renderer.autoClear;
    const prevClearColor = renderer.getClearColor(new THREE.Color());
    const prevClearAlpha = renderer.getClearAlpha();
    renderer.setRenderTarget(maskTarget);
    renderer.setClearColor(0x000000, 1);
    renderer.clear(true, false, false);
    renderer.autoClear = false;
    renderer.render(maskScene, camera);
    renderer.setClearColor(prevClearColor, prevClearAlpha);
    renderer.autoClear = prevAutoClear;

    // 3. 合成输出到屏幕（仅执行一次奶油暖光映射 + sRGB 编码）
    renderer.setRenderTarget(null);
    renderer.render(quad, quadCam);
  }

  function dispose() {
    setSoftShadows(false);
    sceneTarget.dispose();
    maskTarget.dispose();
    depth.dispose();
    compositeMat.dispose();
    quad.geometry.dispose();
    dummyTex.dispose();
    for (const m of maskMatCache.values()) m.dispose();
    maskMatCache.clear();
  }

  return { render, dispose, isUnifiedExhibit: (id) => UNIFIED_EXHIBITS.has(id) };
}
