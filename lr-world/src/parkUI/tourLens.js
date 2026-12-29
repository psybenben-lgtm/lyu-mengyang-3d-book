import { Vector3, MathUtils } from 'three';

// Bounds for the expanded scene displays. Expedition uses only its track miniatures.
// [center X offset, center Z offset, width, depth, height]
const frames = {
  entrance:       [0, .5, 9.6, 7.7, 4.4],
  gacha:          [0, 0, 9.5, 7.8, 7.4],
  stadium_2034:   [0, 1.7, 12.8, 11.2, 4.3],
  recruit:        [0, -18.5, 19, 7.5, 4.4],
  trophy_gallery: [0, 0, 10, 8.5, 6],
  brand_reserved: [0, 0, 11, 8, 5.2],
  sea_bay:        [0, 0, 14, 8.4, 4.5],
  dream_space:    [-0.5, -0.55, 10.8, 8.4, 4.3],
};

export function tourBounds(id, stages, sea) {
  const [dx, dz, width, depth, height] = frames[id];
  const center = stages[id];
  // 远征沿北侧轨道取景，首站的交互坐标在轨道最西端。
  if (id === 'recruit') return { x:dx, z:dz, width, depth, height };
  if (id === 'sea_bay') {
    // 对准栈桥和停靠的小船，避免把整片外海计算进特写。
    const [sx, sz] = sea.pierStart ?? [12.6, -.2];
    const [ex, ez] = sea.dockPos ?? [19.8, -.2];
    return { x:(sx+ex)/2+1.7, z:(sz+ez)/2+.5, width:Math.max(width,ex-sx+6), depth, height };
  }
  return { x:center.x + dx, z:center.z + dz, width, depth, height };
}

// Use the actual in-scene pads and proxy positions, including layout editor changes.
export function previewBounds(id, configs, sea, stages, shot, eventId) {
  if (id === 'entrance' && shot === 1) {
    const gate = stages.entrance;
    const p = gate.localToWorld(0,0,2.95);
    return { x:p.x, z:p.z, width:7.1*gate.scale, depth:3.4*gate.scale, height:2.3 };
  }
  if (id === 'recruit' && eventId) {
    const proxy = stages[eventId].thumbProxy;
    const p = proxy.root.position;
    const scale = Math.max(1,proxy.body.scale.x);
    return { x:p.x, z:p.z, width:3.7*scale, depth:3.0*scale, height:2.35*scale };
  }
  const bounds = tourBounds(id,configs,sea);
  const stage = stages[id], cfg = configs[id];
  if (cfg && Number.isFinite(stage?.cx) && Number.isFinite(stage?.cz) && id !== 'recruit') {
    bounds.x += stage.cx-cfg.x;
    bounds.z += stage.cz-cfg.z;
  }
  return bounds;
}

const full = { x:.5, y:.5, size:1 };
const screenPoint = (camera, p) => {
  const v = p.clone().project(camera);
  return { x:(1 + v.x) / 2, y:(1 - v.y) / 2 };
};

// Fractional viewport crop. The 3D scene is rendered at native resolution throughout.
export function frameCrop(camera, bounds, panel, w, h) {
  const { x, z, width, height, depth } = bounds;
  let left = Infinity, right = -Infinity, top = Infinity, bottom = -Infinity;
  for (const dx of [-width/2, width/2]) {
    for (const dz of [-depth/2, depth/2]) {
      for (const y of [0, height]) {
        const pt = screenPoint(camera, new Vector3(x + dx, y, z + dz));
        left = Math.min(left, pt.x);
        right = Math.max(right, pt.x);
        top = Math.min(top, pt.y);
        bottom = Math.max(bottom, pt.y);
      }
    }
  }
  // A centered first-visit dialogue sits below the subject. In landscape
  // the panel can move to the side, like the optional automatic tour.
  const centered = Math.abs(panel.left + panel.right - w) < 3;
  const above = centered && panel.bottom > h * .8;
  const below = !above && panel.left < w * .53 && panel.bottom < h * .6;
  const x0 = .04, x1 = below || above ? .96 : panel.left / w - .03;
  const y0 = above ? .04 : (below ? panel.bottom + 10 : panel.top) / h;
  const y1 = above ? (panel.top - 10) / h : .95;
  const size = MathUtils.clamp(Math.max((right-left)/(x1-x0), (bottom-top)/Math.max(.2,y1-y0)), .08, 2);
  return {
    x:(left + right)/2 + (.5 - (x0+x1)/2) * size,
    y:(top + bottom)/2 + (.5 - (y0+y1)/2) * size,
    size,
  };
}

export function createTourLens() {
  let stop = null, from = full, current = full, goal = full;
  let elapsed = 0, duration = 0, dirty = false, w = 0, h = 0;
  let observer, pullback=0;
  const invalidate = () => { dirty = true; };
  const moving = () => elapsed < duration;
  function moveTo(next, seconds) {
    // Ease out just enough on long crossings to keep the route legible.
    const distance = Math.hypot(next.x-current.x,next.y-current.y);
    pullback = Math.min(.48,Math.max(0,distance - (current.size+next.size)*.55)*.56);
    from = current;
    goal = next;
    elapsed = 0;
    duration = seconds;
  }
  return {
    get active() { return !!stop || moving(); },
    get settled() { return !!stop && !moving() && !dirty; },
    get travel() { return dirty ? 0 : moving() ? elapsed/duration : 1; },
    start(camera, previousTarget, relativeSize) {
      // Match the previous screen center when coming from a manually zoomed view.
      const resuming = moving();
      camera.clearViewOffset();
      camera.updateMatrixWorld();
      if (!resuming) current = { ...screenPoint(camera, previousTarget), size:relativeSize };
    },
    focus(bounds, panel) {
      if (stop?.panel !== panel && typeof ResizeObserver !== 'undefined') {
        observer?.disconnect();
        observer = new ResizeObserver(invalidate);
        observer.observe(panel);
      }
      stop = { bounds, panel };
      invalidate();
    },
    end(immediateCamera = null) {
      if (!stop) return;
      stop = null;
      observer?.disconnect();
      dirty = false;
      if (immediateCamera) {
        current = full;
        duration = elapsed = 0;
        immediateCamera.clearViewOffset();
      } else moveTo(full, .8);
    },
    update(camera, dt, width, height) {
      if (!moving() && (!stop || (!dirty && width === w && height === h))) return;
      if (stop && (dirty || width !== w || height !== h)) {
        w = width;
        h = height;
        dirty = false;
        camera.clearViewOffset();
        camera.updateMatrixWorld();
        const target = frameCrop(camera, stop.bounds, stop.panel.getBoundingClientRect(), w, h);
        const travel = Math.hypot(target.x-current.x, target.y-current.y) / ((current.size+target.size)*.5);
        moveTo(target, MathUtils.clamp(.82 + travel * .36, .9, 1.8));
      }
      elapsed = Math.min(duration, elapsed + dt);
      const t = MathUtils.smootherstep(elapsed, 0, duration);
      current = {
        x:MathUtils.lerp(from.x, goal.x, t),
        y:MathUtils.lerp(from.y, goal.y, t),
        size:MathUtils.lerp(from.size, goal.size, t) + pullback*4*t*(1-t),
      };
      if (!stop && !moving()) {
        camera.clearViewOffset();
        return;
      }
      const { x, y, size } = current;
      camera.setViewOffset(width, height, (x - size/2)*width, (y - size/2)*height, width*size, height*size);
    },
  };
}
