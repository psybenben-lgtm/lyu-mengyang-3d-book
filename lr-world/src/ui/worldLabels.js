import * as THREE from 'three';

/**
 * Hand-drawn floating proximity & overview district labels projected from 3D world anchors.
 */
export function createWorldLabelsUI({
  camera,
  getCamera,
  zones = [],
  isVisible,
  isOverview,
  isTrainRide,
  getTrainRefPos,
  rideRange = 24.5,
  rideMaxVisible = 2,
  isInRideRange,
  onSelectZone,
}) {
  const styleId = 'world-labels-style';
  if (!document.getElementById(styleId)) {
    const st = document.createElement('style');
    st.id = styleId;
    st.textContent = `
      .world-labels-layer {
        position: fixed;
        inset: 0;
        pointer-events: none;
        z-index: 12;
        overflow: hidden;
        transition: opacity 0.25s ease;
      }
      .world-label-pill {
        position: absolute;
        left: 0;
        top: 0;
        transform: translate(-50%, -100%);
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 4px 5px 4px 8px;
        border-radius: 999px;
        border: 2px solid #E2BE72;
        background: linear-gradient(180deg, #FFFDF6 0%, #FFF6E2 100%);
        box-shadow: 0 0 0 2px rgba(255, 250, 238, 0.92), 0 6px 18px rgba(48, 36, 20, 0.20);
        color: #3A2616;
        font-family: "ZCOOL KuaiLe", "PingFang SC", "Microsoft YaHei", sans-serif;
        font-size: 13px;
        font-weight: 800;
        letter-spacing: 0.2px;
        white-space: nowrap;
        pointer-events: auto;
        cursor: pointer;
        user-select: none;
        transition: opacity 0.18s ease, box-shadow 0.18s ease, border-color 0.18s ease, transform 0.15s ease;
      }
      .world-label-pill::before {
        content: '';
        position: absolute;
        left: 50%;
        bottom: -9px;
        transform: translateX(-50%);
        border-left: 7px solid transparent;
        border-right: 7px solid transparent;
        border-top: 8px solid #E2BE72;
        pointer-events: none;
      }
      .world-label-pill::after {
        content: '';
        position: absolute;
        left: 50%;
        bottom: -6px;
        transform: translateX(-50%);
        border-left: 5px solid transparent;
        border-right: 5px solid transparent;
        border-top: 6px solid #FFF7E5;
        pointer-events: none;
      }
      .world-label-pill:hover {
        border-color: #D29E48;
        box-shadow: 0 0 0 2px rgba(255, 252, 245, 0.98), 0 8px 22px rgba(48, 36, 20, 0.26);
      }
      .world-label-pill:hover .wl-cta {
        filter: brightness(1.06);
      }
      .world-label-pill .wl-pin {
        width: 16px;
        height: 16px;
        flex-shrink: 0;
        display: inline-flex;
        align-items: center;
        justify-content: center;
      }
      .world-label-pill .num-badge {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-width: 19px;
        height: 19px;
        padding: 0 4px;
        border-radius: 999px;
        color: #fffdf8;
        font-size: 10.5px;
        font-weight: 800;
        letter-spacing: 0;
        flex-shrink: 0;
      }
      .world-label-pill .wl-cta {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        padding: 2px 9px;
        border-radius: 999px;
        background: linear-gradient(180deg, #D95538 0%, #B93A20 100%);
        box-shadow: inset 0 1px 0 rgba(255, 232, 214, 0.35), 0 2px 4px rgba(130, 38, 18, 0.22);
        color: #FFFDF8;
        font-size: 11px;
        font-weight: 800;
        letter-spacing: 0.2px;
        margin-left: 2px;
        flex-shrink: 0;
      }
      .world-label-pill .dot {
        width: 8px;
        height: 8px;
        border-radius: 50%;
        border: 1.5px solid rgba(58, 38, 22, 0.45);
        flex-shrink: 0;
      }
      .world-label-pill .sub {
        font-size: 11px;
        font-weight: 700;
        color: #7c5638;
      }
      .world-label-pill.is-nearest {
        border-color: #D29E48;
        font-size: 13.5px;
      }
      .world-label-pill.is-overview {
        font-size: 12px;
        padding: 3px 4px 3px 7px;
      }
      @media (max-width: 680px) {
        .world-label-pill {
          font-size: 11px;
          padding: 3px 4px 3px 6px;
        }
        .world-label-pill .wl-pin,
        .world-label-pill .wl-cta { display: none; }
        .world-label-pill .num-badge {
          min-width: 18px;
          height: 18px;
          font-size: 10px;
        }
        .world-label-pill .sub { display: none; }
      }
    `;
    document.head.appendChild(st);
  }

  const layer = document.createElement('div');
  layer.className = 'world-labels-layer';
  document.body.appendChild(layer);

  const PIN_SVG = `<span class="wl-pin" aria-hidden="true"><svg viewBox="0 0 20 20" width="15" height="15"><path d="M10 1.8a5.6 5.6 0 0 0-5.6 5.6c0 4.1 4.8 9.6 5.3 10.2a.4.4 0 0 0 .6 0c.5-.6 5.3-6.1 5.3-10.2A5.6 5.6 0 0 0 10 1.8Z" fill="#E3B34C" stroke="#A6741D" stroke-width="1.3"/><circle cx="10" cy="7.4" r="2.2" fill="#FFFBF2"/></svg></span>`;

  const items = zones.map((z) => {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'world-label-pill';
    const badgeHtml = z.num
      ? `<span class="num-badge" style="background:${z.color || '#f59e0b'}">${z.num}</span>`
      : `<span class="dot" style="background:${z.color || '#f59e0b'}"></span>`;
    el.innerHTML = `${PIN_SVG}${badgeHtml}<span>${z.label}</span><span class="wl-cta">点击进入</span>`;
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      onSelectZone?.(z);
    });
    layer.appendChild(el);
    return { z, el, vec: new THREE.Vector3() };
  });

  function update(playerPos) {
    const activeCam = getCamera ? getCamera() : camera;
    const show = forceVisible && (isVisible ? isVisible() : true);
    const overview = isOverview ? isOverview() : false;
    const trainRide = !overview && (isTrainRide ? isTrainRide() : false);
    // 铁律：角色漫游态全程隐藏 HTML 区名胶囊；
    // 全景俯瞰态展示全部核心大板块胶囊；乘车观景态按距离范围函数仅预览附近 1–2 个大板块（近显远隐）
    if (!show || (!overview && !trainRide) || !activeCam) {
      layer.style.opacity = '0';
      for (const it of items) it.el.style.display = 'none';
      return;
    }
    layer.style.opacity = '1';

    const w = window.innerWidth;
    const h = window.innerHeight;
    const refPos = (trainRide && getTrainRefPos ? getTrainRefPos() : null) || playerPos || activeCam.position;
    const ndcLimit = trainRide ? 0.96 : 1.08;
    const visibleCandidates = [];

    for (const it of items) {
      const { z, el, vec } = it;
      if (z.core === false) {
        el.style.display = 'none';
        continue;
      }
      vec.set(z.x, z.y ?? 2.6, z.z).project(activeCam);
      if (vec.z > 1 || vec.x < -ndcLimit || vec.x > ndcLimit || vec.y < -ndcLimit || vec.y > ndcLimit) {
        el.style.display = 'none';
        continue;
      }
      const dist = Math.hypot((z.x || 0) - (refPos.x || 0), (z.z || 0) - (refPos.z || 0));
      const maxDist = z.rideRange ?? rideRange;
      if (trainRide) {
        const inRange = isInRideRange ? isInRideRange(z, refPos, dist, maxDist) : dist <= maxDist;
        if (!inRange) {
          el.style.display = 'none';
          continue;
        }
      }
      visibleCandidates.push({ it, dist, maxDist, sx: (vec.x * 0.5 + 0.5) * w, sy: (-vec.y * 0.5 + 0.5) * h });
    }

    visibleCandidates.sort((a, b) => a.dist - b.dist);
    const maxVisible = overview ? items.length : Math.max(1, rideMaxVisible);
    visibleCandidates.forEach(({ it, dist, maxDist, sx, sy }, idx) => {
      const { el } = it;
      if (idx >= maxVisible) {
        el.style.display = 'none';
        return;
      }
      el.classList.toggle('is-overview', overview);
      el.classList.toggle('is-nearest', idx === 0);
      el.style.display = 'inline-flex';
      let alpha = idx === 0 ? 0.98 : 0.90;
      if (trainRide && maxDist > 0) {
        const fadeStart = maxDist * 0.72;
        if (dist > fadeStart) {
          const t = THREE.MathUtils.clamp((dist - fadeStart) / Math.max(0.01, maxDist - fadeStart), 0, 1);
          alpha *= 1 - t * 0.72;
        }
      }
      el.style.opacity = alpha.toFixed(2);
      el.style.transform = `translate(-50%, -100%) translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0)`;
    });
  }

  let forceVisible = true;
  const setVisible = (v) => {
    forceVisible = !!v;
    if (!forceVisible) layer.style.opacity = '0';
  };

  return {
    update,
    setVisible,
    dispose() {
      layer.remove();
    },
  };
}
