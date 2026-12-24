import * as THREE from 'three';
import { rng } from '../textures.js';
import { supportersFlag } from './italyAwards.js';
import { balloonCluster, podiumLight } from './italyCelebration.js';
import { finish, piece } from './bravaProps.js';

const GOLD = 0xffbc32, RED = 0xf04438, BLUE = 0x247ac5;
const PAPER = [GOLD, 0xffe38c, RED, BLUE, 0x23b79c, 0xff9060];
const random = rng(61704);
const clamp = THREE.MathUtils.clamp;
const smooth = THREE.MathUtils.smoothstep;
const TAU = 2 * Math.PI;
const RAIN_END = 6;

// All entrance dates below are relative to the ball touching the net.
export function popIn(object, time, delay, duration, size = 1, reduced = false) {
  const u = clamp((time - delay) / duration, 0, 1);
  object.visible = u > 0;
  const growth = reduced ? smooth(u, 0, 1) : 1 + (u - 1) ** 2 * (2.55 * (u - 1) + 1.55);
  object.scale.setScalar(Math.max(.001, growth) * size);
  return u;
}

function batch(parent, geometry, material, capacity) {
  const mesh = new THREE.InstancedMesh(geometry, material, capacity);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false;
  mesh.count = 0;
  parent.add(mesh);
  return mesh;
}

function starShape() {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = Math.PI / 2 + i * Math.PI / 5;
    const r = i % 2 ? .42 : 1;
    if (i) shape.lineTo(r * Math.cos(a), r * Math.sin(a));
    else shape.moveTo(r * Math.cos(a), r * Math.sin(a));
  }
  shape.closePath();
  return new THREE.ShapeGeometry(shape);
}

function flagLine(parent) {
  const group = new THREE.Group();
  parent.add(group);
  group.position.set(0, 0, -3.42);
  // The small supporters' flags hang from the balloon tethers at the back of the pitch.
  const top = x => 1.83 + .23 * (x / 2.35) ** 2;
  const points = Array.from({length: 15}, (_, i) => {
    const x = -2.35 + i * 4.70 / 14;
    return new THREE.Vector3(x, top(x), 0);
  });
  const cord = piece(group, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 28, .009, 5, false), finish(0xdba559));
  const fabric = new THREE.MeshBasicMaterial({map: supportersFlag(), side: THREE.DoubleSide});
  const flags = [-1.55, -.05, 1.45].map(x => {
    const geo = new THREE.PlaneGeometry(.59, .393, 16, 5);
    geo.translate(0, -.393 / 2, 0);
    const cloth = piece(group, geo, fabric, x, top(x) + .006, .008);
    cloth.rotation.z = Math.atan(.46 * x / 2.35 ** 2);
    return {cloth, rest: geo.attributes.position.array.slice()};
  });
  return {group, cord, flags};
}

function makeFoil(parent) {
  const material = new THREE.MeshStandardMaterial({color: 0xffffff, side: THREE.DoubleSide, roughness: .54, metalness: .12});
  const bits = [];
  function addVolley(at, x, z, count, strength) {
    const height = .405, gravity = 1.86;
    for (let i = 0; i < count; i++) {
      const side = Math.sign(x);
      const vy = (2.7 + random() * 2) * strength;
      bits.push({
        at: at + random() * .17, x, z,
        vx: -side * (random() * 2.85 - .47), vz: (random() - .39) * 1.72,
        vy, height, gravity, flight: (vy + Math.sqrt(vy * vy + 4 * gravity * height)) / (2 * gravity),
        spin: random() * TAU, size: .047 + random() * .055, color: PAPER[i % PAPER.length],
      });
    }
  }
  for (const [at, side, count, strength] of [[.08,-1,55,1],[.77,1,74,1.13],[2.65,-1,38,.88],[3.98,1,40,.94],[4.87,-1,28,.87]]) {
    addVolley(at, side < 0 ? -1.98 : 2.11, -1.31, count, strength);
  }
  // Start the gold shower at the top of the shot, then keep it falling through the final pose.
  const rain = Array.from({length: 82}, (_, i) => ({
    x: (random() - .49) * 6.8, z: -2.32 + random() * 1.85, height: 2.40 + random() * 1.16,
    drift: random() * TAU, speed: .32 + random() * .27, spin: random() * TAU,
    stagger: random() * 1.35, size: .041 + random() * .055, color: i % 5 === 0 ? RED : [GOLD, 0xffdf73, 0xf6a729][i % 3],
  }));
  return {mesh: batch(parent, new THREE.PlaneGeometry(1, 1), material, 2 * (bits.length + rain.length)), bits, rain};
}

// Hand-drawn radial fireworks over the net. Short dashes open out into a ring of paper stars.
const BLOOMS = [
  [0, .59, 1.12, -2.22, .66, GOLD], [.24, -1.66, 1.99, -2.23, .80, RED],
  [.77, 1.86, 2.00, -1.62, .91, GOLD], [1.70, -.72, 2.32, -2.52, .72, BLUE],
  [2.72, -2.17, 1.75, -1.57, .78, GOLD], [3.42, 1.61, 2.42, -2.40, .87, RED],
  [4.73, -1.24, 2.26, -2.46, .81, GOLD], [5.13, 1.38, 2.08, -2.26, .78, GOLD],
];
// Wide paper streamers keep a short rolling tail as they arc away from each nozzle.
function streamerJets(parent) {
  const samples = 22;
  const geometry = new THREE.BufferGeometry();
  const strips = [];
  for (const [at, side, count] of [[.08,-1,5],[.77,1,7],[2.65,-1,4],[3.98,1,4]]) {
    for (let i = 0; i < count; i++) {
      const rise = 3.5 + random() * 1.13;
      strips.push({
        at: at + i * .027, side, reach: (.65 + i * .49) * (i === 0 ? -.8 : 1),
        rise, depth: (random() - .30) * 1.36, twist: random() * TAU,
        flight: (rise + Math.sqrt(rise * rise + 4 * 2.05 * .39)) / (2 * 2.05),
        color: new THREE.Color(PAPER[i % PAPER.length]),
      });
    }
  }
  const lanes = [...strips, ...strips];
  const indices = [], colors = [];
  for (const [index, {color}] of lanes.entries()) {
    for (let j = 0; j < samples; j++) {
      colors.push(color.r,color.g,color.b,color.r,color.g,color.b);
      const k = (index * samples + j) * 2;
      if (j + 1 < samples) indices.push(k,k+1,k+2,k+1,k+3,k+2);
    }
  }
  const positions = new THREE.BufferAttribute(new Float32Array(lanes.length * samples * 6), 3);
  positions.setUsage(THREE.DynamicDrawUsage);
  geometry.setIndex(indices);
  geometry.setAttribute('position', positions);
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide}));
  mesh.frustumCulled = false;
  parent.add(mesh);
  return (t, setTime, reduced) => {
    mesh.visible = !reduced;
    if (reduced) return;
    const replay = t < setTime;
    geometry.setDrawRange(0, (replay ? lanes.length : strips.length) * (samples - 1) * 6);
    for (let index = 0; index < (replay ? lanes.length : strips.length); index++) {
      const strip = lanes[index];
      const original = index < strips.length;
      const age = (original ? setTime : t) - strip.at;
      const end = strip.flight + .31;
      const live = age > 0 && (original || age < end);
      for (let j = 0; j < samples; j++) {
        const k = (index * samples + j) * 2;
        if (!live) {
          positions.setXYZ(k,0,0,0); positions.setXYZ(k+1,0,0,0);
          continue;
        }
        const u = j / (samples - 1), along = Math.max(0, Math.min(age, end) - (1-u) * .31);
        const curl = along * 10.1 + strip.twist;
        const spin = Math.min(1, along * 3.2);
        const airborne = 1 - smooth(along, strip.flight - .17, strip.flight);
        const x = (strip.side < 0 ? -2.03 : 2.09) - strip.side * strip.reach * (1-Math.exp(-1.3*along)) + .11*spin*Math.sin(curl);
        const y = .04 + Math.max(0, .39 + strip.rise*along - 2.05*along*along) + .08*spin*airborne*Math.cos(curl);
        const z = -1.31 + strip.depth*along + .08*spin*Math.cos(curl);
        const half = .031 * Math.min(1, along*12) * (.36+.64*Math.sin(Math.PI*u));
        const dx = half*Math.cos(curl*.76), dz = half*Math.sin(curl*.76);
        positions.setXYZ(k,x-dx,y-half*.38*airborne,z-dz);
        positions.setXYZ(k+1,x+dx,y+half*.38*airborne,z+dz);
      }
    }
    positions.needsUpdate = true;
  };
}


export class BravaGoalFestivities {
  constructor(parent) {
    this.dummy = new THREE.Object3D();
    this.color = new THREE.Color();
    this.banner = flagLine(parent);
    this.balloons = [
      balloonCluster(parent, -2.35, -3.42, [RED, GOLD, BLUE]),
      balloonCluster(parent, 2.35, -3.42, [BLUE, RED, GOLD]),
    ];
    const housing = finish(0x263e59);
    this.lights = [podiumLight(parent,-2.53,-3.30,0xffd576,housing), podiumLight(parent,3.48,-2.60,0x8fdfff,housing)];
    this.foil = makeFoil(parent);
    this.drawStreamers = streamerJets(parent);
    const ink = new THREE.MeshBasicMaterial({color: 0xffffff, side: THREE.DoubleSide, toneMapped: false});
    this.rays = batch(parent, new THREE.CylinderGeometry(.48, .24, 1, 6), ink, BLOOMS.length * 14);
    this.stars = batch(parent, starShape(), ink, BLOOMS.length * 14);
  }

  stamp(mesh, color) {
    const i = mesh.count++;
    this.dummy.updateMatrix();
    mesh.setMatrixAt(i, this.dummy.matrix);
    mesh.setColorAt(i, this.color.setHex(color));
  }

  drawEffects(t, setTime, reduced) {
    this.drawFoil(t, setTime, reduced);
    this.drawBlooms(t, reduced);
    this.drawStreamers(t, setTime, reduced);
  }

  updateDecorations(t, reduced) {
    const motion = reduced ? .25 : 1;
    for (const [i, cluster] of this.balloons.entries()) {
      const u = popIn(cluster.pivot, t, .01 + .045 * i, .52, .82, reduced);
      if (!u) continue;
      for (const [j, {bulb, tether, dx, dy, dz}] of cluster.balloons.entries()) {
        const sway = Math.sin(t * 1.64 + i + j) * .095 * motion;
        const y = dy + Math.sin(t * 2.05 + j) * .075 * motion;
        bulb.position.set(dx + sway, y, dz);
        bulb.rotation.z = -.11 * Math.sin(t + j) * motion;
        tether.rotation.z = -sway / (dy - .46);
        tether.scale.y = (y - .46) / (dy - .46);
      }
    }
    const {group, cord, flags} = this.banner;
    group.visible = t > 0;
    const lift = smooth(t, .02, .55);
    group.scale.y = Math.max(.001, lift);
    cord.scale.x = .82 + .18 * lift;
    flags.forEach(({cloth, rest}, i) => {
      const u = popIn(cloth, t, .04 + i * .10, .46, 1, reduced);
      if (!u) return;
      cloth.scale.y *= .18 + .82 * smooth(u, .05, 1);
      const pos = cloth.geometry.attributes.position;
      for (let j = 0; j < pos.count; j++) {
        const x = rest[j * 3], y = rest[j * 3 + 1];
        const wave = Math.sin(x * 13 - t * 5 + i);
        pos.setXYZ(j, x, y + y * .055 * wave * motion, -.15 * y * wave * motion);
      }
      pos.needsUpdate = true;
    });
    for (const [i, {base, pivot, glow}] of this.lights.entries()) {
      const u = popIn(base, t, .44 + i * .19, .53, .84, reduced);
      pivot.rotation.z = (i ? -1 : 1) * (.26 + .25 * Math.sin(t * 1.9 + i) * motion);
      pivot.rotation.x = -.26 + .11 * Math.cos(t * 1.62 + i) * motion;
      glow.uniforms.power.value = smooth(u, .4, 1) * .48;
    }
  }

  drawFoil(t, setTime, reduced) {
    const {mesh} = this.foil;
    mesh.count = 0;
    const stride = reduced ? 3 : 1;
    this.drawFoilPass(setTime, stride, true);
    if (t < setTime) this.drawFoilPass(t, stride, false);
    this.upload(mesh);
  }

  drawFoilPass(t, stride, keepOnPitch) {
    const {mesh, bits, rain} = this.foil, part = this.dummy;
    for (let i = 0; i < bits.length; i += stride) {
      const b = bits[i], age = t - b.at;
      if (age < 0 || (!keepOnPitch && age >= b.flight)) continue;
      const flight = Math.min(age, b.flight);
      const landing = smooth(flight, b.flight - .14, b.flight);
      const y = .031 + i % 7 * .001 + Math.max(0, b.height + b.vy * flight - b.gravity * flight * flight);
      const drift = 1 - Math.exp(-1.6 * flight);
      part.position.set(b.x + b.vx * drift, y, b.z + b.vz * drift);
      part.rotation.set(THREE.MathUtils.lerp(flight * 4 + b.spin, -Math.PI / 2, landing), flight * 3 * (1 - landing), b.spin + flight * 2.6);
      part.scale.set(b.size * 1.45, b.size * .69, 1);
      this.stamp(mesh, b.color);
    }
    for (let i = 0; i < rain.length; i += stride) {
      const f = rain[i], start = .45 + f.stagger, progress = (t - start) * f.speed;
      const lastFall = Math.floor((RAIN_END - start) * f.speed) + 1;
      if (progress < 0 || (!keepOnPitch && progress >= lastFall)) continue;
      const fall = progress >= lastFall ? 1 : progress % 1;
      const landing = smooth(fall, .91, 1);
      part.position.set(f.x + .22 * Math.sin(fall * 7 + f.drift), .031 + i % 7 * .001 + f.height * (1 - fall), f.z + .13 * Math.cos(fall * 10 + f.drift));
      part.rotation.set(THREE.MathUtils.lerp(f.spin + fall * 11, -Math.PI / 2, landing), fall * 8 * (1 - landing), fall * 6 + f.spin);
      const size = f.size * Math.min(1, fall * 13);
      part.scale.set(size * 1.32, size, 1);
      this.stamp(mesh, f.color);
    }
  }

  drawBlooms(t, reduced) {
    this.rays.count = this.stars.count = 0;
    const part = this.dummy;
    for (const [at, x, y, z, radius, color] of BLOOMS) {
      const age = (t - at) / 1.13;
      if (age < 0 || age >= 1) continue;
      const travel = (1 - (1 - age) ** 3) * radius;
      const fade = 1 - smooth(age, .42, 1);
      const arms = reduced ? 8 : 14;
      for (let j = 0; j < arms; j++) {
        const angle = TAU * j / arms + at * .66;
        const dx = Math.sin(angle), dy = Math.cos(angle);
        const reach = travel * (j % 2 ? .76 : 1);
        part.position.set(x + dx * reach, y + dy * reach - .32 * age * age, z + dx * .12);
        part.rotation.set(.06, -.14, -angle);
        const width = .034 * fade, length = (.26 - .10 * age) * fade;
        part.scale.set(width, length, width);
        this.stamp(this.rays, j % 3 ? color : 0xffc548);
        if (j % 2 === 0) {
          part.position.x += dx * (.12 + .05 * age);
          part.position.y += dy * .13;
          part.rotation.z = angle + age * 2;
          part.scale.setScalar(.078 * Math.sin(Math.PI * age) * (reduced ? .8 : 1));
          this.stamp(this.stars, j % 4 ? 0xffb130 : color);
        }
      }
    }
    this.upload(this.stars);
    this.upload(this.rays);
  }

  upload(mesh) {
    if (!mesh.count) return;
    mesh.instanceMatrix.needsUpdate = true;
    mesh.instanceColor.needsUpdate = true;
  }
}

