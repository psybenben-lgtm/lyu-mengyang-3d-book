import { canvasTexture, crayonGrain, rng, roughLine, subdivide } from './textures.js';

const TEXTURE_SIZE = 768;

function arcPoints(x, y, radius, from = 0, to = Math.PI * 2) {
  const segments = Math.ceil((to - from) * radius / 10);
  return Array.from({ length: segments + 1 }, (_, i) => {
    const angle = from + (to - from) * i / segments;
    const offset = radius + Math.sin(angle * 7) * 1.7 + Math.sin(angle * 13) * 0.8;
    return [x + Math.cos(angle) * offset, y + Math.sin(angle) * offset];
  });
}

function paintChalk(ctx, paths, color, width) {
  paths.forEach((points, index) => {
    const seed = 710 + index * 53;
    roughLine(ctx, points, { color, width: width * 1.28, passes: 2, jitter: 3.8, seed, alpha: 0.34 });
    roughLine(ctx, points, { color, width, passes: 3, jitter: 2.4, seed: seed + 13, alpha: 0.77 });
  });

  // 磨痕成簇分布，缩远后仍保留完整的划线形状。
  const { width: w, height: h } = ctx.canvas;
  const rand = rng(983);
  ctx.save();
  ctx.globalCompositeOperation = 'destination-out';
  ctx.fillStyle = '#000';
  ctx.beginPath();
  for (let i = 0; i < 1850; i++) {
    const x = rand() * w;
    const y = rand() * h;
    if (Math.sin(x * 0.074 + Math.cos(y * 0.04) * 2) + Math.sin(y * 0.09) < 0.2) continue;
    const radius = 1 + rand() * 3;
    ctx.moveTo(x + radius * Math.cos(0.35), y + radius * Math.sin(0.35));
    ctx.ellipse(x, y, radius, radius * 0.6, 0.35, 0, Math.PI * 2);
  }
  ctx.globalAlpha = 0.64;
  ctx.fill();
  ctx.restore();
  crayonGrain(ctx, w, h, 0.36, 911);
}

export function makeMidfieldDecal({ chalkColor = '#F3E8C9', midfieldLineWidth = 23 } = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = TEXTURE_SIZE;
  const ctx = canvas.getContext('2d');
  const center = TEXTURE_SIZE / 2;
  paintChalk(ctx, [
    arcPoints(center, center, 289),
    subdivide([[32, center + 2], [center, center], [736, center - 2]], 11),
  ], chalkColor, midfieldLineWidth);
  return { tex: canvasTexture(canvas), aspect: 1 };
}

// Offset in field widths, measured from the centre of the ground plane.
export function makePenaltyPitchDecal({ chalkColor = '#F3E8C9', penaltyLineWidth = 16 } = {}, spotOffset = 20 / TEXTURE_SIZE) {
  const canvas = document.createElement('canvas');
  canvas.width = TEXTURE_SIZE;
  canvas.height = 752;
  const ctx = canvas.getContext('2d');
  const centerX = canvas.width / 2;
  const goalLine = 202;
  const penaltySpot = canvas.height / 2 + canvas.width * spotOffset;
  const frontEdge = penaltySpot + 88;
  const radius = 138;
  const arcStart = Math.asin((frontEdge - penaltySpot) / radius);
  const arc = arcPoints(centerX, penaltySpot, radius, arcStart, Math.PI - arcStart);
  arc[0][1] = frontEdge;
  arc[arc.length - 1][1] = frontEdge;

  paintChalk(ctx, [
    subdivide([[140, goalLine], [628, goalLine], [628, frontEdge], [140, frontEdge], [140, goalLine]], 11),
    subdivide([[248, goalLine], [248, 306], [520, 306], [520, goalLine]], 11),
    arc,
    [[centerX - 1, penaltySpot], [centerX + 1, penaltySpot]],
  ], chalkColor, penaltyLineWidth);

  // 底垫稍深于公共草地，边缘透出下面的草纹。
  ctx.save();
  ctx.globalCompositeOperation = 'destination-over';
  const edge = ctx.createRadialGradient(centerX, 365, 232, centerX, 365, 375);
  edge.addColorStop(0, 'rgba(121,145,104,0.52)');
  edge.addColorStop(0.76, 'rgba(129,151,111,0.30)');
  edge.addColorStop(1, 'rgba(129,151,111,0)');
  ctx.fillStyle = edge;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.restore();
  return { tex: canvasTexture(canvas), aspect: canvas.width / canvas.height };
}
