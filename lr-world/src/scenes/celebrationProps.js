import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { canvasTexture } from '../textures.js';

export function add(parent, geometry, material, x, y, z) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

export function lightTexture(star) {
  const c = document.createElement('canvas');
  c.width = c.height = 96;
  const ctx = c.getContext('2d');
  const glow = ctx.createRadialGradient(48, 48, 2, 48, 48, 47);
  glow.addColorStop(0, '#fff9dfff');
  glow.addColorStop(0.38, star ? '#ffeabb90' : '#f6edd7a0');
  glow.addColorStop(1, '#fff7df00');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 96, 96);
  if (star) {
    ctx.fillStyle = '#fff9e1';
    ctx.beginPath();
    for (let i = 0; i < 16; i++) {
      const a = i * Math.PI / 8;
      const r = i % 2 ? 5 : (i % 4 ? 21 : 46);
      ctx.lineTo(48 + r * Math.cos(a), 48 + r * Math.sin(a));
    }
    ctx.fill();
  }
  return canvasTexture(c);
}

export function pressCamera(parent, x, z, flashMap, palette, index) {
  const base = new THREE.Group();
  parent.add(base);
  const { dark, steel, glass, cream } = palette;
  const height = 0.65 + (index % 3) * 0.13;
  const tripod = new THREE.Group();
  base.add(tripod);
  for (let i = 0; i < 3; i++) {
    const a = i * Math.PI * 2 / 3;
    const foot = new THREE.Vector3(0.27 * Math.cos(a), 0.02, 0.27 * Math.sin(a));
    const delta = new THREE.Vector3(0, height, 0).sub(foot);
    const leg = add(tripod, new THREE.CylinderGeometry(0.022, 0.032, delta.length(), 8), steel, 0, 0, 0);
    leg.position.copy(foot).addScaledVector(delta, 0.5);
    leg.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0), delta.normalize());
  }
  const head = new THREE.Group();
  base.add(head);
  head.position.y = height;
  add(head, new THREE.BoxGeometry(0.48,0.28,0.21), dark,0,0.10,0);
  add(head, new THREE.BoxGeometry(0.12,0.32,0.24), dark,-0.20,0.10,0.01);
  for (const [r, len, depth, mat] of [[0.124,0.23,0.18,steel],[0.138,0.08,0.32,dark],[0.108,0.015,0.365,glass]]) {
    add(head, new THREE.CylinderGeometry(r,r,len,18),mat,0,0.11,depth).rotation.x=Math.PI/2;
  }
  add(head,new THREE.BoxGeometry(0.08,0.13,0.08),steel,0.12,0.27,0);
  add(head,new THREE.BoxGeometry(0.21,0.115,0.12),dark,0.12,0.36,0);
  add(head,new THREE.BoxGeometry(0.18,0.08,0.02),cream,0.12,0.36,0.065);
  const flash = new THREE.Sprite(new THREE.SpriteMaterial({map:flashMap, transparent:true, depthWrite:false, toneMapped:false}));
  head.add(flash);
  flash.position.set(0.12,0.36,0.11);
  return {base, tripod, head, flash, x, z, height, last:-1};
}

export function streamerGeometry() {
  const pts = Array.from({length:19}, (_,i)=>{
    const a = i * Math.PI / 4;
    return new THREE.Vector3(0.07*Math.cos(a), i*0.025, 0.07*Math.sin(a));
  });
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),24,0.014,4,false);
}

export function balloonCluster(parent, x, z, colors) {
  const pivot = new THREE.Group();
  pivot.position.set(x,0,z);
  parent.add(pivot);
  const cord = new THREE.MeshStandardMaterial({ color: 0xe2c790, roughness: 0.9 });
  add(pivot,new THREE.CylinderGeometry(0.10,0.15,0.12,10),cord,0,0.06,0);
  const balloons = [];
  for (const [i,color] of colors.entries()) {
    const dx = (i-1)*0.49, dy = 2.52 + (i===1 ? 0.42 : 0), dz = i===1 ? -0.18 : 0;
    const paint = new THREE.MeshStandardMaterial({color, roughness: 0.64});
    const string = new THREE.CatmullRomCurve3([new THREE.Vector3(0,0.10,0),
      new THREE.Vector3(dx*0.30,dy*0.46,dz+0.06),new THREE.Vector3(dx,dy-0.36,dz)]);
    const tether = add(pivot,new THREE.TubeGeometry(string,10,0.012,5,false),cord,0,0,0);
    const bulb = new THREE.Group();
    pivot.add(bulb);
    const balloon = add(bulb,new THREE.SphereGeometry(0.31,16,12),paint,0,0,0);
    balloon.scale.set(0.93,1.23,0.93);
    add(bulb,new THREE.ConeGeometry(0.052,0.09,8),paint,0,-0.39,0);
    balloons.push({bulb,tether,dx,dy,dz});
  }
  return {pivot,balloons};
}

export function podiumLight(parent, x, z, tint, housing) {
  const base = new THREE.Group();
  parent.add(base);
  base.position.set(x,0,z);
  add(base,new THREE.CylinderGeometry(0.23,0.27,0.12,16),housing,0,0.07,0);
  const pivot = new THREE.Group();
  base.add(pivot);
  pivot.position.y = 0.19;
  add(pivot,new THREE.CylinderGeometry(0.15,0.13,0.32,16),housing,0,0.13,0);
  const lens = new THREE.MeshBasicMaterial({color:tint});
  add(pivot,new THREE.CylinderGeometry(0.126,0.126,0.018,16),lens,0,0.30,0);
  const glow = new THREE.ShaderMaterial({
    uniforms: { tint: { value: new THREE.Color(tint) }, power: {value:0} },
    vertexShader: 'varying float height; void main(){height=uv.y; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader: 'uniform vec3 tint; uniform float power; varying float height; void main(){gl_FragColor=vec4(tint,power*0.52*(1.0-height)*(1.0-height));\n#include <colorspace_fragment>\n}',
    transparent:true, depthWrite:false, blending:THREE.AdditiveBlending,
  });
  add(pivot,new THREE.CylinderGeometry(0.65,0.12,3.2,24,1,true),glow,0,1.91,0);
  return {base,pivot,glow};
}

export function texture(width, height, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d'), width, height);
  return canvasTexture(canvas);
}

export function goldStar(ctx, cx, cy, size) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const angle = i * Math.PI / 5 - Math.PI / 2;
    const radius = size * (i % 2 ? 0.42 : 1);
    const x = cx + Math.cos(angle) * radius;
    const y = cy + Math.sin(angle) * radius;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
}

// Combine fixed fittings by finish, keeping the moving parts on independent pivots.
export function batchFittings(group) {
  group.updateMatrixWorld(true);
  const local = group.matrixWorld.clone().invert();
  const buckets = new Map();
  group.traverse(part => {
    if (!part.isMesh) return;
    const geo = part.geometry.index ? part.geometry.toNonIndexed() : part.geometry.clone();
    geo.applyMatrix4(local.clone().multiply(part.matrixWorld));
    const batch = buckets.get(part.material) || [];
    batch.push(geo);
    buckets.set(part.material, batch);
  });
  group.clear();
  for (const [surface, parts] of buckets) {
    const geo = mergeGeometries(parts);
    group.add(new THREE.Mesh(geo, surface));
    parts.forEach(part => part.dispose());
  }
}

export function supportersFlag() {
  return texture(384, 256, (ctx,w,h) => {
    ctx.fillStyle='#d92c33';
    ctx.fillRect(0,0,w,h);
    ctx.fillStyle='#ffd859';
    goldStar(ctx,64,64,38);
    for (const [x,y] of [[128,25.6],[153.6,51.2],[153.6,89.6],[128,115.2]]) {
      ctx.save();
      ctx.translate(x,y);
      ctx.rotate(Math.atan2(64-y,64-x)+Math.PI/2);
      goldStar(ctx,0,0,12.8);
      ctx.restore();
    }
  });
}
