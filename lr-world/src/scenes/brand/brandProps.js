// ============================================================================
// 同行者大道 · 品牌 VI 展区拆件道具（scenes/brand/brandProps.js）
// 拆件提取自 12.7 品牌区域参考，按 SCALE_SPEC.IMPORT_110_TO_125 归一化，
// 全量使用 clayHelpers 哑光软胶材质，彻底去除方形大底板与硬围栏
// ============================================================================
import * as THREE from 'three';
import { SCALE_SPEC, clayMat, roundedBoxGeo, makeSignTex } from '../clayHelpers.js';
import { canvasTexture, FONT } from '../../textures.js';

const S = SCALE_SPEC.IMPORT_110_TO_125;

function makePlaque(w, h, d, borderHex, tex) {
  const g = new THREE.Group();
  const frame = new THREE.Mesh(roundedBoxGeo(w + 0.06, h + 0.06, d, 0.03), clayMat(borderHex, 0.85));
  const face = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })
  );
  face.position.z = d * 0.5 + 0.008;
  g.add(frame, face);
  return g;
}

/** 快闪小景 A：运动能量补给水站小推车 */
export function buildEnergyWaterCartProp() {
  const group = new THREE.Group();
  group.name = 'BrandEnergyWaterCart';
  const root = new THREE.Group();
  root.scale.setScalar(S * 0.84);
  group.add(root);

  const cartBlue = 0x7BA7C2;
  const cream = 0xFAF3E3;
  const wood = 0xBE9468;

  const body = new THREE.Mesh(roundedBoxGeo(1.44, 0.76, 0.86, 0.09), clayMat(cream, 0.85));
  body.position.y = 0.62;
  const skirt = new THREE.Mesh(roundedBoxGeo(1.48, 0.30, 0.90, 0.07), clayMat(cartBlue, 0.84));
  skirt.position.y = 0.40;
  root.add(body, skirt);

  const brandTex = makeSignTex(['运动能量补给站', 'HYDRATION · 品牌位 A'], {
    w: 384, h: 156, bg: '#FFFDF7', fg: '#3F5868', fg2: '#5B8FAE', border: '#5B8FAE', fs: 38, fs2: 22, radius: 18,
  });
  const sign = makePlaque(1.12, 0.44, 0.06, 0x5E8AA6, brandTex);
  sign.position.set(0, 0.63, 0.46);
  root.add(sign);

  [-0.44, 0.44].forEach((wz) => {
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.08, 16), clayMat(wood, 0.86));
    wheel.rotation.x = Math.PI / 2;
    wheel.position.set(-0.36, 0.24, wz);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.10, 10), clayMat(cream, 0.86));
    hub.rotation.x = Math.PI / 2;
    hub.position.set(-0.36, 0.24, wz);
    root.add(wheel, hub);
  });
  [-0.30, 0.30].forEach((lz) => {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.20, 4, 8), clayMat(wood, 0.86));
    leg.position.set(0.46, 0.15, lz);
    root.add(leg);
  });
  const handle = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.62, 4, 8), clayMat(wood, 0.86));
  handle.rotation.x = Math.PI / 2;
  handle.position.set(0.80, 0.78, 0);
  root.add(handle);

  [[-0.60, -0.32], [0.60, -0.32], [-0.60, 0.32], [0.60, 0.32]].forEach(([px, pz]) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.90, 8), clayMat(wood, 0.86));
    pole.position.set(px, 1.44, pz);
    root.add(pole);
  });
  for (let i = 0; i < 5; i++) {
    const stripe = new THREE.Mesh(roundedBoxGeo(0.30, 0.20, 1.00, 0.05), clayMat(i % 2 === 0 ? cartBlue : cream, 0.84));
    stripe.position.set(-0.60 + i * 0.30, 1.94, 0);
    root.add(stripe);
  }
  [0x6BB2D6, 0xF0A35E, 0x7EC4A0, 0x6BB2D6].forEach((bc, i) => {
    const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.12, 4, 8), clayMat(bc, 0.78));
    b.position.set(-0.40 + i * 0.18, 1.12, 0.08 + (i % 2) * 0.12);
    root.add(b);
  });
  const cooler = new THREE.Mesh(roundedBoxGeo(0.40, 0.26, 0.32, 0.05), clayMat(0xE8886A, 0.82));
  cooler.position.set(0.38, 1.13, -0.06);
  const lampMat = new THREE.MeshStandardMaterial({ color: 0xFFF3C8, emissive: 0xFFB84D, emissiveIntensity: 0.15, roughness: 0.6 });
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), lampMat);
  lamp.position.set(0, 1.76, 0.40);
  root.add(cooler, lamp);

  const hit = new THREE.Mesh(new THREE.BoxGeometry(1.7, 2.1, 1.2), new THREE.MeshBasicMaterial({ visible: false }));
  hit.position.y = 1.05;
  hit.userData.brandAction = 'booth_water';
  root.add(hit);

  let popT = 0;
  group.userData.hitMesh = hit;
  group.userData.trigger = () => { popT = 0.7; lampMat.emissiveIntensity = 0.9; };
  group.userData.update = (dt) => {
    if (popT > 0) {
      popT = Math.max(0, popT - dt);
      const p = 1 - popT / 0.7;
      const jump = Math.sin(p * Math.PI * 2) * Math.exp(-p * 2.2);
      root.position.y = Math.max(0, jump * 0.22);
      root.scale.set(S * 0.84 * (1 + jump * 0.06), S * 0.84 * (1 - jump * 0.05), S * 0.84 * (1 + jump * 0.06));
    } else {
      root.position.y = 0;
      root.scale.setScalar(S * 0.84);
      lampMat.emissiveIntensity = Math.max(0.15, lampMat.emissiveIntensity - dt * 0.5);
    }
  };
  return group;
}

/** 快闪小景 B：青训营养加油箱摊位 */
export function buildNutritionSupplyBoxProp() {
  const group = new THREE.Group();
  group.name = 'BrandNutritionSupplyBox';
  const root = new THREE.Group();
  root.scale.setScalar(S * 0.84);
  group.add(root);

  const honey = 0xE7B860;
  const milk = 0xFBF5E6;
  const wood = 0xBD9264;

  const crate = new THREE.Mesh(roundedBoxGeo(1.34, 0.72, 0.82, 0.08), clayMat(honey, 0.84));
  crate.position.y = 0.36;
  const counter = new THREE.Mesh(roundedBoxGeo(1.42, 0.10, 0.90, 0.04), clayMat(wood, 0.86));
  counter.position.y = 0.75;
  root.add(crate, counter);

  const lidTex = makeSignTex(['青训营养加油箱', 'NUTRITION · 品牌位 B'], {
    w: 384, h: 156, bg: '#FFFDF6', fg: '#5E4826', fg2: '#C88928', border: '#DDA23E', fs: 38, fs2: 22, radius: 18,
  });
  const backBoard = makePlaque(1.22, 0.54, 0.08, honey, lidTex);
  backBoard.position.set(0, 1.15, -0.34);
  backBoard.rotation.x = 0.12;
  root.add(backBoard);

  [-0.34, -0.10, 0.14].forEach((mx, i) => {
    const carton = new THREE.Mesh(roundedBoxGeo(0.17, 0.24, 0.17, 0.03), clayMat(milk, 0.85));
    carton.position.set(mx, 0.92, 0.05);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.10, 4), clayMat(i === 1 ? 0x7BA7C2 : 0xE27D60, 0.82));
    roof.rotation.y = Math.PI / 4;
    roof.position.set(mx, 1.09, 0.05);
    root.add(carton, roof);
  });
  const basket = new THREE.Mesh(roundedBoxGeo(0.32, 0.14, 0.26, 0.04), clayMat(0xA47B51, 0.86));
  basket.position.set(0.42, 0.87, 0.08);
  root.add(basket);
  [[-0.06, 0.04], [0.06, 0.04], [0, -0.05]].forEach(([ax, az]) => {
    const fruit = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), clayMat(0xDF6852, 0.80));
    fruit.position.set(0.42 + ax, 0.96, 0.08 + az);
    root.add(fruit);
  });

  const hit = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.7, 1.1), new THREE.MeshBasicMaterial({ visible: false }));
  hit.position.y = 0.85;
  hit.userData.brandAction = 'booth_nutrition';
  root.add(hit);

  let popT = 0;
  group.userData.hitMesh = hit;
  group.userData.trigger = () => { popT = 0.7; };
  group.userData.update = (dt) => {
    if (popT > 0) {
      popT = Math.max(0, popT - dt);
      const p = 1 - popT / 0.7;
      const b = Math.sin(p * Math.PI * 2) * Math.exp(-p * 2);
      root.position.y = Math.max(0, b * 0.20);
      backBoard.rotation.x = 0.12 - b * 0.22;
    } else {
      root.position.y = 0;
      backBoard.rotation.x = 0.12;
    }
  };
  return group;
}

/** 快闪小景 C：科技拍照打卡框 & 三脚架迷你相机 */
export function buildTechPhotoFrameBoothProp() {
  const group = new THREE.Group();
  group.name = 'BrandTechPhotoBooth';
  const root = new THREE.Group();
  root.scale.setScalar(S * 0.82);
  group.add(root);

  const slateBlue = 0x4A6B94;
  const cream = 0xFAF4E6;
  const gold = 0xE6B455;

  const base = new THREE.Mesh(roundedBoxGeo(1.68, 0.14, 0.78, 0.06), clayMat(slateBlue, 0.84));
  base.position.y = 0.07;
  const leftCol = new THREE.Mesh(roundedBoxGeo(0.20, 1.88, 0.18, 0.06), clayMat(cream, 0.85));
  leftCol.position.set(-0.64, 1.06, -0.10);
  const rightCol = leftCol.clone();
  rightCol.position.x = 0.64;
  const topBar = new THREE.Mesh(roundedBoxGeo(1.50, 0.26, 0.20, 0.07), clayMat(slateBlue, 0.84));
  topBar.position.set(0, 1.96, -0.10);
  const bottomBar = new THREE.Mesh(roundedBoxGeo(1.48, 0.42, 0.20, 0.06), clayMat(cream, 0.85));
  bottomBar.position.set(0, 0.34, -0.10);
  root.add(base, leftCol, rightCol, topBar, bottomBar);

  const frameTex = makeSignTex(['科技影像打卡站', '10TH MOMENT · 品牌位 C'], {
    w: 384, h: 112, bg: '#4A6B94', fg: '#F5C76B', fg2: '#DCE8F5', border: '#F5C76B', fs: 32, fs2: 20, radius: 14,
  });
  const plaque = makePlaque(1.32, 0.34, 0.05, slateBlue, frameTex);
  plaque.position.set(0, 0.34, 0.02);
  const starBadge = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.07, 14), clayMat(gold, 0.74));
  starBadge.rotation.x = Math.PI / 2;
  starBadge.position.set(0.62, 1.98, 0.02);
  root.add(plaque, starBadge);

  // 三脚架小相机
  const cam = new THREE.Group();
  cam.position.set(0, 0, 0.76);
  [-0.20, 0, 0.20].forEach((ang, i) => {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.024, 0.52, 4, 6), clayMat(0xCAA06E, 0.86));
    leg.position.set(Math.sin(ang * 1.6) * 0.13, 0.28, i === 1 ? 0.13 : -0.08);
    leg.rotation.set(i === 1 ? -0.24 : 0.16, 0, -ang * 0.85);
    cam.add(leg);
  });
  const camBody = new THREE.Mesh(roundedBoxGeo(0.30, 0.22, 0.20, 0.04), clayMat(0x364E70, 0.82));
  camBody.position.y = 0.62;
  const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.12, 12), clayMat(gold, 0.74));
  lens.rotation.x = Math.PI / 2;
  lens.position.set(0, 0.62, -0.13);
  const flashMat = new THREE.MeshStandardMaterial({ color: 0xFFFDF5, emissive: 0xFFF3B8, emissiveIntensity: 0.12, roughness: 0.6 });
  const flash = new THREE.Mesh(roundedBoxGeo(0.10, 0.06, 0.05, 0.02), flashMat);
  flash.position.set(0.07, 0.76, -0.05);
  cam.add(camBody, lens, flash);
  root.add(cam);

  const hit = new THREE.Mesh(new THREE.BoxGeometry(1.8, 2.2, 1.5), new THREE.MeshBasicMaterial({ visible: false }));
  hit.position.set(0, 1.1, 0.2);
  hit.userData.brandAction = 'booth_photo';
  root.add(hit);

  let flashT = 0;
  group.userData.hitMesh = hit;
  group.userData.trigger = () => { flashT = 0.65; };
  group.userData.update = (dt) => {
    if (flashT > 0) {
      flashT = Math.max(0, flashT - dt);
      const p = 1 - flashT / 0.65;
      flashMat.emissiveIntensity = p < 0.28 ? 2.2 : 0.25;
      root.position.y = Math.max(0, Math.sin(p * Math.PI) * 0.15);
    } else {
      flashMat.emissiveIntensity = 0.12;
      root.position.y = 0;
    }
  };
  return group;
}

/** 快闪小景 D：绿茵装备纪念小亭（含软胶金靴展台） */
export function buildGearPopUpKioskProp() {
  const group = new THREE.Group();
  group.name = 'BrandGearKiosk';
  const root = new THREE.Group();
  root.scale.setScalar(S * 0.84);
  group.add(root);

  const sage = 0x7E9C82;
  const cream = 0xF9F2E3;
  const wood = 0xBD9368;

  const base = new THREE.Mesh(roundedBoxGeo(1.38, 0.70, 0.82, 0.08), clayMat(cream, 0.86));
  base.position.y = 0.35;
  const brandTex = makeSignTex(['绿茵装备纪念亭', 'SPORTS GEAR · 品牌位 D'], {
    w: 384, h: 144, bg: '#7E9C82', fg: '#FFFDF7', fg2: '#EDF5EC', border: '#F2C866', fs: 34, fs2: 20, radius: 18,
  });
  const plaque = makePlaque(1.12, 0.42, 0.05, sage, brandTex);
  plaque.position.set(0, 0.38, 0.43);
  root.add(base, plaque);

  [[-0.56, -0.30], [0.56, -0.30], [-0.56, 0.30], [0.56, 0.30]].forEach(([px, pz]) => {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.12, 8), clayMat(wood, 0.86));
    p.position.set(px, 1.26, pz);
    root.add(p);
  });
  const roof = new THREE.Mesh(roundedBoxGeo(1.54, 0.22, 0.98, 0.07), clayMat(sage, 0.84));
  roof.position.y = 1.90;
  root.add(roof);

  // 旋转软胶金靴展台
  const boot = new THREE.Group();
  boot.position.set(-0.24, 0.78, 0.04);
  const pad = new THREE.Mesh(roundedBoxGeo(0.44, 0.08, 0.30, 0.03), clayMat(0x463B32, 0.85));
  const shoeFoot = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.17, 6, 10), clayMat(0xE8AD45, 0.72));
  shoeFoot.rotation.z = Math.PI / 2;
  shoeFoot.position.set(0.03, 0.13, 0);
  const shoeCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.13, 10), clayMat(0xE8AD45, 0.72));
  shoeCollar.position.set(-0.07, 0.18, 0);
  boot.add(pad, shoeFoot, shoeCollar);
  const cupBase = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.08, 10), clayMat(0x463B32, 0.85));
  cupBase.position.set(0.30, 0.76, 0.04);
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.06, 0.22, 12), clayMat(0xEAE5DA, 0.82));
  cup.position.set(0.30, 0.92, 0.04);
  root.add(boot, cupBase, cup);

  const hit = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.1, 1.1), new THREE.MeshBasicMaterial({ visible: false }));
  hit.position.y = 1.05;
  hit.userData.brandAction = 'booth_gear';
  root.add(hit);

  let popT = 0;
  group.userData.hitMesh = hit;
  group.userData.trigger = () => { popT = 0.75; };
  group.userData.update = (dt, elapsed) => {
    boot.rotation.y = Math.sin(elapsed * 1.6) * 0.28;
    if (popT > 0) {
      popT = Math.max(0, popT - dt);
      const p = 1 - popT / 0.75;
      root.position.y = Math.max(0, Math.sin(p * Math.PI * 2) * Math.exp(-p * 2) * 0.18);
      boot.rotation.y += p * Math.PI * 2;
    } else {
      root.position.y = 0;
    }
  };
  return group;
}

/** 十周年画师木画架（点击切换 3 张十周年 VI 手稿！） */
export function buildArtistEaselProp() {
  const group = new THREE.Group();
  group.name = 'TenthVIArtistEasel';
  const root = new THREE.Group();
  root.scale.setScalar(S * 0.88);
  group.add(root);

  const wood = clayMat(0xC29566, 0.85);
  [-0.30, 0.30].forEach((lx) => {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.034, 1.48, 4, 8), wood);
    leg.position.set(lx * 0.75, 0.76, 0.08);
    leg.rotation.set(-0.14, 0, lx * 0.16);
    root.add(leg);
  });
  const backLeg = new THREE.Mesh(new THREE.CapsuleGeometry(0.034, 1.44, 4, 8), wood);
  backLeg.position.set(0, 0.72, -0.32);
  backLeg.rotation.x = 0.34;
  const tray = new THREE.Mesh(roundedBoxGeo(1.12, 0.07, 0.15, 0.025), wood);
  tray.position.set(0, 0.66, 0.14);
  tray.rotation.x = -0.14;
  root.add(backLeg, tray);

  const sketches = [
    { title: '手稿 A · 醒狮十载徽章', l1: '10TH VI 手稿 #01', l2: '东方醒狮 × 少年十载', bg: '#FFFDF5', fg: '#D85343', bd: '#F0BE5B' },
    { title: '手稿 B · 青绿潮玩星轨', l1: '10TH VI 手稿 #02', l2: '青绿山水 × 罗马数字 X', bg: '#F6FBF8', fg: '#548C7E', bd: '#7EB9AA' },
    { title: '手稿 C · 2017-2027 金盾', l1: '10TH VI 手稿 #03', l2: '2017–2027 荣耀金盾徽', bg: '#FFFBF0', fg: '#C88928', bd: '#E5AB47' },
  ];
  const sketchTexes = sketches.map((sk) => makeSignTex([sk.l1, sk.l2], {
    w: 520, h: 290, bg: sk.bg, fg: sk.fg, fg2: '#6A5B4B', border: sk.bd, fs: 46, fs2: 26, radius: 20,
  }));

  let sketchIdx = 0;
  const boardGroup = new THREE.Group();
  boardGroup.position.set(0, 1.06, 0.10);
  boardGroup.rotation.x = -0.14;
  const frame = new THREE.Mesh(roundedBoxGeo(1.14, 0.70, 0.07, 0.03), clayMat(0xF5EDE0, 0.86));
  const faceMat = new THREE.MeshBasicMaterial({ map: sketchTexes[0], toneMapped: false });
  const face = new THREE.Mesh(new THREE.PlaneGeometry(1.04, 0.60), faceMat);
  face.position.z = 0.04;
  boardGroup.add(frame, face);
  root.add(boardGroup);

  const hit = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.6, 0.8), new THREE.MeshBasicMaterial({ visible: false }));
  hit.position.y = 0.85;
  hit.userData.brandAction = 'easel';
  root.add(hit);

  let flipT = 0;
  group.userData.hitMesh = hit;
  group.userData.nextSketch = () => {
    sketchIdx = (sketchIdx + 1) % sketchTexes.length;
    faceMat.map = sketchTexes[sketchIdx];
    faceMat.needsUpdate = true;
    flipT = 0.45;
    return sketches[sketchIdx].title;
  };
  group.userData.update = (dt) => {
    if (flipT > 0) {
      flipT = Math.max(0, flipT - dt);
      const p = 1 - flipT / 0.45;
      boardGroup.scale.setScalar(1 + Math.sin(p * Math.PI) * 0.12);
    } else {
      boardGroup.scale.setScalar(1);
    }
  };
  return group;
}

/** 圆润软胶小狮子吉祥物雕塑台（款 A 正红醒狮 / 款 B 青绿潮玩） */
export function buildLionMascotProp(variant = 'A') {
  const group = new THREE.Group();
  const isRed = variant === 'A';
  group.name = isRed ? 'LionMascotA' : 'LionMascotB';
  const root = new THREE.Group();
  root.scale.setScalar(S * 0.88);
  group.add(root);

  const mainHex = isRed ? 0xD95343 : 0x6AA395;
  const maneHex = isRed ? 0xCE4335 : 0x548C7E;
  const accentHex = isRed ? 0xF2C265 : 0xDF8366;
  const faceHex = isRed ? 0xFCE5C7 : 0xEAF5F0;
  const pedHex = isRed ? 0xF6EDE0 : 0xE6F0EC;

  const pedBase = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.60, 0.12, 20), clayMat(0xD8CEBC, 0.88));
  pedBase.position.y = 0.06;
  const pedCol = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.50, 0.20, 20), clayMat(pedHex, 0.86));
  pedCol.position.y = 0.22;
  root.add(pedBase, pedCol);

  const tagTex = makeSignTex([isRed ? '醒狮款 A · 正红' : '潮玩款 B · 青绿'], {
    w: 280, h: 84, bg: isRed ? '#D95343' : '#548C7E', fg: '#FFFDF8', border: '#F2C265', fs: 28, radius: 14,
  });
  const plaque = makePlaque(0.66, 0.20, 0.04, isRed ? 0xB83D30 : 0x457569, tagTex);
  plaque.position.set(0, 0.20, 0.48);
  root.add(plaque);

  const lionRoot = new THREE.Group();
  lionRoot.position.y = 0.32;
  root.add(lionRoot);

  [-0.12, 0.12].forEach((fx) => {
    const foot = new THREE.Mesh(roundedBoxGeo(0.14, 0.11, 0.18, 0.04), clayMat(mainHex, 0.84));
    foot.position.set(fx, 0.055, 0.04);
    lionRoot.add(foot);
  });
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.19, 0.18, 6, 14), clayMat(mainHex, 0.84));
  torso.position.y = 0.27;
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), clayMat(accentHex, 0.82));
  belly.scale.set(0.95, 1.05, 0.45);
  belly.position.set(0, 0.27, 0.14);
  lionRoot.add(torso, belly);

  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.17, -0.17);
  const tStem = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.20, 4, 8), clayMat(mainHex, 0.84));
  tStem.position.set(0, 0.11, -0.09);
  tStem.rotation.x = -0.75;
  const tTuft = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), clayMat(accentHex, 0.82));
  tTuft.position.set(0, 0.21, -0.18);
  tailPivot.add(tStem, tTuft);
  lionRoot.add(tailPivot);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.46, 0);
  lionRoot.add(headPivot);

  const faceSphere = new THREE.Mesh(new THREE.SphereGeometry(0.25, 16, 14), clayMat(faceHex, 0.84));
  faceSphere.position.y = 0.22;
  headPivot.add(faceSphere);

  for (let i = 0; i < 10; i++) {
    const ang = (i / 10) * Math.PI * 2;
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), clayMat(i % 2 === 0 ? maneHex : mainHex, 0.84));
    puff.position.set(Math.cos(ang) * 0.24, 0.23 + Math.sin(ang) * 0.23, -0.04);
    headPivot.add(puff);
  }
  [-0.20, 0.20].forEach((ex) => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), clayMat(accentHex, 0.82));
    ear.position.set(ex, 0.44, 0.04);
    headPivot.add(ear);
  });
  [-0.09, 0.09].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.034, 8, 8), clayMat(0x312621, 0.6));
    eye.position.set(ex, 0.26, 0.225);
    const blush = new THREE.Mesh(new THREE.SphereGeometry(0.034, 8, 8), clayMat(0xEE8B7E, 0.84));
    blush.position.set(ex * 1.5, 0.20, 0.215);
    headPivot.add(eye, blush);
  });
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), clayMat(0x4B342C, 0.7));
  nose.position.set(0, 0.21, 0.255);
  headPivot.add(nose);

  const hit = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 1.35, 12), new THREE.MeshBasicMaterial({ visible: false }));
  hit.position.y = 0.68;
  hit.userData.brandAction = isRed ? 'lion_a' : 'lion_b';
  root.add(hit);

  let happyT = 0;
  group.userData.hitMesh = hit;
  group.userData.triggerHappy = () => { happyT = 1.65; };
  group.userData.update = (dt, elapsed) => {
    tailPivot.rotation.y = Math.sin(elapsed * 2.6 + (isRed ? 0 : 1.5)) * 0.22;
    headPivot.rotation.z = Math.sin(elapsed * 1.5 + (isRed ? 0 : 2.1)) * 0.04;
    if (happyT > 0) {
      happyT = Math.max(0, happyT - dt);
      const t = 1.65 - happyT;
      const env = Math.min(1, happyT * 1.8);
      headPivot.rotation.x = Math.sin(t * 15) * 0.34 * env;
      tailPivot.rotation.y = Math.sin(t * 22) * 0.78 * env;
      lionRoot.position.y = 0.32 + Math.abs(Math.sin(t * 9.5)) * 0.11 * env;
    } else {
      headPivot.rotation.x = 0;
      lionRoot.position.y = 0.32;
    }
  };
  return group;
}
