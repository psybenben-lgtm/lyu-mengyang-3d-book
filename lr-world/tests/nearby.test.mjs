import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { nearestLandmark, createLandmarkLight } from '../src/parkUI/nearby.js';

function landmark(cx) {
  return {scene: {cx, cz:0, root:new THREE.Group(), state:'ready'}, radius:5};
}

test('only the closest visible building is targeted, without flicker along edges', () => {
  const a = landmark(0), b = landmark(6);
  const near = (x, old) => nearestLandmark([a,b], {x,z:0}, old);
  assert.equal(near(2), a);
  assert.equal(near(3.1,a), a);
  assert.equal(near(3.5,a), b);
  assert.equal(near(11.2,b), b);
  assert.equal(near(12,b), null);
  b.scene.root.visible = false;
  assert.equal(near(4,b), a);
  b.scene.root.visible = true;
  b.scene.root.userData.studioHidden = true;
  assert.equal(near(4,b), a);
  a.scene.state = 'collapsing';
  assert.equal(near(4,a), null);
});

test('pulse reuses existing materials, respects reduced motion and restores animated colors', t => {
  const media = {matches:false};
  const original = globalThis.window;
  globalThis.window = {matchMedia: () => media};
  t.after(() => { if (original) globalThis.window = original; else delete globalThis.window; });
  const a = landmark(0);
  const tower = a.scene.towerGroup = new THREE.Group();
  a.scene.root.add(tower);
  const mat = new THREE.MeshStandardMaterial({emissive:0x132716});
  const glass = new THREE.MeshStandardMaterial({transparent:true});
  const geometry = new THREE.BoxGeometry();
  tower.add(new THREE.Mesh(geometry, mat), new THREE.Mesh(geometry, mat), new THREE.Mesh(geometry, glass));
  let scans = 0;
  const traverse = tower.traverse.bind(tower);
  tower.traverse = fn => { scans++; traverse(fn); };
  const pulse = createLandmarkLight();
  function render(entry, dt) {
    const before = mat.emissive.clone();
    pulse.update(entry,dt);
    pulse.illuminate();
    const delta = mat.emissive.r - before.r;
    assert.equal(glass.emissive.getHex(),0);
    pulse.restore();
    assert.deepEqual(mat.emissive,before);
    return delta;
  }
  const low = render(a,0);
  mat.emissive.setHex(0x213324);
  assert.ok(render(a,1.28) > low);
  assert.equal(render(null,.01),0);
  media.matches = true;
  const still = render(a,.01);
  assert.ok(still > 0);
  for (let i=0; i<120; i++) assert.equal(render(a,.016),still);
  assert.equal(scans,1);
  assert.equal(tower.children.length,3);
});
