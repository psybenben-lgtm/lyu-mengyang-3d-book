// 同一张地面承载封面方格纸与漫游草地，切换时保留世界坐标。
import * as THREE from 'three';

export function createPaperGround(size = 600, cell = 0.42, turfColor, { stripeColor = turfColor, stripeWidth = 2.7, discRadius = 48.0 } = {}) {
  const geo = new THREE.PlaneGeometry(size, size, 1, 1);
  geo.rotateX(-Math.PI / 2);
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
      vec3 paperColor(vec2 world){
        vec2 p = world / uCell;
        // 手绘感：线条位置做极轻微低频抖动
        vec2 wob = vec2(noise(p*0.11+3.1), noise(p*0.13-7.7)) - 0.5;
        vec2 q = p + wob*0.06;
        float lx = gridLine(q.x, 0.55);
        float ly = gridLine(q.y, 0.55);
        // 线条浓淡不均（彩铅线的断续感）
        float inkVar = 0.55 + 0.45*noise(p*1.7);
        float line = max(lx, ly) * inkVar;
        vec3 col = mix(uPaper, uLine, line*0.95);
        // 纸张纤维颗粒
        float grain = hash(floor(world*160.0)) - 0.5;
        float fiber = noise(world*vec2(3.0,26.0)) - 0.5;
        col += grain*0.012 + fiber*0.008;
        // 远处大尺度轻微纸色起伏
        return col * (0.992 + 0.012*noise(world*0.05));
      }
      vec3 turfColor(vec2 world, float pixel){
        // 草带沿世界 X 轴延伸，拍摄视角改变时仍贴在草地上。
        float period = 2.0 * uStripeWidth;
        float edgeDistance = (abs(fract(world.y / period + 0.5) - 0.5) - 0.25) * period;
        float edgeWidth = max(0.14, pixel * 0.8);
        float stripe = smoothstep(-edgeWidth, edgeWidth, edgeDistance);
        // 缩远时保留条纹形状，降低明暗反差以免压过展区。
        stripe = mix(stripe, 0.5, smoothstep(0.035, 0.115, pixel) * 0.67);
        vec3 grass = mix(uTurf, uTurfStripe, stripe);
        float clumps = (noise(world * 2.2) - 0.5) * 0.055;
        float blades = (noise(world * vec2(37.0, 15.0)) - 0.5) * 0.14;
        blades *= 1.0 - smoothstep(0.018, 0.085, pixel);
        vec3 col = grass * (1.0 + clumps + blades);

        // 居中仅保留柔和浅奶油中圈与中线，彻底移除最外围硬方框线
        float lw = max(0.16, pixel * 1.4);
        float centerLine = (1.0 - smoothstep(0.0, lw, abs(world.x))) * step(abs(world.y), 28.0);
        float centerRing = 1.0 - smoothstep(0.0, lw, abs(length(world) - 13.0));
        float chalkMask = clamp(max(centerLine * 0.55, centerRing * 0.85), 0.0, 1.0);
        vec3 chalkCol = vec3(0.965, 0.945, 0.875);
        return mix(col, chalkCol, chalkMask * 0.26);
      }
      void main(){
        vec2 world = vWorld.xz;
        float pixel = max(fwidth(world.x), fwidth(world.y));
        float blend = clamp(uTurfBlend, 0.0, 1.0);
        vec3 col = blend < 1.0 ? paperColor(world) : turfColor(world, pixel);
        if (blend > 0.0 && blend < 1.0) {
          col = mix(col, turfColor(world, pixel), blend);
        }
        gl_FragColor = vec4(col,1.0);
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
