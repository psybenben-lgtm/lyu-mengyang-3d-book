import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

// Each joint carries one painted clay mesh. The little figures in the terraces share their moulds.
const clay = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .81 });
const clayBall = new THREE.SphereGeometry(1, 20, 14);
// At crowd scale the head is ~10px across. Keep the same face and ear moulds
// but spend geometry on the silhouette, not on tiny eyes and paws.
const crowdBall = new THREE.SphereGeometry(1,5,4);
const crowdHead = new THREE.SphereGeometry(1,9,6);
const crowdEar = new THREE.ConeGeometry(1,2,6).translate(0,.15,0);
const tinyBall = new THREE.SphereGeometry(1, 10, 8);
const cream = 0xfff1db, ink = 0x352b37, rose = 0xedaa9c;
const coats = {
  cat:    { fur: 0xc5c7cd, marking: 0x777a86, muzzle: 0xfff5e5, inner: 0xe8a4a3, jersey: 0xc93c38, shorts: 0x97353a, trim: 0xffdb88, number: 7, top: 1.10 },
  dog:    { fur: 0xe7a05d, marking: 0xb47246, muzzle: 0xffebca, inner: 0xe8a2a0, jersey: 0xf1b326, shorts: 0x314a62, trim: 0x375771, number: 9, top: 1.12 },
  bear:   { fur: 0xa7704d, marking: 0x784d40, muzzle: 0xefd0a1, inner: 0xd5a17b, jersey: 0x78a538, shorts: 0x355e50, trim: 0xe5f4b9, number: 1, top: 1.02 },
  rabbit: { fur: 0xefe5db, marking: 0xc1acc2, muzzle: 0xfff7e8, inner: 0xe7a6ad, jersey: 0x855779, shorts: 0x54435e, trim: 0xf7cfad, number: 1, top: 1.21 },
};
const homeTabby = { ...coats.cat, fur: 0xcd7847, marking: 0x814528, muzzle: 0xffe3bd, inner: 0xf0ac96 };
const triangle = new THREE.Shape();
triangle.moveTo(-.85, -.64);
triangle.quadraticCurveTo(-1.13, -.47, -.91, -.10);
triangle.quadraticCurveTo(-.58, .58, -.15, 1.03);
triangle.quadraticCurveTo(.03, 1.22, .18, .98);
triangle.quadraticCurveTo(.61, .34, .91, -.27);
triangle.quadraticCurveTo(1.08, -.66, .68, -.69);
triangle.quadraticCurveTo(-.16, -.77, -.85, -.64);
const pointedEar = mergeVertices(new THREE.ExtrudeGeometry(triangle, {
  depth: .42, bevelEnabled: true, bevelSegments: 3, bevelSize: .13, bevelThickness: .19, curveSegments: 5,
}));

// Taper the tabby markings along the curvature of the crown, from forehead to nape.
function tabbyStripe(side) {
  const positions = [], indices = [];
  const steps = 20;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const angle = THREE.MathUtils.lerp(.65 + Math.abs(side)*.19, 2.79 - Math.abs(side)*.24, t);
    const middle = side*(.245 + .13*Math.abs(Math.cos(angle)));
    const width = .067*Math.sin(Math.PI*t)**.68;
    for (const edge of [-1,1]) {
      const x = middle + edge*width;
      const r = Math.sqrt(1-x*x);
      positions.push(x, r*Math.sin(angle), r*Math.cos(angle));
    }
    if (i < steps) {
      const v = i*2;
      indices.push(v,v+1,v+2, v+2,v+1,v+3);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geo.setAttribute('normal',new THREE.Float32BufferAttribute(positions,3));
  geo.setIndex(indices);
  return geo;
}
const crownStripes = [-1,0,1].map(tabbyStripe);

function joint(parent, x = 0, y = 0, z = 0) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}

// Bake small coloured forms together while keeping the animated pivots independent.
function sculpt(parent, tiny = false) {
  const forms = [];
  const transform = new THREE.Object3D();
  function form(color, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0, shape = tiny ? tinyBall : clayBall) {
    if (tiny === 'stand') {
      if (shape === tinyBall) shape = sx > .25 ? crowdHead : crowdBall;
      else if (shape === pointedEar) shape = crowdEar;
    }
    const geo = shape.clone();
    geo.clearGroups();
    geo.deleteAttribute('uv');
    transform.position.set(x, y, z);
    transform.rotation.set(rx, ry, rz);
    transform.scale.set(sx, sy, sz);
    transform.updateMatrix();
    geo.applyMatrix4(transform.matrix);
    const paint = new THREE.Color(color);
    const colors = new Float32Array(geo.attributes.position.count * 3);
    for (let i = 0; i < colors.length; i += 3) paint.toArray(colors, i);
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    forms.push(geo);
  }
  function finish() {
    const mesh = new THREE.Mesh(mergeGeometries(forms), clay);
    parent.add(mesh);
    for (const geo of forms) geo.dispose();
    return mesh;
  }
  return { form, finish };
}

function makeEar(parent, species, side, tiny, c) {
  const ear = joint(parent, side * (species === 'rabbit' ? .112 : .192), species === 'bear' ? .15 : .164, -.027);
  ear.rotation.z = -side * ({ cat: .13, dog: .28, bear: .25, rabbit: side > 0 ? .53 : .17 }[species]);
  const { form, finish } = sculpt(ear, tiny);
  if (species === 'cat' || species === 'dog') {
    const width = species === 'cat' ? .109 : .123;
    const height = species === 'cat' ? .142 : .159;
    form(c.fur, 0, .020, 0, width, height, .112, 0, 0, 0, pointedEar);
    form(c.inner, 0, .027, .062, width * .61, height * .66, .030, 0, 0, 0, pointedEar);
  } else {
    const long = species === 'rabbit';
    const h = long ? (side > 0 ? .155 : .194) : .092;
    form(c.fur, 0, h * .63, 0, long ? .075 : .105, h, .065);
    form(c.inner, 0, h * .67, .047, long ? .041 : .060, h * .73, .028);
  }
  finish();
  ear.userData.rest = ear.rotation.z;
  return ear;
}

function makeHead(parent, species, c, tiny = false) {
  const { form, finish } = sculpt(parent, tiny);
  form(c.fur, 0, 0, 0, .282, .245, .239);
  if (species === 'dog') {
    form(c.muzzle, 0, .100, .178, .052, .119, .050, -.40);
    for (const s of [-1, 1]) form(c.muzzle, s * .134, -.079, .155, .109, .070, .063, 0, s * .30, s * .15);
  }
  if (species === 'cat') {
    for (const stripe of crownStripes) form(c.marking, 0,0,0, .283,.246,.240, 0,0,0,stripe);
    for (const s of [-1, 1]) for (let n = 0; n < 2; n++) {
      form(c.marking, s * (.262 - n * .006), .017 - n * .048, .048, .019, .015, .068, -.22, s * .21);
    }
  }
  for (const s of [-1, 1]) {
    form(c.muzzle, s * .056, -.054, .206, .081, .061, species === 'dog' ? .064 : .049);
    form(ink, s * .110, .042, .213, .035, .047, .023, -.12, s * .31, -s * .11);
    form(0xfff9e7, s * .110 - .008, .058, .233, .010, .012, .006);
    if (!tiny) {
      form(species === 'dog' ? cream : c.marking, s * .110, .111, .188, .035, .012, .015, -.32, s * .24, -s * .14);
      form(species === 'bear' ? 0xd9957d : rose, s * .176, -.038, .177, .038, .019, .012, 0, s * .54);
      if (species === 'cat' || species === 'dog') for (let n = 0; n < 2; n++) {
        form(c.marking, s * (.067 + n * .021), -.052 + n * .009, species === 'dog' ? .270 : .255, .005, .005, .004);
      }
    }
  }
  form(species === 'rabbit' || species === 'cat' ? 0xb97976 : ink, 0, -.022, species === 'dog' ? .270 : .255,
    species === 'bear' ? .049 : .037, .025, .022);
  form(0x905e59, 0, -.055, .251, .006, .021, .008);
  finish();
  return [-1, 1].map(s => makeEar(parent, species, s, tiny, c));
}

const numeralStrokes = {
  1: [[-.013,.024,.026,.010,-.68],[0,0,.010,.044,0]],
  7: [[0,.034,.035,.009,0],[.006,-.001,.009,.042,-.37]],
  9: [[0,.036,.030,.009,0],[-.024,.017,.008,.025,0],[0,-.003,.030,.009,0],[.023,-.002,.009,.047,0]],
};

function makeKit(parent, c, shirtColor) {
  const { form, finish } = sculpt(parent);
  form(c.shorts, 0,.269,0, .170,.104,.119);
  form(shirtColor, 0,.398,0, .190,.164,.137);
  form(c.trim, 0,.503,0, .121,.060,.108);
  form(c.fur, 0,.527,0, .087,.061,.083);
  for (const s of [-1,1]) {
    form(c.trim,s*.163,.382,0,.021,.101,.067);
    for (const [x,y,rx,ry,rz] of numeralStrokes[c.number]) {
      form(c.trim,s*x,.390+y,s*.136,rx,ry,.007,0,0,s*rz);
    }
  }
  finish();
}

function makeTail(parent, species, c) {
  const tail = joint(parent, 0, .287, -.094);
  const { form, finish } = sculpt(tail);
  if (species === 'cat') {
    form(c.fur, .026,.028,-.107, .050,.054,.138,.22,-.17);
    form(c.fur, .078,.092,-.225, .049,.056,.110,.66,-.41);
    form(c.marking, .091,.109,-.244, .049,.049,.043,.66,-.41);
    form(c.marking, .045,.043,-.152, .050,.052,.026,.22,-.22);
    form(c.fur, .104,.149,-.276, .045,.052,.051,.49);
  } else if (species === 'dog') {
    form(c.fur, .030,.057,-.103, .079,.079,.126,.45,-.20);
    form(c.muzzle, .039,.104,-.167, .057,.058,.071,.52,-.14);
  } else {
    form(species === 'rabbit' ? cream : c.fur, 0,.036,-.069,.073,.072,.076);
  }
  finish();
  return tail;
}

function makeLimbs(parent, c, side, gloves, shirtColor) {
  const leg = joint(parent, side*.092,.258,0);
  const shin = sculpt(leg);
  shin.form(c.shorts,0,-.023,0,.088,.066,.100);
  shin.form(cream,0,-.103,0,.063,.080,.068);
  shin.form(c.trim,0,-.080,0,.065,.022,.070);
  shin.form(c.shorts,0,-.183,.030,.080,.059,.106);
  shin.form(0x423e47,0,-.217,.026,.081,.029,.102);
  shin.form(cream,0,-.174,.096,.044,.012,.032,-.29);
  shin.finish();
  const arm = joint(parent, side*.162,.449,0);
  const sleeve = sculpt(arm);
  sleeve.form(c.fur,0,-.117,0,.055,.087,.061);
  sleeve.form(c.trim,0,-.066,0,.070,.039,.072);
  sleeve.form(shirtColor,0,-.031,0,.074,.065,.080);
  const hand = joint(arm,0,-.210,.014);
  hand.name = side < 0 ? 'HandR' : 'HandL';
  const paw = sculpt(hand);
  if (gloves) {
    sleeve.form(c.shorts,0,-.160,.008,.059,.032,.067);
    paw.form(cream,0,.001,0,.081,.083,.072);
    paw.form(c.trim,side*.004,.013,.052,.061,.041,.027);
    paw.form(cream,-side*.054,.014,.027,.036,.046,.043);
  } else {
    paw.form(c.muzzle,0,.008,0,.062,.061,.069);
    paw.form(rose,0,-.001,.058,.027,.022,.011);
  }
  sleeve.finish();
  paw.finish();
  return { side, arm, leg, hand };
}

export function animalPlayer(parent, species, height, shirtColor = coats[species].jersey) {
  const coat = species === 'cat' ? homeTabby : coats[species];
  const root = joint(parent);
  root.name = 'taodu-' + species;
  root.scale.setScalar(height / coats[species].top);
  makeKit(root, coat, shirtColor);
  const tail = makeTail(root, species, coat);
  const head = joint(root,0,.711,.005);
  const ears = makeHead(head, species, coat);
  const gloves = species === 'bear' || species === 'rabbit';
  const limbs = [-1,1].map(side => makeLimbs(root, coat, side, gloves, shirtColor));
  return { root, species, head, tail, ears, limbs };
}

export function poseAnimal(actor, x, z, y, yaw, lean, stride, arms, tilt = 0) {
  actor.root.position.set(x,.406+y,z);
  actor.root.rotation.set(lean,yaw,tilt,'YXZ');
  actor.head.rotation.set(-.15-lean*.48, stride*.10, -tilt*.13+stride*.030);
  actor.tail.rotation.set(-.14-arms*.11, stride*.50+tilt*.22, stride*.13);
  for (const {side,arm,leg} of actor.limbs) {
    leg.rotation.set(side*stride*1.32,0, side*.035+tilt*.11);
    arm.rotation.set(-side*stride*.66-arms*.15,0,side*(.14+arms*1.70));
  }
  for (const ear of actor.ears) ear.rotation.z = ear.userData.rest - tilt*.13 + stride*.063;
}

export function animateVisitor(actor, player) {
  const { head, limbs, tail } = actor;
  head.rotation.set((player.parts.Head?.rotation.x ?? 0)-.14, 0, player.parts.Head?.rotation.z ?? 0);
  for (const {side,arm,leg} of limbs) {
    const suffix = side < 0 ? 'R' : 'L';
    const sourceArm = player.parts['Arm'+suffix];
    arm.rotation.set(sourceArm?.rotation.x ?? 0,0,side*.23+(sourceArm?.rotation.z ?? 0));
    leg.rotation.x = player.parts['Leg'+suffix]?.rotation.x ?? 0;
  }
  tail.rotation.y = .12*Math.sin(player.time*3.1)+.38*Math.sin(player.walkPhase)*player.walkW;
}

const fanHeads = new Map();
export function makeAnimalRow(parent, fans, detail = true) {
  const figures = joint(parent);
  for (const { species, top, raised, x } of fans) {
    const mould = joint(figures,x);
    const c = coats[species];
    const { form, finish } = sculpt(mould, detail);
    form(top.color,0,.182,.002,.115,.125,.091);
    form(cream,0,.254,.008,.076,.031,.076);
    for (const s of [-1,1]) {
      form(c.marking,s*.057,.062,.014,.051,.044,.070);
      form(top.color,s*.113,raised?.267:.185,.004,.040,raised?.104:.069,.047,0,0,raised?-s*.47:s*.25);
      form(c.muzzle,s*(raised?.152:.130),raised?.355:.142,.016,.037,.038,.040);
    }
    finish();
    const key = species + detail;
    if (!fanHeads.has(key)) {
      const head = new THREE.Group();
      head.position.set(0,.370,.009);
      head.scale.setScalar(.52);
      head.rotation.x = -.14;
      makeHead(head,species,c,detail);
      fanHeads.set(key,head);
    }
    mould.add(fanHeads.get(key).clone());
  }
  // The whole row bounces together. Keep shared vertices and submit one draw call.
  figures.updateWorldMatrix(true,true);
  const inverse = figures.matrixWorld.clone().invert();
  const parts = [];
  figures.traverse(part => {
    if (part.isMesh) parts.push(part.geometry.clone().applyMatrix4(inverse.clone().multiply(part.matrixWorld)));
  });
  figures.clear();
  figures.add(new THREE.Mesh(mergeGeometries(parts),clay));
  for (const part of parts) part.dispose();
}
