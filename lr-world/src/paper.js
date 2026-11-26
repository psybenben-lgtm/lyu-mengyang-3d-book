// 无限方格手账纸地面：程序化着色器（抗锯齿细线 + 轻微手绘抖动 + 纸张颗粒）
import * as THREE from 'three';

export function createPaperGround(size = 600, cell = 0.42) {
  const geo = new THREE.PlaneGeometry(size, size, 1, 1);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uCell: { value: cell },
      uPaper: { value: new THREE.Color('#FBFBF9') },
      uLine: { value: new THREE.Color('#E4E1DB') },
      uLine2: { value: new THREE.Color('#D9D5CE') },
    },
    vertexShader: /* glsl */`
      varying vec3 vWorld;
      void main(){
        vec4 w = modelMatrix * vec4(position,1.0);
        vWorld = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */`
      uniform float uCell; uniform vec3 uPaper; uniform vec3 uLine; uniform vec3 uLine2;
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
      void main(){
        vec2 p = vWorld.xz / uCell;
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
        float grain = hash(floor(vWorld.xz*160.0)) - 0.5;
        float fiber = noise(vWorld.xz*vec2(3.0,26.0)) - 0.5;
        col += grain*0.012 + fiber*0.008;
        // 远处大尺度轻微纸色起伏
        col *= 0.992 + 0.012*noise(vWorld.xz*0.05);
        gl_FragColor = vec4(col,1.0);
        #include <colorspace_fragment>
      }`,
    toneMapped: false,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = -10;
  return mesh;
}
