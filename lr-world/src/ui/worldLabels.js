import { placeLabel } from '../parkUI/labelLayout.js';
import {districts,icon} from '../parkUI/guide.js';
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
  const layer = document.createElement('div');
  layer.className = 'world-labels-layer';
  layer.style.opacity = '0';
  document.body.appendChild(layer);

  const items = zones.map((z) => {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'world-label-pill';
    el.style.display = 'none';
    const d=districts.find(x=>x.id===z.id);
    el.title=z.label;
    el.dataset.zone=z.id;
    el.setAttribute('aria-label',z.label);
    el.innerHTML=`<img src="${icon(d?.art||'star')}" alt=""><span>${d?.short||z.label}</span>`;
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      onSelectZone?.(z);
    });
    layer.appendChild(el);
    return { z, el, vec: new THREE.Vector3() };
  });

  // Re-measure only on viewport, guide or font changes, not on every camera frame.
  let layout;
  const invalidate = () => { layout = null; };
  document.fonts?.ready.then(invalidate);
  function measure(w, h, focus, overview) {
    for (const { el } of items) {
      el.classList.remove('pk-compact');
      el.style.display = 'inline-flex';
    }
    for (const it of items) {
      it.width = it.el.offsetWidth;
      it.height = it.el.offsetHeight;
    }
    const safe = [];
    const reserved = document.querySelectorAll(
      '.hud-top-left,.hud-top-right,.left-dock-bar,.bag-sticker-btn,.pk-tour:not([hidden])'
    );
    for (const el of reserved) {
      const rect = el.getBoundingClientRect();
      if (!rect.width || !rect.height) continue;
      // Include the shadow, corner badges and the protruding edges of the dock ribbons.
      safe.push({ left:Math.floor(rect.left) - 9, right:Math.ceil(rect.right) + 9,
                  top:Math.floor(rect.top) - 9, bottom:Math.ceil(rect.bottom) + 9 });
    }
    return { w, h, focus, overview, safe };
  }

  function update(playerPos) {
    const activeCam = getCamera ? getCamera() : camera;
    const show = forceVisible && (isVisible ? isVisible() : true);
    const overview = isOverview ? isOverview() : false;
    const trainRide = !overview && (isTrainRide ? isTrainRide() : false);
    // 铁律：角色漫游态全程隐藏 HTML 区名胶囊；
    // 全景俯瞰态展示全部核心大板块胶囊；乘车观景态按距离范围函数仅预览附近 1–2 个大板块（近显远隐）
    if (!show || (!overview && !trainRide) || !activeCam) {
      invalidate();
      layer.style.opacity = '0';
      for (const it of items) it.el.style.display = 'none';
      return;
    }
    layer.style.opacity = '1';

    const w = window.innerWidth;
    const h = window.innerHeight;
    const refPos = (trainRide && getTrainRefPos ? getTrainRefPos() : null) || playerPos || activeCam.position;
    const ndcLimit = trainRide ? 0.96 : 1.08;
    const focus = document.body.dataset.tour;
    if (!layout || layout.w !== w || layout.h !== h || layout.focus !== focus || layout.overview !== overview) {
      layout = measure(w, h, focus, overview);
    }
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

    const used = layout.safe.slice();
    visibleCandidates.sort((a,b)=>Number(b.it.z.id===focus)-Number(a.it.z.id===focus)||a.it.z.num-b.it.z.num);
    const maxVisible = overview ? items.length : Math.max(1, rideMaxVisible);
    visibleCandidates.forEach(({ it, dist, maxDist, sx, sy }, idx) => {
      const { el } = it;
      if (idx >= maxVisible) {
        el.style.display = 'none';
        return;
      }
      el.classList.toggle('is-overview', overview);
      const selected=focus===it.z.id;
      el.classList.toggle('is-nearest', selected);
      const spot = placeLabel(sx, sy, it.width, it.height, layout, used, selected);
      if (!spot) {
        el.style.display = 'none';
        return;
      }
      el.classList.toggle('pk-compact', spot.compact);
      // When a label is clamped to the screen, keep its tip facing the landmark.
      const range = spot.compact ? 0 : Math.max(0, (it.width - it.height) / 2);
      const tipOffset = Math.round(THREE.MathUtils.clamp(sx - spot.x, -range, range));
      if (tipOffset !== it.tipOffset) {
        it.tipOffset = tipOffset;
        el.style.setProperty('--pin-shift', tipOffset + 'px');
      }
      sx = spot.x;
      sy = spot.y;
      used.push(spot.box);
      el.style.display = 'inline-flex';
      let alpha = focus && !selected ? 0.72 : 1;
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
