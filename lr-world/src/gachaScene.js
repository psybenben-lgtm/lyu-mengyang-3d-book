// ============================================================================
// 足球小将 3D 孵化旋转抽卡机场景板块（Scene Cartridge v2 · 支持特写检视与双卡池联动）
// 圆形孵化器底座 + 立体主轴 360° 滑动旋转展示台 + 双卡池切换（真实金卡池 / 手绘Q版池）
// 遵循 AGENTS.md 统一场景契约，天然支持 F2 调参台实时拖动、缩放与重播生长！
// ============================================================================
import * as THREE from 'three';
import { downArrowTexture, blobShadowTexture, roughLine, crayonGrain, canvasTexture, FONT } from './textures.js';
import { sfx } from './audio.js';

function easeOutBack(x) {
  const c1 = 1.78, c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

function clayMat(hex, roughness = 0.84, metalness = 0.05) {
  return new THREE.MeshStandardMaterial({ color: hex, roughness, metalness });
}

function makeCrayonPadTex() {
  const c = document.createElement('canvas');
  c.width = 640; c.height = 640;
  const ctx = c.getContext('2d');
  ctx.save();
  ctx.translate(320, 320);

  // 多层柔和蜡笔排线圆垫
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.arc(Math.cos(i * 1.3) * 5, Math.sin(i * 1.7) * 5, 256 - (i % 2) * 10, 0, Math.PI * 2);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(244, 206, 146, 0.24)' : 'rgba(156, 208, 172, 0.22)';
    ctx.fill();
  }

  // 粗糙彩铅虚线圈
  for (let k = 0; k < 28; k++) {
    const a0 = (k / 28) * Math.PI * 2;
    const a1 = a0 + 0.13;
    roughLine(
      ctx,
      [
        [Math.cos(a0) * 242, Math.sin(a0) * 242],
        [Math.cos(a1) * 242, Math.sin(a1) * 242],
      ],
      { color: '#C89246', width: 6, passes: 2, seed: 50 + k, alpha: 0.72 }
    );
  }

  // 前缘手写小标题
  ctx.font = `400 38px ${FONT}`;
  ctx.fillStyle = '#4A3F36';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('球星抽卡孵化台', 0, 276);
  ctx.restore();
  crayonGrain(ctx, 640, 640, 0.22, 88);
  return canvasTexture(c);
}

function makeCardBackTex(poolId) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 352;
  const ctx = c.getContext('2d');
  if (poolId === 'real') {
    const grad = ctx.createLinearGradient(0, 0, 256, 352);
    grad.addColorStop(0, '#9B6D2C');
    grad.addColorStop(0.5, '#1D4D42');
    grad.addColorStop(1, '#122633');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 352);
    ctx.strokeStyle = '#E6C274';
    ctx.lineWidth = 14;
    ctx.strokeRect(10, 10, 236, 332);
    ctx.fillStyle = '#F6D782';
    ctx.font = 'bold 20px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('CHINA FOOTBALL', 128, 164);
    ctx.fillText('9TH GOLD', 128, 194);
  } else {
    ctx.fillStyle = '#B83D32';
    ctx.fillRect(0, 0, 256, 352);
    ctx.strokeStyle = 'rgba(72, 18, 14, 0.25)';
    ctx.lineWidth = 4;
    for (let x = 0; x < 256; x += 32) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 352); ctx.stroke(); }
    for (let y = 0; y < 352; y += 32) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(256, y); ctx.stroke(); }
    ctx.fillStyle = '#252120';
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(32 + i * 64, 0, 32, 0, Math.PI); ctx.fill(); }
    ctx.fillStyle = '#FAF3E4';
    ctx.strokeStyle = '#252120';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(128, 176, 54, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  return canvasTexture(c);
}

export class GachaScene {
  constructor(scene, world, cx = 6.4, cz = 7.4, { onInspectMachine = null, initialPool = 'real' } = {}) {
    this.scene = scene;
    this.world = world;
    this.cx = cx;
    this.cz = cz;
    this.rotY = 0;
    this.scale = 0.88;
    this.buildSpeed = 1.0;
    this.state = 'dormant'; // 'dormant' | 'building' | 'ready' | 'collapsing'
    this.onInspectMachine = onInspectMachine;
    this.activePool = initialPool;

    this.pools = {
      real: {
        accentHex: 0xC89843,
        ringHex: 0x45B59B,
        edgeHex: 0xE8C882,
        cards: [
          './cards/real_lyu_gold.jpg',
          './cards/real_bicycle_gold.jpg',
          './cards/real_45_gold.jpg',
          './cards/real_goal_gold.jpg',
        ],
      },
      chibi: {
        accentHex: 0xC94D40,
        ringHex: 0xF3C252,
        edgeHex: 0xFAF3E6,
        cards: [
          './cards/card_power_shot.jpg',
          './cards/card_bicycle_kick.jpg',
          './cards/card_45_blast.jpg',
          './cards/card_goal_frame.jpg',
        ],
      },
    };

    this.root = new THREE.Group();
    this.root.position.set(cx, 0, cz);
    this.house = new THREE.Group(); // 兼容 studioInspector 的 scale 控制口
    this.house.scale.setScalar(this.scale);
    this.machinePivot = this.house;
    this.root.add(this.house);
    this.scene.add(this.root);

    this.buildParts = [];
    this.carouselSlots = [];
    this.ledBeads = [];
    this.clickables = [];
    this.carouselGroup = null;
    this.finialOrb = null;
    this.haloRing = null;
    this.portalArrow = null;
    this.portalHit = null;

    this.accentMat = clayMat(this.pools[initialPool].accentHex, 0.78, 0.10);
    this.energyMat = new THREE.MeshStandardMaterial({
      color: this.pools[initialPool].ringHex,
      emissive: this.pools[initialPool].ringHex,
      emissiveIntensity: 0.36,
      roughness: 0.45,
    });

    this.spindleAngle = 0;
    this.spindleVel = 0;
    this.targetSpindleAngle = null;
    this.poolSwapSpin = 0;
    this.lastDetentIndex = 0;

    this.buildTime = 0;
    this.collapseTime = 0;
    this.time = 0;
    this.hoverBounce = 0;

    this.collider = { x: cx, z: cz, r: 1.55 * this.scale, enabled: false };
    if (world?.circles) world.circles.push(this.collider);
  }

  get standSpot() {
    const local = new THREE.Vector3(-1.85, 0, 2.35).applyAxisAngle(new THREE.Vector3(0, 1, 0), this.rotY);
    return new THREE.Vector3(this.cx + local.x, 0, this.cz + local.z);
  }

  get focusTarget() {
    return new THREE.Vector3(this.cx, 1.65 * this.scale, this.cz);
  }

  syncColliders(enabled) {
    this.collider.x = this.cx;
    this.collider.z = this.cz;
    this.collider.r = 1.52 * this.scale;
    this.collider.enabled = enabled;
  }

  regPart(obj, delay, duration, mode = 'pop') {
    const restPos = obj.position.clone();
    const restScale = obj.scale.clone();
    obj.scale.set(0.001, 0.001, 0.001);
    obj.visible = false;
    this.buildParts.push({ obj, delay, duration, mode, restPos, restScale, played: false });
    return obj;
  }

  async init() {
    // 地面手绘蜡笔圆垫 + 底部柔和投影
    const pad = new THREE.Mesh(
      new THREE.PlaneGeometry(5.2, 5.2),
      new THREE.MeshBasicMaterial({
        map: makeCrayonPadTex(),
        transparent: true,
        depthWrite: false,
        toneMapped: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      })
    );
    pad.rotation.x = -Math.PI / 2;
    pad.position.y = 0.004;
    pad.renderOrder = 3;
    this.root.add(pad);

    const baseShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(3.8, 3.8),
      new THREE.MeshBasicMaterial({
        map: blobShadowTexture(),
        transparent: true,
        depthWrite: false,
        opacity: 0.45,
        toneMapped: false,
      })
    );
    baseShadow.rotation.x = -Math.PI / 2;
    baseShadow.position.y = 0.006;
    baseShadow.renderOrder = 4;
    this.house.add(baseShadow);

    // 未唤醒时的手绘浮动箭头 ⇩ + 隐形点击热区
    const arrowMat = new THREE.SpriteMaterial({
      map: downArrowTexture(),
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    });
    this.portalArrow = new THREE.Sprite(arrowMat);
    this.portalArrow.scale.set(0.76, 0.84, 1);
    this.portalArrow.position.set(0, 1.15, 0);
    this.portalArrow.renderOrder = 24;
    this.root.add(this.portalArrow);

    this.portalHit = new THREE.Mesh(
      new THREE.CylinderGeometry(1.85, 1.85, 2.2, 16),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    this.portalHit.position.set(0, 1.0, 0);
    this.root.add(this.portalHit);

    // 1. 圆形多层孵化器底座 + 4只圆润胶囊支脚
    const baseGroup = new THREE.Group();
    const lowerDisc = new THREE.Mesh(new THREE.CylinderGeometry(1.56, 1.74, 0.34, 44), clayMat(0xFAF3E6, 0.86));
    lowerDisc.position.y = 0.22;
    baseGroup.add(lowerDisc);
    const lowerRim = new THREE.Mesh(new THREE.TorusGeometry(1.58, 0.10, 14, 44), clayMat(0xE8C084, 0.84));
    lowerRim.rotation.x = Math.PI / 2;
    lowerRim.position.y = 0.37;
    baseGroup.add(lowerRim);

    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const foot = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 14), clayMat(0x52463F, 0.88));
      foot.scale.set(1.15, 0.72, 0.95);
      foot.position.set(Math.cos(a) * 1.54, 0.18, Math.sin(a) * 1.54);
      baseGroup.add(foot);
    }
    // 前侧圆润大出卡口与Q弹红金抽卡按钮装饰
    const slotMouth = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.24, 0.26), clayMat(0x3B332E, 0.88));
    slotMouth.position.set(0, 0.26, 1.58);
    baseGroup.add(slotMouth);
    const frontBtn = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.25, 0.14, 24), clayMat(0xE0634E, 0.78));
    frontBtn.rotation.x = Math.PI * 0.38;
    frontBtn.position.set(0, 0.68, 1.38);
    baseGroup.add(frontBtn);

    this.house.add(this.regPart(baseGroup, 0.04, 0.42, 'pop'));

    // 2. 圆形中鼓 + 发光能量环 + 灯珠
    const drumGroup = new THREE.Group();
    const midDrum = new THREE.Mesh(new THREE.CylinderGeometry(1.24, 1.42, 0.62, 44), this.accentMat);
    midDrum.position.y = 0.66;
    drumGroup.add(midDrum);

    const energyBand = new THREE.Mesh(new THREE.TorusGeometry(1.30, 0.075, 14, 44), this.energyMat);
    energyBand.rotation.x = Math.PI / 2;
    energyBand.position.y = 0.66;
    drumGroup.add(energyBand);

    const upperDeck = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.26, 0.22, 44), clayMat(0xFAF3E6, 0.84));
    upperDeck.position.y = 1.04;
    drumGroup.add(upperDeck);

    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const bead = new THREE.Mesh(
        new THREE.SphereGeometry(0.068, 12, 10),
        new THREE.MeshStandardMaterial({ color: 0xFFF2B2, emissive: 0xF4C04E, emissiveIntensity: 0.55, roughness: 0.5 })
      );
      bead.position.set(Math.cos(a) * 1.38, 0.48, Math.sin(a) * 1.38);
      drumGroup.add(bead);
      this.ledBeads.push(bead);
    }
    this.house.add(this.regPart(drumGroup, 0.18, 0.44, 'rise'));

    // 3. 孵化玻璃穹顶 + 中心立体主轴 + 顶冠星石
    const coreGroup = new THREE.Group();
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.96, 28, 20, 0, Math.PI * 2, 0, Math.PI * 0.55),
      new THREE.MeshStandardMaterial({ color: 0xFFFDF9, roughness: 0.28, transparent: true, opacity: 0.32 })
    );
    dome.position.y = 1.12;
    coreGroup.add(dome);

    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.17, 2.34, 22), clayMat(0xFAF3E6, 0.80));
    shaft.position.y = 2.26;
    coreGroup.add(shaft);

    // 中心卡包微缩陈列（让孵化舱内也能看到待抽取的盲盒卡包！）
    const miniPack = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.64, 0.10), this.accentMat);
    miniPack.position.set(0, 1.48, 0.32);
    miniPack.rotation.z = -0.10;
    coreGroup.add(miniPack);

    this.finialOrb = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 1), clayMat(0xF5C856, 0.65, 0.12));
    this.finialOrb.position.y = 3.62;
    coreGroup.add(this.finialOrb);

    this.haloRing = new THREE.Mesh(new THREE.TorusGeometry(1.22, 0.034, 12, 48), this.energyMat);
    this.haloRing.rotation.x = Math.PI / 2 + 0.16;
    this.haloRing.position.y = 1.76;
    coreGroup.add(this.haloRing);
    this.house.add(this.regPart(coreGroup, 0.34, 0.44, 'pop'));

    // 4. 立体主轴 360° 旋转 4 卡牌展示台
    this.carouselGroup = new THREE.Group();
    this.carouselGroup.position.set(0, 2.54, 0);
    const track = new THREE.Mesh(new THREE.TorusGeometry(1.20, 0.028, 10, 44), clayMat(0xE8C084, 0.78, 0.10));
    track.rotation.x = Math.PI / 2;
    track.position.y = -0.44;
    this.carouselGroup.add(track);

    // 横向连接小悬臂，更有立体机械手账玩具感
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 1.18, 10), clayMat(0xE8C084, 0.8));
      spoke.rotation.z = Math.PI / 2;
      spoke.rotation.y = -a + Math.PI / 2;
      spoke.position.set(Math.sin(a) * 0.58, -0.05, Math.cos(a) * 0.58);
      this.carouselGroup.add(spoke);
    }

    this.loader = new THREE.TextureLoader();
    this.texCache = new Map();
    const loadCardTex = (url) => {
      if (!this.texCache.has(url)) {
        const t = this.loader.load(url);
        t.colorSpace = THREE.SRGBColorSpace;
        t.anisotropy = 8;
        this.texCache.set(url, t);
      }
      return this.texCache.get(url);
    };
    this.loadCardTex = loadCardTex;

    // 预热两套卡池共 8 张贴图
    Object.values(this.pools).forEach(p => p.cards.forEach(loadCardTex));

    this.backTexReal = makeCardBackTex('real');
    this.backTexChibi = makeCardBackTex('chibi');
    const pool = this.pools[this.activePool];

    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const pivot = new THREE.Group();
      pivot.position.set(Math.sin(a) * 1.24, 0, Math.cos(a) * 1.24);
      pivot.rotation.y = a;

      const edgeMat = clayMat(pool.edgeHex, 0.76, 0.12);
      const frontMat = new THREE.MeshBasicMaterial({ map: loadCardTex(pool.cards[i]), toneMapped: false });
      const backMat = new THREE.MeshBasicMaterial({
        map: this.activePool === 'real' ? this.backTexReal : this.backTexChibi,
        toneMapped: false,
      });
      const cardMesh = new THREE.Mesh(
        new THREE.BoxGeometry(0.90, 1.24, 0.036),
        [edgeMat, edgeMat, edgeMat, edgeMat, frontMat, backMat]
      );
      cardMesh.userData.cardSlotIndex = i;
      pivot.add(cardMesh);
      this.carouselGroup.add(pivot);
      this.carouselSlots.push({ pivot, cardMesh, frontMat, backMat, edgeMat });
    }
    this.house.add(this.regPart(this.carouselGroup, 0.50, 0.52, 'pop'));

    // 整台抽卡机的隐形大交互包围体，方便远近一键点中
    this.bodyHit = new THREE.Mesh(
      new THREE.CylinderGeometry(1.72, 1.78, 3.85, 20),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    this.bodyHit.position.set(0, 1.95, 0);
    this.house.add(this.bodyHit);
    this.clickables = [this.bodyHit, ...this.carouselSlots.map(s => s.cardMesh)];
  }

  setPool(poolId, withAnim = true) {
    if (!this.pools[poolId]) return;
    this.activePool = poolId;
    const pool = this.pools[poolId];
    this.accentMat.color.setHex(pool.accentHex);
    this.energyMat.color.setHex(pool.ringHex);
    this.energyMat.emissive.setHex(pool.ringHex);

    this.carouselSlots.forEach((slot, i) => {
      slot.frontMat.map = this.loadCardTex(pool.cards[i]);
      slot.frontMat.needsUpdate = true;
      slot.backMat.map = poolId === 'real' ? this.backTexReal : this.backTexChibi;
      slot.backMat.needsUpdate = true;
      slot.edgeMat.color.setHex(pool.edgeHex);
    });

    if (withAnim) {
      this.poolSwapSpin = Math.PI * 2;
      this.hoverBounce = 0.95;
      sfx.poolSwap?.();
    }
  }

  spinBy(deltaRad) {
    this.targetSpindleAngle = null;
    this.spindleAngle += deltaRad;
    this.spindleVel = deltaRad;
  }

  stepCarousel(dir = 1) {
    const step = Math.PI / 2;
    const base = this.targetSpindleAngle !== null
      ? this.targetSpindleAngle
      : Math.round(this.spindleAngle / step) * step;
    this.targetSpindleAngle = base + dir * step;
    this.spindleVel = 0;
    this.hoverBounce = 0.55;
    sfx.tick?.();
  }

  getFrontCardIndex() {
    // 相机在偏前负角方向观察，换算当前最朝前的卡槽索引 (0..3)
    const step = Math.PI / 2;
    const norm = (((-Math.round(this.spindleAngle / step)) % 4) + 4) % 4;
    return norm;
  }

  triggerBuild() {
    if (this.state === 'building' || this.state === 'ready') return;
    this.state = 'building';
    this.buildTime = 0;
    this.syncColliders(true);
    if (this.portalArrow) this.portalArrow.visible = false;
    this.buildParts.forEach(p => {
      p.obj.visible = true;
      p.obj.scale.set(0.001, 0.001, 0.001);
      p.played = false;
    });
    sfx.rise?.();
  }

  triggerCollapse() {
    if (this.state !== 'ready' && this.state !== 'building') return;
    this.state = 'collapsing';
    this.collapseTime = 0;
    this.syncColliders(false);
    sfx.collapse?.();
  }

  replayBuild(speed = this.buildSpeed) {
    this.buildSpeed = speed;
    this.state = 'dormant';
    this.triggerBuild();
  }

  forceBuilt() {
    this.state = 'ready';
    this.syncColliders(true);
    if (this.portalArrow) this.portalArrow.visible = false;
    this.buildParts.forEach(p => {
      p.obj.visible = true;
      p.obj.scale.copy(p.restScale);
      p.obj.position.copy(p.restPos);
      p.played = true;
    });
  }

  handleClick() {
    if (this.state === 'dormant' || this.state === 'collapsing') {
      this.triggerBuild();
      return true;
    }
    this.hoverBounce = 1.0;
    sfx.boing?.(2);
    if (this.onInspectMachine) this.onInspectMachine(this.activePool);
    return true;
  }

  // 特写检视模式相机参数计算
  getCloseupCamera({ zoomMul = 1.0, pitchOffsetDeg = 0 } = {}) {
    return {
      target: new THREE.Vector3(this.cx, 1.92 * this.scale, this.cz),
      pitchDeg: THREE.MathUtils.clamp(25 + pitchOffsetDeg, 15, 42),
      yawDeg: -18,
      zoom: THREE.MathUtils.clamp(1.64 * zoomMul, 1.25, 2.30),
      damp: 6.5,
    };
  }

  update(dt) {
    this.time += dt;
    this.root.position.set(this.cx, 0, this.cz);
    this.root.rotation.y = this.rotY;
    this.syncColliders(this.state === 'building' || this.state === 'ready');

    if (this.portalArrow && this.state === 'dormant') {
      this.portalArrow.visible = true;
      this.portalArrow.position.y = 1.12 + Math.sin(this.time * 3.2) * 0.14;
    }

    if (this.state === 'building') {
      this.buildTime += dt * this.buildSpeed;
      let allDone = true;
      this.buildParts.forEach((p, idx) => {
        const local = (this.buildTime - p.delay) / p.duration;
        if (local <= 0) {
          allDone = false;
          p.obj.scale.set(0.001, 0.001, 0.001);
        } else if (local < 1) {
          allDone = false;
          if (!p.played) {
            p.played = true;
            if (idx % 2 === 0) sfx.pop?.(idx);
            else sfx.clack?.(idx);
          }
          const e = easeOutBack(local);
          if (p.mode === 'rise') {
            p.obj.scale.set(p.restScale.x, Math.max(0.01, p.restScale.y * e), p.restScale.z);
            p.obj.position.y = p.restPos.y - (1 - Math.min(1, local)) * 0.45;
          } else {
            const s = Math.max(0.01, e);
            p.obj.scale.set(p.restScale.x * s, p.restScale.y * s, p.restScale.z * s);
          }
        } else {
          p.obj.scale.copy(p.restScale);
          p.obj.position.copy(p.restPos);
        }
      });
      if (allDone) this.state = 'ready';
    } else if (this.state === 'collapsing') {
      this.collapseTime += dt * 1.9;
      const p = Math.min(1, this.collapseTime / 0.48);
      const s = Math.max(0.001, 1 - p * p);
      this.buildParts.forEach(part => {
        part.obj.scale.set(part.restScale.x * s, part.restScale.y * s, part.restScale.z * s);
      });
      if (p >= 1) {
        this.state = 'dormant';
        this.buildParts.forEach(part => { part.obj.visible = false; });
        if (this.portalArrow) this.portalArrow.visible = true;
      }
    }

    if (this.hoverBounce > 0) {
      this.hoverBounce = Math.max(0, this.hoverBounce - dt * 3.2);
      const sq = Math.sin((1 - this.hoverBounce) * Math.PI * 2.5) * this.hoverBounce * 0.075;
      this.house.scale.set(this.scale * (1 + sq), this.scale * (1 - sq), this.scale * (1 + sq));
    } else {
      this.house.scale.setScalar(this.scale);
    }

    // 主轴旋转物理（步进定位 / 换池旋转 / 手滑惯性 / 慢速呼吸自转）
    if (this.poolSwapSpin > 0.01) {
      const delta = this.poolSwapSpin * Math.min(1, dt * 8.5);
      this.spindleAngle += delta;
      this.poolSwapSpin -= delta;
    } else if (this.targetSpindleAngle !== null) {
      this.spindleAngle = THREE.MathUtils.damp(this.spindleAngle, this.targetSpindleAngle, 9.5, dt);
      if (Math.abs(this.spindleAngle - this.targetSpindleAngle) < 0.006) {
        this.spindleAngle = this.targetSpindleAngle;
        this.targetSpindleAngle = null;
      }
    } else if (Math.abs(this.spindleVel) > 0.0015) {
      this.spindleAngle += this.spindleVel;
      this.spindleVel *= Math.pow(0.90, dt * 60);
      const detent = Math.round(this.spindleAngle / (Math.PI / 2));
      if (detent !== this.lastDetentIndex) {
        this.lastDetentIndex = detent;
        sfx.tick?.();
      }
    } else {
      this.spindleAngle += dt * 0.22;
    }

    if (this.carouselGroup) this.carouselGroup.rotation.y = this.spindleAngle;
    if (this.finialOrb) this.finialOrb.rotation.y = this.time * 1.4;
    if (this.haloRing) this.haloRing.rotation.z = this.time * 0.65;

    this.ledBeads.forEach((b, i) => {
      b.material.emissiveIntensity = 0.35 + 0.45 * Math.max(0, Math.sin(this.time * 4.2 - i * 0.75));
    });

    this.carouselSlots.forEach((slot, i) => {
      slot.pivot.position.y = Math.abs(Math.sin(this.time * 2.1 + i * 1.4)) * 0.10;
    });
    return null;
  }
}
