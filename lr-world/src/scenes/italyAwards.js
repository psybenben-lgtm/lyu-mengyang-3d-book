import { exhibitGlow } from './exhibitGlow.js';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { blobShadowTexture, canvasTexture, FONT, rng } from '../textures.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { sfx } from '../audio.js';
import { enableClayShadows } from './chibiFigures.js';

const DECK_HEIGHT = 0.32;
const REVEAL_DURATION = 2.18;
const UP = new THREE.Vector3(0, 1, 0);

function material(color, roughness = 0.88, metalness = 0) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness });
}

function mesh(parent, geometry, surface, x = 0, y = 0, z = 0) {
  const part = new THREE.Mesh(geometry, surface);
  part.position.set(x, y, z);
  parent.add(part);
  return part;
}

function rounded(parent, surface, width, height, depth, radius, x, y, z) {
  return mesh(parent, new RoundedBoxGeometry(width, height, depth, 2, radius), surface, x, y, z);
}

function tubeBetween(parent, surface, radius, from, to) {
  const start = new THREE.Vector3(...from);
  const end = new THREE.Vector3(...to);
  const direction = end.clone().sub(start);
  const tube = mesh(parent, new THREE.CylinderGeometry(radius, radius, direction.length(), 8), surface);
  tube.position.copy(start).lerp(end, 0.5);
  tube.quaternion.setFromUnitVectors(UP, direction.normalize());
  return tube;
}

function curveTube(parent, surface, radius, points) {
  const curve = new THREE.CatmullRomCurve3(points.map((point) => new THREE.Vector3(...point)));
  return mesh(parent, new THREE.TubeGeometry(curve, 24, radius, 6, false), surface);
}

function texture(width, height, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d'), width, height);
  return canvasTexture(canvas);
}

function textile(color, seed) {
  return texture(192, 128, (ctx, w, h) => {
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, w, h);
    const random = rng(seed);
    for (let row = 0; row < h; row += 3) {
      ctx.strokeStyle = row % 2 ? '#ffffff10' : '#120e201e';
      ctx.beginPath();
      ctx.moveTo(0, row);
      ctx.lineTo(w, row);
      ctx.stroke();
    }
    for (let i = 0; i < 650; i++) {
      ctx.fillStyle = i % 2 ? '#ffffff18' : '#110d2018';
      ctx.fillRect(random() * w, random() * h, 1 + 2 * random(), 1);
    }
  });
}

function photoTexture(url) {
  const image = new THREE.TextureLoader().load(url);
  image.colorSpace = THREE.SRGBColorSpace;
  image.anisotropy = 4;
  return image;
}

function goldStar(ctx, cx, cy, size) {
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

export function buildMedalFlags(group) {
  const brass=material(0xdfb365,0.62,0.14), steel=material(0xc2cbd0), navy=material(0x3e567a);
  const fabric=[0x4b6a96,0xe8c06f,0xc45e5c].map(c=>material(c));
  fabric.forEach(m=>{m.side=THREE.DoubleSide;});
  const half=3.78, tie=1.78;
  const depth=x=>-3.62+0.94*(x/half+1)/2;
  const ropePoint=x=>[x,tie-0.31*(1-(x/half)**2),depth(x)];
  curveTube(group,brass,0.018,Array.from({length:15},(_,i)=>ropePoint(half*(i/7-1))));
  for(const side of [-1,1]) {
    const x=half*side;
    const z=depth(x);
    rounded(group,navy,0.46,0.105,0.42,0.035,x,0.055,z);
    tubeBetween(group,steel,0.048,[x,0.09,z],[x,tie+0.04,z]);
    for(const y of [0.15,tie]) {
      mesh(group,new THREE.CylinderGeometry(0.073,0.073,0.075,12),brass,x,y,z);
    }
    mesh(group,new THREE.SphereGeometry(0.07,12,10),brass,x,tie+0.07,z);
  }
  for(let k=1;k<12;k++) {
    const x=-half+2*half*k/12;
    const z=depth(x);
    const a=ropePoint(x-0.21), b=ropePoint(x+0.21);
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute([...a,...b,x+0.16,b[1]-0.34,z+0.045,x,a[1]-0.45,z+0.066,x-0.18,a[1]-0.34,z+0.036],3));
    geometry.setIndex([0,1,2,0,2,3,0,3,4]);
    geometry.computeVertexNormals();
    const banner=mesh(group,geometry,fabric[k%3]);
    banner.position.set(0,0,0);
    // Cord and sleeve follow the same endpoints on the sagging span.
    tubeBetween(group,brass,0.022,a,b);
    const badge=mesh(group,new THREE.CircleGeometry(0.062,5),brass,x,(a[1]+b[1])/2-0.18,z+0.045);
    badge.rotation.z=Math.PI/2;
  }
  batchFittings(group);
  enableClayShadows(group,{cast:true,receive:true});
}

function buildPodiumFrame(deck, fan, palette) {
  const {navyCloth,redCloth,gold,ivory}=palette;
  rounded(deck,navyCloth,4.06,0.21,1.91,0.095,0,0.135,-0.08);
  rounded(deck,gold,4.09,0.032,1.94,0.015,0,0.24,-0.08);
  rounded(deck,navyCloth,4.05,0.082,1.91,0.032,0,0.278,-0.08);
  for(let n=0;n<2;n++) {
    const depth=0.88-0.28*n, height=0.085+0.085*n;
    rounded(deck,navyCloth,1.52-0.10*n,height,depth,0.035,0,height/2,0.92);
    rounded(deck,redCloth,1.17,0.018,depth,0.008,0,height+0.008,0.92);
    for(const x of [-0.54,0.54]) rounded(deck,gold,0.024,0.010,depth,0.004,x,height+0.020,0.92);
  }
  for(const side of [-1,1]) {
    tubeBetween(fan,gold,0.045,[side*0.39,0.23,-0.82],[side*0.39,1.31,-0.82]);
    tubeBetween(fan,navyCloth,0.048,[side*0.65,0.30,-0.81],[side*0.32,0.92,-0.82]);
    const socketX=side*1.87;
    rounded(deck,navyCloth,0.29,0.11,0.32,0.03,socketX,0.37,-0.08);
    const tube=new THREE.Group();
    tube.position.set(socketX,0.42,-0.08);
    tube.rotation.z=-side*0.33;
    deck.add(tube);
    mesh(tube,new THREE.CylinderGeometry(0.10,0.094,0.35,16),navyCloth,0,0.17,0);
    mesh(tube,new THREE.CylinderGeometry(0.105,0.105,0.036,16),gold,0,0.333,0);
    mesh(tube,new THREE.CircleGeometry(0.085,16),palette.charcoal,0,0.354,0).rotation.x=-Math.PI/2;
    for(let i=0;i<4;i++) {
      const x=side*(0.85+i*0.26), h=1.58-i*0.19;
      const leaf=rounded(fan,i%2?gold:navyCloth,0.255,h,0.11,0.085,x,h/2,-0.69);
      leaf.rotation.z=-side*(0.12+i*0.115);
    }
    for(let i=0;i<4;i++) {
      const lamp=mesh(deck,new THREE.SphereGeometry(0.044,10,8),ivory,side*(0.82+i*0.30),0.18,0.894);
      lamp.scale.z=0.65;
    }
  }
  const dial=mesh(fan,new THREE.CylinderGeometry(0.82,0.82,0.115,48),gold,0,1.48,-0.82);
  dial.rotation.x=Math.PI/2;
  const seal=texture(512,512,(ctx,w,h)=>{
    const g=ctx.createLinearGradient(0,0,0,h);g.addColorStop(0,'#415d85');g.addColorStop(1,'#2b3e5e');
    ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
    ctx.strokeStyle='#e4bf73';ctx.lineWidth=4;
    ctx.beginPath();ctx.arc(256,256,238,0,Math.PI*2);ctx.stroke();
    ctx.fillStyle='#f8d588';
    for(let i=-3;i<=3;i++) goldStar(ctx,256+Math.sin(i*0.255)*178,252-Math.cos(i*0.255)*178,12);
    ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.font='bold 55px Georgia';ctx.fillText('SIGISMONDI',256,164);
    ctx.font='bold 122px Georgia';ctx.fillText('CUP',256,252);
    ctx.font='bold 39px '+FONT;ctx.fillText('2014级 · 7战7胜',256,352);
    ctx.fillRect(194,399,124,4);
  });
  mesh(fan,new THREE.CircleGeometry(0.79,48),new THREE.MeshBasicMaterial({map:seal}),0,1.48,-0.756);
  batchFittings(fan);
}

function valanceTexture() {
  return texture(768, 96, (ctx, w, h) => {
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#475d8a');
    sky.addColorStop(1, '#34476e');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#ecbf70';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 85);
    ctx.lineTo(w, 85);
    ctx.stroke();
    ctx.strokeStyle = '#eecb83';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(384, 43, 19, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#f1ce83';
    const center = [384, 43];
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const angle = i * Math.PI * 2 / 5 - Math.PI / 2;
      ctx.lineTo(center[0] + Math.cos(angle) * 6.5, center[1] + Math.sin(angle) * 6.5);
    }
    ctx.fill();
    for (let i = 0; i < 5; i++) {
      const angle = i * Math.PI * 2 / 5 - Math.PI / 2;
      ctx.beginPath();
      ctx.moveTo(center[0] + Math.cos(angle) * 6.5, center[1] + Math.sin(angle) * 6.5);
      ctx.lineTo(center[0] + Math.cos(angle) * 18.5, center[1] + Math.sin(angle) * 18.5);
      ctx.stroke();
    }
    for (const side of [-1, 1]) {
      for (let i = 0; i < 5; i++) {
        const angle = 0.21 + i * 0.235;
        ctx.beginPath();
        ctx.ellipse(384 + side * Math.cos(angle) * 30, 44 + Math.sin(angle) * 25,
          5.0, 2.2, side * (angle - 0.95), 0, Math.PI * 2);
        ctx.fill();
      }
    }
  });
}

function buildDeck(deck, palette) {
  const { charcoal, trim, rubber, gold, ivory } = palette;
  const panels = [
    material(0x4f4c53), material(0x514f55), material(0x56525a), material(0x53515a),
  ];
  rounded(deck, charcoal, 3.02, 0.095, 1.34, 0.028, 0, 0.262, 0);
  panels.forEach((surface, i) => {
    rounded(deck, surface, 0.71, 0.027, 1.25, 0.012, (i - 1.5) * 0.72, 0.306, 0);
  });
  for (const z of [-0.645, 0.645]) {
    rounded(deck, trim, 2.98, 0.045, 0.04, 0.016, 0, 0.287, z);
    for (let section = 0; section < 4; section++) {
      const x = (section - 1.5) * 0.71;
      tubeBetween(deck, trim, 0.020, [x - 0.31, 0.05, z], [x + 0.31, 0.257, z]);
      tubeBetween(deck, trim, 0.020, [x + 0.31, 0.05, z], [x - 0.31, 0.257, z]);
    }
  }
  for (const x of [-1.42, 1.42]) {
    rounded(deck, trim, 0.04, 0.045, 1.27, 0.016, x, 0.287, 0);
    for (const z of [-0.59, 0.59]) {
      tubeBetween(deck, trim, 0.026, [x, 0.04, z], [x, 0.28, z]);
      rounded(deck, rubber, 0.12, 0.04, 0.12, 0.018, x, 0.022, z);
      rounded(deck, trim, 0.13, 0.018, 0.11, 0.006, x * 0.96, 0.323, z * 0.95);
    }
    tubeBetween(deck, trim, 0.018, [x, 0.055, -0.56], [x, 0.245, 0.56]);
    tubeBetween(deck, trim, 0.018, [x, 0.245, -0.56], [x, 0.055, 0.56]);
  }

  const cloth = new THREE.PlaneGeometry(2.36, 0.23, 24, 5);
  const points = cloth.attributes.position;
  for (let i = 0; i < points.count; i++) {
    const x = points.getX(i);
    const y = points.getY(i);
    points.setXYZ(i, x, y + 0.012 * Math.cos(x * 2.6), 0.012 * Math.sin(x * 15) * (0.5 - y));
  }
  cloth.computeVertexNormals();
  mesh(deck, cloth, new THREE.MeshStandardMaterial({ map: valanceTexture(), roughness: 0.93 }),
    0.12, 0.158, 0.68);
  for (const x of [-1.03, 1.27]) {
    mesh(deck, new THREE.SphereGeometry(0.027, 10, 8), gold, x, 0.257, 0.694);
  }
  for (const [x, z] of [[-1.7, -0.66], [-1.82, -0.19], [-1.93, 0.29], [-2.03, 0.75]]) {
    rounded(deck, ivory, 0.19, 0.18, 0.19, 0.025, x, 0.09, z);
  }
}

function ribbon(parent, surface, side, shift, length) {
  const width = 0.096;
  const geometry = new THREE.PlaneGeometry(width, length, 4, 22);
  const positions = geometry.attributes.position;
  for (let i = 0; i < positions.count; i++) {
    const s = 0.5 - positions.getY(i) / length;
    const edge = positions.getX(i) / width;
    positions.setXYZ(i,
      side * (0.305 + shift + 0.20 * s + 0.075 * Math.sin(s * 3.9 + shift)) + width * edge,
      0.98 - s * length - 0.041 * (1 - Math.abs(edge * 2)) * Math.pow(s, 12),
      0.04 + 0.23 * s + 0.032 * Math.sin(11 * s + shift * 40) + edge * s * side * 0.073);
  }
  geometry.computeVertexNormals();
  return mesh(parent, geometry, surface);
}

function trophyBody(trophy, palette) {
  const { silver, trim, charcoal, redCloth, navyCloth, gold } = palette;
  rounded(trophy, redCloth, 0.76, 0.17, 0.56, 0.045, 0, 0.085, 0);
  rounded(trophy, navyCloth, 0.73, 0.024, 0.53, 0.009, 0, 0.177, 0);
  rounded(trophy, gold, 0.71, 0.013, 0.50, 0.005, 0, 0.165, 0.008);
  rounded(trophy, charcoal, 0.45, 0.11, 0.39, 0.016, 0, 0.242, 0);
  rounded(trophy, gold, 0.29, 0.062, 0.012, 0.005, 0, 0.245, 0.198);
  rounded(trophy, charcoal, 0.255, 0.044, 0.006, 0.002, 0, 0.245, 0.207);
  const star = new THREE.MeshBasicMaterial({ map: texture(48, 48, (ctx) => {
    ctx.fillStyle = '#ecc67a';
    goldStar(ctx, 24, 24, 22);
  }), transparent: true, depthWrite: false });
  mesh(trophy, new THREE.PlaneGeometry(0.038, 0.038), star, 0, 0.245, 0.214);

  // The return of the lathe profile forms the inner wall and bottom of the cup.
  const profile = [[0, .293], [.199, .293], [.219, .313], [.213, .339], [.168, .358], [.132, .371],
    [.088, .405], [.061, .444], [.063, .487], [.082, .521], [.12, .558], [.151, .598],
    [.187, .657], [.223, .733], [.253, .824], [.273, .917], [.282, .985], [.295, 1.004],
    [.294, 1.023], [.277, 1.032], [.259, 1.014], [.255, .968], [.236, .843], [.212, .77],
    [.179, .698], [.137, .638], [.1, .607], [0, .58]];
  const cup = new THREE.Group();
  trophy.add(cup);
  const finish = silver.clone();
  mesh(cup, new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 42), finish);
  const rolledLip = mesh(cup, new THREE.TorusGeometry(0.287, 0.012, 7, 36), trim, 0, 1.016, 0);
  rolledLip.rotation.x = Math.PI / 2;
  for (const side of [-1, 1]) {
    curveTube(cup, finish, 0.017, [[side * .187, .66, 0], [side * .327, .766, 0],
      [side * .411, .93, 0], [side * .421, 1.064, 0], [side * .365, 1.115, 0],
      [side * .304, 1.084, 0], [side * .301, 1.031, 0]]);
    const colors = side < 0 ? [0x6692b8, 0xe5bc68] : [0xc45550, 0xd87062];
    colors.forEach((color, index) => {
      const cloth = material(color, 0.87);
      cloth.side = THREE.DoubleSide;
      ribbon(cup, cloth, side, index * 0.068, 0.49 + index * 0.065);
    });
  }
  return { object: cup, finish };
}

function scarfGeometry() {
  const cloth = new THREE.PlaneGeometry(1.38, 0.293, 44, 14);
  const positions = cloth.attributes.position;
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i);
    const y = positions.getY(i);
    const end = Math.abs(x) / 0.69;
    const tip = Math.pow(end, 8);
    positions.setXYZ(i, x, y - 0.057 * tip, 0.008 + 0.025 * tip + 0.009 * Math.cos(x * 27 + y * 15));
  }
  cloth.computeVertexNormals();
  return cloth;
}

function buildScarfDisplay(display, palette) {
  const { navyCloth, gold, ivory, trim } = palette;
  rounded(display, navyCloth, 1.49, 0.12, 0.56, 0.05, 0, 0.068, 0.03);
  const panel = new THREE.Group();
  panel.position.set(0, 0.246, 0.085);
  panel.rotation.x = -0.53;
  display.add(panel);
  rounded(panel, navyCloth, 1.49, 0.41, 0.1, 0.047, 0, 0, -0.02);
  curveTube(panel, gold, 0.006, [[-0.71, -.12, .031], [-0.63, -.18, .034],
    [0, -.18, .034], [.63, -.18, .034], [.71, -.12, .031]]);

  const fabric = new THREE.MeshStandardMaterial({
    map: photoTexture('./stickers/sigismondi_scarf_white.png'),
    color: 0xfff6e8,
    roughness: 0.96,
    alphaTest: 0.25,
    side: THREE.DoubleSide,
  });
  const scarf = new THREE.Group();
  panel.add(scarf);
  mesh(scarf, scarfGeometry(), fabric, 0, 0.014, 0.062);

  // Short yarn ends cast little shadows where the real image's fringe meets the holder.
  const fringe = new THREE.BufferGeometry();
  const threadPoints = [];
  const random = rng(778);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 12; i++) {
      const y = -0.165 + i * 0.021;
      const length = 0.041 + random() * 0.012;
      threadPoints.push(side * 0.672, y, 0.077, side * (0.672 + length), y - 0.029, 0.106);
    }
  }
  fringe.setAttribute('position', new THREE.Float32BufferAttribute(threadPoints, 3));
  scarf.add(new THREE.LineSegments(fringe, new THREE.LineBasicMaterial({ color: 0xe8dcc6 })));

  // Press photo and engraved match record sit above, leaving the scarf unobstructed.
  const photo = new THREE.Group();
  photo.position.set(-0.31, 0.56, -0.20);
  photo.rotation.x = -0.14;
  photo.rotation.z = 0.045;
  display.add(photo);
  rounded(photo, ivory, 0.72, 0.53, 0.06, 0.025, 0, 0, 0);
  const photoMat = new THREE.MeshBasicMaterial({ map: photoTexture('./stickers/sigismondi_trophy_2014.jpg') });
  mesh(photo, new THREE.PlaneGeometry(0.662, 0.462), photoMat, 0, 0.009, 0.033);
  rounded(photo, gold, 0.108, 0.084, 0.04, 0.014, 0, 0.248, 0.026);
  mesh(photo, new THREE.SphereGeometry(0.017, 10, 8), trim, 0, 0.26, 0.052);

  const label = new THREE.Group();
  label.position.set(0.415, 0.49, -0.186);
  label.rotation.x = -0.2;
  label.rotation.z = -0.07;
  display.add(label);
  rounded(label, gold, 0.53, 0.31, 0.04, 0.018, 0, 0, 0);
  const title = texture(384, 228, (ctx, w, h) => {
    ctx.fillStyle = '#3d5278';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#efcb86';
    ctx.lineWidth = 3;
    ctx.strokeRect(10, 10, w - 20, h - 20);
    ctx.fillStyle = '#fff1cf';
    ctx.font = `bold 65px ${FONT}`;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    ctx.fillText('2014级', 192, 71);
    ctx.fillText('7战7胜', 192, 145);
    ctx.fillStyle = '#ecc67a';
    goldStar(ctx, 43, 114, 12);
    goldStar(ctx, 341, 114, 12);
  });
  mesh(label, new THREE.PlaneGeometry(0.495, 0.275), new THREE.MeshBasicMaterial({ map: title }), 0, 0, 0.025);
  return { scarf, photo, fabric };
}

function pop(time, delay, duration) {
  const t = THREE.MathUtils.clamp((time - delay) / duration, 0, 1);
  return 1 + 2.35 * (t - 1) ** 3 + 1.35 * (t - 1) ** 2;
}

function dropHeight(t) {
  if (t < 0) return 1;
  if (t < 0.58) return 1 - (t / 0.58) ** 2;
  const bounce = THREE.MathUtils.clamp((t - 0.58) / 0.42, 0, 1);
  return 0.14 * Math.abs(Math.sin(2 * Math.PI * bounce)) * (1 - bounce);
}

export class ItalyAwards {
  constructor() {
    this.root = new THREE.Group();
    this.root.name = 'Italy awards';
    const palette = {
      charcoal: material(0x41424d),
      trim: material(0xc4c8c6, 0.60, 0.16),
      rubber: material(0x4d4b50, 0.94),
      ivory: material(0xf5eddb),
      gold: material(0xe2b668, 0.58, 0.12),
      silver: material(0xd7dee2, 0.42, 0.24),
      navyCloth: new THREE.MeshStandardMaterial({ map: textile('#42597d', 1706), roughness: 0.96 }),
      redCloth: new THREE.MeshStandardMaterial({ map: textile('#aa4e54', 1707), roughness: 0.96 }),
    };
    this.shadow = mesh(this.root, new THREE.PlaneGeometry(4.9, 2.9), new THREE.MeshBasicMaterial({
      map: blobShadowTexture(), transparent: true, depthWrite: false, opacity: 0.22,
    }), 0, 0.009, 0.03);
    this.shadow.rotation.x = -Math.PI / 2;
    this.deck = new THREE.Group();
    this.root.add(this.deck);
    buildDeck(this.deck, palette);
    this.fan = new THREE.Group();
    buildPodiumFrame(this.deck, this.fan, palette);
    batchFittings(this.deck);
    this.deck.add(this.fan);
    this.items = {
      trophy: this.createItem('trophy', -0.87, 0.14, 0.95, 1.15, 0.64),
      scarf: this.createItem('scarf', 0.71, 0.05, 1.56, 0.89, 0.70),
    };
    const trophy = trophyBody(this.items.trophy.model, palette);
    const display = buildScarfDisplay(this.items.scarf.model, palette);
    this.scarfCloth = display.scarf;
    this.photo = display.photo;
    this.highlights = [trophy, { object: display.scarf, finish: display.fabric }];
    this.glows = this.highlights.map(({ finish }, i) =>
      exhibitGlow([finish], { phase: i * Math.PI, intensity:.42 }));
    this.clickables = Object.values(this.items).map((item) => item.hit);
    enableClayShadows(this.root,{cast:true,receive:true});
    this.reset();
  }

  createItem(action, x, z, width, height, depth) {
    const model = new THREE.Group();
    model.position.set(x, DECK_HEIGHT, z);
    this.deck.add(model);
    const hit = mesh(model, new THREE.BoxGeometry(width, height, depth),
      new THREE.MeshBasicMaterial({ visible: false }), 0, height * 0.47, 0.11);
    hit.name = `Italy reward ${action}`;
    hit.userData.action = action;
    return { model, hit, claimed:false };
  }

  reset() {
    this.root.visible = false;
    this.ready = false;
    this.elapsed = 0;
    this.glows.forEach(update => update(0, false));
    this.fan.visible = false;
    this.photo.visible = this.scarfCloth.visible = false;
    this.deck.scale.set(0.84, 0.01, 0.84);
    this.shadow.material.opacity = 0;
    for (const item of Object.values(this.items)) {
      item.model.visible = false;
    }
  }

  reveal() {
    if (!this.root.visible) this.root.visible = true;
  }

  setClaimed(action, claimed) {
    const item = this.items[action];
    item.claimed = claimed;
    if (claimed) this.glows[Object.keys(this.items).indexOf(action)](this.elapsed, false);
  }

  worldPosition(action) {
    return this.items[action].hit.getWorldPosition(new THREE.Vector3());
  }

  update(dt) {
    if (!this.root.visible) return;
    const before = this.elapsed;
    this.elapsed += dt;
    if (!this.ready) {
      const t = this.elapsed;
      const deck = pop(t, 0, 0.46);
      this.deck.scale.set(0.68 + deck * 0.32, Math.max(0.01, deck), 0.66 + deck * 0.34);
      this.shadow.material.opacity = 0.22 * Math.min(1, deck);
      const unfurl = pop(t,0.12,0.52);
      this.fan.visible = unfurl > 0;
      this.fan.rotation.x = -(1-unfurl)*1.24;
      this.fan.scale.set(0.62+0.38*unfurl,Math.max(0.01,unfurl),1);
      const cup = this.items.trophy.model, stand = this.items.scarf.model;
      const cupTime = (t - 0.33) / 0.83;
      cup.visible = cupTime >= 0;
      const height = dropHeight(cupTime);
      cup.position.y = DECK_HEIGHT + 2.1 * height;
      cup.rotation.z = -0.21 * height;
      const squash = Math.max(0,1-Math.abs(cupTime-0.59)*17)*0.14;
      cup.scale.set(1+squash,1-squash,1+squash);
      stand.visible = t > 0.32;
      stand.scale.setScalar(Math.max(0.01,pop(t,0.32,0.40)));
      const scarfTime = THREE.MathUtils.clamp((t-0.88)/0.69,0,1);
      this.scarfCloth.visible = t >= 0.88;
      this.scarfCloth.position.y = (1-scarfTime**1.65)*1.52;
      this.scarfCloth.position.z = 0.69*(1-scarfTime);
      this.scarfCloth.rotation.z = Math.sin(scarfTime*Math.PI*2)*(1-scarfTime)*0.32;
      this.scarfCloth.scale.x = 0.38+0.62*pop(t,0.91,0.67);
      const photoTime = (t-1.36)/0.78;
      this.photo.visible = photoTime>=0;
      this.photo.position.y = 0.56+1.32*dropHeight(photoTime);
      this.photo.rotation.z = 0.045+0.46*dropHeight(photoTime);
      if (before<0.81 && t>=0.81) sfx.cupSettle();
      if (before<1.40 && t>=1.40) sfx.fabric();
      if (before<1.81 && t>=1.81) sfx.pressShutter(0);
      this.ready = this.elapsed >= REVEAL_DURATION;
    }
    Object.values(this.items).forEach((item, i) => {
      this.glows[i](this.elapsed, this.ready && !item.claimed);
    });
  }
}
