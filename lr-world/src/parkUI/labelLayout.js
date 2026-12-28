// Coordinates use the projected bottom center of each label, excluding the pointer.
const gap = 7;
const pointer = 11;
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

export function placeLabel(x, y, width, height, viewport, obstacles, selected = false) {
  // The closest free position is either the anchor or the edge of a reserved rectangle.
  function solve(size) {
    const half = size / 2;
    const left = half + gap, right = viewport.w - left;
    const top = height + gap, bottom = viewport.h - pointer - gap;
    if (left > right || top > bottom) return null;
    const xs = [clamp(x, left, right)];
    const ys = [clamp(y, top, bottom)];
    for (const r of obstacles) {
      xs.push(r.left - gap - half, r.right + gap + half);
      ys.push(r.top - pointer - gap, r.bottom + gap + height);
    }

    let best = null;
    for (const cx of xs) {
      if (cx < left || cx > right) continue;
      for (const cy of ys) {
        if (cy < top || cy > bottom) continue;
        // Prefer vertical adjustments so the pointer keeps indicating its landmark.
        const cost = 1.8 * (cx - x) ** 2 + (cy - y) ** 2;
        if (best && cost >= best.cost) continue;
        const box = { left:cx - half, right:cx + half, top:cy - height, bottom:cy + pointer };
        if (obstacles.some(r => box.right + gap > r.left && box.left - gap < r.right &&
            box.bottom + gap > r.top && box.top - gap < r.bottom)) continue;
        best = { x:cx, y:cy, box, cost, compact:size !== width };
        if (cx === xs[0] && cy === ys[0]) return best;
      }
    }
    return best;
  }
  const full = solve(width);
  if (full && (selected || full.cost < (height * 2.5) ** 2)) return full;
  const small = solve(height);
  return small && (!full || small.cost + height ** 2 < full.cost) ? small : full;
}
