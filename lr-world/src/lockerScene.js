// 球队温馨更衣室场景：蜡笔木纹底块触发 → 14 组积木式微缩家具 0→1 有节奏生长 + 视角微调 + 柜门/台灯互动
import * as THREE from 'three';
import { crayonShadowTexture, downArrowTexture, canvasTexture } from './textures.js';
import { tex, loadAspect } from './world.js';
import { sfx } from './audio.js';

function easeOutBack(x) {
  const c1 = 1.85, c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}
function easeOutElastic(x) {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  return Math.pow(2, -9 * x) * Math.sin((x * 10 - 0.75) * (2 * Math.PI / 3)) + 1;
}
function easeOutBounce(x) {
  const n1 = 7.5625, d1 = 2.75;
  if (x < 1 / d1) return n1 * x * x;
  if (x < 2 / d1) return n1 * (x -= 1.5 / d1) * x + 0.75;
  if (x < 2.5 / d1) return n1 * (x -= 2.25 / d1) * x + 0.9375;
  return n1 * (x -= 2.625 / d1) * x + 0.984375;
}

function roundedBoxGeo(w, h, d, r = 0.05) {
  const rad = Math.min(r, w * 0.42, h * 0.42, d * 0.42);
  const shape = new THREE.Shape();
  const x = -w / 2 + rad, y = -h / 2 + rad;
  const iw = w - rad * 2, ih = h - rad * 2;
  shape.moveTo(x, y - rad);
  shape.lineTo(x + iw, y - rad);
  shape.quadraticCurveTo(x + iw + rad, y - rad, x + iw + rad, y);
  shape.lineTo(x + iw + rad, y + ih);
  shape.quadraticCurveTo(x + iw + rad, y + ih + rad, x + iw, y + ih + rad);
  shape.lineTo(x, y + ih + rad);
  shape.quadraticCurveTo(x - rad, y + ih + rad, x - rad, y + ih);
  shape.lineTo(x - rad, y);
  shape.quadraticCurveTo(x - rad, y - rad, x, y - rad);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.01, d - rad * 2),
    bevelEnabled: true, bevelThickness: rad, bevelSize: rad,
    bevelSegments: 3, curveSegments: 4,
  });
  geo.center();
  return geo;
}

function makeWoodTex() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512;
  const ctx = c.getContext('2d');
  const planks = 12, pw = 512 / planks;
  const cols = ['#EBC388', '#E5B97C', '#EFCA92', '#E0B274'];
  for (let i = 0; i < planks; i++) {
    ctx.fillStyle = cols[i % cols.length];
    ctx.fillRect(i * pw, 0, pw + 1, 512);
    ctx.strokeStyle = 'rgba(168, 118, 68, 0.28)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(i * pw, 0); ctx.lineTo(i * pw, 512); ctx.stroke();
  }
  return canvasTexture(c);
}

function makeTurfRugTex() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 384;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#97CC9E'; ctx.fillRect(0, 0, 512, 384);
  for (let i = 0; i < 8; i += 2) {
    ctx.fillStyle = '#8CC395'; ctx.fillRect(i * 64, 0, 64, 384);
  }
  ctx.strokeStyle = '#EEF7EF'; ctx.lineWidth = 6;
  const m = 26;
  ctx.strokeRect(m, m, 512 - m * 2, 384 - m * 2);
  ctx.beginPath(); ctx.moveTo(256, m); ctx.lineTo(256, 384 - m); ctx.stroke();
  ctx.beginPath(); ctx.arc(256, 192, 58, 0, Math.PI * 2); ctx.stroke();
  return canvasTexture(c);
}

function makeTacticsTex() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 320;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#F5F8F2'; ctx.fillRect(0, 0, 512, 320);
  ctx.fillStyle = '#82BC8F'; ctx.fillRect(20, 20, 472, 280);
  ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 4;
  ctx.strokeRect(20, 20, 472, 280);
  ctx.beginPath(); ctx.moveTo(256, 20); ctx.lineTo(256, 300); ctx.stroke();
  ctx.beginPath(); ctx.arc(256, 160, 42, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#FFE46B'; ctx.lineWidth = 5;
  [[275, 130, 348, 108], [275, 200, 350, 218], [185, 95, 260, 125]].forEach(([x1, y1, x2, y2]) => {
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  });
  const dot = (x, y, col) => {
    ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, 13, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 3; ctx.stroke();
  };
  [[110, 160], [185, 95], [185, 225], [275, 130], [275, 200]].forEach(p => dot(p[0], p[1], '#5D88CC'));
  [[410, 160], [330, 90], [330, 230]].forEach(p => dot(p[0], p[1], '#DE6458'));
  return canvasTexture(c);
}

function makeClockTex() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#FCF7EC'; ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.strokeStyle = '#6E665C'; ctx.lineWidth = i % 3 === 0 ? 5 : 3;
    ctx.beginPath();
    ctx.moveTo(128 + Math.cos(a) * 90, 128 + Math.sin(a) * 90);
    ctx.lineTo(128 + Math.cos(a) * 106, 128 + Math.sin(a) * 106);
    ctx.stroke();
  }
  ctx.strokeStyle = '#3B3632'; ctx.lineCap = 'round'; ctx.lineWidth = 9;
  ctx.beginPath(); ctx.moveTo(128, 128); ctx.lineTo(128, 62); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(128, 128); ctx.lineTo(176, 140); ctx.stroke();
  return canvasTexture(c);
}

function makeJerseyTex(numStr = '9') {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  // 吕孟洋同款浅蓝白竖条纹球衣！
  ctx.fillStyle = '#7EB2E4'; ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = '#F9FBFE';
  for (let x = 24; x < 256; x += 52) ctx.fillRect(x, 0, 22, 256);
  ctx.fillStyle = '#365880';
  ctx.font = 'bold 90px sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(numStr, 128, 134);
  return canvasTexture(c);
}

function makePennantTex(accent) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#FAF3E3'; ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = accent;
  ctx.beginPath(); ctx.moveTo(68, 48); ctx.lineTo(188, 48); ctx.lineTo(188, 152); ctx.lineTo(128, 212); ctx.lineTo(68, 152); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#F4C752';
  ctx.beginPath(); ctx.arc(128, 120, 24, 0, Math.PI * 2); ctx.fill();
  return canvasTexture(c);
}

export class LockerScene {
  constructor(scene, world, cx = -10.5, cz = 6.5) {
    this.scene = scene;
    this.world = world;
    this.cx = cx;
    this.cz = cz;
    this.scale = 0.72;

    this.root = new THREE.Group();
    this.root.position.set(cx, 0, cz);
    scene.add(this.root);

    this.house = new THREE.Group();
    this.house.scale.setScalar(this.scale);
    this.house.position.y = 0.08;
    this.root.add(this.house);

    this.state = 'dormant'; // dormant | building | ready
    this.buildTime = 0;
    this.buildSpeed = 1.0;
    this.time = 0;
    this.groups = [];
    this.clickables = [];
    // 初始球衣柜门关闭（待玩家探索发现并向外拉开领取球衣！）
    this.lockerOpen = false;
    this.lockerAngle = 0.0;
    this.jerseyClaimed = false;
    this.lingerTime = 0;
    this.hintShownSfx = false;
    this.lampOn = true;
    this.colliders = [];
  }

  toWorld(lx, ly, lz) {
    return new THREE.Vector3(this.cx + lx * this.scale, 0.08 + ly * this.scale, this.cz + lz * this.scale);
  }

  get standSpot() { return new THREE.Vector3(this.cx - 0.65, 0, this.cz + 0.85); }
  // 吕孟洋近身打开中间球衣柜门时的精确站位（正对门把手且避开向外弹开的门扇弧线）
  get lockerFrontSpot() { return new THREE.Vector3(this.cx - 0.42 * this.scale, 0, this.cz - 1.32 * this.scale); }
  // 球衣柜内部中心的世界坐标（用于计算球衣飞向屏幕中央的起点投影）
  get jerseyWorldPos() { return this.toWorld(-0.33, 1.05, -2.45); }
  get focusTarget() { return new THREE.Vector3(this.cx - 0.05, 0.78, this.cz - 0.35); }

  async init() {
    // 1. 地面蜡笔木地板底块（未触发前平铺在方格纸上，微提浓不透明度让色彩温暖饱满）
    const asp = await loadAspect('patch_locker');
    const patchW = 6.8;
    const patchMat = new THREE.MeshBasicMaterial({
      map: tex('patch_locker'), transparent: true, depthWrite: false, toneMapped: false,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    });
    const patchMesh = new THREE.Mesh(new THREE.PlaneGeometry(patchW, patchW / asp), patchMat);
    patchMesh.rotation.x = -Math.PI / 2;
    patchMesh.position.set(0, 0.003, 0);
    patchMesh.renderOrder = 3;
    patchMesh.userData.isCrayonPad = true;
    this.root.add(patchMesh);

    // 2. 未触发前轻轻上下浮动的手绘小箭头 ⇩
    this.portalArrow = new THREE.Sprite(new THREE.SpriteMaterial({
      map: downArrowTexture(), transparent: true, depthTest: false, toneMapped: false,
    }));
    this.portalArrow.scale.set(0.56, 0.62, 1);
    this.portalArrow.position.set(0, 1.35, 0);
    this.portalArrow.renderOrder = 45;
    this.root.add(this.portalArrow);

    this.portalHit = new THREE.Mesh(
      new THREE.CylinderGeometry(2.5, 2.5, 1.6, 16),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    this.portalHit.position.set(0, 0.8, 0);
    this.root.add(this.portalHit);

    // 3. 生长时铺开的底部蜡笔阴影垫
    this.crayonShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(5.6, 5.6),
      new THREE.MeshBasicMaterial({
        map: crayonShadowTexture(28), transparent: true, depthWrite: false, opacity: 0, toneMapped: false,
        polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3,
      })
    );
    this.crayonShadow.rotation.x = -Math.PI / 2;
    this.crayonShadow.position.set(0.15, 0.005, -0.1);
    this.crayonShadow.renderOrder = 4;
    this.crayonShadow.userData.isCrayonPad = true;
    this.root.add(this.crayonShadow);

    // 4. 构建敞开式哑光黏土微缩更衣室家具（仅保留左后背墙，右侧全敞开不遮挡探索人物）
    this.buildRooms();
    this.buildHintPrism();
    this.applyTimeline(0, false);

    // 家具与后墙防穿模碰撞体（仅在更衣室生长完成后启用，留出中间宽敞绿茵走廊）
    const S = this.scale;
    const boxBack = { minX: this.cx - 3.1 * S, maxX: this.cx + 3.1 * S, minZ: this.cz - 3.3 * S, maxZ: this.cz - 2.08 * S, enabled: false };
    const boxBench = { minX: this.cx - 2.22 * S, maxX: this.cx - 1.48 * S, minZ: this.cz - 0.42 * S, maxZ: this.cz + 1.52 * S, enabled: false };
    const boxConsole = { minX: this.cx - 0.36 * S, maxX: this.cx + 2.05 * S, minZ: this.cz + 1.98 * S, maxZ: this.cz + 2.78 * S, enabled: false };
    const cirStand = { x: this.cx + 2.18 * S, z: this.cz - 2.28 * S, r: 0.56 * S, enabled: false };
    this.world.boxes.push(boxBack, boxBench, boxConsole);
    this.world.circles.push(cirStand);
    this.colliders = [boxBack, boxBench, boxConsole, cirStand];
  }

  buildRooms() {
    const clay = (hex, rough = 0.84, metal = 0.0) =>
      new THREE.MeshStandardMaterial({ color: hex, roughness: rough, metalness: metal });

    const M = {
      wallCream: clay(0xF7EFE2, 0.90),
      wallYellow: clay(0xF6D36E, 0.88),
      cutaway: clay(0xFBF8F1, 0.90),
      woodFloor: new THREE.MeshStandardMaterial({ map: makeWoodTex(), roughness: 0.82 }),
      turf: new THREE.MeshStandardMaterial({ map: makeTurfRugTex(), roughness: 0.90 }),
      tactics: new THREE.MeshStandardMaterial({ map: makeTacticsTex(), roughness: 0.72 }),
      clockFace: new THREE.MeshStandardMaterial({ map: makeClockTex(), roughness: 0.76 }),
      pennant1: new THREE.MeshStandardMaterial({ map: makePennantTex('#6B8EC6'), roughness: 0.82 }),
      pennant2: new THREE.MeshStandardMaterial({ map: makePennantTex('#D66558'), roughness: 0.82 }),
      jersey: new THREE.MeshStandardMaterial({ map: makeJerseyTex('9'), roughness: 0.78 }),
      blue: clay(0x6B8EC6, 0.82),
      blueDark: clay(0x5273A8, 0.84),
      blueLight: clay(0x8FAEDF, 0.80),
      yellow: clay(0xF5CB5E, 0.78),
      curtain: clay(0xFBE99E, 0.88),
      woodHoney: clay(0xD8A26A, 0.82),
      woodDark: clay(0xB27C4C, 0.84),
      orangeShelf: clay(0xF5A864, 0.80),
      coralRed: clay(0xCB4B40, 0.72),
      charcoal: clay(0x6E6A66, 0.82),
      cream: clay(0xFAF5EB, 0.84),
      gold: clay(0xECB948, 0.45, 0.25),
      leaf: clay(0x66AF58, 0.78),
      terracotta: clay(0xC47E50, 0.86),
      mint: clay(0x82CEBA, 0.78),
      cone: clay(0xEE8040, 0.76),
      sky: new THREE.MeshBasicMaterial({ color: 0xFAF3E0, toneMapped: false }),
    };

    const addM = (parent, geo, mat, pos = [0, 0, 0], rot = [0, 0, 0], scl = [1, 1, 1]) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(...pos); m.rotation.set(...rot); m.scale.set(...scl);
      parent.add(m);
      return m;
    };

    const regGroup = (id, pivot, delay, duration, effect, slideDir) => {
      const g = new THREE.Group();
      g.position.set(...pivot);
      this.house.add(g);
      const item = {
        id, group: g,
        basePos: new THREE.Vector3(...pivot),
        slideDir: new THREE.Vector3(...slideDir),
        delay, duration, effect, sfxPlayed: false,
      };
      this.groups.push(item);
      return g;
    };

    const markClick = (obj, kind) => {
      obj.traverse((ch) => {
        if (ch.isMesh) { ch.userData.lockerAction = kind; this.clickables.push(ch); }
      });
    };

    // 按节拍从底到顶、从背墙到软装依次展开（右侧全敞开，绝不遮挡人物）
    // 1. 木纹地板底座
    const gFloor = regGroup('floor', [0, 0, 0], 0.00, 0.58, 'rise', [0, -1, 0]);
    addM(gFloor, new THREE.BoxGeometry(6.14, 0.06, 6.14), M.cutaway, [0, -0.03, -0.07]);
    addM(gFloor, new THREE.BoxGeometry(6.0, 0.04, 6.0), M.woodFloor, [0, 0.01, 0]);

    // 2. 奶油左后墙（右侧已敞开，顶边与地板齐平）
    const gWallL = regGroup('wallL', [0, 0, -3.08], 0.30, 0.55, 'rise', [0, 0, -1]);
    addM(gWallL, new THREE.BoxGeometry(6.0, 3.5, 0.16), M.wallCream, [0, 1.75, 0]);
    addM(gWallL, new THREE.BoxGeometry(6.04, 0.05, 0.18), M.cutaway, [0, 3.52, -0.01]);

    // 3. 室内迷你绿茵地垫
    const gTurf = regGroup('turf', [-0.15, 0.03, 0.25], 0.62, 0.50, 'pop', [0, 0, 1]);
    addM(gTurf, new THREE.BoxGeometry(3.1, 0.04, 2.2), M.turf);

    // 5. 三联蓝色球衣柜（中间敞开挂着吕孟洋蓝白竖条纹球衣！）
    const gLockers = regGroup('lockers', [-0.33, 0, -2.55], 1.18, 0.68, 'clatter', [0, 0, -1]);
    const lW = 0.88, lH = 1.92, lD = 0.72;
    for (let i = 0; i < 3; i++) {
      const lx = (i - 1) * (lW + 0.04);
      const lg = new THREE.Group(); lg.position.set(lx, 0, 0); gLockers.add(lg);
      if (i === 1) {
        addM(lg, roundedBoxGeo(lW, lH, 0.06, 0.02), M.blueDark, [0, lH / 2, -lD / 2 + 0.03]);
        addM(lg, roundedBoxGeo(0.06, lH, lD, 0.02), M.blue, [-lW / 2 + 0.03, lH / 2, 0]);
        addM(lg, roundedBoxGeo(0.06, lH, lD, 0.02), M.blue, [lW / 2 - 0.03, lH / 2, 0]);
        addM(lg, roundedBoxGeo(lW, 0.08, lD, 0.03), M.blue, [0, lH - 0.04, 0]);
        addM(lg, roundedBoxGeo(lW, 0.10, lD, 0.03), M.blue, [0, 0.05, 0]);
        addM(lg, roundedBoxGeo(lW - 0.12, 0.05, lD - 0.12, 0.02), M.cream, [0, 1.48, 0]);
        this.jerseyMesh = addM(lg, new THREE.BoxGeometry(0.44, 0.56, 0.12), M.jersey, [0, 1.02, -0.02]);
        this.jerseyMesh.visible = !this.jerseyClaimed;
        addM(lg, roundedBoxGeo(0.45, 0.14, 0.36, 0.04), M.yellow, [0, 1.58, 0]);
        this.doorHinge = new THREE.Group();
        this.doorHinge.position.set(lW / 2 - 0.03, lH / 2, lD / 2);
        this.doorHinge.rotation.y = this.lockerAngle;
        lg.add(this.doorHinge);
        addM(this.doorHinge, roundedBoxGeo(lW - 0.04, lH - 0.08, 0.06, 0.025), M.blueLight, [-(lW - 0.04) / 2, 0, 0]);
        addM(this.doorHinge, roundedBoxGeo(0.05, 0.22, 0.07, 0.02), M.yellow, [-(lW - 0.18), 0, 0.04]);
        // 加大一点球衣柜点击热区，方便手账斜视角轻松点中
        const doorHit = addM(lg, new THREE.BoxGeometry(lW + 0.18, lH + 0.15, lD + 0.24), new THREE.MeshBasicMaterial({ visible: false }), [0, lH / 2, 0.08]);
        doorHit.userData.lockerAction = 'door';
        this.clickables.push(doorHit);
        markClick(lg, 'door');
      } else {
        addM(lg, roundedBoxGeo(lW, lH, lD, 0.05), M.blue, [0, lH / 2, 0]);
        addM(lg, roundedBoxGeo(lW - 0.12, lH - 0.16, 0.05, 0.025), M.blueLight, [0, lH / 2, lD / 2 + 0.01]);
        addM(lg, roundedBoxGeo(0.24, 0.11, 0.03, 0.01), M.cream, [0, 1.18, lD / 2 + 0.03]);
        addM(lg, roundedBoxGeo(0.05, 0.22, 0.06, 0.02), M.yellow, [-0.28, 0.96, lD / 2 + 0.04]);
      }
    }
    const bagG = new THREE.Group(); bagG.position.set(-0.94, lH + 0.19, 0.03); bagG.rotation.y = 0.18; gLockers.add(bagG);
    addM(bagG, roundedBoxGeo(0.68, 0.35, 0.38, 0.12), M.coralRed);
    addM(bagG, roundedBoxGeo(0.14, 0.37, 0.40, 0.03), M.cream);

    // 6. 战术板、小队旗与圆挂钟
    const gDecor = regGroup('decor', [-0.6, 2.62, -2.96], 1.54, 0.52, 'pop', [0, 0, -1]);
    const clkG = new THREE.Group(); clkG.position.set(-1.82, 0.04, 0); gDecor.add(clkG);
    addM(clkG, new THREE.CylinderGeometry(0.32, 0.32, 0.09, 24), M.yellow, [0, 0, 0], [Math.PI / 2, 0, 0]);
    addM(clkG, new THREE.CylinderGeometry(0.26, 0.26, 0.10, 24), [M.cream, M.clockFace, M.cream], [0, 0, 0], [Math.PI / 2, 0, 0]);
    const tbG = new THREE.Group(); tbG.position.set(0.25, -0.02, 0); gDecor.add(tbG);
    addM(tbG, roundedBoxGeo(1.56, 0.96, 0.07, 0.03), M.woodHoney);
    addM(tbG, new THREE.PlaneGeometry(1.42, 0.84), M.tactics, [0, 0, 0.04]);
    addM(gDecor, roundedBoxGeo(0.50, 0.56, 0.05, 0.02), M.woodHoney, [-0.95, 0, 0]);
    addM(gDecor, new THREE.PlaneGeometry(0.40, 0.46), M.pennant1, [-0.95, 0, 0.03]);
    addM(gDecor, roundedBoxGeo(0.50, 0.56, 0.05, 0.02), M.woodHoney, [1.46, 0, 0]);
    addM(gDecor, new THREE.PlaneGeometry(0.40, 0.46), M.pennant2, [1.46, 0, 0.03]);

    // 7. 装备边柜与小金杯
    const gCubby = regGroup('cubby', [-2.42, 0, -2.46], 1.82, 0.56, 'clatter', [-1, 0, 0]);
    addM(gCubby, roundedBoxGeo(0.74, 0.72, 0.66, 0.05), M.woodHoney, [0, 0.42, 0]);
    addM(gCubby, roundedBoxGeo(0.62, 0.26, 0.05, 0.02), M.cream, [0, 0.58, 0.33]);
    addM(gCubby, roundedBoxGeo(0.62, 0.26, 0.05, 0.02), M.cream, [0, 0.26, 0.33]);
    addM(gCubby, new THREE.CylinderGeometry(0.11, 0.05, 0.20, 16), M.gold, [-0.12, 0.92, 0]);
    addM(gCubby, new THREE.CylinderGeometry(0.065, 0.065, 0.24, 14), M.mint, [0.16, 0.90, 0.05]);

    // 8. 暖光落地灯（可点击开关灯！）
    const gLamp = regGroup('lamp', [-2.42, 0, -1.52], 2.08, 0.56, 'spin', [-1, 0, 0]);
    addM(gLamp, new THREE.CylinderGeometry(0.24, 0.26, 0.06, 20), M.cream, [0, 0.03, 0]);
    addM(gLamp, new THREE.CylinderGeometry(0.032, 0.032, 1.82, 12), M.woodHoney, [0, 0.94, 0]);
    this.lampShadeMat = clay(0xFFF6DE, 0.72);
    this.lampShadeMat.emissive = new THREE.Color(0xFFD27D);
    this.lampShadeMat.emissiveIntensity = 0.55;
    addM(gLamp, new THREE.CylinderGeometry(0.16, 0.28, 0.30, 18), this.lampShadeMat, [0.14, 1.85, 0.10], [0.25, 0, -0.45]);
    this.lampLight = new THREE.PointLight(0xFFC978, 0.85, 5.5, 1.5);
    this.lampLight.position.set(0.16, 1.72, 0.12);
    gLamp.add(this.lampLight);
    markClick(gLamp, 'lamp');

    // 9. 角落衣帽奖杯架
    const gStand = regGroup('stand', [2.18, 0, -2.28], 2.15, 0.58, 'clatter', [1, 0, -1]);
    addM(gStand, new THREE.CylinderGeometry(0.50, 0.54, 0.10, 22), M.woodHoney, [0, 0.05, 0]);
    addM(gStand, new THREE.CylinderGeometry(0.065, 0.065, 2.30, 16), M.woodHoney, [0, 1.20, 0]);
    addM(gStand, new THREE.CylinderGeometry(0.36, 0.36, 0.07, 20), M.cream, [0, 1.12, 0]);
    addM(gStand, new THREE.SphereGeometry(0.11, 14, 12), M.yellow, [0, 2.38, 0]);
    addM(gStand, roundedBoxGeo(0.16, 0.70, 0.10, 0.04), M.coralRed, [-0.22, 1.76, 0.16], [0.08, 0.3, 0.1]);
    addM(gStand, new THREE.CylinderGeometry(0.17, 0.07, 0.24, 18), M.gold, [0.14, 1.32, 0.12]);

    // 10. 换鞋长凳（偏左摆放，留出中间宽敞活动区）
    const gBench = regGroup('bench', [-1.85, 0, 0.55], 2.45, 0.56, 'clatter', [-1, 0, 0]);
    addM(gBench, roundedBoxGeo(0.62, 0.11, 1.82, 0.04), M.woodHoney, [0, 0.46, 0]);
    addM(gBench, roundedBoxGeo(0.54, 0.08, 1.66, 0.04), M.blue, [0, 0.54, 0]);
    addM(gBench, roundedBoxGeo(0.50, 0.44, 0.10, 0.03), M.woodDark, [0, 0.22, -0.70]);
    addM(gBench, roundedBoxGeo(0.50, 0.44, 0.10, 0.03), M.woodDark, [0, 0.22, 0.70]);

    // 12. 能量饮料冰柜台
    const gConsole = regGroup('console', [0.85, 0, 2.38], 3.04, 0.58, 'clatter', [0, 0, 1]);
    addM(gConsole, roundedBoxGeo(1.14, 0.48, 0.66, 0.05), M.charcoal, [-0.58, 0.24, 0]);
    addM(gConsole, roundedBoxGeo(1.14, 0.48, 0.66, 0.05), M.charcoal, [0.58, 0.24, 0]);
    addM(gConsole, roundedBoxGeo(0.66, 0.58, 0.54, 0.08), M.coralRed, [0.20, 0.78, -0.02]);
    addM(gConsole, new THREE.CylinderGeometry(0.12, 0.10, 0.26, 16), M.leaf, [-0.42, 0.61, -0.02]);

    // 13. 角落阔叶绿植与橘子补给箱
    const gPlant = regGroup('plant', [2.25, 0, 1.68], 3.26, 0.54, 'pop', [1, 0, 1]);
    addM(gPlant, new THREE.CylinderGeometry(0.28, 0.20, 0.48, 18), M.terracotta, [0.03, 0.24, 0.55]);
    [[0.2, 0.35], [1.5, 0.42], [2.8, 0.38], [4.1, 0.45], [5.3, 0.32]].forEach(([yaw, tilt]) => {
      addM(gPlant, roundedBoxGeo(0.18, 0.66, 0.04, 0.02), M.leaf,
        [0.03 + Math.cos(yaw) * 0.16, 0.76, 0.55 + Math.sin(yaw) * 0.16],
        [tilt * Math.sin(yaw), yaw, -tilt * Math.cos(yaw)]);
    });
    addM(gPlant, roundedBoxGeo(0.62, 0.32, 0.46, 0.03), M.woodDark, [-0.03, 0.16, -0.55], [0, -0.22, 0]);

    // 14. 地毯上的训练锥桶与备用战靴
    const gProps = regGroup('props', [-0.4, 0, 0.9], 3.46, 0.58, 'pop', [0, 0, 1]);
    for (const sx of [-0.14, 0.14]) {
      addM(gProps, roundedBoxGeo(0.16, 0.14, 0.34, 0.06), M.blue, [-1.05 + sx, 0.09, 0.88]);
      addM(gProps, roundedBoxGeo(0.17, 0.04, 0.36, 0.02), M.yellow, [-1.05 + sx, 0.02, 0.88]);
    }
    addM(gProps, new THREE.CylinderGeometry(0.03, 0.14, 0.28, 16), M.cone, [1.45, 0.15, -1.75]);
    addM(gProps, roundedBoxGeo(0.30, 0.03, 0.30, 0.01), M.cone, [1.45, 0.02, -1.75]);
  }

  // 构建图 3 同款：可交互点上方的「半透明自转 + 轻抖倒三棱锥」探索提示箭头
  buildHintPrism() {
    this.hintWrap = new THREE.Group();
    // 悬浮在中间蓝色球衣柜正上方
    this.hintBasePos = new THREE.Vector3(-0.33, 2.38, -2.32);
    this.hintWrap.position.copy(this.hintBasePos);
    this.hintWrap.visible = false;
    this.house.add(this.hintWrap);

    const coneGeo = new THREE.ConeGeometry(0.24, 0.44, 3);
    coneGeo.rotateX(Math.PI); // 尖端朝下，还原手绘倒三棱锥草图

    this.hintFillMat = new THREE.MeshStandardMaterial({
      color: 0xFFF3C4,
      emissive: 0xFFE596,
      emissiveIntensity: 0.35,
      roughness: 0.85,
      transparent: true,
      opacity: 0.0,
      flatShading: true,
      depthWrite: false,
    });
    const prismMesh = new THREE.Mesh(coneGeo, this.hintFillMat);
    prismMesh.renderOrder = 38;
    this.hintWrap.add(prismMesh);

    // 叠加手绘铅笔色棱线（双重微错位描边营造手绘线框质感）
    const edgeGeo = new THREE.EdgesGeometry(coneGeo);
    this.hintEdgeMat = new THREE.LineBasicMaterial({
      color: 0x3A332D,
      transparent: true,
      opacity: 0.0,
    });
    const edges1 = new THREE.LineSegments(edgeGeo, this.hintEdgeMat);
    const edges2 = new THREE.LineSegments(edgeGeo, this.hintEdgeMat);
    edges2.scale.setScalar(1.03);
    edges2.rotation.y = 0.04;
    edges1.renderOrder = 39;
    edges2.renderOrder = 39;
    this.hintWrap.add(edges1, edges2);

    // 点击这枚悬浮箭头同样触发近身开柜门！
    const hit = new THREE.Mesh(
      new THREE.SphereGeometry(0.48, 10, 8),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hit.userData.lockerAction = 'door';
    this.hintWrap.add(hit);
    this.clickables.push(hit);
  }

  setJerseyClaimed(claimed) {
    this.jerseyClaimed = !!claimed;
    if (this.jerseyMesh) this.jerseyMesh.visible = !this.jerseyClaimed;
    if (this.jerseyClaimed && this.hintWrap) this.hintWrap.visible = false;
  }

  enableColliders(flag = true) {
    this.colliders.forEach(c => { c.enabled = flag; });
  }

  triggerBuild() {
    if (this.state === 'building' || this.state === 'ready') return;
    const wasCollapsing = this.state === 'collapsing';
    this.state = 'building';
    if (!wasCollapsing) {
      this.buildTime = 0;
      this.lingerTime = 0;
      this.groups.forEach(g => { g.sfxPlayed = false; });
    }
    this.enableColliders(true);
  }

  triggerCollapse() {
    if (this.state !== 'ready' && this.state !== 'building') return;
    this.state = 'collapsing';
    this.enableColliders(false);
    if (this.hintWrap) this.hintWrap.visible = false;
    sfx.collapse();
  }

  replayBuild(speed = 1.0) {
    this.buildSpeed = speed;
    this.state = 'building';
    this.buildTime = 0;
    this.lingerTime = 0;
    this.groups.forEach(g => { g.sfxPlayed = false; });
    if (this.hintWrap) this.hintWrap.visible = false;
    this.applyTimeline(0, false);
  }

  forceBuilt() {
    this.state = 'ready';
    this.buildTime = 4.2;
    this.portalArrow.visible = false;
    this.enableColliders(true);
    this.applyTimeline(4.2, false);
  }

  // 查询点击的对象类型：'door' 需主角先近身走过去再开；'lamp' 直接开关灯
  getClickAction(hitMesh) {
    if (this.state !== 'ready') return null;
    return hitMesh?.userData?.lockerAction || null;
  }

  toggleLamp() {
    this.lampOn = !this.lampOn;
    this.lampLight.intensity = this.lampOn ? 0.85 : 0.0;
    this.lampShadeMat.emissiveIntensity = this.lampOn ? 0.55 : 0.05;
    sfx.lightOn();
  }

  // 当吕孟洋走到球衣柜正前方时调用：向外拉开柜门；若尚未领过球衣则返回 'claim_jersey'
  openOrToggleDoorNear() {
    if (!this.jerseyClaimed) {
      this.lockerOpen = true;
      if (this.hintWrap) this.hintWrap.visible = false;
      sfx.doorOpen();
      return 'claim_jersey';
    }
    this.lockerOpen = !this.lockerOpen;
    sfx.doorOpen();
    return 'toggled';
  }

  // 隐藏柜内 3D 球衣（在球衣化作 2D 手绘贴纸飞向屏幕中央的瞬间调用）
  consumeCabinetJersey() {
    this.jerseyClaimed = true;
    if (this.jerseyMesh) this.jerseyMesh.visible = false;
    if (this.hintWrap) this.hintWrap.visible = false;
  }

  applyTimeline(t, triggerSfx = false) {
    const shP = THREE.MathUtils.clamp(t / 0.55, 0, 1);
    this.crayonShadow.visible = shP > 0;
    this.crayonShadow.material.opacity = shP * 0.62;

    this.groups.forEach((it, idx) => {
      const p = (t - it.delay) / Math.max(0.1, it.duration);
      const g = it.group;
      const isDetail = ['decor', 'cubby', 'lamp', 'stand', 'console', 'plant', 'props'].includes(it.id);
      if (p <= 0 || (isDetail && (this.detailFactor ?? 1) <= 0.05)) { g.visible = false; return; }
      g.visible = true;
      const cl = Math.min(1, Math.max(0, p));

      if (triggerSfx && !it.sfxPlayed) {
        const hitAt = (it.effect === 'clatter' || it.effect === 'spin') ? 0.35 : 0.06;
        if (cl >= hitAt) {
          it.sfxPlayed = true;
          if (it.effect === 'clatter') sfx.clack(idx % 5);
          else if (it.effect === 'pop') sfx.pop(idx % 5);
          else sfx.chime(idx % 4);
        }
      }

      g.position.copy(it.basePos);
      g.rotation.set(0, 0, 0);
      g.scale.set(1, 1, 1);
      if (cl >= 1) return;

      if (it.effect === 'pop') {
        const s = Math.max(0.001, easeOutElastic(cl));
        const wob = Math.sin(cl * Math.PI * 3) * (1 - cl) * 0.15;
        g.scale.set(s * (1 + wob), s * (1 - wob * 0.8), s * (1 + wob));
      } else if (it.effect === 'clatter') {
        const b = easeOutBounce(cl);
        g.position.y = it.basePos.y + (1 - b) * 3.1;
        const imp = cl > 0.34 && cl < 0.56 ? Math.sin(((cl - 0.34) / 0.22) * Math.PI) : 0;
        g.scale.set(1 + imp * 0.11, 1 - imp * 0.15, 1 + imp * 0.11);
        const tilt = cl > 0.34 ? Math.sin((cl - 0.34) * 24) * (1 - cl) * 0.10 : (1 - cl) * 0.07;
        g.rotation.z = tilt * (idx % 2 === 0 ? 1 : -1);
      } else if (it.effect === 'slide') {
        const e = easeOutBack(cl);
        g.position.addScaledVector(it.slideDir, (1 - e) * 2.0);
        const s = 0.65 + 0.35 * Math.min(1, cl * 1.4);
        g.scale.set(s, s, s);
      } else if (it.effect === 'spin') {
        const b = easeOutBounce(cl);
        g.position.y = it.basePos.y + (1 - b) * 2.6;
        const sp = 1 - Math.pow(1 - cl, 3);
        g.rotation.y = (1 - sp) * Math.PI * 2;
        const s = Math.min(1, 0.25 + cl * 1.2);
        g.scale.set(s, s, s);
      } else if (it.effect === 'rise') {
        const e = easeOutBack(cl);
        g.position.y = it.basePos.y - (1 - e) * 1.1;
        g.scale.set(1, Math.max(0.04, Math.min(1.06, e)), 1);
      }
    });
  }

  update(dt, playerNear = false) {
    this.time += dt;
    if (this.state === 'dormant') {
      this.portalArrow.visible = true;
      this.portalArrow.position.y = 1.32 + Math.sin(this.time * 3.2 + 1.2) * 0.12;
      return;
    }

    if (this.portalArrow.visible) {
      const s = Math.max(0, this.portalArrow.scale.x - dt * 2.5);
      this.portalArrow.scale.set(s, s * 1.1, 1);
      if (s <= 0.01) this.portalArrow.visible = false;
    }

    if (this.state === 'building') {
      this.buildTime += dt * (this.buildSpeed || 1.0);
      this.applyTimeline(this.buildTime, true);
      if (this.buildTime >= 3.95) {
        this.state = 'ready';
        this.applyTimeline(4.2, false);
      }
    } else if (this.state === 'collapsing') {
      this.buildTime -= dt * (this.buildSpeed || 1.0) * 1.85;
      if (this.buildTime <= 0) {
        this.buildTime = 0;
        this.state = 'dormant';
        this.applyTimeline(0, false);
        this.portalArrow.visible = true;
        this.portalArrow.scale.set(0.68, 0.74, 1);
        return;
      }
      this.applyTimeline(this.buildTime, false);
    }

    // 探索提醒逻辑：进入更衣室区域停留满 3.2s 仍未发现球衣柜秘密时，浮现半透明旋转轻抖倒三棱锥箭头！
    if (this.state === 'ready' && !this.jerseyClaimed && !this.lockerOpen && this.hintWrap) {
      if (playerNear) this.lingerTime += dt;
      if (this.lingerTime >= 3.2) {
        if (!this.hintShownSfx) {
          this.hintShownSfx = true;
          sfx.chime(2);
        }
        this.hintWrap.visible = true;
        const fade = Math.min(1, (this.lingerTime - 3.2) / 0.55);
        // 半透明呼吸 + 匀速自转 + 上下小幅度轻抖感（严格还原图 3 手绘稿！）
        const pulse = 0.54 + 0.14 * Math.sin(this.time * 3.6);
        this.hintFillMat.opacity = fade * pulse;
        this.hintEdgeMat.opacity = fade * (0.72 + 0.16 * Math.sin(this.time * 3.6));
        this.hintWrap.rotation.y += dt * 2.15;
        const bob = Math.sin(this.time * 5.4) * 0.065 + Math.sin(this.time * 14.0) * 0.012;
        this.hintWrap.position.set(this.hintBasePos.x, this.hintBasePos.y + bob, this.hintBasePos.z);
      }
    } else if (this.hintWrap && this.hintWrap.visible) {
      this.hintWrap.visible = false;
    }

    // 柜门平滑向外开合（正角度 +1.82 rad 绕右侧铰链向外右前方敞开，彻底杜绝向内穿模！）
    if (this.doorHinge) {
      const targetA = this.lockerOpen ? 1.82 : 0.0;
      this.lockerAngle = THREE.MathUtils.damp(this.lockerAngle, targetA, 10, dt);
      this.doorHinge.rotation.y = this.lockerAngle;
    }
  }

  setDetailLevel(factor = 1) {
    const f = THREE.MathUtils.clamp(factor, 0, 1);
    this.detailFactor = f;
    const showRoom = f > 0.25;
    if (this.house) this.house.visible = showRoom;
    if (this.crayonShadow) this.crayonShadow.visible = showRoom && this.buildTime > 0;
    const show = f > 0.05;
    const detailIds = new Set(['decor', 'cubby', 'lamp', 'stand', 'console', 'plant', 'props']);
    this.groups.forEach((it) => {
      if (detailIds.has(it.id)) {
        it.group.visible = show && this.buildTime > it.delay;
      }
    });
  }
}
