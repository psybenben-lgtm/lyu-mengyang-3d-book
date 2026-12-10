// 同一张地面承载封面方格纸、漫游条纹草坪与东南军工海湾有机沙滩过渡，彻底消灭长方形硬底垫与闪模。
import * as THREE from 'three';

export function bayCoastSDF(wx, wz, cx = 45.2, cz = 35.8, bayRadius = 20.0) {
  const dx = wx - cx;
  const dz = wz - cz;
  const r = Math.hypot(dx, dz);
  const a = Math.atan2(dz, dx);
  const wob = Math.sin(a * 3.0 + 0.6) * 1.15 + Math.cos(a * 5.0 - 0.9) * 0.55 + Math.sin(a * 2.0 - 0.8) * 1.25;
  return r - (bayRadius + wob);
}

export function createPaperGround(
  size = 600,
  cell = 0.42,
  turfColor,
  { stripeColor = turfColor, stripeWidth = 2.7, discRadius = 46.0, seaBay = null } = {}
) {
  const geo = new THREE.PlaneGeometry(size, size, 1, 1);
  geo.rotateX(-Math.PI / 2);
  const bayCx = seaBay?.cx ?? 45.2;
  const bayCz = seaBay?.cz ?? 35.8;
  const bayR = seaBay?.bayRadius ?? 20.0;
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uCell: { value: cell },
      uPaper: { value: new THREE.Color('#FBFBF9') },
      uLine: { value: new THREE.Color('#E4E1DB') },
      uTurf: { value: new THREE.Color(turfColor) },
      uTurfStripe: { value: new THREE.Color(stripeColor) },
      uStripeWidth: { value: Math.max(stripeWidth, 0.1) },
      uDiscRadius: { value: discRadius },
      uTurfBlend: { value: 0 },
      uBayCenter: { value: new THREE.Vector2(bayCx, bayCz) },
      uBayRadius: { value: bayR },
      uBayEnabled: { value: seaBay ? 1.0 : 0.0 },
    },
    vertexShader: /* glsl */`
      varying vec3 vWorld;
      void main(){
        vec4 w = modelMatrix * vec4(position,1.0);
        vWorld = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */`
      uniform float uCell;
      uniform vec3 uPaper, uLine, uTurf, uTurfStripe;
      uniform float uTurfBlend, uStripeWidth, uDiscRadius;
      uniform vec2 uBayCenter;
      uniform float uBayRadius, uBayEnabled;
      varying vec3 vWorld;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
      float noise(vec2 p){
        vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y);
      }
      float gridLine(float coord, float width){
        float g = abs(fract(coord - 0.5) - 0.5);
        float w = fwidth(coord);
        return 1.0 - smoothstep(width*w, (width+1.0)*w, g);
      }
      float bayCoastDist(vec2 w){
        vec2 d = w - uBayCenter;
        float r = length(d);
        float a = atan(d.y, d.x);
        float wob = sin(a * 3.0 + 0.6) * 1.15 + cos(a * 5.0 - 0.9) * 0.55 + sin(a * 2.0 - 0.8) * 1.25;
        return r - (uBayRadius + wob);
      }
      vec3 paperColor(vec2 world){
        vec2 p = world / uCell;
        vec2 wob = vec2(noise(p*0.11+3.1), noise(p*0.13-7.7)) - 0.5;
        vec2 q = p + wob*0.06;
        float lx = gridLine(q.x, 0.55);
        float ly = gridLine(q.y, 0.55);
        float inkVar = 0.55 + 0.45*noise(p*1.7);
        float line = max(lx, ly) * inkVar;
        vec3 col = mix(uPaper, uLine, line*0.95);
        float grain = hash(floor(world*160.0)) - 0.5;
        float fiber = noise(world*vec2(3.0,26.0)) - 0.5;
        col += grain*0.012 + fiber*0.008;
        return col * (0.992 + 0.012*noise(world*0.05));
      }
      vec3 turfColor(vec2 world, float pixel){
        float period = 2.0 * uStripeWidth;
        float edgeDistance = (abs(fract(world.y / period + 0.5) - 0.5) - 0.25) * period;
        float edgeWidth = max(0.14, pixel * 0.8);
        float stripe = smoothstep(-edgeWidth, edgeWidth, edgeDistance);
        stripe = mix(stripe, 0.5, smoothstep(0.035, 0.115, pixel) * 0.67);
        vec3 grass = mix(uTurf, uTurfStripe, stripe);
        float clumps = (noise(world * 2.2) - 0.5) * 0.055;
        float blades = (noise(world * vec2(37.0, 15.0)) - 0.5) * 0.14;
        blades *= 1.0 - smoothstep(0.018, 0.085, pixel);
        vec3 col = grass * (1.0 + clumps + blades);

        float lw = max(0.16, pixel * 1.4);
        float centerLine = (1.0 - smoothstep(0.0, lw, abs(world.x))) * step(abs(world.y), 28.0);
        float centerRing = 1.0 - smoothstep(0.0, lw, abs(length(world) - 13.0));
        float chalkMask = clamp(max(centerLine * 0.55, centerRing * 0.85), 0.0, 1.0);
        vec3 chalkCol = vec3(0.965, 0.945, 0.875);
        col = mix(col, chalkCol, chalkMask * 0.26);

        // 东南军工外海自然有机沙滩岸线过渡（土地自然压住水面边缘，无硬底垫、无共面闪模）
        if (uBayEnabled > 0.5 && uTurfBlend > 0.01) {
          float dCoast = bayCoastDist(world);
          float sandJitter = (noise(world * 0.85) - 0.5) * 0.55;
          float dS = dCoast + sandJitter;
          vec3 drySand = vec3(0.937, 0.902, 0.824); // #EFE6D2
          vec3 wetSand = vec3(0.839, 0.745, 0.584); // #D6BE95
          float toSand = 1.0 - smoothstep(0.75, 2.75, dS);
          float toWet = 1.0 - smoothstep(-0.15, 0.85, dS);
          col = mix(col, drySand, toSand * 0.92);
          col = mix(col, wetSand, toWet * 0.85);
        }
        return col;
      }
      void main(){
        vec2 world = vWorld.xz;
        float blend = clamp(uTurfBlend, 0.0, 1.0);
        if (uBayEnabled > 0.5 && blend > 0.45) {
          float dCoast = bayCoastDist(world);
          if (dCoast <= -0.15) discard;
        }
        float pixel = max(fwidth(world.x), fwidth(world.y));
        vec3 col = blend < 1.0 ? paperColor(world) : turfColor(world, pixel);
        if (blend > 0.0 && blend < 1.0) {
          col = mix(col, turfColor(world, pixel), blend);
        }
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }`,
    toneMapped: false,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = -10;
  return mesh;
}

export function setGroundTurfBlend(mesh, blend) {
  mesh.material.uniforms.uTurfBlend.value = THREE.MathUtils.clamp(blend, 0, 1);
}

export function setGroundBayEnabled(mesh, enabled) {
  if (mesh?.material?.uniforms?.uBayEnabled) {
    mesh.material.uniforms.uBayEnabled.value = enabled ? 1.0 : 0.0;
  }
}

export function setGroundBayParams(mesh, { cx, cz, bayRadius } = {}) {
  const u = mesh?.material?.uniforms;
  if (!u) return;
  if (Number.isFinite(cx) && u.uBayCenter) u.uBayCenter.value.x = cx;
  if (Number.isFinite(cz) && u.uBayCenter) u.uBayCenter.value.y = cz;
  if (Number.isFinite(bayRadius) && u.uBayRadius) u.uBayRadius.value = bayRadius;
}
