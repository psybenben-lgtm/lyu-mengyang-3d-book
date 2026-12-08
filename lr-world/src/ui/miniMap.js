// ============================================================================
// 左上角手账绘本风「探索小地图」（miniMap.js · 208×178 五大板块 + 实时列车版）
// 严格对齐用户手绘草图与最新园区结构：
//   - 仅展示 5 大核心可点击板块：
//       1. 10周年列车及事件（顶部至东北弧形新月区）
//       2. 中心抽卡台（正中圆形）
//       3. 2034赛场（西侧圆形）
//       4. 品牌（东南圆形）
//       5. 造梦（正南圆形）
//     （绝不显示隐藏彩蛋更衣室，也无罗马餐厅）
//   - 西南口保留简洁入园三角形标记
//   - 沿环园轨道绘制实时奔跑的小火车图标 + 3 道动感小光丝
// ============================================================================
import { FONT } from '../textures.js';
import { sfx } from '../audio.js';

export function createMiniMapUI({ getZones, getPlayerPos, getTrainPose, onSelectZone }) {
  const style = document.createElement('style');
  style.textContent = `
    .minimap-wrap {
      position: fixed;
      top: max(16px, env(safe-area-inset-top, 16px));
      left: max(16px, env(safe-area-inset-left, 16px));
      z-index: 33;
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: 6px;
      opacity: 0;
      visibility: hidden;
      pointer-events: none;
      transform: translateY(-10px) scale(0.94);
      transition: opacity 0.32s ease, visibility 0.32s ease, transform 0.30s cubic-bezier(0.34, 1.56, 0.64, 1);
      font-family: ${FONT};
    }
    .minimap-wrap.visible {
      opacity: 1;
      visibility: visible;
      pointer-events: auto;
      transform: translateY(0) scale(1);
    }
    .minimap-wrap:not(.visible) * {
      pointer-events: none !important;
    }
    .minimap-card {
      position: relative;
      width: 208px;
      height: 178px;
      background: #FAF5E8;
      border: 2.5px solid #D9CCB3;
      border-radius: 20px 22px 19px 22px / 21px 19px 22px 20px;
      box-shadow: 0 8px 22px rgba(56, 45, 34, 0.15), inset 0 0 0 2px rgba(255, 253, 248, 0.76);
      overflow: hidden;
      cursor: pointer;
    }
    .minimap-card canvas {
      width: 100%;
      height: 100%;
      display: block;
    }
    .minimap-zone-tag {
      font-size: 12px;
      color: #5C5045;
      background: rgba(252, 250, 244, 0.94);
      border: 1.5px solid #DFD4C0;
      border-radius: 999px;
      padding: 3px 11px;
      box-shadow: 0 3px 8px rgba(45, 38, 30, 0.08);
      white-space: nowrap;
      pointer-events: none;
    }
    @media (max-width: 680px) {
      .minimap-card {
        width: 158px;
        height: 136px;
        border-radius: 16px;
      }
      .minimap-zone-tag {
        font-size: 11px;
        padding: 2px 9px;
      }
    }
  `;
  document.head.appendChild(style);

  const wrap = document.createElement('div');
  wrap.className = 'minimap-wrap';
  wrap.innerHTML = `
    <div class="minimap-card" title="点击小地图五大板块一键前往">
      <canvas width="416" height="356"></canvas>
    </div>
    <div class="minimap-zone-tag" id="minimap-zone-tag">当前：中心抽卡台</div>
  `;
  wrap.addEventListener('pointerdown', (e) => e.stopPropagation());
  document.body.appendChild(wrap);

  const cardEl = wrap.querySelector('.minimap-card');
  const canvas = wrap.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const tagEl = wrap.querySelector('#minimap-zone-tag');

  // 将世界 (x, z) 旋转到默认 -32° 视角，让地图上方与屏幕视觉上方完全一致
  const YAW = (-32 * Math.PI) / 180;
  const COS = Math.cos(YAW);
  const SIN = Math.sin(YAW);
  const CX = 208;
  const CY = 174;
  const SCALE = 3.05;

  function worldToMap(wx, wz) {
    const sx = wx * COS - wz * SIN;
    const sy = wx * SIN + wz * COS;
    return [CX + sx * SCALE, CY + sy * SCALE];
  }

  // 五大不规则手绘蜡笔涂抹色块板块（对齐 V10 紧凑布局）
  const SKETCH_ZONES = [
    { id: 'expedition',     label: '10周年列车及事件', shape: 'crescent', wx: 8.5,   wz: -18.5, fill: 'rgba(232, 214, 168, 0.72)', stroke: 'rgba(184, 149, 82, 0.45)' },
    { id: 'gacha',          label: '中心抽卡台',      shape: 'blob',     wx: 0.0,   wz: 0.0,   r: 28, seed: 1, fill: 'rgba(246, 224, 172, 0.78)', stroke: 'rgba(200, 155, 75, 0.45)' },
    { id: 'stadium_2034',   label: '2034赛场',        shape: 'blob',     wx: -19.2, wz: 3.6,   r: 33, seed: 2, fill: 'rgba(241, 200, 184, 0.78)', stroke: 'rgba(201, 112, 76, 0.45)' },
    { id: 'brand_reserved', label: '品牌',            shape: 'blob',     wx: 16.4,  wz: 16.8,  r: 26, seed: 3, fill: 'rgba(225, 229, 186, 0.78)', stroke: 'rgba(142, 153, 82, 0.45)' },
    { id: 'dream_space',    label: '造梦',            shape: 'blob',     wx: 3.4,   wz: 21.4,  r: 24, seed: 4, fill: 'rgba(196, 224, 238, 0.78)', stroke: 'rgba(98, 151, 181, 0.45)' },
  ];

  let visible = false;
  let hitZones = [];

  cardEl.addEventListener('click', (e) => {
    e.stopPropagation();
    const rect = cardEl.getBoundingClientRect();
    const cx = ((e.clientX - rect.left) / rect.width) * canvas.width;
    const cy = ((e.clientY - rect.top) / rect.height) * canvas.height;

    let best = null;
    let bestDist = Infinity;
    for (const hz of hitZones) {
      const d = Math.hypot(cx - hz.mx, cy - hz.my);
      if (d <= hz.hitR && d < bestDist) {
        best = hz;
        bestDist = d;
      }
    }
    if (!best) return;
    sfx.pop?.(1);
    const liveZones = getZones?.() || [];
    const matched = liveZones.find((z) => z.id === best.id) || {
      id: best.id,
      name: best.label,
      x: best.wx,
      z: best.wz,
    };
    onSelectZone?.(matched);
  });

  function setVisible(flag) {
    visible = !!flag;
    wrap.classList.toggle('visible', visible);
  }

  function update(timeSec = 0) {
    if (!visible) return;
    const W = canvas.width;
    const H = canvas.height;
    ctx.clearRect(0, 0, W, H);

    // 1. 全域水彩条纹草坪底色（不再画死板黑线圆框！）
    ctx.fillStyle = '#E6EEDB';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(202, 217, 182, 0.42)';
    for (let y = 0; y < H; y += 28) {
      ctx.fillRect(0, y, W, 14);
    }
    // 淡淡体育场中圈水彩线
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 252, 242, 0.55)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(CX, CY, 13 * SCALE, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeRect(18, 18, W - 36, H - 36);
    ctx.restore();

    // 3. 环园铁路柔和虚线轨圈
    ctx.save();
    ctx.beginPath();
    for (let i = 0; i <= 72; i++) {
      const th = (i / 72) * Math.PI * 2;
      const wave = 1 + 0.025 * Math.sin(3 * th);
      const [mx, my] = worldToMap(35.8 * Math.cos(th) * wave, 32.2 * Math.sin(th) * wave);
      if (i === 0) ctx.moveTo(mx, my); else ctx.lineTo(mx, my);
    }
    ctx.closePath();
    ctx.strokeStyle = 'rgba(138, 114, 88, 0.46)';
    ctx.lineWidth = 2.4;
    ctx.setLineDash([7, 5]);
    ctx.stroke();
    ctx.restore();

    // 4. 绘制五大蜡笔水彩不规则板块（自由柔边、无死板几何黑圈）
    hitZones = [];
    for (const z of SKETCH_ZONES) {
      if (z.shape === 'crescent') {
        const pts = [
          [-23, -15], [-16, -24], [-4, -29], [10, -28], [22, -21],
          [29, -8], [28, 6], [19, 8], [17, -6], [11, -15], [-2, -18], [-15, -12],
        ].map(([wx, wz]) => worldToMap(wx, wz));
        ctx.save();
        ctx.beginPath();
        pts.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
        ctx.closePath();
        ctx.fillStyle = z.fill;
        ctx.fill();
        ctx.lineWidth = 2.2;
        ctx.setLineDash([8, 4]);
        ctx.strokeStyle = z.stroke;
        ctx.stroke();
        ctx.restore();

        const [lx, ly] = worldToMap(6.5, -21.5);
        ctx.fillStyle = '#4A3D2E';
        ctx.font = `bold 15px ${FONT}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('10周年列车及事件', lx, ly);
        hitZones.push({ ...z, mx: lx, my: ly, hitR: 62 });
      } else {
        const [mx, my] = worldToMap(z.wx, z.wz);
        ctx.save();
        ctx.beginPath();
        const N = 22;
        for (let k = 0; k <= N; k++) {
          const a = (k / N) * Math.PI * 2;
          const wob = 1 + Math.sin(a * 3 + (z.seed || 1) * 1.7) * 0.08 + Math.cos(a * 5 - (z.seed || 1)) * 0.05;
          const px = mx + Math.cos(a) * z.r * wob;
          const py = my + Math.sin(a) * z.r * 0.92 * wob;
          if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fillStyle = z.fill;
        ctx.fill();
        ctx.lineWidth = 2.0;
        ctx.setLineDash([7, 4]);
        ctx.strokeStyle = z.stroke;
        ctx.stroke();
        ctx.restore();

        ctx.fillStyle = '#43382C';
        ctx.font = `bold ${z.r >= 29 ? 14 : 13}px ${FONT}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(z.label, mx, my);
        hitZones.push({ ...z, mx, my, hitR: z.r + 12 });
      }
    }

    // 5. 西南入园小三角形标记（草图底部入口）
    const [ex, ey] = worldToMap(-14.5, 44.5);
    ctx.save();
    ctx.translate(ex, ey);
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(10, 11);
    ctx.lineTo(-10, 11);
    ctx.closePath();
    ctx.fillStyle = '#E8927C';
    ctx.fill();
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = '#4D3D31';
    ctx.stroke();
    ctx.restore();
    hitZones.push({ id: 'entrance', label: '入园欢迎站', wx: -10.2, wz: 22.8, mx: ex, my: ey, hitR: 22 });

    // 6. 沿轨道实时奔跑的小火车图标 + 3 道动感小光丝
    const train = getTrainPose?.();
    if (train?.pos) {
      const [tx, ty] = worldToMap(train.pos.x, train.pos.z);
      const tdx = train.tangent.x * COS - train.tangent.z * SIN;
      const tdy = train.tangent.x * SIN + train.tangent.z * COS;
      const ang = Math.atan2(tdy, tdx);

      ctx.save();
      ctx.translate(tx, ty);
      ctx.rotate(ang);
      // 车身圆角胶囊
      ctx.fillStyle = '#D95448';
      ctx.strokeStyle = '#3F3229';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.roundRect(-14, -6, 28, 12, 5);
      ctx.fill();
      ctx.stroke();
      // 车头高光小灯
      ctx.fillStyle = '#FFE37A';
      ctx.beginPath();
      ctx.arc(10, 0, 2.8, 0, Math.PI * 2);
      ctx.fill();
      // 3 道手绘动感短光丝（呼应草图火车旁三条小斜线！）
      const pulse = 0.65 + 0.35 * Math.sin(timeSec * 6.5);
      ctx.strokeStyle = `rgba(217, 130, 48, ${pulse.toFixed(2)})`;
      ctx.lineWidth = 2.2;
      ctx.lineCap = 'round';
      [[-4, -12, -8, -17], [3, -13, 4, -19], [-18, 0, -24, 0]].forEach(([x1, y1, x2, y2]) => {
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      });
      ctx.restore();
    }

    // 7. 主角当前位置脉冲圆点与朝向箭头
    const p = getPlayerPos?.();
    if (p) {
      const [px, py] = worldToMap(p.x, p.z);
      const pulse = 0.5 + 0.5 * Math.sin(timeSec * 5.0);
      ctx.beginPath();
      ctx.arc(px, py, 11 + pulse * 5, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(235, 98, 72, ${0.28 - pulse * 0.16})`;
      ctx.fill();

      ctx.save();
      ctx.translate(px, py);
      const dirX = Math.sin(p.heading || 0);
      const dirZ = Math.cos(p.heading || 0);
      const sdx = dirX * COS - dirZ * SIN;
      const sdy = dirX * SIN + dirZ * COS;
      ctx.rotate(Math.atan2(sdy, sdx));

      ctx.beginPath();
      ctx.moveTo(10, 0);
      ctx.lineTo(-7, -6);
      ctx.lineTo(-3.5, 0);
      ctx.lineTo(-7, 6);
      ctx.closePath();
      ctx.fillStyle = '#E05647';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#FFFFFF';
      ctx.stroke();
      ctx.restore();

      // 更新底部胶囊提示当前所在片区
      let curName = '漫步游园草坪';
      let minD = 18;
      const namedSpots = [
        ['中心抽卡台', 0, 0, 12],
        ['2034 成长看台', -25.5, 4.5, 13],
        ['小将的今年荣耀', 21.5, -5.0, 15],
        ['2018·12 清华签约', -17.5, -21.5, 9],
        ['2018·08 德国星空杯', -7.2, -26.5, 9],
        ['2017·08 一纸招募', -26.2, -13.8, 9],
        ['同行者大道 · 品牌', 17.5, 18.0, 11],
        ['全民造梦空间', 3.5, 25.5, 11],
        ['入园欢迎站', -10.2, 22.8, 9],
      ];
      for (const [label, sx, sz, rad] of namedSpots) {
        const d = Math.hypot(p.x - sx, p.z - sz);
        if (d < rad && d < minD) { minD = d; curName = label; }
      }
      tagEl.textContent = `当前：${curName}`;
    }
  }

  return { setVisible, update };
}
