// ============================================================================
// 2034 杯 · 成长看台（stadium2034Scene.js）
// 马蹄形朝东面向广场与更衣室，支持 2021→2026 六届生长动画与小熊豆观众浪
// 内部结构完全独立封装，方便后续直接替换升级模型
// ============================================================================
import * as THREE from 'three';
import {
  clayMat, roundedBoxGeo, makeSignTex, makeSignBoard,
  makeCrayonPadSprite, makePortalArrow, makeMiniCritter, makeMiniTrophy,
  makeFlagMesh, easeOutBack,
} from './clayHelpers.js';
import { sfx } from '../audio.js';
import { getStoryDialogueUI } from '../ui/dialogueBox.js';

export class Stadium2034Scene {
  constructor(scene, world, cx = -25.5, cz = 4.5, { rotDeg = 0, scale = 1.0, buildSpeed = 1.0 } = {}) {
    this.scene = scene;
    this.world = world;
    this.cx = cx;
    this.cz = cz;
    this.rotY = THREE.MathUtils.degToRad(-rotDeg);
    this.scale = scale;
    this.buildSpeed = buildSpeed;
    this.state = 'dormant';
    this.time = 0;

    this.root = new THREE.Group();
    this.root.position.set(cx, 0, cz);
    this.root.rotation.y = this.rotY;
    this.house = new THREE.Group();
    this.house.scale.setScalar(scale);
    this.root.add(this.house);
    this.scene.add(this.root);

    this.yearParts = [];
    this.fanPos = [];
    this.fanYears = [];
    this.fansMesh = null;
    this.medals = [];
    this.curYear = 2026;
    this.yearPlay = null;
    this.clickables = [];
    this.portalArrow = null;
    this.portalHit = null;
    this.waveTime = 0;

    // 环状外圈碰撞体（留出正东开口供玩家步入球场！）
    this.colliders = [];
    for (let a = 45; a <= 315; a += 45) {
      const rad = THREE.MathUtils.degToRad(a);
      const col = { x: cx, z: cz, r: 1.85, lx: Math.cos(rad) * 7.8, lz: -Math.sin(rad) * 7.8, enabled: false };
      this.colliders.push(col);
      world?.circles?.push(col);
    }
  }

  get standSpot() {
    const local = new THREE.Vector3(6.8, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), this.rotY);
    return new THREE.Vector3(this.cx + local.x, 0, this.cz + local.z);
  }

  get focusTarget() {
    return new THREE.Vector3(this.cx + 0.5, 1.8 * this.scale, this.cz);
  }

  syncColliders(enabled) {
    this.colliders.forEach((c) => {
      const wp = new THREE.Vector3(c.lx * this.scale, 0, c.lz * this.scale)
        .applyAxisAngle(new THREE.Vector3(0, 1, 0), this.rotY);
      c.x = this.cx + wp.x;
      c.z = this.cz + wp.z;
      c.r = 1.85 * this.scale;
      c.enabled = enabled;
    });
  }

  makeArcGeo(rIn, rOut, h, a0Deg, a1Deg) {
    const a0 = THREE.MathUtils.degToRad(a0Deg);
    const a1 = THREE.MathUtils.degToRad(a1Deg);
    const s = new THREE.Shape();
    s.absarc(0, 0, rOut, a0, a1, false);
    s.absarc(0, 0, rIn, a1, a0, true);
    const g = new THREE.ExtrudeGeometry(s, {
      depth: h,
      bevelEnabled: true,
      bevelSize: 0.06,
      bevelThickness: 0.06,
      bevelSegments: 2,
      curveSegments: 32,
    });
    g.rotateX(-Math.PI / 2);
    g.translate(0, 0.06, 0);
    return g;
  }

  async init() {
    this.root.add(makeCrayonPadSprite(8.4, '#D98B6A', 2034, '2034 杯 · 成长看台'));
    this.portalArrow = makePortalArrow(1.4);
    this.root.add(this.portalArrow);

    this.portalHit = new THREE.Mesh(
      new THREE.CylinderGeometry(3.2, 3.2, 2.4, 16),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    this.portalHit.position.y = 1.1;
    this.root.add(this.portalHit);

    const reg = (obj, year, order = 0) => {
      obj.userData.s0 = obj.scale.clone();
      obj.visible = false;
      this.yearParts.push({ obj, year, order, popT: 1 });
      this.house.add(obj);
      return obj;
    };

    // 2021：室外训练小球场 + 小球门 + 一圈栏杆
    const p21 = reg(new THREE.Group(), 2021, 0);
    const pitchPad = new THREE.Mesh(roundedBoxGeo(7.8, 0.10, 5.2, 0.06), clayMat(0xB8CC9E, 0.90));
    pitchPad.position.y = 0.05;
    p21.add(pitchPad);
    const chalk = (w, d, x, z) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), clayMat(0xF3E8C9, 0.92));
      m.rotation.x = -Math.PI / 2;
      m.position.set(x, 0.11, z);
      p21.add(m);
    };
    chalk(7.2, 0.10, 0, -2.35);
    chalk(7.2, 0.10, 0, 2.35);
    chalk(0.10, 4.7, -3.6, 0);
    chalk(0.10, 4.7, 3.6, 0);
    chalk(0.10, 4.7, 0, 0);
    const cc = new THREE.Mesh(new THREE.RingGeometry(0.82, 0.92, 32), clayMat(0xF3E8C9, 0.92));
    cc.rotation.x = -Math.PI / 2;
    cc.position.y = 0.11;
    p21.add(cc);
    [-3.6, 3.6].forEach((gx) => {
      const g = new THREE.Group();
      g.position.set(gx, 0.10, 0);
      g.rotation.y = gx > 0 ? -Math.PI / 2 : Math.PI / 2;
      [-0.75, 0.75].forEach((px) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.75, 8), clayMat(0xFFFFFF, 0.8));
        post.position.set(px, 0.37, 0);
        g.add(post);
      });
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.56, 8), clayMat(0xFFFFFF, 0.8));
      bar.rotation.z = Math.PI / 2;
      bar.position.y = 0.75;
      g.add(bar);
      p21.add(g);
    });

    // 2022：抖音竖屏大屏 87,891
    const ph22 = reg(new THREE.Group(), 2022, 1);
    ph22.position.set(5.6, 0, -3.2);
    ph22.rotation.y = -0.48;
    const phoneBody = new THREE.Mesh(roundedBoxGeo(1.5, 2.7, 0.24, 0.14), clayMat(0x2F3446, 0.82));
    phoneBody.position.y = 1.35;
    const phTex = makeSignTex(['87,891', '决赛峰值在线 ♥'], {
      w: 256, h: 400, bg: '#FFF1F0', fg: '#E0675A', border: '#E0675A', fs: 56, fs2: 24, radius: 18,
    });
    const phFace = new THREE.Mesh(new THREE.PlaneGeometry(1.26, 2.24), new THREE.MeshBasicMaterial({ map: phTex, toneMapped: false }));
    phFace.position.set(0, 1.35, 0.13);
    ph22.add(phoneBody, phFace);

    // 2023–2026 马蹄形叠层看台（开口朝东 0°）
    const tierDef = [
      [4.9, 5.8, 0.65],
      [5.8, 6.7, 1.30],
      [6.7, 7.6, 1.95],
      [7.6, 8.3, 2.65],
    ];
    const segs = [
      [0, 140, 220, 2023],
      [0, 40, 140, 2024],
      [0, 220, 320, 2024],
      [1, 140, 220, 2024],
      [1, 40, 140, 2025],
      [1, 220, 320, 2025],
      [2, 40, 320, 2025],
      [3, 40, 320, 2026],
    ];
    segs.forEach(([ti, a0, a1, yr], k) => {
      const [ri, ro, h] = tierDef[ti];
      const mat = clayMat(ti % 2 ? 0xFAF3E6 : 0xD98B6A, 0.86);
      const m = new THREE.Mesh(this.makeArcGeo(ri, ro, h, a0, a1), mat);
      reg(m, yr, k + 2);
      [0.32, 0.70].forEach((f) => {
        const r = ri + (ro - ri) * f;
        const step = 0.56 / r;
        for (let a = THREE.MathUtils.degToRad(a0) + step / 2; a < THREE.MathUtils.degToRad(a1); a += step) {
          this.fanPos.push({ x: Math.cos(a) * r, z: -Math.sin(a) * r, y: h + 0.28, yr });
        }
      });
    });

    // 2021–2022 场边围观小熊豆
    for (let k = 0; k < 48; k++) {
      const a = (k / 48) * Math.PI * 2;
      if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < 0.45) continue;
      this.fanPos.push({
        x: Math.cos(a) * (4.3 + (k % 2) * 0.35),
        z: Math.sin(a) * (3.2 + (k % 2) * 0.35),
        y: 0.24,
        yr: k < 30 ? 2021 : 2022,
      });
    }
    this.fanPos.sort((a, b) => a.yr - b.yr);

    const fanGeo = new THREE.CapsuleGeometry(0.14, 0.14, 4, 8);
    this.fansMesh = new THREE.InstancedMesh(fanGeo, clayMat(0xffffff, 0.85), this.fanPos.length);
    const fanCols = [0xE0675A, 0x3554A8, 0xF2C866, 0xFAF3E6, 0x7FB7A8, 0xC9925E];
    const col = new THREE.Color();
    this.fanPos.forEach((f, i) => {
      this.fansMesh.setColorAt(i, col.setHex(fanCols[i % fanCols.length]));
      this.fanYears.push(f.yr);
    });
    if (this.fansMesh.instanceColor) this.fansMesh.instanceColor.needsUpdate = true;
    this.fansMesh.frustumCulled = false;
    this.fansMesh.visible = false;
    this.house.add(this.fansMesh);

    // 2024：苏州门楼与新建元冠名牌
    const gate24 = reg(new THREE.Group(), 2024, 6);
    gate24.position.set(6.7, 0, 0);
    gate24.rotation.y = Math.PI / 2;
    const pillarL = new THREE.Mesh(roundedBoxGeo(0.7, 2.2, 0.38, 0.06), clayMat(0xF7F3EA, 0.86));
    pillarL.position.set(-1.35, 1.1, 0);
    const pillarR = pillarL.clone();
    pillarR.position.x = 1.35;
    const topBar = new THREE.Mesh(roundedBoxGeo(3.6, 0.65, 0.44, 0.06), clayMat(0xF7F3EA, 0.86));
    topBar.position.set(0, 2.35, 0);
    const roofTile = new THREE.Mesh(roundedBoxGeo(3.9, 0.34, 0.72, 0.08), clayMat(0x5E6670, 0.88));
    roofTile.position.set(0, 2.75, 0);
    const gTex = makeSignTex(['2034 杯 · 永久落户苏州', '新建元冠名 · 决赛 3 万人+'], {
      w: 512, h: 150, bg: '#2C3E70', fg: '#FFFFFF', fg2: '#F2C866', border: '#F2C866', fs: 40, fs2: 26, radius: 14,
    });
    const gFace = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 0.78), new THREE.MeshBasicMaterial({ map: gTex, toneMapped: false }));
    gFace.position.set(0, 2.42, 0.25);
    gate24.add(pillarL, pillarR, topBar, roofTile, gFace);

    // 2025：13,402 球衣纪念墙
    const wall25 = reg(new THREE.Group(), 2025, 8);
    const wa = THREE.MathUtils.degToRad(235);
    wall25.position.set(Math.cos(wa) * 8.6, 0, -Math.sin(wa) * 8.6);
    wall25.rotation.y = Math.atan2(Math.cos(wa), -Math.sin(wa));
    const wallBase = new THREE.Mesh(roundedBoxGeo(3.6, 1.9, 0.28, 0.06), clayMat(0xFAF3E6, 0.86));
    wallBase.position.y = 0.95;
    wall25.add(wallBase);
    const jCols = [0xE0675A, 0x3554A8, 0xF2C866, 0x7FB7A8, 0xFFFFFF];
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 8; c++) {
        const j = new THREE.Mesh(roundedBoxGeo(0.30, 0.32, 0.06, 0.03), clayMat(jCols[(r + c) % jCols.length], 0.82));
        j.position.set(-1.4 + c * 0.40, 0.45 + r * 0.42, 0.16);
        wall25.add(j);
      }
    }

    // 2026：海外三国旗 + 7.25 开幕托杯台 + 计分牌
    const f26 = reg(new THREE.Group(), 2026, 10);
    [
      [150, 'la'], [185, 'th'], [220, 'uz'], [115, 'cn'], [255, 'cn'],
    ].forEach(([angDeg, fType]) => {
      const rad = THREE.MathUtils.degToRad(angDeg);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 4.1, 8), clayMat(0x8A7E72, 0.82));
      pole.position.set(Math.cos(rad) * 7.9, 2.05, -Math.sin(rad) * 7.9);
      const fl = makeFlagMesh(fType, 0.65, 0.42);
      fl.position.set(Math.cos(rad) * 7.9 + 0.32, 3.85, -Math.sin(rad) * 7.9);
      f26.add(pole, fl);
    });

    const cupPed = new THREE.Group();
    cupPed.position.set(5.2, 0, 1.5);
    const pedBase = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.74, 0.78, 18), clayMat(0xE0675A, 0.85));
    pedBase.position.y = 0.39;
    const pedTop = new THREE.Mesh(new THREE.CylinderGeometry(0.50, 0.56, 0.10, 18), clayMat(0xF2C85B, 0.75));
    pedTop.position.y = 0.82;
    const cup = makeMiniTrophy(1.25);
    cup.position.y = 0.88;
    const zx = makeMiniCritter('bear', 0x9B3B3B, 0.68);
    zx.position.set(-0.82, 0, 0.35);
    zx.rotation.y = 0.75;
    cupPed.add(pedBase, pedTop, cup, zx);
    f26.add(cupPed);

    // 计分牌（3冠1亚2季）
    const sb = new THREE.Group();
    sb.position.set(-0.8, 0, -9.2);
    sb.rotation.y = -0.35;
    [-1.4, 1.4].forEach((lx) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 3.2, 10), clayMat(0x3D3630, 0.85));
      leg.position.set(lx, 1.6, 0);
      sb.add(leg);
    });
    const sbPanel = new THREE.Mesh(roundedBoxGeo(3.6, 1.45, 0.26, 0.10), clayMat(0x2F3446, 0.82));
    sbPanel.position.y = 3.1;
    const sbTex = makeSignTex(['2034 杯 · 小将 3冠 1亚 2季', '点击看台重播 2021→2026 成长'], {
      w: 512, h: 160, bg: '#2F3446', fg: '#FFFFFF', fg2: '#F2C866', border: '#F2C866', fs: 34, fs2: 22, radius: 14,
    });
    const sbFace = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.0), new THREE.MeshBasicMaterial({ map: sbTex, toneMapped: false }));
    sbFace.position.set(0, 3.18, 0.14);
    sb.add(sbPanel, sbFace);

    const medalCols = [0xE8C25A, 0xC9CCD2, 0xE8C25A, 0xC98A5A, 0xE8C25A, 0xC98A5A];
    for (let k = 0; k < 6; k++) {
      const mMat = new THREE.MeshStandardMaterial({ color: 0x555B6E, emissive: 0x000000, roughness: 0.55 });
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), mMat);
      orb.position.set(-1.25 + k * 0.50, 2.52, 0.16);
      sb.add(orb);
      this.medals.push({ mat: mMat, col: medalCols[k] });
    }
    f26.add(sb);

    const hit = new THREE.Mesh(
      new THREE.CylinderGeometry(8.8, 8.8, 3.4, 20),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hit.position.y = 1.6;
    this.house.add(hit);
    this.clickables.push(hit);
  }

  setYear(Y, animate = true) {
    this.curYear = Y;
    this.yearParts.forEach((p) => {
      const show = p.year <= Y;
      if (show && !p.obj.visible) {
        p.obj.visible = true;
        p.popT = animate ? -p.order * 0.05 : 1;
        if (animate) p.obj.scale.setScalar(0.001);
        else p.obj.scale.copy(p.obj.userData.s0);
      } else if (!show) {
        p.obj.visible = false;
      } else if (!animate) {
        p.obj.scale.copy(p.obj.userData.s0);
        p.popT = 1;
      }
    });

    if (this.fansMesh) {
      this.fansMesh.visible = true;
      this.fansMesh.count = this.fanYears.filter((y) => y <= Y).length;
    }

    this.medals.forEach((md, k) => {
      const on = 2021 + k <= Y;
      md.mat.color.setHex(on ? md.col : 0x555B6E);
      md.mat.emissive.setHex(on ? md.col : 0x000000);
      md.mat.emissiveIntensity = on ? 0.32 : 0;
    });

    if (animate) sfx.pop?.(Y - 2021);
  }

  playYears() {
    this.state = 'building';
    this.setYear(2021, false);
    this.yearPlay = { y: 2021, t: 0 };
    sfx.rise?.();
  }

  triggerBuild() {
    if (this.state === 'building' || this.state === 'ready') return;
    if (this.portalArrow) this.portalArrow.visible = false;
    this.playYears();
  }

  triggerCollapse() {}

  replayBuild(speed = this.buildSpeed) {
    this.buildSpeed = speed;
    this.state = 'dormant';
    this.triggerBuild();
  }

  forceBuilt() {
    this.state = 'ready';
    this.yearPlay = null;
    if (this.portalArrow) this.portalArrow.visible = false;
    this.setYear(2026, false);
  }

  handleClick() {
    if (this.state === 'dormant') {
      this.triggerBuild();
      return true;
    }
    this.playYears();
    getStoryDialogueUI().showDialogue({
      speaker: '2034 杯 · 会长大的球场',
      speakerColor: '#C9704C',
      html: '从 <b>2021 年</b>苏州奥体 800 人室外训练场起步，历经 <b>2022 抖音 8.7 万在线</b>、<b>2024 永久落户苏州</b>、<b>2025 13,402 人海选</b>，长成 <b>2026 年超 3 万人</b>的主场看台！（看台正在为你重播 2021→2026 成长过程）',
      hint: '点击继续漫步 ▼',
    });
    return true;
  }

  update(dt) {
    this.time += dt;
    this.root.position.set(this.cx, 0, this.cz);
    this.root.rotation.y = this.rotY;
    this.house.scale.setScalar(this.scale);
    this.syncColliders(this.state === 'building' || this.state === 'ready');

    if (this.portalArrow && this.state === 'dormant') {
      this.portalArrow.visible = true;
      this.portalArrow.position.y = 1.4 + Math.sin(this.time * 3.2) * 0.14;
    }

    if (this.yearPlay) {
      this.yearPlay.t += dt * (this.buildSpeed || 1);
      if (this.yearPlay.t >= 0.48) {
        this.yearPlay.t = 0;
        this.yearPlay.y++;
        if (this.yearPlay.y <= 2026) {
          this.setYear(this.yearPlay.y, true);
        } else {
          this.yearPlay = null;
          this.state = 'ready';
        }
      }
    }

    this.yearParts.forEach((p) => {
      if (!p.obj.visible || p.popT >= 1) return;
      p.popT = Math.min(1, p.popT + dt * 2.2);
      const k = Math.max(0.001, p.popT <= 0 ? 0.001 : easeOutBack(p.popT));
      p.obj.scale.copy(p.obj.userData.s0).multiplyScalar(k);
    });

    if (this.fansMesh && this.fansMesh.visible) {
      const dummy = new THREE.Object3D();
      const cnt = this.fansMesh.count;
      for (let i = 0; i < cnt; i++) {
        const f = this.fanPos[i];
        const wave = Math.max(0, Math.sin(this.time * 2.8 - Math.atan2(f.z, f.x) * 2)) * 0.10;
        dummy.position.set(f.x, f.y + wave, f.z);
        dummy.updateMatrix();
        this.fansMesh.setMatrixAt(i, dummy.matrix);
      }
      this.fansMesh.instanceMatrix.needsUpdate = true;
    }

    return null;
  }
}
