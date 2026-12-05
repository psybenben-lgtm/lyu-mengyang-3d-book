// ============================================================================
// 同行者大道 · 品牌 VI 升级预留区（brandPlazaScene.js）
// 踩亮 2017–2027 年份钢琴地砖（武磊个人资助 → 比亚迪 → 2026 同行者 → 十周年风车预留区）
// 后续赞助商与品牌 UI/VI 板块大改时，可直接整体替换本模块！
// ============================================================================
import * as THREE from 'three';
import {
  clayMat, roundedBoxGeo, makeSignTex, makeSignBoard,
  makeCrayonPadSprite, makePortalArrow, CartridgeAnimator,
} from './clayHelpers.js';
import { sfx } from '../audio.js';
import { getStoryDialogueUI } from '../ui/dialogueBox.js';

const YEARS_META = [
  { y: '2017', sub: '武磊个人资助', col: 0xF0A091, note: '2017.09 武磊个人出资 5 万元接力支持小将起步（个人资助，非公司赞助）。' },
  { y: '2018', sub: '起步', col: 0xF5DD9D },
  { y: '2019', sub: '远征', col: 0xF5DD9D },
  { y: '2020', sub: '坚守', col: 0xF5DD9D },
  { y: '2021', sub: '同行', col: 0xF5DD9D },
  { y: '2022', sub: '热忱', col: 0xF5DD9D },
  { y: '2023', sub: '留洋', col: 0xF5DD9D },
  { y: '2024', sub: '赛事冠名↗', col: 0xE9B49A, note: '2024–2026 赛事冠名（新建元 / 苏州平安）已在西侧 2034 杯看台展示。' },
  { y: '2025', sub: '比亚迪', col: 0xF2C866, note: '2025 比亚迪选材巡回小巴助力小将走向海外赛场。' },
  { y: '2026', sub: '同行者×7', col: 0xF2C866, note: '2026 七位品牌同行者预留驿站矩阵，后续品牌 VI 将在此重磅升级！' },
  { y: '2027', sub: 'VI 预留区', col: 0x9DC3E0, note: '十周年品牌 VI 与赞助商展馆已在此预留充足空间，敬请期待下一轮大改！' },
];

export class BrandPlazaScene {
  constructor(scene, world, cx = 17.5, cz = 16.5, { rotDeg = -42, scale = 1.0, buildSpeed = 1.0 } = {}) {
    this.scene = scene;
    this.world = world;
    this.cx = cx;
    this.cz = cz;
    this.rotY = THREE.MathUtils.degToRad(-rotDeg);
    this.scale = scale;
    this.buildSpeed = buildSpeed;
    this.state = 'dormant';
    this.time = 0;
    this.buildTime = 0;

    this.root = new THREE.Group();
    this.root.position.set(cx, 0, cz);
    this.root.rotation.y = this.rotY;
    this.house = new THREE.Group();
    this.house.scale.setScalar(scale);
    this.root.add(this.house);
    this.scene.add(this.root);

    this.anim = new CartridgeAnimator(this);
    this.tiles = [];
    this.windmillHub = null;
    this.clickables = [];
    this.portalArrow = null;
    this.portalHit = null;
    this.collider = { x: cx, z: cz, r: 2.1 * scale, enabled: false, lx: 3.8, lz: 0 };
    world?.circles?.push(this.collider);
  }

  get standSpot() {
    const local = new THREE.Vector3(-4.2, 0, 1.8).applyAxisAngle(new THREE.Vector3(0, 1, 0), this.rotY);
    return new THREE.Vector3(this.cx + local.x, 0, this.cz + local.z);
  }

  get focusTarget() {
    return new THREE.Vector3(this.cx, 1.4 * this.scale, this.cz);
  }

  syncColliders(enabled) {
    const wp = new THREE.Vector3(this.collider.lx * this.scale, 0, this.collider.lz * this.scale)
      .applyAxisAngle(new THREE.Vector3(0, 1, 0), this.rotY);
    this.collider.x = this.cx + wp.x;
    this.collider.z = this.cz + wp.z;
    this.collider.r = 2.1 * this.scale;
    this.collider.enabled = enabled;
  }

  async init() {
    this.root.add(makeCrayonPadSprite(6.4, '#F2C866', 505, '品牌 VI 预留区'));
    this.portalArrow = makePortalArrow(1.25);
    this.root.add(this.portalArrow);

    this.portalHit = new THREE.Mesh(
      new THREE.CylinderGeometry(2.8, 2.8, 2.2, 16),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    this.portalHit.position.y = 1.0;
    this.root.add(this.portalHit);

    // 1. 11 块单排年份钢琴大道地砖（一砖一年：2017–2027 依次展开，复刻图5暖色长廊质感）
    const tilesGroup = new THREE.Group();
    const runwayStrip = new THREE.Mesh(roundedBoxGeo(11.8, 0.06, 1.56, 0.04), clayMat(0xEDE1C8, 0.90));
    runwayStrip.position.set(-1.35, 0.03, 0);
    tilesGroup.add(runwayStrip);

    const tileBgHex = (i) => {
      if (i === 0) return '#F7B7AC';
      if (i <= 6) return '#FDF2BE';
      if (i === 7) return '#F5C4A8';
      if (i <= 9) return '#F9DB7E';
      return '#BFE0F7';
    };
    YEARS_META.forEach((meta, i) => {
      const x = -6.35 + i * 1.00;
      const z = 0;
      const mat = new THREE.MeshStandardMaterial({
        color: meta.col,
        emissive: 0x000000,
        roughness: 0.80,
        metalness: 0.0,
      });
      const tileGeo = roundedBoxGeo(0.90, 0.12, 1.18, 0.05);
      tileGeo.computeBoundingBox();
      const tile = new THREE.Mesh(tileGeo, mat);
      tile.position.set(x, 0.08, z);
      const tex = makeSignTex([meta.y, meta.sub], {
        w: 224, h: 192, bg: tileBgHex(i), fg: '#2E251D', fg2: '#635141', border: '#D4BE98', fs: 58, fs2: 24, radius: 14,
      });
      const face = new THREE.Mesh(
        new THREE.PlaneGeometry(0.84, 1.06),
        new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -3 })
      );
      face.rotation.x = -Math.PI / 2;
      face.position.y = (tileGeo.boundingBox?.max.y ?? 0.11) + 0.008;
      face.renderOrder = 12;
      tile.add(face);
      tilesGroup.add(tile);
      this.tiles.push({ mesh: tile, mat, lit: false, litCol: meta.col, lx: x, lz: z, idx: i, note: meta.note });
    });

    // 沿 2024–2027 侧翼布置精致微缩品牌展台与暖色迎宾小灯柱（复刻图5丰富层次感）
    const boothColors = [0x4B7BB8, 0xE0675A, 0x6AA38C, 0xF2C866];
    [
      { x: 0.6, z: -1.65, col: boothColors[0], label: 'BYD 巡回小巴' },
      { x: 2.2, z: -1.65, col: boothColors[1], label: '品牌同行站' },
      { x: 0.8, z: 1.65,  col: boothColors[2], label: '装备共创台' },
      { x: 2.4, z: 1.65,  col: boothColors[3], label: '十周年徽章' },
    ].forEach((b) => {
      const ped = new THREE.Group();
      ped.position.set(b.x, 0, b.z);
      const base = new THREE.Mesh(roundedBoxGeo(0.86, 0.56, 0.72, 0.08), clayMat(0xFAF3E6, 0.85));
      base.position.y = 0.28;
      const top = new THREE.Mesh(roundedBoxGeo(0.94, 0.12, 0.80, 0.04), clayMat(b.col, 0.80));
      top.position.y = 0.60;
      const badge = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), clayMat(b.col, 0.72));
      badge.position.y = 0.84;
      ped.add(base, top, badge);
      tilesGroup.add(ped);
    });
    this.house.add(this.anim.reg(tilesGroup, 0.02, 0.45, 'pop'));

    // 2. 品牌 VI 预留工坊亭（旋转小足球风车 + 预留告示牌）
    const pavilion = new THREE.Group();
    pavilion.position.set(4.2, 0, 0);
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.95, 2.35, 24), clayMat(0xFAF3E6, 0.86));
    tower.position.y = 1.18;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(2.15, 1.35, 24), clayMat(0x7FB7A8, 0.84));
    roof.position.y = 2.98;
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), clayMat(0xF2C866, 0.72));
    finial.position.y = 3.72;
    pavilion.add(tower, roof, finial);

    this.windmillHub = new THREE.Group();
    this.windmillHub.position.set(0, 2.55, 1.85);
    const hubBall = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), clayMat(0xFFFFFF, 0.78));
    this.windmillHub.add(hubBall);
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2;
      const blade = new THREE.Mesh(roundedBoxGeo(0.32, 1.25, 0.07, 0.04), clayMat(k % 2 ? 0xE0675A : 0xFAF3E6, 0.82));
      blade.position.set(Math.cos(a) * 0.72, Math.sin(a) * 0.72, 0);
      blade.rotation.z = a - Math.PI / 2;
      this.windmillHub.add(blade);
    }
    pavilion.add(this.windmillHub);

    const reservedBoard = makeSignBoard(['十周年品牌 VI 预留区', '赞助商矩阵与视觉升级空间'], {
      w: 2.1, h: 0.84, postH: 0.55, border: '#7FB7A8', fs: 32, fs2: 22,
    });
    reservedBoard.position.set(-1.9, 0, 2.4);
    reservedBoard.rotation.y = -0.35;
    pavilion.add(reservedBoard);

    this.house.add(this.anim.reg(pavilion, 0.24, 0.48, 'rise'));

    const hit = new THREE.Mesh(
      new THREE.CylinderGeometry(2.2, 2.2, 3.6, 16),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hit.position.set(4.2, 1.8, 0);
    this.house.add(hit);
    this.clickables.push(hit);
  }

  lightAllTiles() {
    this.tiles.forEach((t, i) => {
      setTimeout(() => {
        if (!t.lit) {
          t.lit = true;
          t.mat.color.setHex(t.litCol);
          t.mat.emissive.setHex(t.litCol);
          t.mat.emissiveIntensity = 0.28;
          t.mesh.position.y = 0.11;
          sfx.tileNote?.(i);
        }
      }, i * 95);
    });
  }

  triggerBuild() {
    this.anim.triggerBuild(() => sfx.rise?.());
  }

  triggerCollapse() {}

  replayBuild(speed = this.buildSpeed) {
    this.buildSpeed = speed;
    this.state = 'dormant';
    this.triggerBuild();
  }

  forceBuilt() {
    this.anim.forceBuilt();
  }

  handleClick() {
    if (this.state === 'dormant') {
      this.triggerBuild();
      return true;
    }
    this.lightAllTiles();
    getStoryDialogueUI().showDialogue({
      speaker: '同行者大道 · 品牌 VI 预留区',
      speakerColor: '#B88435',
      html: '这里是<b>小将同行者大道</b>与<b>品牌 VI 升级预留区</b>！踩过年份地砖即可奏响九周年音阶（2017 武磊个人资助 → 2025 比亚迪 → 2026 七位同行者 → 2027 品牌大改预留位）。',
      hint: '点击继续漫步 ▼',
    });
    return true;
  }

  update(dt, activeChar) {
    this.time += dt;
    this.root.position.set(this.cx, 0, this.cz);
    this.root.rotation.y = this.rotY;
    this.house.scale.setScalar(this.scale);
    this.syncColliders(this.state === 'building' || this.state === 'ready');
    this.anim.step(dt, (i) => sfx.pop?.(i));

    if (this.windmillHub) {
      this.windmillHub.rotation.z += dt * 0.9;
    }

    if (activeChar && this.state === 'ready') {
      const localPos = this.root.worldToLocal(activeChar.position.clone());
      this.tiles.forEach((t) => {
        if (!t.lit && Math.hypot(localPos.x - t.lx, localPos.z - t.lz) < 0.72) {
          t.lit = true;
          t.mat.color.setHex(t.litCol);
          t.mat.emissive.setHex(t.litCol);
          t.mat.emissiveIntensity = 0.28;
          t.mesh.position.y = 0.11;
          sfx.tileNote?.(t.idx);
        }
      });
    }
    return null;
  }
}
