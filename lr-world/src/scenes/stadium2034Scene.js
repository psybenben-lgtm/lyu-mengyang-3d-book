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
  constructor(scene, world, cx = -30.5, cz = 4.5, { rotDeg = 0, scale = 1.24, buildSpeed = 1.0 } = {}) {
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
    this.curYear = 2021;
    this.yearPlay = null;
    this.clickables = [];
    this.portalArrow = null;
    this.portalHit = null;
    this.waveTime = 0;

    // 环状外圈碰撞体（留出正东开口供玩家步入球场，半径严格贴合放大后看台外缘！）
    this.colliders = [];
    for (let a = 48; a <= 312; a += 44) {
      const rad = THREE.MathUtils.degToRad(a);
      const col = { x: cx, z: cz, r: 2.2, lx: Math.cos(rad) * 9.8, lz: -Math.sin(rad) * 9.8, enabled: false };
      this.colliders.push(col);
      world?.circles?.push(col);
    }
  }

  get standSpot() {
    const local = new THREE.Vector3(8.2, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), this.rotY);
    return new THREE.Vector3(this.cx + local.x, 0, this.cz + local.z);
  }

  get focusTarget() {
    return new THREE.Vector3(this.cx + 1.2, 2.2 * this.scale, this.cz + 0.5);
  }

  syncColliders(enabled) {
    this.colliders.forEach((c) => {
      const wp = new THREE.Vector3(c.lx * this.scale, 0, c.lz * this.scale)
        .applyAxisAngle(new THREE.Vector3(0, 1, 0), this.rotY);
      c.x = this.cx + wp.x;
      c.z = this.cz + wp.z;
      c.r = 2.0 * this.scale;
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
    this.portalArrow = makePortalArrow(1.4);
    this.portalArrow.visible = false;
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
      this.yearParts.push({ obj, year, order, animP: 0, wantShow: false });
      this.house.add(obj);
      return obj;
    };

    // 2021 基础首层矮看台环场底座（确保即使停在 2021 年也始终可见宏伟看台轮廓，不再一片空地）
    const baseTerrace = new THREE.Mesh(this.makeArcGeo(5.75, 6.90, 0.44, 42, 318), clayMat(0xEFE3CE, 0.88));
    reg(baseTerrace, 2021, 0);

    // 2022：抖音竖屏大屏 87,891（安放于东北翼外沿，绝不重叠内部球场）
    const ph22 = reg(new THREE.Group(), 2022, 1);
    ph22.position.set(6.8, 0, -4.8);
    ph22.rotation.y = -0.52;
    const phoneBody = new THREE.Mesh(roundedBoxGeo(1.5, 2.7, 0.24, 0.14), clayMat(0x2F3446, 0.82));
    phoneBody.position.y = 1.35;
    const phTex = makeSignTex(['87,891', '决赛峰值在线 ♥'], {
      w: 256, h: 400, bg: '#FFF1F0', fg: '#E0675A', border: '#E0675A', fs: 56, fs2: 24, radius: 18,
    });
    const phFace = new THREE.Mesh(new THREE.PlaneGeometry(1.26, 2.24), new THREE.MeshBasicMaterial({ map: phTex, toneMapped: false }));
    phFace.position.set(0, 1.35, 0.13);
    ph22.add(phoneBody, phFace);

    // 2023–2026 演唱会级宏观马蹄形叠层大看台（rIn = 5.8..10.4，与西侧铁轨保持充裕间距，完全环抱内场）
    const tierDef = [
      [5.8,  6.85, 0.88],
      [6.85, 7.95, 1.78],
      [7.95, 9.15, 2.74],
      [9.15, 10.45, 3.76],
    ];
    const segs = [
      [0, 140, 220, 2023],
      [0, 42,  140, 2024],
      [0, 220, 318, 2024],
      [1, 140, 220, 2024],
      [1, 42,  140, 2025],
      [1, 220, 318, 2025],
      [2, 42,  318, 2025],
      [3, 42,  318, 2026],
    ];
    segs.forEach(([ti, a0, a1, yr], k) => {
      const [ri, ro, h] = tierDef[ti];
      const mat = clayMat(ti % 2 ? 0xFAF3E6 : 0xD98B6A, 0.86);
      const m = new THREE.Mesh(this.makeArcGeo(ri, ro, h, a0, a1), mat);
      reg(m, yr, k + 2);
      [0.32, 0.70].forEach((f) => {
        const r = ri + (ro - ri) * f;
        const step = 0.72 / r;
        for (let a = THREE.MathUtils.degToRad(a0) + step / 2; a < THREE.MathUtils.degToRad(a1); a += step) {
          this.fanPos.push({ x: Math.cos(a) * r, z: -Math.sin(a) * r, y: h + 0.28, yr });
        }
      });
    });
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

    // 2024：苏州门楼与新建元冠名牌（立于东侧迎宾正门）
    const gate24 = reg(new THREE.Group(), 2024, 6);
    gate24.position.set(7.4, 0, 0);
    gate24.rotation.y = Math.PI / 2;
    const pillarL = new THREE.Mesh(roundedBoxGeo(0.7, 2.4, 0.38, 0.06), clayMat(0xF7F3EA, 0.86));
    pillarL.position.set(-1.55, 1.2, 0);
    const pillarR = pillarL.clone();
    pillarR.position.x = 1.55;
    const topBar = new THREE.Mesh(roundedBoxGeo(4.0, 0.68, 0.44, 0.06), clayMat(0xF7F3EA, 0.86));
    topBar.position.set(0, 2.55, 0);
    const roofTile = new THREE.Mesh(roundedBoxGeo(4.3, 0.36, 0.72, 0.08), clayMat(0x5E6670, 0.88));
    roofTile.position.set(0, 2.96, 0);
    const gTex = makeSignTex(['2034 杯 · 永久落户苏州', '新建元冠名 · 决赛 3 万人+'], {
      w: 512, h: 150, bg: '#2C3E70', fg: '#FFFFFF', fg2: '#F2C866', border: '#F2C866', fs: 40, fs2: 26, radius: 14,
    });
    const gFace = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 0.82), new THREE.MeshBasicMaterial({ map: gTex, toneMapped: false }));
    gFace.position.set(0, 2.60, 0.25);
    gate24.add(pillarL, pillarR, topBar, roofTile, gFace);

    // 2025：13,402 球衣纪念墙 + 四座球场大型照明灯塔（支撑体育场宏大舞台感！）
    const wall25 = reg(new THREE.Group(), 2025, 8);
    const wa = THREE.MathUtils.degToRad(235);
    wall25.position.set(Math.cos(wa) * 10.7, 0, -Math.sin(wa) * 10.7);
    wall25.rotation.y = Math.atan2(Math.cos(wa), -Math.sin(wa));
    const wallBase = new THREE.Mesh(roundedBoxGeo(3.8, 2.1, 0.28, 0.06), clayMat(0xFAF3E6, 0.86));
    wallBase.position.y = 1.05;
    wall25.add(wallBase);
    const jCols = [0xE0675A, 0x3554A8, 0xF2C866, 0x7FB7A8, 0xFFFFFF];
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 8; c++) {
        const j = new THREE.Mesh(roundedBoxGeo(0.30, 0.32, 0.06, 0.03), clayMat(jCols[(r + c) % jCols.length], 0.82));
        j.position.set(-1.4 + c * 0.40, 0.50 + r * 0.44, 0.16);
        wall25.add(j);
      }
    }

    // 4座球场高杆灯塔（2025–2026 大型体育场轮廓）
    const towerGrp = reg(new THREE.Group(), 2025, 9);
    [72, 144, 216, 288].forEach((deg) => {
      const rad = THREE.MathUtils.degToRad(deg);
      const tx = Math.cos(rad) * 9.9;
      const tz = -Math.sin(rad) * 9.9;
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 6.2, 10), clayMat(0x525866, 0.82));
      mast.position.set(tx, 3.1, tz);
      const head = new THREE.Mesh(roundedBoxGeo(1.45, 0.56, 0.28, 0.06), clayMat(0x2F3446, 0.8));
      head.position.set(tx, 6.2, tz);
      head.rotation.y = rad + Math.PI / 2;
      const glow = new THREE.Mesh(
        new THREE.PlaneGeometry(1.28, 0.42),
        new THREE.MeshBasicMaterial({ color: 0xFFF4CE, side: THREE.DoubleSide, toneMapped: false })
      );
      glow.position.set(tx - Math.cos(rad) * 0.16, 6.2, tz + Math.sin(rad) * 0.16);
      glow.rotation.y = rad + Math.PI / 2;
      towerGrp.add(mast, head, glow);
    });

    // 2026：海外三国旗 + 7.25 开幕托杯台 + 计分牌
    const f26 = reg(new THREE.Group(), 2026, 10);
    [
      [148, 'la'], [182, 'th'], [216, 'uz'], [114, 'cn'], [250, 'cn'],
    ].forEach(([angDeg, fType]) => {
      const rad = THREE.MathUtils.degToRad(angDeg);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 5.2, 8), clayMat(0x8A7E72, 0.82));
      pole.position.set(Math.cos(rad) * 11.5, 2.6, -Math.sin(rad) * 11.5);
      const fl = makeFlagMesh(fType, 0.78, 0.48);
      fl.position.set(Math.cos(rad) * 11.5 + 0.38, 4.9, -Math.sin(rad) * 11.5);
      f26.add(pole, fl);
    });

    const cupPed = new THREE.Group();
    cupPed.position.set(6.8, 0, -1.8);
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

    // 计分牌（3冠1亚2季，置于正北看台后上方）
    const sb = new THREE.Group();
    sb.position.set(-0.8, 0, -12.4);
    sb.rotation.y = -0.22;
    [-1.6, 1.6].forEach((lx) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.12, 4.4, 10), clayMat(0x3D3630, 0.85));
      leg.position.set(lx, 2.2, 0);
      sb.add(leg);
    });
    const sbPanel = new THREE.Mesh(roundedBoxGeo(4.2, 1.65, 0.28, 0.10), clayMat(0x2F3446, 0.82));
    sbPanel.position.y = 4.3;
    const sbTex = makeSignTex(['2034 杯 · 小将 3冠 1亚 2季', '翻阅赛历书，见证看台随届生长'], {
      w: 512, h: 160, bg: '#2F3446', fg: '#FFFFFF', fg2: '#F2C866', border: '#F2C866', fs: 34, fs2: 22, radius: 14,
    });
    const sbFace = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 1.15), new THREE.MeshBasicMaterial({ map: sbTex, toneMapped: false }));
    sbFace.position.set(0, 4.38, 0.16);
    sb.add(sbPanel, sbFace);

    const medalCols = [0xE8C25A, 0xC9CCD2, 0xE8C25A, 0xC98A5A, 0xE8C25A, 0xC98A5A];
    for (let k = 0; k < 6; k++) {
      const mMat = new THREE.MeshStandardMaterial({ color: 0x555B6E, emissive: 0x000000, roughness: 0.55 });
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), mMat);
      orb.position.set(-1.35 + k * 0.54, 3.62, 0.18);
      sb.add(orb);
      this.medals.push({ mat: mMat, col: medalCols[k] });
    }
    f26.add(sb);

    // 仅计分牌可点击弹出说明文字（不再覆盖整个球场，也不再在点击时从头重播跳脱动画！）
    const sbHit = new THREE.Mesh(
      new THREE.BoxGeometry(4.4, 2.2, 1.0),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    sbHit.position.set(-0.8, 4.2, -12.4);
    this.house.add(sbHit);
    this.clickables.push(sbHit);
  }

  setYear(Y, animate = true) {
    const prevY = this.curYear;
    this.curYear = Y;
    this.yearParts.forEach((p) => {
      const show = p.year <= Y;
      p.wantShow = show;
      if (show) {
        if (!p.obj.visible) {
          p.obj.visible = true;
          if (animate) {
            p.animP = 0.02;
            p.obj.scale.copy(p.obj.userData.s0).multiplyScalar(0.02);
          } else {
            p.animP = 1;
            p.obj.scale.copy(p.obj.userData.s0);
          }
        } else if (!animate) {
          p.animP = 1;
          p.obj.scale.copy(p.obj.userData.s0);
        }
        // 已展示的老届看台层保持 animP=1，绝不再复位跳闪！
      } else {
        if (!animate) {
          p.animP = 0;
          p.obj.visible = false;
        }
        // animate=true 时在 update() 里平稳收缩后隐藏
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

    if (animate && prevY !== Y) sfx.pop?.(Y - 2021);
  }

  playYears() {
    this.state = 'ready';
    this.yearPlay = null;
    this.setYear(this.curYear || 2021, true);
  }

  triggerBuild() {
    if (this.state === 'ready') return;
    this.state = 'ready';
    this.yearPlay = null;
    if (this.portalArrow) this.portalArrow.visible = false;
    this.setYear(this.curYear || 2026, true);
    sfx.rise?.();
  }

  triggerCollapse() {}

  replayBuild(speed = this.buildSpeed) {
    this.buildSpeed = speed;
    this.state = 'ready';
    this.setYear(this.curYear || 2026, true);
  }

  forceBuilt(targetYear = null) {
    this.state = 'ready';
    this.yearPlay = null;
    if (this.portalArrow) this.portalArrow.visible = false;
    this.setYear(targetYear ?? this.curYear ?? 2026, false);
  }

  handleClick() {
    if (this.state === 'dormant') {
      this.triggerBuild();
      return true;
    }
    getStoryDialogueUI().showDialogue({
      speaker: '2034 杯 · 会长大的球场',
      speakerColor: '#C9704C',
      html: '翻动前方<b>《2034杯赛历书》</b>即可按年份见证看台平稳成长：<b>2021–2022</b> 年为室外草坪起步期，<b>2023→2026</b> 年看台逐层拔地而起，长成 <b>3 万人+</b> 苏州奥体主场！',
      hint: '点击任意空白处关闭 ▼',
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

    this.yearParts.forEach((p) => {
      if (p.wantShow) {
        if (!p.obj.visible) p.obj.visible = true;
        if (p.animP < 1) {
          p.animP = Math.min(1, p.animP + dt * 2.4);
          const ease = 1 - Math.pow(1 - p.animP, 3);
          p.obj.scale.copy(p.obj.userData.s0).multiplyScalar(Math.max(0.01, ease));
        }
      } else if (p.obj.visible) {
        p.animP = Math.max(0, p.animP - dt * 3.2);
        if (p.animP <= 0.01) {
          p.animP = 0;
          p.obj.visible = false;
        } else {
          p.obj.scale.copy(p.obj.userData.s0).multiplyScalar(p.animP * p.animP);
        }
      }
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
