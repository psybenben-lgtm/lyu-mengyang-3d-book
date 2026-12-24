import * as THREE from 'three';
import { piece } from './exhibitProps.js';

// Tapering brush strokes follow the rotation plane. Nothing covers the face.
function stroke(group, material, radius, width, from, through) {
  const vertices = [], triangles = [];
  for (let i = 0; i <= 72; i++) {
    const t = i / 72, a = from + through * t;
    const half = width * Math.sin(Math.PI * t) ** .7;
    for (const r of [radius - half, radius + half]) vertices.push(Math.cos(a)*r, Math.sin(a)*r, 0);
    const k = i*2;
    if (i) triangles.push(k-2,k-1,k, k,k-1,k+1);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  geo.setIndex(triangles);
  group.add(new THREE.Mesh(geo,material));
}

export function buildFlipTrace(parent) {
  const ring = new THREE.Group();
  parent.add(ring);
  const gold = new THREE.MeshBasicMaterial({ color:0xffc23c, side:THREE.DoubleSide });
  const light = new THREE.MeshBasicMaterial({ color:0xfff7c8, side:THREE.DoubleSide });
  stroke(ring,gold,1.08,.063,-2.27,3.48);
  stroke(ring,light,1.18,.026,-1.26,2.34);
  stroke(ring,light,1.02,.042,1.56,1.61);
  stroke(ring,gold,1.13,.023,2.19,1.35);
  const star = new THREE.Shape();
  for (let i = 0; i < 8; i++) {
    const a = Math.PI * i / 4, r = i % 2 ? .33 : 1;
    star[i ? 'lineTo' : 'moveTo'](Math.cos(a)*r, Math.sin(a)*r*1.25);
  }
  const spark = new THREE.ShapeGeometry(star);
  const stars = [1.2, 1.55, 3.44, 3.78, -.37, -.8].map((a,i) =>
    piece(ring, spark, i%2 ? light : gold, Math.cos(a)*(1.1+i%2*.17), Math.sin(a)*(1.1+i%2*.17), .02));
  const halo = piece(parent, new THREE.RingGeometry(.81,.855,64), light, 0,.024,0);
  halo.rotation.x = -Math.PI/2;
  return { update(time, weight, centerY, flightProgress = null) {
    parent.visible = weight > .01;
    if (!parent.visible) return;
    ring.position.y = centerY;
    if (flightProgress === null) ring.rotation.set(-.34,-.33,.22 * Math.sin(time*1.86),'YXZ');
    else ring.rotation.set(-.45,-.95,-flightProgress * Math.PI * 2,'YXZ');
    ring.scale.setScalar(weight);
    halo.scale.setScalar((1 + Math.sin(time * 2.5)*.055)*weight);
    stars.forEach((s,i) => s.scale.setScalar((i%2 ? .08 : .145) * (.84+.28*Math.sin(time*3+i*2))));
  } };
}
