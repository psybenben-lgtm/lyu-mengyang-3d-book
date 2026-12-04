import * as THREE from 'three';

/**
 * Hand-drawn floating proximity & overview district labels projected from 3D world anchors.
 */
export function createWorldLabelsUI({ camera, zones = [], isVisible, isOverview, onSelectZone }) {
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
    el.innerHTML = `<span class="dot" style="background:${z.color || '#f59e0b'}"></span><span>${z.label}</span>${z.sub ? `<span class="sub">${z.sub}</span>` : ''}`;
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      onSelectZone?.(z);
    });
    layer.appendChild(el);
    return { z, el, vec: new THREE.Vector3() };
  });

  function update(playerPos) {
    const show = isVisible ? isVisible() : true;
    if (!show || !camera) {
      layer.style.opacity = '0';
      for (const it of items) it.el.style.display = 'none';
      return;
    }
    layer.style.opacity = '1';

    const overview = isOverview ? isOverview() : false;
    const w = window.innerWidth;
    const h = window.innerHeight;
    const px = playerPos ? playerPos.x : 0;
    const pz = playerPos ? playerPos.z : 0;

    // Score distances and filter
    const scored = [];
    for (const it of items) {
      const { z } = it;
      if (overview && z.core === false) {
        it.el.style.display = 'none';
        continue;
      }
      const dx = z.x - px;
      const dz = z.z - pz;
      const dist = Math.hypot(dx, dz);
      if (!overview && dist > 22) {
        it.el.style.display = 'none';
        continue;
      }
      scored.push({ it, dist });
    }

    scored.sort((a, b) => a.dist - b.dist);
    const maxCount = overview ? scored.length : 5;

    for (let i = 0; i < scored.length; i++) {
      const { it, dist } = scored[i];
      if (i >= maxCount) {
        it.el.style.display = 'none';
        continue;
      }
      const { z, el, vec } = it;
      vec.set(z.x, z.y ?? 2.6, z.z).project(camera);
      if (vec.z > 1 || vec.x < -1.1 || vec.x > 1.1 || vec.y < -1.1 || vec.y > 1.1) {
        el.style.display = 'none';
        continue;
      }
      const sx = (vec.x * 0.5 + 0.5) * w;
      const sy = (-vec.y * 0.5 + 0.5) * h;

      let alpha = 1.0;
      let scale = 1.0;
      el.classList.toggle('is-overview', overview);
      el.classList.toggle('is-nearest', !overview && dist <= 9);

      if (!overview) {
        if (dist <= 9) {
          alpha = 1.0;
          scale = i === 0 ? 1.04 : 1.0;
        } else {
          const t = Math.min(1, Math.max(0, (dist - 9) / (22 - 9)));
          alpha = 0.78 - t * (0.78 - 0.15);
          scale = 0.96 - t * 0.1;
        }
      }

      el.style.display = 'inline-flex';
      el.style.opacity = alpha.toFixed(3);
      el.style.transform = `translate(-50%, -100%) translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) scale(${scale.toFixed(3)})`;
    }
  }

  return {
    update,
    dispose() {
      layer.remove();
    },
  };
}
