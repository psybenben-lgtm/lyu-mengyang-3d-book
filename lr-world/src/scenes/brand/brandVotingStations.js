// ============================================================================
// 品牌荣誉广场前景极简投票装置（brandVotingStations.js）
// 对齐参考效果图：
//   - 1 条嵌地拉丝细金弧线（#D4B475），收拢 4 颗圆钮
//   - 4 颗哑光黏土风按压圆钮（深藏蓝底座 #233352 + 暖珊瑚红可下压键帽 #E8745B）
//   - 4 枚轻盈悬浮奶白计票胶囊（#FBF6EE，高分辨率 CanvasTexture 实时重绘「• 数字」）
//   - Hover 高亮微抬、点击下压弹性回弹 + 克制脉冲光环 + 胶囊弹跳递增动画
// 数据接口挂接：由 brandPlazaScene.js 注入 brandVoteService 状态（/api/brand-votes 或星匣 GameSDK v2）
// ============================================================================
import * as THREE from 'three';
import { ACTIVE_DISPLAY_FONT } from '../../config/fontTheme.js';

const ARC_CENTER_Z = -0.58;
const BTN_RADIUS = 7.56;
const PILL_RADIUS = 6.92;
const GROUND_Y = 0.44;
const ARC_ANGLES = [-0.546, -0.182, 0.182, 0.546]; // 与原 4 枚徽章及旧 Number_01~04 一一对齐

function makeSoftShadowTex() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 18, 64, 64, 62);
  g.addColorStop(0.0, 'rgba(35, 42, 58, 0.24)');
  g.addColorStop(0.58, 'rgba(35, 42, 58, 0.10)');
  g.addColorStop(1.0, 'rgba(35, 42, 58, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeCapsuleShape(w, h) {
  const r = h * 0.5;
  const hw = w * 0.5;
  const shape = new THREE.Shape();
  shape.moveTo(-hw + r, -r);
  shape.lineTo(hw - r, -r);
  shape.absarc(hw - r, 0, r, -Math.PI / 2, Math.PI / 2, false);
  shape.lineTo(-hw + r, r);
  shape.absarc(-hw + r, 0, r, Math.PI / 2, Math.PI * 1.5, false);
  return shape;
}

function drawPillCanvas(canvas, value, isMine) {
  const W = canvas.width;
  const H = canvas.height;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, W, H);

  const pad = 10;
  const r = (H - pad * 2) * 0.5;
  const x0 = pad;
  const y0 = pad;
  const w = W - pad * 2;
  const h = H - pad * 2;

  const pathPill = (oy = 0) => {
    ctx.beginPath();
    ctx.moveTo(x0 + r, y0 + oy);
    ctx.lineTo(x0 + w - r, y0 + oy);
    ctx.arc(x0 + w - r, y0 + r + oy, r, -Math.PI / 2, Math.PI / 2);
    ctx.lineTo(x0 + r, y0 + h + oy);
    ctx.arc(x0 + r, y0 + r + oy, r, Math.PI / 2, Math.PI * 1.5);
    ctx.closePath();
  };

  // 极浅暖灰底部厚度感
  pathPill(5);
  ctx.fillStyle = isMine ? 'rgba(220, 128, 108, 0.28)' : 'rgba(130, 118, 100, 0.18)';
  ctx.fill();

  // 奶白底面
  pathPill(0);
  ctx.fillStyle = '#FBF6EE';
  ctx.fill();
  ctx.lineWidth = isMine ? 7 : 5;
  ctx.strokeStyle = isMine ? '#E88A75' : '#E2D8C7';
  ctx.stroke();

  // 文案：珊瑚红小圆点 • + 深藏蓝加粗数字
  const text = typeof value === 'number'
    ? (value >= 100000 ? `${(value / 10000).toFixed(1)}万` : value.toLocaleString('zh-CN'))
    : String(value);

  ctx.font = '800 94px ' + ACTIVE_DISPLAY_FONT;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  const tw = ctx.measureText(text).width;
  const dotR = 20;
  const gap = 28;
  const totalW = dotR * 2 + gap + tw;
  const startX = (W - totalW) * 0.5;
  const cy = H * 0.5 + 2;

  ctx.beginPath();
  ctx.arc(startX + dotR, cy - 1, dotR, 0, Math.PI * 2);
  ctx.fillStyle = '#E8745B';
  ctx.fill();

  ctx.fillStyle = '#233352';
  ctx.fillText(text, startX + dotR * 2 + gap, cy + 2);
}

export function makeBrandVotingStations(raw, clickables) {
  const group = new THREE.Group();
  group.name = 'Brand_VotingStations';
  raw.add(group);

  // ---- 1. 嵌地拉丝细金弧线（收拢 4 颗按钮） ----
  const arcHalfSpan = 0.67;
  const arcInner = BTN_RADIUS - 0.052;
  const arcOuter = BTN_RADIUS + 0.052;
  const arcShape = new THREE.Shape();
  // 在 XY 平面构造弧环，随后 rotateX(-PI/2) 平铺至 XZ 平面
  const segs = 64;
  for (let s = 0; s <= segs; s++) {
    const a = -arcHalfSpan + (arcHalfSpan * 2 * s) / segs;
    const x = Math.sin(a) * arcOuter;
    const y = -Math.cos(a) * arcOuter;
    if (s === 0) arcShape.moveTo(x, y);
    else arcShape.lineTo(x, y);
  }
  for (let s = segs; s >= 0; s--) {
    const a = -arcHalfSpan + (arcHalfSpan * 2 * s) / segs;
    const x = Math.sin(a) * arcInner;
    const y = -Math.cos(a) * arcInner;
    arcShape.lineTo(x, y);
  }
  arcShape.closePath();

  const arcGeo = new THREE.ExtrudeGeometry(arcShape, {
    depth: 0.018,
    bevelEnabled: true,
    bevelSegments: 2,
    bevelSize: 0.006,
    bevelThickness: 0.005,
    curveSegments: 1,
  });
  arcGeo.rotateX(-Math.PI / 2);
  const goldArcMat = new THREE.MeshStandardMaterial({
    color: 0xD4B475,
    metalness: 0.45,
    roughness: 0.35,
    emissive: new THREE.Color(0xB8934E),
    emissiveIntensity: 0.08,
  });
  const goldArc = new THREE.Mesh(arcGeo, goldArcMat);
  goldArc.name = 'VoteGoldArc';
  goldArc.position.set(0, GROUND_Y + 0.012, ARC_CENTER_Z);
  goldArc.receiveShadow = true;
  group.add(goldArc);

  // ---- 2. 共享几何体与材质（动森哑光微缩黏土质感） ----
  const navyMat = new THREE.MeshStandardMaterial({
    color: 0x233352,
    roughness: 0.86,
    metalness: 0.0,
  });
  const shadowMat = new THREE.MeshBasicMaterial({
    map: makeSoftShadowTex(),
    transparent: true,
    depthWrite: false,
    opacity: 0.9,
  });
  const shadowGeo = new THREE.PlaneGeometry(1.48, 1.48);

  // 带倒角深藏蓝圆盘底座
  const baseProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.56, 0.0),
    new THREE.Vector2(0.59, 0.03),
    new THREE.Vector2(0.585, 0.14),
    new THREE.Vector2(0.54, 0.195),
    new THREE.Vector2(0.47, 0.20),
    new THREE.Vector2(0.0, 0.20),
  ];
  const baseGeo = new THREE.LatheGeometry(baseProfile, 48);

  // 圆润微凸暖珊瑚红键帽（可独立下压）
  const capProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.455, 0.0),
    new THREE.Vector2(0.465, 0.04),
    new THREE.Vector2(0.452, 0.14),
    new THREE.Vector2(0.41, 0.205),
    new THREE.Vector2(0.32, 0.238),
    new THREE.Vector2(0.16, 0.252),
    new THREE.Vector2(0.0, 0.256),
  ];
  const capGeo = new THREE.LatheGeometry(capProfile, 48);

  const pulseGeo = new THREE.RingGeometry(0.52, 0.61, 40);
  const pillW = 1.66;
  const pillH = 0.64;
  const pillBodyGeo = new THREE.ExtrudeGeometry(makeCapsuleShape(pillW, pillH), {
    depth: 0.055,
    bevelEnabled: true,
    bevelSegments: 2,
    bevelSize: 0.015,
    bevelThickness: 0.012,
    curveSegments: 18,
  });
  pillBodyGeo.center();
  const pillBackMat = new THREE.MeshStandardMaterial({
    color: 0xF5EEE1,
    roughness: 0.85,
    metalness: 0.0,
  });
  const pillFaceGeo = new THREE.PlaneGeometry(pillW + 0.02, pillH + 0.02);

  const stations = [];
  let hoveredIdx = -1;
  let elapsed = 0;

  for (let i = 0; i < 4; i++) {
    const a = ARC_ANGLES[i];
    const bx = Math.sin(a) * BTN_RADIUS;
    const bz = ARC_CENTER_Z + Math.cos(a) * BTN_RADIUS;

    // ---- 按钮组 ----
    const btnGroup = new THREE.Group();
    btnGroup.name = `VoteButton_0${i + 1}`;
    btnGroup.position.set(bx, GROUND_Y, bz);
    group.add(btnGroup);

    const shadow = new THREE.Mesh(shadowGeo, shadowMat);
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.008;
    btnGroup.add(shadow);

    const base = new THREE.Mesh(baseGeo, navyMat);
    base.castShadow = true;
    base.receiveShadow = true;
    btnGroup.add(base);

    const capMat = new THREE.MeshStandardMaterial({
      color: 0xE8745B,
      roughness: 0.83,
      metalness: 0.0,
      emissive: new THREE.Color(0xE8745B),
      emissiveIntensity: 0.0,
    });
    const cap = new THREE.Mesh(capGeo, capMat);
    cap.name = `VoteButtonCap_0${i + 1}`;
    const capBaseY = 0.145;
    cap.position.y = capBaseY;
    cap.castShadow = true;
    cap.receiveShadow = true;
    btnGroup.add(cap);

    const pulseMat = new THREE.MeshBasicMaterial({
      color: 0xE8745B,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    });
    const pulseRing = new THREE.Mesh(pulseGeo, pulseMat);
    pulseRing.rotation.x = -Math.PI / 2;
    pulseRing.position.y = 0.025;
    btnGroup.add(pulseRing);

    // 隐形扩大点击热区，提升触控与鼠标点击手感
    const hitDisc = new THREE.Mesh(
      new THREE.CylinderGeometry(0.68, 0.68, 0.56, 20),
      new THREE.MeshBasicMaterial({ visible: false }),
    );
    hitDisc.position.y = 0.28;
    btnGroup.add(hitDisc);

    for (const m of [base, cap, hitDisc]) {
      m.userData.brandAction = { kind: 'vote', index: i };
      clickables.push(m);
    }

    // ---- 悬浮奶白计票胶囊 ----
    const px = Math.sin(a) * PILL_RADIUS;
    const pz = ARC_CENTER_Z + Math.cos(a) * PILL_RADIUS;
    const pillBaseY = 1.48;

    const pillGroup = new THREE.Group();
    pillGroup.name = `VoteCapsule_0${i + 1}`;
    pillGroup.position.set(px, pillBaseY, pz);
    pillGroup.rotation.set(-0.50, a * 0.36, 0, 'YXZ');
    group.add(pillGroup);

    const pillBody = new THREE.Mesh(pillBodyGeo, pillBackMat);
    pillBody.castShadow = true;
    pillBody.receiveShadow = true;
    pillGroup.add(pillBody);

    const pillCanvas = document.createElement('canvas');
    pillCanvas.width = 512;
    pillCanvas.height = 198;
    drawPillCanvas(pillCanvas, '—', false);
    const pillTex = new THREE.CanvasTexture(pillCanvas);
    pillTex.colorSpace = THREE.SRGBColorSpace;
    pillTex.anisotropy = 8;

    const pillFaceMat = new THREE.MeshBasicMaterial({
      map: pillTex,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    });
    const pillFace = new THREE.Mesh(pillFaceGeo, pillFaceMat);
    pillFace.position.z = 0.044;
    pillGroup.add(pillFace);

    // 点击胶囊也可触发对应投票
    pillBody.userData.brandAction = { kind: 'vote', index: i };
    pillFace.userData.brandAction = { kind: 'vote', index: i };
    clickables.push(pillBody, pillFace);

    let previousKey = '';
    let prevCount = null;
    function render(state) {
      const value = state.ready ? state.counts[i] : '—';
      const isMine = state.myVote === i;
      const otherVoted = state.myVote !== null && state.myVote !== i;
      const key = `${value}:${isMine}:${otherVoted}`;
      if (key === previousKey) return;
      previousKey = key;

      drawPillCanvas(pillCanvas, value, isMine);
      pillTex.needsUpdate = true;

      if (typeof value === 'number' && prevCount !== null && value > prevCount) {
        stations[i].bounce = 0.38;
        stations[i].pulse = 0.55;
      }
      if (typeof value === 'number') prevCount = value;

      // 保持哑光黏土色调；未选中已投态轻柔收敛，自己已投态微微点亮
      stations[i].baseColor = otherVoted ? 0xC98878 : (isMine ? 0xEE6E52 : 0xE8745B);
      capMat.color.setHex(stations[i].baseColor);
    }

    stations.push({
      render,
      cap,
      capMat,
      capBaseY,
      pillGroup,
      pillBaseY,
      pulseRing,
      pulseMat,
      phase: i * 1.15,
      press: 0,
      pulse: 0,
      bounce: 0,
      hoverAmt: 0,
      baseColor: 0xE8745B,
    });
  }

  return {
    group,
    render(s) {
      stations.forEach((n) => n.render(s));
    },
    setHover(idx) {
      hoveredIdx = Number.isInteger(idx) && idx >= 0 && idx < 4 ? idx : -1;
    },
    press(i) {
      const s = stations[i];
      if (!s) return;
      s.press = 0.36;
      s.pulse = 0.55;
      s.bounce = Math.max(s.bounce, 0.28);
    },
    update(dt) {
      elapsed += dt;
      for (let i = 0; i < stations.length; i++) {
        const s = stations[i];
        const isHov = hoveredIdx === i;
        s.hoverAmt = THREE.MathUtils.lerp(s.hoverAmt, isHov ? 1 : 0, Math.min(1, dt * 12));

        // 键帽下压 + 弹性回弹动画
        let pressDrop = 0;
        if (s.press > 0) {
          s.press = Math.max(0, s.press - dt);
          const t = 1 - s.press / 0.36;
          if (t < 0.32) {
            pressDrop = Math.sin((t / 0.32) * (Math.PI / 2)) * 0.105;
          } else {
            const rt = (t - 0.32) / 0.68;
            pressDrop = Math.cos(rt * Math.PI * 1.45) * Math.exp(-rt * 4.2) * 0.105;
          }
        }
        const hoverLift = s.hoverAmt * 0.032;
        s.cap.position.y = s.capBaseY - pressDrop + hoverLift;
        s.capMat.emissiveIntensity = s.hoverAmt * 0.18 + (s.press > 0 ? 0.14 : 0);

        // 克制红点/光环脉冲
        if (s.pulse > 0) {
          s.pulse = Math.max(0, s.pulse - dt);
          const p = 1 - s.pulse / 0.55;
          s.pulseRing.scale.setScalar(1.0 + p * 0.72);
          s.pulseMat.opacity = (1 - p) * 0.55;
        } else {
          s.pulseMat.opacity = 0;
        }

        // 计票胶囊轻柔悬浮呼吸 + 票数更新弹跳
        const breath = Math.sin(elapsed * 1.85 + s.phase) * 0.024;
        s.pillGroup.position.y = s.pillBaseY + breath;
        let popScale = 1.0 + s.hoverAmt * 0.04;
        if (s.bounce > 0) {
          s.bounce = Math.max(0, s.bounce - dt);
          const bt = 1 - s.bounce / 0.38;
          popScale += Math.sin(bt * Math.PI) * 0.16;
        }
        s.pillGroup.scale.setScalar(popScale);
      }
    },
  };
}
