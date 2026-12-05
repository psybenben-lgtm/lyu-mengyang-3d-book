import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { canvasTexture } from '../textures.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export function piece(parent, geometry, material, x, y, z) {
  const m = new THREE.Mesh(geometry, material);
  m.position.set(x,y,z);
  parent.add(m);
  return m;
}
export function box(parent, mat, x,y,z, w,h,d, radius=.035) {
  return piece(parent,new RoundedBoxGeometry(w,h,d,2,Math.min(radius,w/2,h/2,d/2)),mat,x,y,z);
}
export function tube(parent, mat, a, b, radius) {
  const start = new THREE.Vector3(...a), end = new THREE.Vector3(...b);
  const delta = end.clone().sub(start);
  const mid = start.lerp(end,.5);
  const part = piece(parent,new THREE.CylinderGeometry(radius,radius,delta.length(),8),mat,mid.x,mid.y,mid.z);
  part.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize());
  return part;
}
export function cue(parent, text, x, y, z, width) {
  const c=document.createElement('canvas'); c.width=384;c.height=104;
  const ctx=c.getContext('2d');
  ctx.fillStyle='#fff0cb';ctx.strokeStyle='#967444';ctx.lineWidth=4;
  ctx.beginPath();ctx.roundRect(4,4,376,86,29);ctx.fill();ctx.stroke();
  ctx.fillStyle='#fff0cb';ctx.beginPath();ctx.moveTo(174,85);ctx.lineTo(191,102);ctx.lineTo(209,85);ctx.fill();
  ctx.fillStyle='#254741';ctx.font='bold 52px "Microsoft YaHei",sans-serif';ctx.textAlign='center';ctx.fillText(text,192,65);
  const tag=new THREE.Sprite(new THREE.SpriteMaterial({map:canvasTexture(c),depthWrite:false,toneMapped:false}));
  tag.position.set(x,y,z);tag.scale.set(width,width*104/384,1);parent.add(tag);
  return tag;
}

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