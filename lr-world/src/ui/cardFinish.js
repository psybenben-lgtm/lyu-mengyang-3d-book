// 展示台和拆包共用三张透明工艺层。坐标取卡面比例，不读取原画像素或依赖图片格式。
import * as THREE from 'three';

const cache = new Map();
const inks = {
  rare: ['#64c9fa', '#b7f5ff', '#faffff', '#72c5ff', '#6b9adf'],
  laser: ['#826fff', '#ff67da', '#ffbd68', '#fff881', '#35ffce', '#61d4ff', '#a57cff'],
  diamond: ['#a35511', '#ec9726', '#ffdc67', '#fff1bb', '#fffef3', '#fee1a3', '#fff9df'],
};

function ray(p, x, y, r, color) {
  const glow = p.createRadialGradient(x, y, 0, x, y, r * 1.25);
  glow.addColorStop(0, '#ffffff');
  glow.addColorStop(.31, color + 'ab');
  glow.addColorStop(1, color + '00');
  p.fillStyle = glow;
  p.fillRect(x - r * 1.25, y - r * 1.25, r * 2.5, r * 2.5);
  p.fillStyle = '#fffef5';
  p.beginPath();
  p.moveTo(x, y - r);
  for (const [dx, dy] of [[.72, 0], [0, 1], [-.72, 0], [0, -1]]) {
    p.quadraticCurveTo(x, y, x + dx * r, y + dy * r);
  }
  p.fill();
}

function facets(p, colors, rnd) {
  // 每颗菱形四个切面，打散相邻面的高光方向。
  const w = 54, h = 69;
  for (let row = 0; row <= 14; row++) {
    for (let x = (row % 2) * w; x < 655; x += w * 2) {
      const y = row * h;
      const points = [[x, y - h], [x + w, y], [x, y + h], [x - w, y]];
      const offset = Math.floor(rnd() * colors.length);
      for (let i = 0; i < 4; i++) {
        p.fillStyle = colors[(offset + i * 2) % colors.length];
        p.globalAlpha = .42 + rnd() * .55;
        p.beginPath();
        p.moveTo(x + w * .22, y - h * .18);
        p.lineTo(...points[i]);
        p.lineTo(...points[(i + 1) % 4]);
        p.closePath();
        p.fill();
        p.strokeStyle = '#fff4bd92';
        p.lineWidth = 1.4;
        p.stroke();
      }
    }
  }
}

function foil(key) {
  const canvas = document.createElement('canvas');
  canvas.width = 420;
  canvas.height = 595;
  canvas.className = 'ped-foil';
  canvas.setAttribute('aria-hidden', 'true');
  const p = canvas.getContext('2d');
  p.scale(.7, .7);
  const colors = inks[key];
  let seed = 77;
  const rnd = () => (seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296;
  const gold = key === 'diamond';
  const laser = key === 'laser';
  if (gold) {
    p.fillStyle = '#ffb21d97';
    p.fillRect(0, 0, 600, 850);
    facets(p, colors, rnd);
  } else {
    // 进阶用成组的冰银斜纹。镭射用连续的宽光谱和细密的衍射纹。
    const gradient = p.createLinearGradient(0, 0, 480, 720);
    const stops = laser ? 21 : 16;
    for (let i = 0; i <= stops; i++) gradient.addColorStop(i / stops, colors[i % colors.length]);
    p.fillStyle = gradient;
    p.globalAlpha = laser ? .96 : .53;
    p.fillRect(0, 0, 600, 850);
    p.save();
    p.rotate(-.54);
    for (let y = 0; y < 1100; y += laser ? 7 : 116) {
      p.globalAlpha = laser ? .38 : .7;
      p.fillStyle = '#f6ffff';
      p.fillRect(-540, y, 1200, laser ? 1.6 : 4);
      if (!laser) {
        p.fillRect(-540, y + 10, 1200, 14);
        p.fillRect(-540, y + 31, 1200, 2);
      }
    }
    p.restore();
  }
  p.globalAlpha = 1;
  for (let i = 0; i < (gold ? 250 : 115); i++) {
    const x = rnd() * 600, y = rnd() * 850;
    const r = rnd() * (gold ? 4 : 2.8) + 1;
    p.fillStyle = i % 3 ? '#ffffffcb' : colors[i % colors.length];
    p.fillRect(x, y, r, r);
  }

  // 留出中间的球员、上方拼音、左侧号码及底部姓名。下方右侧保留工艺细节。
  p.globalCompositeOperation = 'destination-in';
  p.save();
  p.translate(309, 407);
  p.scale(1, 1.26);
  const mask = p.createRadialGradient(0, 0, 0, 0, 0, 340);
  for (const [t, a] of [[0,0], [.40,0], [.60,.055], [.72,.24], [.87,.73], [1,.96]]) {
    mask.addColorStop(t, 'rgba(0,0,0,' + a + ')');
  }
  p.fillStyle = mask;
  p.fillRect(-400, -450, 800, 900);
  p.restore();
  p.globalCompositeOperation = 'destination-out';
  const protect = (x, y, w, h, strength) => {
    p.save();
    p.translate(x, y);
    p.scale(w, h);
    const fade = p.createRadialGradient(0, 0, .6, 0, 0, 1);
    fade.addColorStop(0, 'rgba(0,0,0,' + strength + ')');
    fade.addColorStop(1, 'transparent');
    p.fillStyle = fade;
    p.fillRect(-1, -1, 2, 2);
    p.restore();
  };
  protect(312, 92, 493, 96, .95);
  protect(157, 753, 405, 166, .99);
  protect(113, 244, 152, 198, .87);
  p.globalCompositeOperation = 'source-over';
  const flares = [[49,410,31], [551,629,32], [475,44,18]];
  if (laser || gold) flares.push([102,576,20], [522,712,21], [495,679,12], [32,368,12]);
  if (gold) flares.push([79,457,16], [558,308,39], [30,167,17], [448,788,39], [473,751,12], [322,30,18]);
  for (const [x, y, r] of flares) ray(p, x, y, gold ? r * 1.3 : r, gold ? '#ffbd32' : '#69c5ff');
  return canvas;
}

export function cardFinish(key) {
  if (!inks[key]) return null;
  if (!cache.has(key)) {
    const canvas = foil(key);
    // 仅在拆包着色器需要时上传，展示台直接复用画布。
    const texture = new THREE.CanvasTexture(canvas);
    cache.set(key, { canvas, texture });
  }
  return cache.get(key);
}

// 同档缩略图共享一张低分辨率透明层，不为每一张卡创建画布或动画。
export function finishPreview(key) {
  const item = cardFinish(key);
  if (!item) return 'none';
  if (!item.preview) {
    const small = document.createElement('canvas');
    small.width = 144;
    small.height = 204;
    small.getContext('2d').drawImage(item.canvas, 0, 0, small.width, small.height);
    item.preview = 'url(' + small.toDataURL() + ')';
  }
  return item.preview;
}

// 原图为 sRGB 纹理。先还原显示颜色，再叠加工艺层，与展示台的透明合成一致。
export const cardFragment = `
  uniform sampler2D uMap;
  uniform sampler2D uFoil;
  uniform float uOpacity;
  uniform float uTime;
  uniform float uFinishType;
  uniform vec2 uTilt;
  varying vec2 vUv;
  void main() {
    vec4 texel = texture2D(uMap, vUv);
    if (texel.a < 0.06) discard;
    vec3 color = linearToOutputTexel(texel).rgb;
    if (uFinishType > 0.5) {
      vec4 foil = texture2D(uFoil, vUv);
      float phase = dot(vUv, vec2(.62, -.88)) + dot(uTilt, vec2(.65, .35)) + .18 * sin(uTime * .94);
      float band = smoothstep(.765, 1., cos(phase * 10.));
      if (uFinishType > 1.5 && uFinishType < 2.5) {
        foil.rgb = mix(foil.rgb, foil.gbr, .36 + .35 * sin(phase * 4. + uTime));
      }
      color = mix(color, foil.rgb, foil.a);
      color += (1. - color) * foil.a * band * .68;
    }
    gl_FragColor = vec4(color, texel.a * uOpacity);
  }
`;

