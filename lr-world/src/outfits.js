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
  float garment, shirtWeight, x;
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
  } else if (uKitAvatar < 1.5) {
    float red = smoothstep(.11, .25, color.r - color.g) * smoothstep(.081, .17, color.r - color.b) * (1.0 - smoothstep(.32, .49, color.g));
    float jerseyHeight = smoothstep(.163, .213, p.y);
    garment = red * (1.0 - smoothstep(.469, .499, p.y));
    shirtWeight = jerseyHeight;
    x = p.x / .219;
  } else {
    // 通用全角色躯干球衣蒙版（适配狮子/兔子/苗苗鼠/红衣小将全部骨骼角色）
    float luma = dot(color, vec3(.299, .587, .114));
    float notInk = smoothstep(.10, .24, luma);
    float torsoBand = smoothstep(.13, .17, p.y) * (1.0 - smoothstep(.46, .51, p.y));
    float inBody = (1.0 - smoothstep(.23, .30, abs(p.x))) * smoothstep(-.16, -.10, p.z);
    float isKitHue = max(
      smoothstep(.05, .15, max(color.r, color.b) - min(color.r, min(color.g, color.b))),
      smoothstep(.16, .21, p.y) * (1.0 - smoothstep(.42, .46, p.y))
    );
    garment = notInk * torsoBand * inBody * clamp(isKitHue + 0.35, 0.0, 1.0);
    shirtWeight = smoothstep(.23, .27, p.y);
    x = p.x / .21;
  }
  float y = clamp((p.y - .19) / .273, 0.0, 1.10);
  float front = mix(-.065, .603, uKitReveal) - p.y;
  float pass = smoothstep(-.035, .028, front);
  vec3 from = kitPaint(color, uKitFrom, garment, shirtWeight, x, y);
  vec3 to = kitPaint(color, uKitTo, garment, shirtWeight, x, y);
  coverage = garment * mix(float(uKitFrom != 0), float(uKitTo != 0), pass);
  glint = garment * (1.0 - smoothstep(.009, .046, abs(front)));
  return mix(from, to, pass);
}
`;

export function attachOutfits(actor) {
  if (!actor) return null;
  if (actor.__attachedOutfits) return actor.__attachedOutfits;
  const from = { value: 0 };
  const to = { value: 0 };
  const reveal = { value: 0 };
  const patchedMats = new Set();
  const install = (mesh, avatar, offset) => {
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
        shader.vertexShader = shader.vertexShader
          .replace('#include <common>', '#include <common>\nvarying vec3 vKitRest, vKitRestNormal;\nuniform vec3 uKitOffset;')
          .replace('#include <project_vertex>', 'vKitRest = position + uKitOffset;\nvKitRestNormal = normal;\n#include <project_vertex>');
      }
      if (!shader.fragmentShader.includes('outfitShade')) {
        shader.fragmentShader = shader.fragmentShader
          .replace('#include <common>', '#include <common>\n' + kitShader)
          .replace('#include <map_fragment>', '#include <map_fragment>\nfloat kitCoverage, kitGlint;\ndiffuseColor.rgb = outfitShade(diffuseColor.rgb, kitCoverage, kitGlint);')
          .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance = mix(totalEmissiveRadiance, emissive * diffuseColor.rgb, kitCoverage);\ntotalEmissiveRadiance += kitGlint * vec3(.55, .39, .17);');
      }
    };
    material.customProgramCacheKey = () => cacheKey + ':player-outfits';
    material.needsUpdate = true;
  };

  if (actor.mesh) {
    install(actor.mesh, 0, new THREE.Vector3());
  } else if (actor.parts && Object.keys(actor.parts).length) {
    for (const [name, part] of Object.entries(actor.parts)) {
      if (name !== 'Head' && part.isMesh) install(part, 1, part.position.clone());
    }
  } else if (actor.model) {
    actor.model.traverse((obj) => {
      if (obj.isMesh && obj.material) install(obj, 2, new THREE.Vector3());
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