import * as THREE from 'three';

export const OUTFITS = {
  damm: { pattern: 1, title: '达姆 U14', player: '邝兆镭', primary: '#CF3A40', secondary: '#A52843', trim: '#EFDBB2', shorts: '#B82D3F' },
  villarreal: { pattern: 2, title: '比利亚雷亚尔', player: '刘凯源', primary: '#FAD542', secondary: '#2A5290', trim: '#263A65', shorts: '#F4CB39' },
  espanyol: { pattern: 3, title: '西班牙人青年 B 队', player: '吕孟洋', primary: '#F3F2E9', secondary: '#306BBC', trim: '#1D304B', shorts: '#282F42' },
  lamasia: { pattern: 4, title: '拉玛西亚青训', player: '李昊炎', primary: '#A73B55', secondary: '#294786', trim: '#EFBE6B', shorts: '#26366C' },
};

const kitColors = key => Object.values(OUTFITS).map(kit => new THREE.Color(kit[key]));
const palettes = {
  uKitPrimary: { value: kitColors('primary') },
  uKitSecondary: { value: kitColors('secondary') },
  uKitTrim: { value: kitColors('trim') },
  uKitShorts: { value: kitColors('shorts') },
};

const kitShader = /* glsl */ `
varying vec3 vKitRest;
varying vec3 vKitRestNormal;
#ifdef USE_KIT_SKIN_MASK
varying vec4 vKitZone;
varying vec3 vKitUV;
#endif
uniform int uKitFrom, uKitTo;
uniform float uKitReveal, uKitAvatar;
uniform vec3 uKitPrimary[4], uKitSecondary[4], uKitTrim[4], uKitShorts[4];

float kitStripe(float position, float width) {
  return 1.0 - smoothstep(width, width + .024, abs(position));
}

vec3 kitPaint(vec3 original, int outfit, float garment, float shirtWeight, float x, float y) {
  if (outfit == 0) return original;
  int i = outfit - 1;
  vec3 mainColor = uKitPrimary[i];
  vec3 secondary = uKitSecondary[i];
  vec3 trim = uKitTrim[i];
  float split = 0.0;
  float seam = 0.0;
  if (outfit == 1) {
    float broken = sin(x * 11.1 + y * 14.1) + .36 * sin(y * 19.0 - x * 9.0);
    split = .80 * smoothstep(-.10, .79, broken) * (1.0 - smoothstep(.71, .98, y));
  } else if (outfit == 2) {
    float bar = x + .39 - .045 * y;
    split = kitStripe(bar, .132) * (1.0 - smoothstep(.86, .88, y));
    seam = .55 * kitStripe(abs(bar) - .17, .015) * (1.0 - smoothstep(.83, .89, y));
  } else if (outfit == 3) {
    float band = abs(fract((x + .20) * 1.56) - .5);
    split = 1.0 - smoothstep(.23, .258, band);
    seam = .76 * kitStripe(band - .279, .012);
  } else {
    float rising = fract((x + .037 * sin(y * 3.0)) * 1.52);
    split = smoothstep(.29, .53, rising) * (1.0 - smoothstep(.84, .99, rising));
    split = mix(split, .91, smoothstep(.69, 1.03, abs(x)));
  }
  float collar = .85 * kitStripe(y - 1.02 + .14 * abs(x), .040) * (1.0 - smoothstep(.43, .67, abs(x)));
  float cuff = .62 * kitStripe(abs(x) - 1.22, .041) * smoothstep(.55, .72, y);
  float edge = .50 * kitStripe(y - .11, .033);
  vec3 top = mix(mix(mainColor, secondary, split), trim, max(max(seam, cuff), max(collar, edge)));
  vec3 shorts = mix(uKitShorts[i], trim, .80 * kitStripe(abs(x) - .69, .04));
  float fabric = .83 + .28 * sqrt(dot(original, vec3(.299, .587, .114)));
  return mix(original, mix(shorts, top, shirtWeight) * fabric, garment);
}

vec3 outfitShade(vec3 color, out float coverage, out float glint) {
  coverage = 0.0;
  glint = 0.0;
  if (uKitFrom == 0 && uKitTo == 0) return color;
  vec3 p = vKitRest;
  float garment, shirtWeight, x, y, front;
  if (uKitAvatar < .5) {
    // The cat's kit and fur share a baked texture. Follow the blue cloth up
    // to the collar and down to the cuffs, and cover the pale stripes on the torso.
    float blueCloth = smoothstep(.034, .081, color.g - color.r)
      * smoothstep(.068, .116, color.b - color.r)
      * smoothstep(.016, .035, color.b - color.g);
    float clothHeight = smoothstep(.086, .100, p.y) * (1.0 - smoothstep(.468, .480, p.y));
    float awayFromTail = smoothstep(-.092, -.067, p.x);
    float shoulder = mix(.162, .215, smoothstep(.304, .424, p.y));
    float belowCollar = 1.0 - smoothstep(.456, .475, p.y);
    float awayFromJaw = mix(1.0, smoothstep(-.56, -.20, normalize(vKitRestNormal).y), smoothstep(.408, .443, p.y));
    float torso = (1.0 - smoothstep(shoulder, shoulder + .015, abs(p.z)))
      * smoothstep(.182, .208, p.y) * belowCollar * awayFromJaw;
    garment = max(blueCloth * clothHeight, torso) * awayFromTail;
    shirtWeight = smoothstep(.191, .221, p.y);
    x = p.z / .194;
    y = clamp((p.y - .19) / .273, 0.0, 1.10);
    front = mix(-.065, .603, uKitReveal) - p.y;
  } else if (uKitAvatar < 1.5) {
    float red = smoothstep(.11, .25, color.r - color.g) * smoothstep(.081, .17, color.r - color.b) * (1.0 - smoothstep(.32, .49, color.g));
    float jerseyHeight = smoothstep(.163, .213, p.y);
    garment = red * (1.0 - smoothstep(.469, .499, p.y));
    shirtWeight = jerseyHeight;
    x = p.x / .219;
    y = clamp((p.y - .19) / .273, 0.0, 1.10);
    front = mix(-.065, .603, uKitReveal) - p.y;
  } else {
    #ifdef USE_KIT_SKIN_MASK
    // 基于骨骼权重与归一化绑定空间的通用蒙版：避免不同动物身高/头身比差异及模型压缩量化导致穿模。
    vec3 sc = pow(max(color, 0.0), vec3(0.4545));
    float luma = dot(sc, vec3(.299, .587, .114));
    float notInk = smoothstep(.08, .20, luma);
    float isRedCloth = smoothstep(.09, .19, sc.r - sc.g) * (1.0 - smoothstep(.33, .47, sc.g));
    float isBlueCloth = max(
      smoothstep(.02, .08, sc.b - sc.g),
      smoothstep(.04, .11, sc.b - sc.r)
    );
    float isNeutralCloth = (1.0 - smoothstep(.08, .15, abs(sc.r - sc.b))) * smoothstep(.38, .58, luma);
    float notWarmFur = 1.0 - smoothstep(.38, .50, sc.g)
      * smoothstep(.09, .21, sc.r - sc.b)
      * (1.0 - smoothstep(.29, .39, sc.r - sc.g));
    float cloth = max(max(isRedCloth, isBlueCloth), isNeutralCloth) * notWarmFur;
    float boneMask = clamp(vKitZone.x + vKitZone.y, 0.0, 1.0);
    float notExcluded = 1.0 - smoothstep(.07, .24, vKitZone.z);
    float coreTorsoFill = smoothstep(.65, .90, vKitZone.x)
      * (1.0 - smoothstep(.85, 1.02, abs(vKitUV.x)))
      * smoothstep(.03, .11, vKitUV.y)
      * (1.0 - smoothstep(.90, .98, vKitUV.y))
      * notWarmFur;
    garment = notInk * notExcluded * max(boneMask * cloth, coreTorsoFill);
    shirtWeight = smoothstep(.30, .70, vKitZone.w);
    x = vKitUV.x;
    y = clamp(vKitUV.y, 0.0, 1.10);
    front = mix(-.15, 1.18, uKitReveal) - vKitUV.z;
    #else
    garment = 0.0;
    shirtWeight = 0.0;
    x = 0.0;
    y = 0.0;
    front = -1.0;
    #endif
  }
  float pass = smoothstep(-.035, .028, front);
  vec3 from = kitPaint(color, uKitFrom, garment, shirtWeight, x, y);
  vec3 to = kitPaint(color, uKitTo, garment, shirtWeight, x, y);
  coverage = garment * mix(float(uKitFrom != 0), float(uKitTo != 0), pass);
  glint = garment * (1.0 - smoothstep(.009, .046, abs(front)));
  return mix(from, to, pass);
}
`;

function percentile(arr, p) {
  if (!arr.length) return 0;
  const s = arr.slice().sort((a, b) => a - b);
  const idx = Math.min(s.length - 1, Math.max(0, Math.floor((s.length - 1) * p)));
  return s[idx];
}

// 在解码后的 SkinnedMesh 上基于骨骼权重与 bindMatrix 实时构建归一化球衣属性，
// 零额外贴图/模型体积，且对后续 Draco/Meshopt 压缩与坐标量化天然免疫。
function buildSkinnedKitAttributes(mesh) {
  const geom = mesh?.geometry;
  const bones = mesh?.skeleton?.bones;
  const pos = geom?.attributes?.position;
  const si = geom?.attributes?.skinIndex;
  const sw = geom?.attributes?.skinWeight;
  if (!geom || !bones?.length || !pos || !si || !sw) return false;
  if (geom.attributes.aKitZone && geom.attributes.aKitUV) return true;

  const role = bones.map((b) => {
    const n = (b?.name || '').toLowerCase();
    if (/head|neck|ear|jaw|mane|face/.test(n)) return 'exclude';
    if (/tail/.test(n)) return 'exclude';
    if (/hand|paw|wrist|finger/.test(n)) return 'exclude';
    if (/foot|toe|shoe|boot|ankle/.test(n)) return 'exclude';
    if (/forearm|elbow/.test(n)) return 'exclude';
    if (/shin|calf|knee/.test(n)) return 'exclude';
    if (/torso|chest|spine|upperbody/.test(n)) return 'torso';
    if (/hips|pelvis|waist/.test(n)) return 'hips';
    if (/arm|shoulder/.test(n)) return 'arm';
    if (/leg|thigh/.test(n)) return 'leg';
    return 'exclude';
  });

  const bind = mesh.bindMatrix || new THREE.Matrix4();
  const count = pos.count;
  const worldPos = new Float32Array(count * 3);
  const zoneArr = new Float32Array(count * 4);
  const tmp = new THREE.Vector3();

  const torsoXs = [];
  const torsoYs = [];
  const torsoZs = [];
  const torsoRaw = [];
  const hipsYs = [];
  let minGarmentY = Infinity;
  let maxGarmentY = -Infinity;

  for (let i = 0; i < count; i++) {
    tmp.set(pos.getX(i), pos.getY(i), pos.getZ(i)).applyMatrix4(bind);
    worldPos[i * 3] = tmp.x;
    worldPos[i * 3 + 1] = tmp.y;
    worldPos[i * 3 + 2] = tmp.z;

    const j0 = si.getX(i), j1 = si.getY(i), j2 = si.getZ(i), j3 = si.getW(i);
    const w0 = sw.getX(i), w1 = sw.getY(i), w2 = sw.getZ(i), w3 = sw.getW(i);
    const wSum = w0 + w1 + w2 + w3;
    const inv = wSum > 1e-5 ? 1 / wSum : 1;

    let torsoW = 0, hipsW = 0, armW = 0, legW = 0, exW = 0;
    const add = (ji, w) => {
      const ww = w * inv;
      const r = role[ji];
      if (r === 'torso') torsoW += ww;
      else if (r === 'hips') hipsW += ww;
      else if (r === 'arm') armW += ww;
      else if (r === 'leg') legW += ww;
      else exW += ww;
    };
    add(j0, w0); add(j1, w1); add(j2, w2); add(j3, w3);

    const upperW = torsoW + armW;
    const lowerW = hipsW + legW;
    const gSum = upperW + lowerW;
    zoneArr[i * 4] = upperW;
    zoneArr[i * 4 + 1] = lowerW;
    zoneArr[i * 4 + 2] = exW;
    zoneArr[i * 4 + 3] = gSum > 1e-4 ? upperW / gSum : 0;

    if (torsoW >= 0.50) {
      torsoXs.push(tmp.x);
      torsoYs.push(tmp.y);
      torsoZs.push(tmp.z);
      torsoRaw.push([tmp.x, tmp.y, tmp.z]);
    }
    if (hipsW >= 0.50) hipsYs.push(tmp.y);
    if (torsoW + hipsW >= 0.50) {
      if (tmp.y < minGarmentY) minGarmentY = tmp.y;
      if (tmp.y > maxGarmentY) maxGarmentY = tmp.y;
    }
  }

  if (!torsoRaw.length) return false;
  const medZ = percentile(torsoZs, 0.5);
  const torsoMinY = Math.min(...torsoYs);
  const torsoMaxY = Math.max(...torsoYs);
  const hipsMaxY = hipsYs.length ? Math.max(...hipsYs) : torsoMinY;
  const hipsMinY = hipsYs.length ? Math.min(...hipsYs) : minGarmentY;
  const torsoH = Math.max(torsoMaxY - hipsMaxY, torsoMaxY - torsoMinY, 0.05);

  // 过滤明显突出于躯干后方的尾巴顶点（如狮子尾巴被绑定在 Torso 骨骼）
  const coreXs = [];
  const coreZs = [];
  for (let i = 0; i < torsoRaw.length; i++) {
    const [tx, , tz] = torsoRaw[i];
    if (tz > medZ - torsoH * 0.85) {
      coreXs.push(tx);
      coreZs.push(tz);
    }
  }
  const useXs = coreXs.length > 16 ? coreXs : torsoXs;
  const useZs = coreZs.length > 16 ? coreZs : torsoZs;
  const xLo = percentile(useXs, 0.06);
  const xHi = percentile(useXs, 0.94);
  const coreCenterX = 0.5 * (xLo + xHi);
  const coreHalfW = Math.max(0.5 * (xHi - xLo), torsoH * 0.72, 0.08);
  const coreCenterZ = percentile(useZs, 0.5);
  const coreHalfD = Math.max(0.5 * (percentile(useZs, 0.94) - percentile(useZs, 0.06)), 0.05);
  const sweepSpan = Math.max(torsoMaxY - hipsMinY, 0.08);

  const uvArr = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const px = worldPos[i * 3];
    const py = worldPos[i * 3 + 1];
    const pz = worldPos[i * 3 + 2];
    const dx = Math.abs(px - coreCenterX);
    if (pz < coreCenterZ - coreHalfD * 0.82 && dx > coreHalfW * 1.12) {
      zoneArr[i * 4 + 2] = 1.0;
    }
    uvArr[i * 3] = (px - coreCenterX) / coreHalfW;
    uvArr[i * 3 + 1] = Math.min(1.12, Math.max(0.0, (py - hipsMaxY) / torsoH));
    uvArr[i * 3 + 2] = Math.min(1.0, Math.max(0.0, (py - hipsMinY) / sweepSpan));
  }

  geom.setAttribute('aKitZone', new THREE.BufferAttribute(zoneArr, 4));
  geom.setAttribute('aKitUV', new THREE.BufferAttribute(uvArr, 3));
  return true;
}

export function attachOutfits(actor) {
  if (!actor) return null;
  if (actor.__attachedOutfits) return actor.__attachedOutfits;
  const from = { value: 0 };
  const to = { value: 0 };
  const reveal = { value: 0 };
  const patchedMats = new Set();
  const install = (mesh, avatar, offset, hasSkinMask = false) => {
    if (!mesh?.material) return;
    if (mesh.material.userData?.__kitInstalled && !patchedMats.has(mesh.material)) {
      mesh.material = mesh.material.clone();
    }
    const material = mesh.material;
    if (patchedMats.has(material)) return;
    patchedMats.add(material);
    material.userData = material.userData || {};
    material.userData.__kitInstalled = true;
    const originalCompile = material.onBeforeCompile;
    const cacheKey = material.customProgramCacheKey?.() || '';
    material.onBeforeCompile = function (shader, renderer) {
      originalCompile?.call(this, shader, renderer);
      Object.assign(shader.uniforms, palettes, {
        uKitFrom: from, uKitTo: to, uKitReveal: reveal,
        uKitAvatar: { value: avatar }, uKitOffset: { value: offset },
      });
      if (!shader.vertexShader.includes('vKitRest')) {
        const skinDecl = hasSkinMask
          ? '#define USE_KIT_SKIN_MASK\nattribute vec4 aKitZone;\nattribute vec3 aKitUV;\nvarying vec4 vKitZone;\nvarying vec3 vKitUV;\n'
          : '';
        const skinAssign = hasSkinMask
          ? 'vKitZone = aKitZone;\nvKitUV = aKitUV;\n'
          : '';
        shader.vertexShader = shader.vertexShader
          .replace('#include <common>', `#include <common>\n${skinDecl}varying vec3 vKitRest, vKitRestNormal;\nuniform vec3 uKitOffset;`)
          .replace('#include <project_vertex>', `${skinAssign}vKitRest = position + uKitOffset;\nvKitRestNormal = normal;\n#include <project_vertex>`);
      }
      if (!shader.fragmentShader.includes('outfitShade')) {
        const fragDefine = hasSkinMask ? '#define USE_KIT_SKIN_MASK\n' : '';
        shader.fragmentShader = shader.fragmentShader
          .replace('#include <common>', `#include <common>\n${fragDefine}` + kitShader)
          .replace('#include <map_fragment>', '#include <map_fragment>\nfloat kitCoverage, kitGlint;\ndiffuseColor.rgb = outfitShade(diffuseColor.rgb, kitCoverage, kitGlint);')
          .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance = mix(totalEmissiveRadiance, emissive * diffuseColor.rgb, kitCoverage);\ntotalEmissiveRadiance += kitGlint * vec3(.55, .39, .17);');
      }
    };
    material.customProgramCacheKey = () => cacheKey + (hasSkinMask ? ':player-outfits-skin' : ':player-outfits');
    material.needsUpdate = true;
  };

  if (actor.mesh) {
    install(actor.mesh, 0, new THREE.Vector3(), false);
  } else if (actor.parts && Object.keys(actor.parts).length) {
    for (const [name, part] of Object.entries(actor.parts)) {
      if (name !== 'Head' && part.isMesh) install(part, 1, part.position.clone(), false);
    }
  } else if (actor.model) {
    actor.model.traverse((obj) => {
      if (obj.isMesh && obj.material) {
        const hasSkinMask = Boolean(obj.isSkinnedMesh && buildSkinnedKitAttributes(obj));
        install(obj, 2, new THREE.Vector3(), hasSkinMask);
      }
    });
  } else {
    const noop = {
      get selected() { return 0; },
      reveal() {},
      finish() {},
    };
    actor.__attachedOutfits = noop;
    return noop;
  }
  const ctrl = {
    get selected() { return from.value; },
    reveal(pattern, progress) { to.value = pattern; reveal.value = progress; },
    finish() { from.value = to.value; reveal.value = 0; },
  };
  actor.__attachedOutfits = ctrl;
  return ctrl;
}