// ============================================================================
// 左上角手账绘本风「探索小地图」（miniMap.js · 对齐最新全园布局 + 高可读色块版）
//   - 与 3D 沙盘真实坐标一一对应（默认视角 -7° 朝上，所见即所得）
//   - 隐藏彩蛋「更衣室」绝不出现在小地图中
//   - 2034赛场正下方清晰标注「军工造梦营」（dream_space）
//   - 右下标注「品牌VI投票区」（brand_reserved），其上方预留「奖杯同行展示」虚线展位
//   - 放大色块与字号，加柔白文字描边，缩略态下依然清晰可读
// ============================================================================
import { FONT } from '../textures.js';
import { sfx } from '../audio.js';

export function createMiniMapUI({ getZones, getPlayerPos, getTrainPose, onSelectZone }) {
  const style = document.createElement('style');
  style.textContent = `
    .minimap-wrap {
      position: fixed;
      top: max(14px, env(safe-area-inset-top, 14px));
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
      width: 244px;
      height: 204px;
      background: #FAF5E8;
      border: 2.5px solid #D5C6AA;
      border-radius: 20px 22px 19px 22px / 21px 19px 22px 20px;
      box-shadow: 0 8px 22px rgba(56, 45, 34, 0.16), inset 0 0 0 2px rgba(255, 253, 248, 0.78);
      overflow: hidden;
      cursor: pointer;
    }
    .minimap-card canvas {
      width: 100%;
      height: 100%;
      display: block;
    }
    .minimap-zone-tag {
      font-size: 12.5px;
      font-weight: 700;
      color: #4D4238;
      background: rgba(252, 250, 244, 0.95);
      border: 1.5px solid #DFD4C0;
      border-radius: 999px;
      padding: 3px 12px;
      box-shadow: 0 3px 8px rgba(45, 38, 30, 0.08);
      white-space: nowrap;
      pointer-events: none;
    }
    @media (max-width: 680px) {
      .minimap-card {
        width: 178px;
        height: 150px;
        border-radius: 16px;
      }
      .minimap-zone-tag {
        font-size: 11px;
        padding: 2px 9px;
      }
    }
    /* 品牌区横屏时给左侧弧墙和最左侧品牌让位，地图仍按实际边界响应点击。 */
    @media (orientation: landscape) and (max-width: 1100px) {
      body:has(.dock-btn.is-active[data-dist="brand_reserved"]) .minimap-card,
      body:has(.dock-btn.is-active[data-dist="dream_space"]) .minimap-card,
      body:has(.dock-btn.is-active[data-dist="__overview"]) .minimap-card {
        width: clamp(128px, min(21vw, 50vw - 49vh - 24px), 204px);
        height: auto;
        aspect-ratio: 244 / 204;
        border-radius: 15px;
      }
    }
    @media (orientation: landscape) and (max-height: 500px) {
      body:has(.dock-btn.is-active[data-dist="__overview"]) .minimap-card {
        max-width: clamp(112px, 16vw, 154px);
      }
    }
  `;
  document.head.appendChild(style);

  const wrap = document.createElement('div');
  wrap.className = 'minimap-wrap';
  wrap.innerHTML = `
    <div class="minimap-card" title="点击小地图各板块一键前往">
      <canvas width="488" height="408"></canvas>
    </div>
    <div class="minimap-zone-tag" id="minimap-zone-tag">当前：星光抽卡中心</div>
  `;
  wrap.addEventListener('pointerdown', (e) => e.stopPropagation());
  document.body.appendChild(wrap);

  const cardEl = wrap.querySelector('.minimap-card');
  const canvas = wrap.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const tagEl = wrap.querySelector('#minimap-zone-tag');

  // 与默认主镜头 -7° 对齐，让小地图方向与主屏幕完全一致
  const YAW = (-7 * Math.PI) / 180;
  const COS = Math.cos(YAW);
  const SIN = Math.sin(YAW);
  const CX = 224;
  const CY = 196;
  const SCALE = 7.45;

  function worldToMap(wx, wz) {
    const sx = wx * COS - wz * SIN;
    const sy = wx * SIN + wz * COS;
    return [CX + sx * SCALE, CY + sy * SCALE];
  }

  // 真实分区坐标 + 预留位（不含隐藏彩蛋更衣室）
  const SKETCH_ZONES = [
    {
      id: 'recruit',
      label: '04 远征列车(8站)',
      shape: 'crescent',
      wx: 0.0, wz: -17.0,
      fill: 'rgba(244, 184, 162, 0.84)',
      stroke: 'rgba(196, 98, 76, 0.62)',
    },
    {
      id: 'stadium_2034',
      label: '2034赛场',
      shape: 'blob',
      wx: -15.2, wz: 0.2,
      rx: 60, ry: 48, seed: 2,
      fill: 'rgba(241, 198, 178, 0.88)',
      stroke: 'rgba(196, 108, 74, 0.60)',
    },
    {
      id: 'dream_space',
      label: '军工造梦营',
      shape: 'blob',
      wx: -13.6, wz: 13.8,
      rx: 62, ry: 42, seed: 4,
      fill: 'rgba(186, 218, 232, 0.88)',
      stroke: 'rgba(84, 140, 168, 0.62)',
    },
    {
      id: 'gacha',
      label: '星光中心',
      shape: 'blob',
      wx: 0.0, wz: 1.0,
      rx: 50, ry: 40, seed: 1,
      fill: 'rgba(248, 224, 166, 0.90)',
      stroke: 'rgba(194, 148, 64, 0.62)',
    },
    {
      id: 'entrance',
      label: '入园站',
      shape: 'blob',
      wx: 1.4, wz: 16.4,
      rx: 46, ry: 34, seed: 6,
      fill: 'rgba(246, 190, 172, 0.88)',
      stroke: 'rgba(200, 102, 82, 0.58)',
    },
    {
      id: 'trophy_gallery',
      label: '荣耀纪念台',
      shape: 'blob',
      wx: 9.8, wz: -5.8,
      rx: 60, ry: 38, seed: 8,
      fill: 'rgba(248, 232, 186, 0.92)',
      stroke: 'rgba(186, 144, 62, 0.72)',
    },
    {
      id: 'brand_reserved',
      label: '小将品牌馆',
      shape: 'blob',
      wx: 13.4, wz: 10.6,
      rx: 64, ry: 40, seed: 3,
      fill: 'rgba(232, 226, 170, 0.90)',
      stroke: 'rgba(146, 138, 66, 0.64)',
    },
    {
      id: 'sea_bay',
      label: '出海码头',
      shape: 'blob',
      wx: 26.2, wz: -0.2,
      rx: 58, ry: 68, seed: 5,
      fill: 'rgba(116, 198, 224, 0.84)',
      stroke: 'rgba(56, 136, 174, 0.64)',
    },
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
    if (best.placeholder) {
      sfx.pop?.(2);
      tagEl.textContent = '荣耀纪念台 · 即将入驻';
      return;
    }
    sfx.pop?.(1);
    const liveZones = getZones?.() || [];
    const matched = liveZones.find((z) => z.jumpId === best.id || z.id === best.id) || {
      id: best.id,
      jumpId: best.id,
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

  function drawLabel(text, x, y, size = 21, muted = false) {
    ctx.save();
    ctx.font = `900 ${size}px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 6;
    ctx.strokeStyle = 'rgba(255, 253, 246, 0.92)';
    ctx.strokeText(text, x, y);
    ctx.fillStyle = muted ? '#7A6B52' : '#322922';
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  function update(timeSec = 0) {
    if (!visible) return;
    const W = canvas.width;
    const H = canvas.height;
    ctx.clearRect(0, 0, W, H);

    // 1. 清爽条纹草坪底
    ctx.fillStyle = '#E8F0DD';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(202, 220, 182, 0.45)';
    for (let y = 0; y < H; y += 30) {
      ctx.fillRect(0, y, W, 15);
    }

    // 2. 柔砂连接主干道
    ctx.save();
    const [cx0, cy0] = worldToMap(0.0, 1.0);
    ctx.strokeStyle = 'rgba(222, 198, 154, 0.78)';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    [
      [1.4, 16.4], [-15.2, 0.2], [-13.6, 13.8], [0.0, -17.0], [12.6, -0.2], [13.4, 10.6],
    ].forEach(([tx, tz]) => {
      const [mx, my] = worldToMap(tx, tz);
      ctx.beginPath();
      ctx.moveTo(cx0, cy0);
      ctx.lineTo(mx, my);
      ctx.stroke();
    });
    // 码头栈桥
    const [p0x, p0y] = worldToMap(16.0, -0.2);
    const [p1x, p1y] = worldToMap(22.5, -0.2);
    ctx.strokeStyle = '#B08456';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(p0x, p0y);
    ctx.lineTo(p1x, p1y);
    ctx.stroke();
    ctx.restore();

    // 3. 饱满高可读手绘色块
    hitZones = [];
    for (const z of SKETCH_ZONES) {
      if (z.shape === 'crescent') {
        const pts = [
          [-21, -14.3], [-16, -19.3], [-5, -21.3], [6, -21.3], [16, -19.3], [20, -14.3],
          [19, -11.0], [12, -13.0], [0, -14.0], [-12, -13.0], [-19.5, -11.0],
        ].map(([wx, wz]) => worldToMap(wx, wz));
        ctx.save();
        ctx.beginPath();
        pts.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
        ctx.closePath();
        ctx.fillStyle = z.fill;
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.setLineDash([10, 6]);
        ctx.strokeStyle = z.stroke;
        ctx.stroke();
        ctx.restore();

        const [lx, ly] = worldToMap(0.0, -17.2);
        drawLabel(z.label, lx, ly, 21, false);
        hitZones.push({ ...z, mx: lx, my: ly, hitR: 86 });
      } else {
        const [mx, my] = worldToMap(z.wx, z.wz);
        ctx.save();
        ctx.beginPath();
        const N = 22;
        for (let k = 0; k <= N; k++) {
          const a = (k / N) * Math.PI * 2;
          const wob = 1 + Math.sin(a * 3 + (z.seed || 1) * 1.7) * 0.06 + Math.cos(a * 5 - (z.seed || 1)) * 0.04;
          const px = mx + Math.cos(a) * z.rx * wob;
          const py = my + Math.sin(a) * z.ry * wob;
          if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fillStyle = z.fill;
        ctx.fill();
        ctx.lineWidth = z.dashed ? 3.2 : 2.8;
        ctx.setLineDash(z.dashed ? [9, 6] : [10, 5]);
        ctx.strokeStyle = z.stroke;
        ctx.stroke();
        ctx.restore();

        const lines = z.label.length >= 7 ? [z.label.slice(0, 4), z.label.slice(4)] : [z.label];
        if (lines.length === 2) {
          drawLabel(lines[0], mx, my - 11, 18, z.placeholder);
          drawLabel(lines[1], mx, my + 12, 18, z.placeholder);
        } else {
          drawLabel(lines[0], mx, my, 20, z.placeholder);
        }
        hitZones.push({ ...z, mx, my, hitR: Math.max(z.rx, z.ry) + 8 });
      }
    }

    // 4. 南部入园箭头提示
    const [ex, ey] = worldToMap(1.4, 21.2);
    ctx.save();
    ctx.translate(ex, ey);
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(10, 10);
    ctx.lineTo(-10, 10);
    ctx.closePath();
    ctx.fillStyle = '#E8927C';
    ctx.fill();
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = '#4D3D31';
    ctx.stroke();
    ctx.restore();

    // 5. 实时小火车微标
    const train = getTrainPose?.();
    if (train && Number.isFinite(train.x) && Number.isFinite(train.z)) {
      const [tx, ty] = worldToMap(train.x, train.z);
      ctx.save();
      ctx.beginPath();
      ctx.arc(tx, ty, 6, 0, Math.PI * 2);
      ctx.fillStyle = '#D95A47';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#FFFDF5';
      ctx.stroke();
      ctx.restore();
    }

    // 6. 主角当前位置脉冲箭头
    const p = getPlayerPos?.();
    if (p) {
      const [px, py] = worldToMap(p.x, p.z);
      const pulse = 0.5 + 0.5 * Math.sin(timeSec * 5.0);
      ctx.beginPath();
      ctx.arc(px, py, 13 + pulse * 6, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(235, 98, 72, ${0.30 - pulse * 0.16})`;
      ctx.fill();

      ctx.save();
      ctx.translate(px, py);
      const dirX = Math.sin(p.heading || 0);
      const dirZ = Math.cos(p.heading || 0);
      const sdx = dirX * COS - dirZ * SIN;
      const sdy = dirX * SIN + dirZ * COS;
      ctx.rotate(Math.atan2(sdy, sdx));
      ctx.beginPath();
      ctx.moveTo(11, 0);
      ctx.lineTo(-8, -7);
      ctx.lineTo(-4, 0);
      ctx.lineTo(-8, 7);
      ctx.closePath();
      ctx.fillStyle = '#E05647';
      ctx.fill();
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = '#FFFFFF';
      ctx.stroke();
      ctx.restore();

      let curName = '漫步游园草坪';
      let minD = 18;
      const namedSpots = [
        ['星光抽卡中心', 0.0, 1.0, 9.0],
        ['入园欢迎站', 1.4, 16.4, 8.0],
        ['2034 成长看台', -15.2, 0.2, 11.5],
        ['军工造梦营', -13.6, 13.8, 10.5],
        ['荣耀纪念台', 9.8, -5.8, 9.5],
        ['小将品牌馆', 13.4, 9.6, 9.5],
        ['远征列车北弧', 0.0, -16.8, 12.0],
        ['出海码头', 22.0, -0.2, 10.0],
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
