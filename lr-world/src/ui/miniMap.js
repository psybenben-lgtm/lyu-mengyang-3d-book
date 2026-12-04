// ============================================================================
// 左上角手账绘本风「探索小地图」（miniMap.js）
// 对齐参考图左上角手绘米白纸卡样式：
//   1. 用柔和粉彩粗略色块直观展示全馆各主题板块位置与范围（自动对齐 -32° 屏幕视角，上即屏幕上方！）
//   2. 实时显示主角当前位置与朝向小箭头
//   3. 未完成 / 可交互热点区带柔和淡红色呼吸闪动光圈，引导探索不迷路
//   4. 轻点小地图上任意色块即可显示板块名称或一键前往！
// ============================================================================
import { FONT } from '../textures.js';
import { sfx } from '../audio.js';

export function createMiniMapUI({ getZones, getPlayerPos, onSelectZone }) {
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
      width: 158px;
      height: 116px;
      background: #FAF5E8;
      border: 2.5px solid #DDD1BA;
      border-radius: 18px 20px 17px 21px / 19px 17px 20px 18px;
      box-shadow: 0 7px 18px rgba(56, 45, 34, 0.14), inset 0 0 0 2px rgba(255, 253, 248, 0.72);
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
      background: rgba(252, 250, 244, 0.92);
      border: 1.5px solid #DFD4C0;
      border-radius: 999px;
      padding: 2px 10px;
      box-shadow: 0 3px 8px rgba(45, 38, 30, 0.08);
      white-space: nowrap;
      pointer-events: none;
    }
    @media (max-width: 680px) {
      .minimap-card {
        width: 122px;
        height: 92px;
        border-radius: 15px;
      }
      .minimap-zone-tag {
        font-size: 11px;
        padding: 2px 8px;
      }
    }
  `;
  document.head.appendChild(style);

  const wrap = document.createElement('div');
  wrap.className = 'minimap-wrap';
  wrap.innerHTML = `
    <div class="minimap-card" title="点击小地图板块快速前往探索">
      <canvas width="316" height="232"></canvas>
    </div>
    <div class="minimap-zone-tag" id="minimap-zone-tag">当前：中央抽卡广场</div>
  `;
  wrap.addEventListener('pointerdown', (e) => e.stopPropagation());
  document.body.appendChild(wrap);

  const cardEl = wrap.querySelector('.minimap-card');
  const canvas = wrap.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const tagEl = wrap.querySelector('#minimap-zone-tag');

  // 将世界 (x, z) 旋转到默认相机 -32° 的屏幕视角方向，让「地图上方 = 屏幕上方」直观好认！
  const YAW = (-32 * Math.PI) / 180;
  const COS = Math.cos(YAW);
  const SIN = Math.sin(YAW);

  function worldToMap(wx, wz) {
    // 屏幕右向量：(cos(-32°), -sin(-32°)) = (0.848, +0.530)
    // 屏幕下向量：(sin(-32°),  cos(-32°)) = (-0.530, +0.848)
    const sx = wx * COS - wz * SIN;
    const sy = wx * SIN + wz * COS;
    // 适配 ±50m × ±48m 扩展后游乐园园区，四周保留呼吸边距
    const mx = 158 + sx * 2.55;
    const my = 128 + sy * 2.15;
    return [mx, my];
  }

  let visible = false;
  let lastZonesScreen = [];

  cardEl.addEventListener('click', (e) => {
    e.stopPropagation();
    const rect = cardEl.getBoundingClientRect();
    const cx = ((e.clientX - rect.left) / rect.width) * canvas.width;
    const cy = ((e.clientY - rect.top) / rect.height) * canvas.height;
    let best = null;
    let bestD = 42;
    for (const z of lastZonesScreen) {
      if (!z.jumpId) continue;
      const d = Math.hypot(cx - z.mx, cy - z.my);
      if (d < bestD) {
        bestD = d;
        best = z;
      }
    }
    if (best && onSelectZone) {
      sfx.pop?.(2);
      onSelectZone(best.jumpId);
    }
  });

  function drawOrganicBlob(x, y, rx, ry, rot, fillStyle, strokeStyle = null) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.fillStyle = fillStyle;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    if (strokeStyle) {
      ctx.strokeStyle = strokeStyle;
      ctx.lineWidth = 2.4;
      ctx.setLineDash([6, 5]);
      ctx.stroke();
    }
    ctx.restore();
  }

  function update(timeSec) {
    if (!visible) return;
    const W = canvas.width, H = canvas.height;
    ctx.clearRect(0, 0, W, H);

    // 淡奶黄纸底 + 极细手账小方格纹
    ctx.fillStyle = '#FAF5E8';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(208, 198, 180, 0.34)';
    ctx.lineWidth = 1;
    for (let x = 18; x < W; x += 22) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
    }
    for (let y = 18; y < H; y += 22) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }

    const zones = getZones ? getZones() : [];
    const player = getPlayerPos ? getPlayerPos() : { x: 0, z: 0, heading: 0 };
    lastZonesScreen = [];

    // 1. 先绘制大区底色（远征铁路虚线环）与各板块有机粉彩色块
    ctx.save();
    ctx.setLineDash([5, 5]);
    ctx.strokeStyle = 'rgba(139, 94, 52, 0.42)';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    for (let i = 0; i <= 48; i++) {
      const a = (i / 48) * Math.PI * 2;
      const rx = Math.cos(a) * 28.5 + Math.sin(a * 2) * 2.5;
      const rz = -1.5 + Math.sin(a) * 21.5 + Math.cos(a * 3) * 2.0;
      const [px, py] = worldToMap(rx, rz);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
    ctx.restore();

    let nearestLabel = '中央抽卡广场';
    let nearestDist = Infinity;

    zones.forEach((z) => {
      const [mx, my] = worldToMap(z.x, z.z);
      lastZonesScreen.push({ ...z, mx, my });
      if (z.kind === 'district') {
        drawOrganicBlob(mx, my, z.rx, z.ry, z.rot || 0, z.color, z.borderColor || 'rgba(186, 152, 114, 0.55)');
      } else {
        drawOrganicBlob(mx, my, z.rx, z.ry, z.rot || 0, z.color);
      }

      if (z.label) {
        const d = Math.hypot(player.x - z.x, player.z - z.z);
        if (d < (z.detectRadius || 7.5) && d < nearestDist) {
          nearestDist = d;
          nearestLabel = z.label;
        }
      }
    });

    // 2. 绘制「淡红色闪动交互提示点」：提醒玩家尚有未触发/未收集互动彩蛋的区域！
    zones.forEach((z, idx) => {
      if (!z.pulse) return;
      const [mx, my] = worldToMap(z.x, z.z);
      const wave = (timeSec * 0.95 + idx * 0.37) % 1;
      const rOuter = 6 + wave * 15;
      const alphaOuter = (1 - wave) * 0.62;
      ctx.save();
      ctx.beginPath();
      ctx.arc(mx, my, rOuter, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(238, 108, 96, ${alphaOuter * 0.45})`;
      ctx.fill();
      ctx.strokeStyle = `rgba(234, 96, 86, ${alphaOuter})`;
      ctx.lineWidth = 2.6;
      ctx.stroke();

      // 中心温柔闪烁淡红点
      const corePulse = 0.65 + 0.35 * Math.sin(timeSec * 4.4 + idx);
      ctx.beginPath();
      ctx.arc(mx, my, 4.6, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(235, 98, 88, ${corePulse})`;
      ctx.fill();
      ctx.restore();
    });

    // 3. 实时绘制主角当前位置圆徽标 + 朝向小箭头（复刻参考图左上角小地图圆点箭头）
    const [px, py] = worldToMap(player.x, player.z);
    const cpx = Math.max(16, Math.min(W - 16, px));
    const cpy = Math.max(16, Math.min(H - 16, py));

    ctx.save();
    ctx.translate(cpx, cpy);
    // 外层暖白光晕
    ctx.beginPath();
    ctx.arc(0, 0, 11.5, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 253, 248, 0.92)';
    ctx.fill();
    ctx.strokeStyle = '#3B342E';
    ctx.lineWidth = 2.4;
    ctx.stroke();

    // 按角色面向画迷你方向箭头（将 world heading 转到屏幕平面）
    const dirX = Math.sin(player.heading || 0);
    const dirZ = Math.cos(player.heading || 0);
    const sdx = dirX * COS - dirZ * SIN;
    const sdy = dirX * SIN + dirZ * COS;
    const ang = Math.atan2(sdy, sdx);
    ctx.rotate(ang + Math.PI / 2);
    ctx.fillStyle = '#E55A48';
    ctx.beginPath();
    ctx.moveTo(0, -6.5);
    ctx.lineTo(5.2, 5.2);
    ctx.lineTo(0, 2.8);
    ctx.lineTo(-5.2, 5.2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    tagEl.textContent = `当前：${nearestLabel}`;
  }

  return {
    setVisible(v) {
      visible = !!v;
      wrap.classList.toggle('visible', visible);
    },
    update,
  };
}
