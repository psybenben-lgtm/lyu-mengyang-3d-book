// ============================================================================
// 2018·12 · 清华附中签约马约翰班（XJ-010）— Scene Cartridge
// 替代原彩蛋教室，安置在 2018 北方铁轨站点旁（配合金黄银杏树团）
// 展陈档案：XJ-010 ｜ 2018年12月28日 王殿军与董路在清华附中礼堂签约
// Slogan：兼顾学业与足球，踏上体教融合之路
// 交互组合：
//   - Q版黏土签约桌 + 两份微微发光的卷轴合同（点击缓缓展开，浮现 slogan）
//   - 8 名入选马约翰班的迷你小将
//   - 话筒立牌（点击飘出对话气泡与声波环，模拟邝兆镭代表发言效果）
//   - 两项交互体验完毕后解锁藏品「清华附中签约纪念卷轴」
// ============================================================================
import * as THREE from 'three';
import {
  clayMat, roundedBoxGeo, makeSignTex, makeSignBoard, makePortalArrow,
  makeMiniCritter, easeOutBack,
} from './clayHelpers.js';
import { player, pose } from './exhibitPlayers.js';
import { blobShadowTexture, canvasTexture, FONT } from '../textures.js';
import { sfx } from '../audio.js';
import { getStoryDialogueUI } from '../ui/dialogueBox.js';

export const TSINGHUA_CONTRACT_ITEM = {
  id: 'tsinghua_contract_2018',
  name: '清华附中签约卷轴 (2018·12)',
  category: 'souvenir',
  meta: {
    year: '2018',
    month: '12',
    code: 'XJ-010',
    tier: 'S · 体教融合',
    spot: '北京·清华附中礼堂',
    slogan: '兼顾学业与足球，踏上体教融合之路',
  },
};

export class TsinghuaScene {
  constructor(scene, world, cx = -17.5, cz = -21.5, {
    rotDeg = 14,
    scale = 1.0,
    buildSpeed = 1.0,
    store = null,
    onAward = null,
  } = {}) {
    this.scene = scene;
    this.world = world;
    this.cx = cx;
    this.cz = cz;
    this.rotY = THREE.MathUtils.degToRad(-rotDeg);
    this.scale = scale;
    this.buildSpeed = buildSpeed;
    this.store = store;
    this.onAward = onAward;

    this.state = 'ready';
    this.time = 0;
    this.buildT = 1;
    this.scrollOpen = 0; // 0..1 合同展开进度
    this.scrollOpened = false;
    this.micTimer = 0;
    this.micSpoken = false;
    this.awarded = false;

    this.root = new THREE.Group();
    this.root.position.set(cx, 0, cz);
    this.root.rotation.y = this.rotY;
    this.house = new THREE.Group();
    this.house.scale.setScalar(scale);
    this.root.add(this.house);
    this.scene.add(this.root);

    this.scrollParts = [];
    this.sloganBanner = null;
    this.micBubbles = [];
    this.micWaves = [];
    this.kids = [];
    this.clickables = [];
    this.portalArrow = null;
    this.portalHit = null;
    this.clayMeshes = [];
    this.awardAnchor = new THREE.Vector3(0, 1.5, 0);

    // 圆形底座碰撞体
    this.colliders = [
      { x: cx, z: cz, r: 2.35 * scale, enabled: true },
    ];
    this.colliders.forEach((c) => world?.circles?.push(c));
  }

  get standSpot() {
    const local = new THREE.Vector3(0, 0, 4.4 * this.scale).applyAxisAngle(new THREE.Vector3(0, 1, 0), this.rotY);
    return new THREE.Vector3(this.cx + local.x, 0, this.cz + local.z);
  }

  get focusTarget() {
    return new THREE.Vector3(this.cx, 1.2 * this.scale, this.cz);
  }

  toWorld(lx, ly, lz) {
    return new THREE.Vector3(lx * this.scale, ly * this.scale, lz * this.scale)
      .applyAxisAngle(new THREE.Vector3(0, 1, 0), this.rotY)
      .add(new THREE.Vector3(this.cx, 0, this.cz));
  }

  async init() {
    this.portalArrow = makePortalArrow(1.25);
    this.root.add(this.portalArrow);

    this.portalHit = new THREE.Mesh(
      new THREE.CylinderGeometry(3.2, 3.2, 2.2, 14),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    this.portalHit.position.y = 1.0;
    this.root.add(this.portalHit);

    const addProp = (mesh) => {
      this.house.add(mesh);
      return mesh;
    };

    // 1. 清华礼堂紫白奶油台阶地台
    const stageBase = new THREE.Mesh(roundedBoxGeo(5.6, 0.24, 4.0, 0.10), clayMat(0xFAF3E6, 0.86));
    stageBase.position.y = 0.12;
    const purpleRim = new THREE.Mesh(roundedBoxGeo(5.74, 0.08, 4.14, 0.04), clayMat(0x74508C, 0.82));
    purpleRim.position.y = 0.22;
    const redCarpet = new THREE.Mesh(roundedBoxGeo(3.6, 0.04, 2.2, 0.03), clayMat(0xD95E52, 0.85));
    redCarpet.position.set(0, 0.26, 0.25);
    addProp(stageBase);
    addProp(purpleRim);
    addProp(redCarpet);

    // 2. 礼堂背景「清华附中 · 马约翰班签约仪式」典雅拱门背板
    const archGroup = new THREE.Group();
    archGroup.position.set(0, 0.24, -1.35);
    [-1.65, 1.65].forEach((px) => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 1.95, 14), clayMat(0xFAF3E6, 0.84));
      col.position.set(px, 0.98, 0);
      archGroup.add(col);
      const cap = new THREE.Mesh(roundedBoxGeo(0.42, 0.16, 0.42, 0.05), clayMat(0x74508C, 0.82));
      cap.position.set(px, 1.98, 0);
      archGroup.add(cap);
    });
    const lintel = new THREE.Mesh(roundedBoxGeo(3.75, 0.62, 0.24, 0.08), clayMat(0x74508C, 0.82));
    lintel.position.set(0, 2.15, 0);
    archGroup.add(lintel);
    const headerFace = new THREE.Mesh(
      new THREE.PlaneGeometry(3.45, 0.48),
      new THREE.MeshBasicMaterial({
        map: makeSignTex(['清华附中 · 马约翰班签约仪式', '2018.12.28 · 王殿军 & 董路'], {
          w: 640, h: 112, radius: 14, bg: '#FAF3E6', fg: '#5D3D75', fg2: '#8B6854', border: '#E8C664', fs: 28, fs2: 18,
        }),
        side: THREE.DoubleSide,
        toneMapped: false,
      })
    );
    headerFace.position.set(0, 2.15, 0.14);
    const headerBack = headerFace.clone();
    headerBack.position.set(0, 2.15, -0.14);
    archGroup.add(headerFace, headerBack);
    addProp(archGroup);

    // 3. Q版黏土签约桌 + 紫红桌旗
    const deskGroup = new THREE.Group();
    deskGroup.position.set(0, 0.26, -0.35);
    const deskTop = new THREE.Mesh(roundedBoxGeo(2.35, 0.14, 1.05, 0.06), clayMat(0xC99563, 0.84));
    deskTop.position.y = 0.72;
    const deskSkirt = new THREE.Mesh(roundedBoxGeo(2.15, 0.68, 0.86, 0.05), clayMat(0xB84A42, 0.86));
    deskSkirt.position.y = 0.34;
    const clothTrim = new THREE.Mesh(roundedBoxGeo(1.65, 0.04, 1.09, 0.02), clayMat(0xF0C95A, 0.80));
    clothTrim.position.y = 0.78;
    deskGroup.add(deskTop, deskSkirt, clothTrim);
    addProp(deskGroup);

    // 4. 两份微微发光的卷轴合同（可点击缓缓展开并浮现 slogan）
    const scrollPositions = [-0.48, 0.48];
    const glowMat = new THREE.MeshStandardMaterial({
      color: 0xFFF7E2,
      emissive: 0xFFE6A3,
      emissiveIntensity: 0.24,
      roughness: 0.78,
    });
    const rodMat = clayMat(0xB58250, 0.82);

    scrollPositions.forEach((sx, idx) => {
      const sg = new THREE.Group();
      sg.position.set(sx, 0.84, 0.02);

      // 合同平铺纸页（从中间向左右展开 scale.x）
      const sheet = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.025, 0.56), glowMat.clone());
      sheet.scale.x = 0.22;
      const rodL = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.64, 10), rodMat);
      rodL.rotation.x = Math.PI / 2;
      rodL.position.x = -0.10;
      const rodR = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.64, 10), rodMat);
      rodR.rotation.x = Math.PI / 2;
      rodR.position.x = 0.10;

      // 盖章小金印
      const seal = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.02, 12), clayMat(0xD95448, 0.75));
      seal.position.set(0.14, 0.022, 0.12);
      seal.visible = false;

      sg.add(sheet, rodL, rodR, seal);
      const hitScroll = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.35, 0.72), new THREE.MeshBasicMaterial({ visible: false }));
      hitScroll.position.y = 0.12;
      hitScroll.userData.tsAction = 'scroll';
      sg.add(hitScroll);
      this.clickables.push(hitScroll);

      this.scrollParts.push({ sg, sheet, rodL, rodR, seal, phase: idx * 0.8 });
      deskGroup.add(sg);
    });

    // 卷轴展开后浮现的 Slogan 立牌
    const sloganTex = makeSignTex(['兼顾学业与足球', '踏上体教融合之路'], {
      w: 520, h: 140, radius: 22, bg: '#FFF7DF', fg: '#5D3D75', fg2: '#B85A38', border: '#E8C664', fs: 34, fs2: 26,
    });
    this.sloganBanner = new THREE.Sprite(new THREE.SpriteMaterial({
      map: sloganTex, transparent: true, opacity: 0, depthWrite: false, toneMapped: false,
    }));
    this.sloganBanner.scale.set(2.9, 0.78, 1);
    this.sloganBanner.position.set(0, 1.78, 0.15);
    deskGroup.add(this.sloganBanner);

    // 5. 话筒立牌（桌面右侧 / 发言点，点击飘出对话气泡模拟发言效果）
    const micGroup = new THREE.Group();
    micGroup.position.set(1.42, 0.26, 0.25);
    const micBase = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.08, 14), clayMat(0x464B5C, 0.8));
    micBase.position.y = 0.04;
    const micStem = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.04, 0.96, 10), clayMat(0x6D7285, 0.75));
    micStem.position.y = 0.52;
    const micHead = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), clayMat(0xF2C85B, 0.7));
    micHead.position.set(0, 1.04, 0.06);
    const micTag = makeSignBoard(['邝兆镭发言', '点我倾听'], {
      w: 1.05, h: 0.44, postH: 0.18, bg: '#FFF6DE', border: '#74508C', fg: '#5D3D75', fs: 24, fs2: 18,
    });
    micTag.position.set(0, 0.52, -0.22);
    const hitMic = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 1.5, 10), new THREE.MeshBasicMaterial({ visible: false }));
    hitMic.position.y = 0.75;
    hitMic.userData.tsAction = 'mic';
    micGroup.add(micBase, micStem, micHead, micTag, hitMic);
    this.clickables.push(hitMic);

    // 话筒声波光环 & 发言气泡群
    for (let i = 0; i < 3; i++) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.26, 0.022, 8, 24),
        new THREE.MeshBasicMaterial({ color: 0xFFE28A, transparent: true, opacity: 0, toneMapped: false })
      );
      ring.position.set(0, 1.06, 0.08);
      ring.visible = false;
      micGroup.add(ring);
      this.micWaves.push(ring);
    }

    const lines = [
      '「2018.12.28 清华附中礼堂！」',
      '「首批8名小将入读马约翰班！」',
      '「兼顾学业，也能踢好足球！」',
    ];
    lines.forEach((txt, i) => {
      const c = document.createElement('canvas');
      c.width = 460;
      c.height = 104;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#FFF9E8';
      ctx.strokeStyle = '#74508C';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(8, 8, 444, 88, 22);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#4B3260';
      ctx.font = 'bold 26px ' + FONT;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(txt, 230, 52, 420);
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({
        map: canvasTexture(c), transparent: true, opacity: 0, depthWrite: false, toneMapped: false,
      }));
      sp.scale.set(2.35, 0.54, 1);
      sp.position.set(0.15, 1.5 + i * 0.46, 0.1);
      sp.visible = false;
      micGroup.add(sp);
      this.micBubbles.push(sp);
    });
    addProp(micGroup);

    // 6. 8 个首批入选马约翰班的迷你小人（分列前台两侧欢喜站队，中间佩戴红领巾/校徽色）
    const kidPalette = [0xD95448, 0x3554A8, 0x4E8E72, 0xE6A23C, 0x74508C, 0x3554A8, 0xD95448, 0x4E8E72];
    const kidPositions = [
      [-2.15, 0.26, 0.65], [-1.55, 0.26, 0.88], [-0.92, 0.26, 0.96], [-0.30, 0.26, 0.98],
      [0.30,  0.26, 0.98], [0.92,  0.26, 0.96], [1.55,  0.26, 0.88], [2.15,  0.26, 0.65],
    ];
    kidPositions.forEach(([kx, ky, kz], i) => {
      const kind = i === 0 ? 'cat' : i % 3 === 1 ? 'lion' : i % 3 === 2 ? 'bear' : 'rabbit';
      const kid = makeMiniCritter(kind, kidPalette[i], 0.56);
      kid.position.set(kx, ky, kz);
      kid.userData.baseY = ky;
      kid.userData.phase = i * 0.72;
      addProp(kid);
      this.kids.push(kid);
    });

    // 7. 投影垫
    const sh = new THREE.Mesh(
      new THREE.PlaneGeometry(6.8, 5.2),
      new THREE.MeshBasicMaterial({ map: blobShadowTexture(), transparent: true, depthWrite: false, opacity: 0.32 })
    );
    sh.rotation.x = -Math.PI / 2;
    sh.position.y = 0.008;
    sh.renderOrder = 3;
    addProp(sh);

    // 2 名真实 3D 绑骨小将签约代表（替代白模球体，站立在礼堂签约桌两翼）
    try {
      const [repA, repB] = await Promise.all([
        player(this.house, 'v1', 0.96),
        player(this.house, 'v2', 0.96),
      ]);
      pose(repA, -1.55, -0.15, -0.14, 0.45, 0.0, 0.18, 0.65, 0);
      pose(repB, 1.85, 0.25, -0.14, -0.45, 0.0, 0.18, 0.85, 0);
      this.repPlayers = [repA, repB];
    } catch (_) {}

    if (this.portalArrow) this.portalArrow.visible = false;
    this.house.scale.setScalar(this.scale);
  }

  triggerBuild() {
    this.state = 'ready';
    this.buildT = 1;
    if (this.portalArrow) this.portalArrow.visible = false;
    this.house.scale.setScalar(this.scale);
  }

  triggerCollapse() {}

  replayBuild(speed = this.buildSpeed) {
    this.buildSpeed = speed;
    this.state = 'ready';
  }

  forceBuilt() {
    this.state = 'ready';
    this.buildT = 1;
    if (this.portalArrow) this.portalArrow.visible = false;
    this.house.scale.setScalar(this.scale);
  }

  checkAward() {
    if (this.awarded || !this.scrollOpened || !this.micSpoken) return;
    this.awarded = true;
    const item = TSINGHUA_CONTRACT_ITEM;
    if (this.store && !this.store.profile?.inventory?.some((it) => it.id === item.id)) {
      this.store.collectItem(item).then((ok) => {
        if (ok) this.onAward?.(this.toWorld(0, 1.4, 0));
      }).catch(() => {});
    }
  }

  handleClick(obj) {
    if (this.state === 'dormant') {
      this.triggerBuild();
    }
    const action = obj?.userData?.tsAction;
    if (action === 'scroll') {
      this.scrollOpened = true;
      sfx.chime?.(2);
      this.checkAward();
      getStoryDialogueUI().showDialogue({
        speaker: '2018·12 清华附中签约（XJ-010）',
        speakerColor: '#74508C',
        html: '<b>2018年12月28日</b>，王殿军校长与董路在北京<b>清华附中礼堂</b>完成签约，<b>首批8名 2009 级中国足球小将</b>正式入读清华附中马约翰班。<br>📜 <i>Slogan：兼顾学业与足球，踏上体教融合之路！</i>',
        hint: this.micSpoken ? '🎉 已体验本区全部故事交互，签约卷轴藏品已收录！' : '提示：再点击右侧话筒立牌，聆听邝兆镭发言！',
      });
      return true;
    }
    if (action === 'mic') {
      this.micSpoken = true;
      this.micTimer = 3.2;
      sfx.cheer?.();
      this.checkAward();
      getStoryDialogueUI().showDialogue({
        speaker: '邝兆镭代表首批8名小将发言',
        speakerColor: '#D95448',
        html: '<b>签约仪式现场</b>，邝兆镭走上话筒立牌代表全队发言：小将们既进入名校马约翰班安心读书，又继续坚持高水平足球训练，正式开启中国足球小将<b>「体教融合」</b>新阶段！',
        hint: this.scrollOpened ? '🎉 已体验本区全部故事交互，签约卷轴藏品已收录！' : '提示：点击桌面两份卷轴合同，可展开查看签约书！',
      });
      return true;
    }

    // 点击其他建筑部位打开盲人友好导览总述
    getStoryDialogueUI().showDialogue({
      speaker: '2018·12 · 清华附中签约现场',
      speakerColor: '#74508C',
      html: '<b>时间</b>：2018年12月28日 ｜ <b>地点</b>：北京清华附中礼堂。<br><b>画面说明</b>：紫白校门签约桌前摆着两份微光签约卷轴，台前站着首批 8 名入选马约翰班的小小将与发言话筒。<br>👉 点击<b>桌上的卷轴合同</b>展开校企誓言，点击<b>右侧话筒立牌</b>触发邝兆镭发言气泡！',
      hint: '点击继续游览 ▼',
    });
    return true;
  }

  update(dt, activeChar) {
    this.time += dt;
    this.colliders[0].x = this.cx;
    this.colliders[0].z = this.cz;
    this.colliders[0].enabled = true;

    if (this.portalArrow) this.portalArrow.visible = false;

    if (this.repPlayers) {
      const wave = this.micTimer > 0 ? Math.sin(this.time * 7.5) * 0.25 : Math.sin(this.time * 2.2) * 0.08;
      pose(this.repPlayers[0], -1.55, -0.15, -0.14, 0.45, 0, 0.12, 0.55 + wave, 0);
      pose(this.repPlayers[1], 1.85, 0.25, -0.14, -0.45, 0, 0.12, 0.85 - wave, 0);
    }

    // 合同卷轴微光 & 展开动画
    if (this.scrollOpened && this.scrollOpen < 1) {
      this.scrollOpen = Math.min(1, this.scrollOpen + dt * 1.8);
    }
    const open = this.scrollOpen;
    this.scrollParts.forEach((sp) => {
      const hover = this.state === 'ready' ? 0.018 * Math.sin(this.time * 2.4 + sp.phase) : 0;
      sp.sg.position.y = 0.84 + hover;
      sp.sheet.scale.x = 0.22 + 0.78 * open;
      sp.sheet.material.emissiveIntensity = 0.20 + 0.14 * Math.sin(this.time * 3.2 + sp.phase);
      sp.rodL.position.x = -0.09 - 0.27 * open;
      sp.rodR.position.x = 0.09 + 0.27 * open;
      sp.seal.visible = open > 0.72;
    });
    if (this.sloganBanner) {
      this.sloganBanner.material.opacity = THREE.MathUtils.clamp((open - 0.35) * 1.6, 0, 1);
      this.sloganBanner.position.y = 1.65 + open * 0.24 + Math.sin(this.time * 2.2) * 0.04;
    }

    // 话筒发言气泡与声波
    if (this.micTimer > 0) {
      this.micTimer = Math.max(0, this.micTimer - dt);
      const prog = 1 - this.micTimer / 3.2;
      this.micWaves.forEach((ring, i) => {
        const w = (prog * 2.4 + i * 0.32) % 1;
        ring.visible = true;
        ring.scale.setScalar(0.55 + w * 2.1);
        ring.material.opacity = (1 - w) * 0.85;
      });
      this.micBubbles.forEach((b, i) => {
        const bp = THREE.MathUtils.clamp((prog - i * 0.14) / 0.35, 0, 1);
        b.visible = bp > 0.02;
        b.material.opacity = Math.sin(Math.min(1, prog * 1.1) * Math.PI);
        b.position.y = 1.48 + i * 0.48 + prog * 0.32;
      });
    } else {
      this.micWaves.forEach((r) => { r.visible = false; });
      this.micBubbles.forEach((b) => { b.visible = false; });
    }

    // 8名迷你小将呼吸/跳跃
    const jumpBoost = this.micTimer > 0 ? 1.8 : 0.45;
    this.kids.forEach((k) => {
      const bob = Math.max(0, Math.sin(this.time * (this.micTimer > 0 ? 7.2 : 2.6) + k.userData.phase));
      k.position.y = k.userData.baseY + bob * 0.08 * jumpBoost;
    });

    // 玩家走近自动柔和点亮
    if (activeChar && this.state === 'dormant') {
      const d = Math.hypot(activeChar.position.x - this.cx, activeChar.position.z - this.cz);
      if (d < 6.4) this.triggerBuild();
    }

    return null;
  }
}
