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
        padding: 4px 11px 5px;
        border-radius: 999px;
        border: 2px solid rgba(58, 38, 22, 0.72);
        background: rgba(255, 251, 240, 0.92);
        box-shadow: 0 3px 0 rgba(58, 38, 22, 0.16);
        color: #2f2014;
        font-family: "ZCOOL KuaiLe", "PingFang SC", "Microsoft YaHei", sans-serif;
        font-size: 13px;
        font-weight: 800;
        letter-spacing: 0.4px;
        white-space: nowrap;
        pointer-events: auto;
        cursor: pointer;
        user-select: none;
        transition: opacity 0.18s ease, box-shadow 0.18s ease, border-color 0.18s ease;
      }
      .world-label-pill:hover {
        border-color: #c2410c;
        box-shadow: 0 4px 10px rgba(194, 65, 12, 0.22);
      }
      .world-label-pill .dot {
        width: 8px;
        height: 8px;
        border-radius: 50%;
        border: 1.5px solid rgba(58, 38, 22, 0.65);
        flex-shrink: 0;
      }
      .world-label-pill .sub {
        font-size: 11px;
        font-weight: 700;
        color: #7c5638;
      }
      .world-label-pill.is-nearest {
        background: rgba(255, 248, 224, 0.97);
        border-color: #b45309;
        font-size: 14px;
      }
      .world-label-pill.is-overview {
        font-size: 12px;
        padding: 3px 9px 4px;
        background: rgba(255, 252, 244, 0.94);
      }
      @media (max-width: 680px) {
        .world-label-pill {
          font-size: 11px;
          padding: 3px 8px;
        }
        .world-label-pill .sub { display: none; }
      }
    `;
    document.head.appendChild(st);
  }

  const layer = document.createElement('div');
  layer.className = 'world-labels-layer';
  document.body.appendChild(layer);

  const items = zones.map((z) => {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'world-label-pill';
    el.innerHTML = `<span class="dot" style="background:${z.color || '#f59e0b'}"></span><span>${z.label}</span>`;
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      onSelectZone?.(z);
    });
    layer.appendChild(el);
    return { z, el, vec: new THREE.Vector3() };
  });

  function update(playerPos) {
    const activeCam = getCamera ? getCamera() : camera;
    const show = isVisible ? isVisible() : true;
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

  return {
    update,
    dispose() {
      layer.remove();
    },
  };
}
