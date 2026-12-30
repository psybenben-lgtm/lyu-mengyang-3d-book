// ============================================================================
// 十周年四大探索场景卡槽（移植自 额外场景.html，适配 2.5D 手账绘本世界）：
// 1. suzhou  : 苏州奥体 31289 人迷你看台与检票角
// 2. italy   : 意大利夺冠围巾小木屋与空翻橘猫角（无底盘散落式）
// 3. spain   : 西班牙黄昏替补席与暖灯康复角（无底盘散落式）
// 4. lamasia : 拉玛西亚红蓝小拱门与魔法礼帽摊（无底盘散落式）
//
// 完整支持：
// - 未触发态：手绘彩铅蜡笔底垫 + 浮动极简手绘箭头 ⇩（严禁预先死板摆放 3D 大模型）
// - 踩入触发：0 → 1 按节拍（rise / pop / clatter / spin / slide）依次生长展开
// - 离开收起：走出区域后 1 → 0 平滑逆向收拢回手账纸面，恢复浮动箭头 ⇩
// ============================================================================
import * as THREE from 'three';
import { exhibitPalette } from '../config/exhibitManifest.js';
import {
  crayonShadowTexture, downArrowTexture, canvasTexture,
  roughLine, subdivide, crayonGrain, rng,
} from '../textures.js';
import { sfx } from '../audio.js';
import { getStoryDialogueUI } from '../ui/dialogueBox.js';

function easeOutBack(x) {
  const c1 = 1.85, c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}
function easeOutElastic(x) {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  return Math.pow(2, -9 * x) * Math.sin((x * 10 - 0.75) * ((2 * Math.PI) / 3)) + 1;
}
function easeOutBounce(x) {
  const n1 = 7.5625, d1 = 2.75;
  if (x < 1 / d1) return n1 * x * x;
  if (x < 2 / d1) return n1 * (x -= 1.5 / d1) * x + 0.75;
  if (x < 2.5 / d1) return n1 * (x -= 2.25 / d1) * x + 0.9375;
  return n1 * (x -= 2.625 / d1) * x + 0.984375;
}

// 绘制各场景未触发前平铺在草坪上的温和浅暖沙米色手账软垫（废除高饱和五彩水彩补丁）
function makeStageCrayonPatch(kind) {
  const sandPal = { main: [239, 230, 210], sub: [229, 222, 201], line: '#B5A88F', seed: 301 };
  const palettes = {
    suzhou:          { ...sandPal, seed: 301 },
    italy:           { ...sandPal, seed: 302 },
    spain:           { ...sandPal, seed: 303 },
    lamasia:         { ...sandPal, seed: 304 },
    porta_festa:     { ...sandPal, seed: 462 },
    taodu_cup:       { ...sandPal, seed: 711 },
    cup2034:         { ...sandPal, seed: 2034 },
    hangzhou_tryout: { ...sandPal, seed: 824 },
  };
  const pal = palettes[kind] || exhibitPalette(kind) || sandPal;
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const ctx = c.getContext('2d');
  const r = rng(pal.seed);

  // 生成有机圆润不规则轮廓并裁剪排线涂抹
  const pts = [];
  const N = 32;
  for (let i = 0; i <= N; i++) {
    const a = (i / N) * Math.PI * 2;
    const rad = 205 + Math.sin(a * 3 + pal.seed) * 14 + Math.cos(a * 5) * 9;
    pts.push([256 + Math.cos(a) * rad, 256 + Math.sin(a) * rad * 0.88]);
  }

  ctx.save();
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.clip();

  // 第一层暖色蜡笔斜向粗排线（边缘自然参差收笔，不画死板外圈封闭黑灰线，严格对齐 ref_06 蜡笔底垫！）
  ctx.lineCap = 'round';
  for (let k = -18; k < 58; k++) {
    const y0 = k * 11;
    const useSub = k % 5 === 0;
    const rgb = useSub ? pal.sub : pal.main;
    ctx.strokeStyle = `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${0.32 + r() * 0.22})`;
    ctx.lineWidth = 14 + r() * 11;
    ctx.beginPath();
    ctx.moveTo(26 + (r() - 0.5) * 26, y0 + 50);
    ctx.lineTo(486 + (r() - 0.5) * 26, y0 - 42);
    ctx.stroke();
  }
  ctx.restore();

  // 柔和虚化毛边羽化圈（擦除生硬裁切感）
  ctx.save();
  ctx.globalCompositeOperation = 'destination-out';
  const feather = ctx.createRadialGradient(256, 256, 155, 256, 256, 238);
  feather.addColorStop(0, 'rgba(0,0,0,0)');
  feather.addColorStop(1, 'rgba(0,0,0,1)');
  ctx.fillStyle = feather;
  ctx.fillRect(0, 0, 512, 512);
  ctx.restore();

  if (kind === 'suzhou') {
    // 极简弧形看台手绘铅笔速写线
    const arc1 = Array.from({ length: 17 }, (_, i) => {
      const a = -Math.PI * 0.78 + (i / 16) * Math.PI * 0.56;
      return [256 + Math.cos(a) * 125, 280 + Math.sin(a) * 105];
    });
    roughLine(ctx, arc1, { color: pal.line, width: 3.5, passes: 2, seed: 11, alpha: 0.42 });
  } else if (kind === 'italy') {
    // 极简小奖杯轮廓速写
    roughLine(ctx, subdivide([[234, 220], [278, 220], [270, 266], [242, 266], [234, 220]], 8), {
      color: pal.line, width: 3.5, passes: 2, seed: 12, alpha: 0.42,
    });
  } else if (kind === 'spain') {
    // 极简小雨云与小太阳速写
    const cld = Array.from({ length: 15 }, (_, i) => [226 + i * 4.5, 238 + Math.sin(i * 0.9) * 8]);
    roughLine(ctx, cld, { color: pal.line, width: 3.5, passes: 2, seed: 13, alpha: 0.42 });
  } else if (kind === 'lamasia') {
    // 极简小拱门曲线速写
    const arch = Array.from({ length: 17 }, (_, i) => {
      const a = Math.PI + (i / 16) * Math.PI;
      return [256 + Math.cos(a) * 48, 275 + Math.sin(a) * 52];
    });
    roughLine(ctx, arch, { color: pal.line, width: 3.8, passes: 2, seed: 14, alpha: 0.45 });
  }

  crayonGrain(ctx, 512, 512, 0.24, pal.seed + 19);
  return canvasTexture(c);
}

// -------------------------------------------------------------------------
// 共享哑光软胶材质与程序化纹理（适配正交暖白纸面光照，不泛白过曝）
// -------------------------------------------------------------------------
let SHARED_MATS = null;

function getSharedMaterials() {
  if (SHARED_MATS) return SHARED_MATS;

  const makeTurfStripeTexture = (c1 = '#92C79A', c2 = '#83B98B') => {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 512;
    const ctx = c.getContext('2d');
    ctx.fillStyle = c1; ctx.fillRect(0, 0, 512, 512);
    ctx.fillStyle = c2;
    for (let i = 0; i < 8; i += 2) ctx.fillRect(i * 64, 0, 64, 512);
    return canvasTexture(c);
  };

  const makeBallTexture = () => {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#F5F2EA'; ctx.fillRect(0, 0, 512, 256);
    ctx.fillStyle = '#3B3E47';
    const pts = [[64,72],[192,72],[320,72],[448,72],[128,184],[256,184],[384,184],[0,184],[512,184],[256,18],[128,242]];
    pts.forEach(([x, y]) => {
      ctx.beginPath();
      for (let k = 0; k < 5; k++) {
        const a = ((k * 72 - 90) * Math.PI) / 180;
        const px = x + 28 * Math.cos(a), py = y + 28 * Math.sin(a);
        if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath(); ctx.fill();
    });
    return canvasTexture(c);
  };

  const makeAnimalFaceTexture = (baseHex, blushHex = '#EE907A', isCat = false, stripesHex = null) => {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = baseHex; ctx.fillRect(0, 0, 512, 256);
    const cx = 256, cy = 128;
    if (stripesHex) {
      ctx.fillStyle = stripesHex;
      for (const sx of [-18, 0, 18]) {
        ctx.beginPath(); ctx.roundRect(cx + sx - 4, cy - 68, 8, 28, 4); ctx.fill();
      }
      for (const side of [-1, 1]) {
        ctx.fillRect(cx + side * 66, cy - 10, side * 24, 6);
        ctx.fillRect(cx + side * 66, cy + 6, side * 22, 6);
      }
    }
    ctx.fillStyle = blushHex;
    ctx.beginPath(); ctx.ellipse(cx - 52, cy + 20, 17, 11, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx + 52, cy + 20, 17, 11, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#382B22';
    ctx.beginPath(); ctx.arc(cx - 30, cy - 4, 9, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + 30, cy - 4, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath(); ctx.arc(cx - 33, cy - 7, 3.2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + 27, cy - 7, 3.2, 0, Math.PI * 2); ctx.fill();
    if (isCat) {
      ctx.fillStyle = '#E8837C';
      ctx.beginPath(); ctx.moveTo(cx - 7, cy + 6); ctx.lineTo(cx + 7, cy + 6); ctx.lineTo(cx, cy + 14); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#382B22'; ctx.lineWidth = 4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(cx - 8, cy + 17, 8, 0, Math.PI * 0.85); ctx.stroke();
      ctx.beginPath(); ctx.arc(cx + 8, cy + 17, 8, Math.PI * 0.15, Math.PI); ctx.stroke();
    } else {
      ctx.fillStyle = '#FDF8EE';
      ctx.beginPath(); ctx.arc(cx - 10, cy + 16, 12, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(cx + 10, cy + 16, 12, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#362A22';
      ctx.beginPath(); ctx.ellipse(cx, cy + 8, 7.5, 5.5, 0, 0, Math.PI * 2); ctx.fill();
    }
    return canvasTexture(c);
  };

  const makeBrickTexture = () => {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#E6D6C2'; ctx.fillRect(0, 0, 512, 256);
    const cols = ['#C96C50', '#BF6348', '#D1765A', '#B85D42'];
    const bh = 32, bw = 64;
    for (let r = 0; r < 8; r++) {
      const off = (r % 2) * (bw / 2);
      for (let col = -1; col < 9; col++) {
        ctx.fillStyle = cols[(r * 3 + col + 4) % cols.length];
        ctx.fillRect(col * bw + off + 3, r * bh + 3, bw - 6, bh - 6);
      }
    }
    const t = canvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(2, 1);
    return t;
  };

  const makeChalkboardTexture = () => {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 192;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#4A5D52'; ctx.fillRect(0, 0, 256, 192);
    ctx.strokeStyle = 'rgba(248, 243, 232, 0.85)'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.strokeRect(20, 22, 216, 148);
    ctx.beginPath(); ctx.moveTo(128, 22); ctx.lineTo(128, 170); ctx.stroke();
    ctx.beginPath(); ctx.arc(128, 96, 26, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#F7D26A'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(54, 130); ctx.quadraticCurveTo(120, 62, 196, 72); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(186, 62); ctx.lineTo(198, 72); ctx.lineTo(184, 82); ctx.stroke();
    return canvasTexture(c);
  };

  const makeStripeJerseyTexture = (c1, c2) => {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 256;
    const ctx = c.getContext('2d');
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = i % 2 === 0 ? c1 : c2;
      ctx.fillRect(i * 32, 0, 32, 256);
    }
    return canvasTexture(c);
  };

  const makePizzaTexture = () => {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#E5B472';
    ctx.beginPath(); ctx.arc(128, 128, 122, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#F6D378';
    ctx.beginPath(); ctx.arc(128, 128, 102, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#C94B3E';
    [[90,90],[162,88],[128,128],[84,158],[166,154],[128,74],[124,178]].forEach(([x,y]) => {
      ctx.beginPath(); ctx.arc(x, y, 16, 0, Math.PI * 2); ctx.fill();
    });
    ctx.fillStyle = '#5CA64E';
    [[112,104],[148,132],[102,138],[144,98]].forEach(([x,y]) => {
      ctx.beginPath(); ctx.ellipse(x, y, 10, 6, 0.5, 0, Math.PI * 2); ctx.fill();
    });
    ctx.strokeStyle = 'rgba(130, 82, 42, 0.35)'; ctx.lineWidth = 3;
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 4;
      ctx.beginPath();
      ctx.moveTo(128 - Math.cos(a) * 104, 128 - Math.sin(a) * 104);
      ctx.lineTo(128 + Math.cos(a) * 104, 128 + Math.sin(a) * 104);
      ctx.stroke();
    }
    return canvasTexture(c);
  };

  const makeScarfTexture = () => {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 256;
    const ctx = c.getContext('2d');
    const bands = ['#C43C35', '#2F3138', '#E9B949', '#C43C35', '#2F3138', '#C43C35', '#E9B949', '#2F3138'];
    bands.forEach((col, i) => {
      ctx.fillStyle = col;
      ctx.fillRect(0, i * 32, 256, 32);
    });
    return canvasTexture(c);
  };

  const clay = (hex, rough = 0.86, metal = 0.0) =>
    new THREE.MeshStandardMaterial({ color: hex, roughness: rough, metalness: metal });

  SHARED_MATS = {
    clay,
    woodHoney: clay(0xD9A268, 0.86),
    woodLight: clay(0xE4B884, 0.88),
    woodWalnut: clay(0x885A3A, 0.86),
    woodDark: clay(0xA46E44, 0.86),
    cream: clay(0xF2E9DA, 0.88),
    creamStone: clay(0xE8DEC9, 0.90),
    mistBlue: clay(0x769BC2, 0.84),
    deepBlue: clay(0x2E4B80, 0.84),
    navy: clay(0x28385E, 0.84),
    skyBlue: clay(0x78B2E2, 0.82),
    crimson: clay(0xB63A44, 0.82),
    red: clay(0xCE4940, 0.80),
    coral: clay(0xDB6250, 0.82),
    gold: clay(0xE8B642, 0.56, 0.14),
    pastelYellow: clay(0xF2CE64, 0.82),
    mint: clay(0x7AC6B2, 0.80),
    leaf: clay(0x67AA60, 0.82),
    leafDark: clay(0x508C50, 0.84),
    oliveLeaf: clay(0x7A9B66, 0.84),
    terracotta: clay(0xC2744D, 0.88),
    cone: clay(0xEA7E3B, 0.78),
    iron: clay(0x474C54, 0.78, 0.10),
    charcoal: clay(0x3D4149, 0.82),
    cloudGrey: clay(0xBFC7D0, 0.90),
    raindrop: new THREE.MeshStandardMaterial({ color: 0x94CEF0, roughness: 0.25, metalness: 0.0, transparent: true, opacity: 0.82 }),
    warmGlow: new THREE.MeshStandardMaterial({ color: 0xFFE9A6, emissive: 0xFFC857, emissiveIntensity: 0.38, roughness: 0.55 }),
    turf: new THREE.MeshStandardMaterial({ map: makeTurfStripeTexture(), roughness: 0.92 }),
    ball: new THREE.MeshStandardMaterial({ map: makeBallTexture(), roughness: 0.76 }),
    brick: new THREE.MeshStandardMaterial({ map: makeBrickTexture(), roughness: 0.90 }),
    chalkboard: new THREE.MeshStandardMaterial({ map: makeChalkboardTexture(), roughness: 0.84 }),
    pizza: new THREE.MeshStandardMaterial({ map: makePizzaTexture(), roughness: 0.80 }),
    scarf: new THREE.MeshStandardMaterial({ map: makeScarfTexture(), roughness: 0.88 }),
    jerseySkyWhite: new THREE.MeshStandardMaterial({ map: makeStripeJerseyTexture('#78B2E2', '#F4EFE4'), roughness: 0.84 }),
    jerseyBlaugrana: new THREE.MeshStandardMaterial({ map: makeStripeJerseyTexture('#2E4B80', '#B63A44'), roughness: 0.84 }),
    bearFace: new THREE.MeshStandardMaterial({ map: makeAnimalFaceTexture('#DEA96A', '#EA8C76', false), roughness: 0.82 }),
    bunnyFace: new THREE.MeshStandardMaterial({ map: makeAnimalFaceTexture('#F2EBE0', '#EE9C9C', false), roughness: 0.82 }),
    whiteCatFace: new THREE.MeshStandardMaterial({ map: makeAnimalFaceTexture('#EFE7DA', '#EE9E97', true), roughness: 0.82 }),
    orangeCatFace: new THREE.MeshStandardMaterial({ map: makeAnimalFaceTexture('#EC9C4C', '#EA7868', true, '#C4712A'), roughness: 0.82 }),
    greyCatFace: new THREE.MeshStandardMaterial({ map: makeAnimalFaceTexture('#A9B0B8', '#E29696', true, '#777F88'), roughness: 0.82 }),
    furBear: clay(0xDEA96A, 0.84),
    furBunny: clay(0xF2EBE0, 0.86),
    furOrange: clay(0xEC9C4C, 0.84),
    furGrey: clay(0xA9B0B8, 0.86),
    cardboard: clay(0xD4B080, 0.88),
  };
  return SHARED_MATS;
}

function roundedBoxGeo(w, h, d, r = 0.05) {
  const rad = Math.min(r, w * 0.42, h * 0.42, d * 0.42);
  const shape = new THREE.Shape();
  const x = -w / 2 + rad, y = -h / 2 + rad;
  const iw = w - rad * 2, ih = h - rad * 2;
  shape.moveTo(x, y - rad);
  shape.lineTo(x + iw, y - rad);
  shape.quadraticCurveTo(x + iw + rad, y - rad, x + iw + rad, y);
  shape.lineTo(x + iw + rad, y + ih);
  shape.quadraticCurveTo(x + iw + rad, y + ih + rad, x + iw, y + ih + rad);
  shape.lineTo(x, y + ih + rad);
  shape.quadraticCurveTo(x - rad, y + ih + rad, x - rad, y + ih);
  shape.lineTo(x - rad, y);
  shape.quadraticCurveTo(x - rad, y - rad, x, y - rad);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.01, d - rad * 2),
    bevelEnabled: true, bevelThickness: rad, bevelSize: rad,
    bevelSegments: 3, curveSegments: 4,
  });
  geo.center();
  return geo;
}

function organicTurfPatch(rx, rz, thickness = 0.05) {
  const shape = new THREE.Shape();
  const steps = 28;
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    const wobble = 1 + 0.06 * Math.sin(a * 3) + 0.04 * Math.cos(a * 5);
    const px = Math.cos(a) * rx * wobble;
    const py = Math.sin(a) * rz * wobble;
    if (i === 0) shape.moveTo(px, py); else shape.lineTo(px, py);
  }
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.025, bevelSegments: 2,
  });
  geo.rotateX(Math.PI / 2);
  geo.translate(0, thickness + 0.008, 0);
  return geo;
}

function addMesh(parent, geo, mat, pos = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1]) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(pos[0], pos[1], pos[2]);
  m.rotation.set(rot[0], rot[1], rot[2]);
  m.scale.set(scale[0], scale[1], scale[2]);
  parent.add(m);
  return m;
}

function addPottedBush(M, parent, x, y, z, scale = 1.0, leafMat = M.leaf) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.scale.setScalar(scale);
  addMesh(g, new THREE.CylinderGeometry(0.20, 0.14, 0.24, 16), M.terracotta, [0, 0.12, 0]);
  addMesh(g, new THREE.CylinderGeometry(0.22, 0.20, 0.06, 16), M.terracotta, [0, 0.23, 0]);
  addMesh(g, new THREE.SphereGeometry(0.24, 16, 14), leafMat, [0, 0.42, 0]);
  addMesh(g, new THREE.SphereGeometry(0.15, 14, 12), M.leafDark, [0.12, 0.36, 0.08]);
  addMesh(g, new THREE.SphereGeometry(0.14, 14, 12), leafMat, [-0.11, 0.48, -0.06]);
  parent.add(g);
  return g;
}

function addCornerFlag(M, parent, x, y, z, flagMat = M.red) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  addMesh(g, new THREE.CylinderGeometry(0.02, 0.022, 0.72, 10), M.cream, [0, 0.36, 0]);
  const shape = new THREE.Shape();
  shape.moveTo(0, 0); shape.lineTo(0.28, -0.07); shape.lineTo(0, -0.18); shape.closePath();
  const flagGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.015, bevelEnabled: false });
  addMesh(g, flagGeo, flagMat, [0.01, 0.70, -0.007]);
  parent.add(g);
  return g;
}

function addChibiAnimal(M, parent, type, pos, rotY, options = {}) {
  const g = new THREE.Group();
  g.position.set(pos[0], pos[1], pos[2]);
  g.rotation.y = rotY;
  g.scale.setScalar(options.scale || 1.0);

  const faceMat = type === 'bear' ? M.bearFace
    : type === 'bunny' ? M.bunnyFace
    : type === 'orangeCat' ? M.orangeCatFace
    : type === 'greyCat' ? M.greyCatFace
    : M.whiteCatFace;
  const furMat = type === 'bear' ? M.furBear
    : type === 'bunny' ? M.furBunny
    : type === 'orangeCat' ? M.furOrange
    : type === 'greyCat' ? M.furGrey
    : M.cream;
  const bodyMat = options.bodyMat || furMat;

  addMesh(g, roundedBoxGeo(0.36, 0.34, 0.30, 0.12), bodyMat, [0, 0.24, 0]);
  addMesh(g, new THREE.SphereGeometry(0.08, 12, 10), furMat, [-0.10, 0.07, 0.06]);
  addMesh(g, new THREE.SphereGeometry(0.08, 12, 10), furMat, [0.10, 0.07, 0.06]);
  addMesh(g, roundedBoxGeo(0.11, 0.22, 0.11, 0.05), furMat, [-0.22, 0.26, 0.03], [0, 0, 0.35]);
  const rightArm = addMesh(g, roundedBoxGeo(0.11, 0.22, 0.11, 0.05), furMat, [0.22, 0.29, 0.04], [-0.2, 0, -0.45]);
  addMesh(g, new THREE.SphereGeometry(0.28, 22, 18), faceMat, [0, 0.62, 0], [0, -Math.PI / 2, 0]);

  if (type === 'bear') {
    addMesh(g, new THREE.SphereGeometry(0.09, 12, 10), furMat, [-0.21, 0.84, 0.01]);
    addMesh(g, new THREE.SphereGeometry(0.09, 12, 10), furMat, [0.21, 0.84, 0.01]);
  } else if (type === 'bunny') {
    addMesh(g, roundedBoxGeo(0.09, 0.30, 0.07, 0.04), furMat, [-0.11, 0.96, 0.01], [0.08, 0, 0.12]);
    addMesh(g, roundedBoxGeo(0.09, 0.30, 0.07, 0.04), furMat, [0.11, 0.96, 0.01], [0.08, 0, -0.12]);
  } else {
    addMesh(g, new THREE.ConeGeometry(0.095, 0.18, 12), furMat, [-0.18, 0.86, 0.01], [0, 0, 0.25]);
    addMesh(g, new THREE.ConeGeometry(0.095, 0.18, 12), furMat, [0.18, 0.86, 0.01], [0, 0, -0.25]);
  }

  if (options.scarf) {
    addMesh(g, new THREE.TorusGeometry(0.18, 0.05, 10, 20), M.red, [0, 0.40, 0], [Math.PI / 2, 0, 0]);
    addMesh(g, roundedBoxGeo(0.08, 0.18, 0.04, 0.02), M.red, [0.10, 0.30, 0.16], [-0.15, 0, -0.18]);
  }
  if (options.headband) {
    addMesh(g, new THREE.CylinderGeometry(0.275, 0.285, 0.07, 22), M.red, [0, 0.74, 0]);
    addMesh(g, roundedBoxGeo(0.07, 0.16, 0.03, 0.015), M.red, [0.24, 0.72, -0.12], [0.2, 0.4, -0.6]);
  }
  if (options.pennant) {
    const pGrp = new THREE.Group();
    pGrp.position.set(0.28, 0.36, 0.08);
    addMesh(pGrp, new THREE.CylinderGeometry(0.014, 0.014, 0.42, 8), M.woodHoney, [0, 0.18, 0]);
    const pShape = new THREE.Shape();
    pShape.moveTo(0, 0); pShape.lineTo(0.22, -0.06); pShape.lineTo(0, -0.14); pShape.closePath();
    const pGeo = new THREE.ExtrudeGeometry(pShape, { depth: 0.012, bevelEnabled: false });
    addMesh(pGrp, pGeo, options.pennantMat || M.red, [0.01, 0.38, -0.006]);
    g.add(pGrp);
    g.userData.pennant = pGrp;
  }
  g.userData.rightArm = rightArm;
  parent.add(g);
  return g;
}

export class AnniversaryStage {
  constructor(scene, world, { id, kind, cx, cz, x = 0, z = 0, rotDeg = 0, scale = 0.75, buildSpeed = 1.0, showGreyCat = true } = {}) {
    this.scene = scene;
    this.world = world;
    this.id = id || 'stage';
    this.kind = kind || this.id || 'stage'; // 'suzhou' | 'italy' | 'spain' | 'lamasia' | custom
    this.cx = cx ?? x;
    this.cz = cz ?? z;
    this.rotY = THREE.MathUtils.degToRad(-rotDeg);
    this.scale = scale;
    this.buildSpeed = buildSpeed;
    this.showGreyCat = showGreyCat;

    this.root = new THREE.Group();
    this.root.position.set(this.cx, 0, this.cz);
    this.root.rotation.y = this.rotY;
    scene.add(this.root);

    this.house = new THREE.Group();
    this.house.scale.setScalar(this.scale);
    this.house.position.y = 0.03;
    this.root.add(this.house);

    this.state = 'dormant'; // 'dormant' | 'building' | 'ready' | 'collapsing'
    this.buildTime = 0;
    this.totalDuration = 3.6;
    this.time = 0;

    this.groups = [];
    this.clickables = [];
    this.updaters = [];
    this.localCircles = []; // [{ lx, lz, r, ref }]
  }

  toWorld(lx, ly, lz) {
    const v = new THREE.Vector3(lx * this.scale, ly * this.scale, lz * this.scale);
    v.applyAxisAngle(new THREE.Vector3(0, 1, 0), this.rotY);
    v.x += this.cx;
    v.z += this.cz;
    return v;
  }

  get standSpot() {
    if (this.kind === 'suzhou') return this.toWorld(0.5, 0, 3.85);
    if (this.kind === 'italy') return this.toWorld(-0.4, 0, 3.25);
    if (this.kind === 'spain') return this.toWorld(0.2, 0, 3.25);
    return this.toWorld(0.0, 0, 3.35);
  }

  get focusTarget() {
    if (this.kind === 'suzhou') return this.toWorld(0, 0.72, -0.2);
    if (this.kind === 'italy') return this.toWorld(0.1, 0.68, -0.1);
    if (this.kind === 'spain') return this.toWorld(-0.1, 0.62, -0.1);
    return this.toWorld(0, 0.75, -0.2);
  }

  addAssemblyGroup(id, pivot, delay, duration, effect, slideDir = [0, 1, 0]) {
    const g = new THREE.Group();
    g.position.set(pivot[0], pivot[1], pivot[2]);
    g.visible = false;
    this.house.add(g);
    const it = {
      id,
      group: g,
      basePos: new THREE.Vector3(pivot[0], pivot[1], pivot[2]),
      slideDir: new THREE.Vector3(slideDir[0], slideDir[1], slideDir[2]),
      delay,
      duration,
      effect,
      sfxPlayed: false,
    };
    this.groups.push(it);
    this.totalDuration = Math.max(this.totalDuration, delay + duration + 0.12);
    return g;
  }

  markClickable(obj, cb) {
    obj.traverse((ch) => {
      if (ch.isMesh) {
        ch.userData.onStageClick = cb;
        this.clickables.push(ch);
      }
    });
  }

  addLocalCollider(lx, lz, r) {
    const w = this.toWorld(lx, 0, lz);
    const ref = { x: w.x, z: w.z, r: r * this.scale, enabled: false };
    this.world.circles.push(ref);
    this.localCircles.push({ lx, lz, r, ref });
  }

  syncColliders(enabled) {
    for (const c of this.localCircles) {
      const w = this.toWorld(c.lx, 0, c.lz);
      c.ref.x = w.x;
      c.ref.z = w.z;
      c.ref.r = c.r * this.scale;
      c.ref.enabled = enabled;
    }
  }

  async init() {
    // 1. 纸面蜡笔色块底垫 + 柔和接触阴影 + 浮动 ⇩ 箭头
    const patchTex = makeStageCrayonPatch(this.kind);
    const patchSize = this.kind === 'suzhou' ? 6.8 : 6.2;
    const patchMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(patchSize, patchSize * 0.88),
      new THREE.MeshBasicMaterial({
        map: patchTex, transparent: true, depthWrite: false, toneMapped: false,
        polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      })
    );
    patchMesh.rotation.x = -Math.PI / 2;
    patchMesh.position.y = 0.003;
    patchMesh.renderOrder = this.patchRenderOrder ?? 3;
    patchMesh.userData.isCrayonPad = true;
    this.root.add(patchMesh);

    const underShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(6.2, 5.4),
      new THREE.MeshBasicMaterial({
        map: crayonShadowTexture(20 + this.kind.length),
        transparent: true, opacity: 0, depthWrite: false, toneMapped: false,
      })
    );
    underShadow.rotation.x = -Math.PI / 2;
    underShadow.position.set(-0.2, 0.006, 0.15);
    underShadow.renderOrder = 4;
    underShadow.userData.isCrayonPad = true;
    this.underShadow = underShadow;
    this.root.add(underShadow);

    const arrowSpr = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: downArrowTexture(), transparent: true, depthWrite: false, toneMapped: false })
    );
    arrowSpr.scale.set(0.68, 0.74, 1);
    arrowSpr.position.set(0, 0.92, 0.25);
    arrowSpr.renderOrder = 30;
    this.portalArrow = arrowSpr;
    this.root.add(arrowSpr);

    const hitGeo = new THREE.CylinderGeometry(1.5, 1.5, 1.8, 12);
    const hitMat = new THREE.MeshBasicMaterial({ visible: false });
    this.portalHit = new THREE.Mesh(hitGeo, hitMat);
    this.portalHit.position.set(0, 0.8, 0.2);
    this.root.add(this.portalHit);

    // 2. 构建对应场景的哑光黏土 3D 分组
    const M = getSharedMaterials();
    if (this.kind === 'suzhou') this.buildSuzhou(M);
    else if (this.kind === 'italy') this.buildItaly(M);
    else if (this.kind === 'spain') this.buildSpain(M);
    else if (this.kind === 'lamasia') this.buildLaMasia(M);

    this.applyTimeline(0, false);
  }

  addSkyRibbons(M, paletteHexes, count = 7, heightRange = [2.9, 4.4], radiusSpread = 3.6) {
    const gRibbons = this.addAssemblyGroup('sky_ribbons', [0, 0, 0], 2.85, 0.65, 'pop', [0, 1, 0]);
    const floaters = [];

    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + 0.35;
      const rad = 1.15 + (i % 2) * (radiusSpread * 0.28);
      const baseX = Math.cos(ang) * rad;
      const baseZ = Math.sin(ang) * rad * 0.68 - 0.5;
      const baseY = heightRange[0] + ((i * 0.38) % (heightRange[1] - heightRange[0]));
      const pts = [];
      const len = 0.68 + (i % 2) * 0.16;
      for (let k = 0; k <= 10; k++) {
        const u = k / 10;
        pts.push(new THREE.Vector3((u - 0.5) * len, Math.sin(u * Math.PI * 2.2) * 0.15, Math.cos(u * Math.PI * 2.2) * 0.13));
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      const tubeGeo = new THREE.TubeGeometry(curve, 20, 0.028, 6, false);
      tubeGeo.scale(1, 1.45, 0.38);
      const ribbon = addMesh(gRibbons, tubeGeo, M.clay(paletteHexes[i % paletteHexes.length], 0.78), [baseX, baseY, baseZ], [0.2 * (i % 3), ang + 0.8, 0.18]);
      floaters.push({ mesh: ribbon, baseY, phase: i * 1.15, amp: 0.13, rotSpd: 0.38 });
    }

    const starShape = new THREE.Shape();
    for (let k = 0; k < 10; k++) {
      const r = k % 2 === 0 ? 0.095 : 0.045;
      const a = (k * Math.PI) / 5;
      if (k === 0) starShape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else starShape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    starShape.closePath();
    const starGeo = new THREE.ExtrudeGeometry(starShape, { depth: 0.025, bevelEnabled: true, bevelSize: 0.01, bevelThickness: 0.01 });
    starGeo.center();

    for (let s = 0; s < 8; s++) {
      const a = (s / 8) * Math.PI * 2 + 0.15;
      const r = 1.2 + (s % 4) * 0.82;
      const by = heightRange[0] - 0.2 + ((s * 0.63) % (heightRange[1] - heightRange[0] + 0.25));
      const mat = M.clay(paletteHexes[(s + 2) % paletteHexes.length], 0.74);
      const mesh = addMesh(
        gRibbons,
        s % 2 === 0 ? starGeo : roundedBoxGeo(0.11, 0.11, 0.03, 0.015),
        mat,
        [Math.cos(a) * r, by, Math.sin(a) * r],
        [s * 0.5, s * 0.7, 0.3]
      );
      floaters.push({ mesh, baseY: by, phase: s * 0.9, amp: 0.16, rotSpd: 0.62 });
    }

    this.updaters.push((t) => {
      floaters.forEach((f) => {
        f.mesh.position.y = f.baseY + Math.sin(t * 1.5 + f.phase) * f.amp;
        f.mesh.rotation.y += 0.006 * f.rotSpd;
        f.mesh.rotation.z = Math.sin(t * 1.1 + f.phase) * 0.15;
      });
    });
  }

  // 1. 苏州奥体 31289 人迷你看台与检票角
  buildSuzhou(M) {
    const gBase = this.addAssemblyGroup('base', [0, 0, 0], 0.00, 0.50, 'rise', [0, -1, 0]);
    addMesh(gBase, roundedBoxGeo(7.6, 0.24, 6.4, 0.18), M.woodHoney, [0, 0.12, 0]);
    addMesh(gBase, roundedBoxGeo(7.25, 0.06, 6.05, 0.14), M.cream, [0, 0.25, 0]);
    addMesh(gBase, roundedBoxGeo(3.6, 0.07, 2.75, 0.10), M.turf, [1.65, 0.28, 1.45]);
    addMesh(gBase, roundedBoxGeo(3.25, 0.07, 2.75, 0.10), M.woodLight, [-1.82, 0.28, 1.45]);

    const gStand = this.addAssemblyGroup('grandstand', [0, 0.28, -1.25], 0.30, 0.58, 'rise', [0, 0, -1]);
    const tiers = [
      { r: 2.35, h: 0.42, y: 0.21, seats: 7 },
      { r: 2.95, h: 0.84, y: 0.42, seats: 9 },
      { r: 3.55, h: 1.26, y: 0.63, seats: 11 },
    ];
    const fanSlots = [];
    tiers.forEach((tier, ti) => {
      const segs = tier.seats;
      const startA = -Math.PI * 0.32, endA = Math.PI * 0.32;
      for (let i = 0; i < segs; i++) {
        const a = startA + ((i + 0.5) / segs) * (endA - startA);
        const sx = Math.sin(a) * tier.r;
        const sz = -Math.cos(a) * tier.r + 2.35;
        addMesh(gStand, roundedBoxGeo(0.68, tier.h, 0.56, 0.05), ti % 2 === 0 ? M.woodHoney : M.woodLight, [sx, tier.y, sz], [0, -a, 0]);
        addMesh(gStand, roundedBoxGeo(0.42, 0.10, 0.34, 0.04), M.mistBlue, [sx, tier.h + 0.05, sz + 0.03], [0, -a, 0]);
        addMesh(gStand, roundedBoxGeo(0.42, 0.24, 0.09, 0.03), M.mistBlue, [sx, tier.h + 0.18, sz - 0.12], [0, -a, 0]);
        if ((i + ti) % 2 === 0) fanSlots.push({ x: sx, y: tier.h + 0.08, z: sz + 0.05, rotY: -a });
      }
    });
    addMesh(gStand, roundedBoxGeo(5.0, 0.12, 0.10, 0.04), M.woodDark, [0, 1.56, -1.25]);

    const gFans = this.addAssemblyGroup('fans', [0, 0.28, -1.25], 0.78, 0.58, 'pop', [0, 1, 0]);
    const fanTypes = ['bear', 'bunny', 'whiteCat'];
    const fanObjs = [];
    fanSlots.forEach((slot, k) => {
      const animal = addChibiAnimal(M, gFans, fanTypes[k % 3], [slot.x, slot.y, slot.z], slot.rotY, {
        scale: 0.72, scarf: true, pennant: k % 2 === 0, pennantMat: k % 4 === 0 ? M.red : M.pastelYellow,
      });
      fanObjs.push({ obj: animal, baseY: slot.y, phase: k * 0.7 });
    });
    this.updaters.push((t) => {
      fanObjs.forEach((f) => {
        f.obj.position.y = f.baseY + Math.abs(Math.sin(t * 2.8 + f.phase)) * 0.07;
        if (f.obj.userData.pennant) {
          f.obj.userData.pennant.rotation.z = Math.sin(t * 5.2 + f.phase) * 0.24;
        }
      });
    });

    const gLights = this.addAssemblyGroup('floodlights', [0, 0.28, -2.55], 1.25, 0.55, 'rise', [0, -1, 0]);
    [-2.5, 0, 2.5].forEach((lx, i) => {
      const pz = i === 1 ? -0.35 : 0.15;
      addMesh(gLights, new THREE.CylinderGeometry(0.06, 0.08, 3.15, 12), M.cream, [lx, 1.58, pz]);
      addMesh(gLights, roundedBoxGeo(0.76, 0.34, 0.20, 0.06), M.mistBlue, [lx, 3.15, pz + 0.10], [0.35, 0, 0]);
      for (const bx of [-0.20, 0, 0.20]) {
        addMesh(gLights, new THREE.SphereGeometry(0.085, 12, 10), M.warmGlow, [lx + bx, 3.13, pz + 0.20], [0, 0, 0], [1, 1, 0.6]);
      }
    });

    const gBooth = this.addAssemblyGroup('booth', [-2.25, 0.32, 1.15], 1.65, 0.56, 'clatter', [-1, 0, 1]);
    addMesh(gBooth, roundedBoxGeo(1.18, 1.16, 1.02, 0.08), M.woodHoney, [0, 0.58, 0]);
    addMesh(gBooth, roundedBoxGeo(1.42, 0.18, 1.24, 0.06), M.red, [0, 1.22, 0]);
    addMesh(gBooth, roundedBoxGeo(0.78, 0.44, 0.08, 0.03), M.cream, [0, 0.72, 0.50]);
    addMesh(gBooth, roundedBoxGeo(0.88, 0.08, 0.26, 0.03), M.woodLight, [0, 0.48, 0.58]);
    addMesh(gBooth, roundedBoxGeo(0.24, 0.64, 0.34, 0.05), M.mistBlue, [0.85, 0.32, 0.12]);
    const turnstile = new THREE.Group();
    turnstile.position.set(0.85, 0.56, 0.12);
    gBooth.add(turnstile);
    for (let k = 0; k < 3; k++) {
      const a = (k * Math.PI * 2) / 3;
      addMesh(turnstile, new THREE.CylinderGeometry(0.025, 0.025, 0.42, 8), M.gold, [Math.cos(a) * 0.18, 0, Math.sin(a) * 0.18], [0, -a, Math.PI / 2]);
    }
    let spinBoost = 0;
    this.markClickable(gBooth, () => {
      spinBoost = 0.42;
      sfx.clack(2);
      getStoryDialogueUI().showDialogue({
        speaker: '苏州检票员',
        speakerColor: '#D95D4E',
        html: '嘀！欢迎来到<b class="hl">苏州奥体 31289 人魔鬼主场</b>！听听看台上的山呼海啸，那是属于中国足球小将最热烈的夜晚~',
        hint: '点击继续 ▼',
      });
    });
    this.updaters.push(() => {
      if (spinBoost > 0.005) { turnstile.rotation.y += spinBoost; spinBoost *= 0.93; }
    });

    const gCart = this.addAssemblyGroup('snack_cart', [-0.45, 0.32, 1.75], 2.00, 0.54, 'slide', [0, 0, 1]);
    addMesh(gCart, roundedBoxGeo(1.06, 0.54, 0.62, 0.06), M.cream, [0, 0.42, 0]);
    addMesh(gCart, roundedBoxGeo(1.12, 0.08, 0.68, 0.03), M.woodHoney, [0, 0.70, 0]);
    for (let s = 0; s < 5; s++) {
      addMesh(gCart, roundedBoxGeo(0.22, 0.08, 0.72, 0.02), s % 2 === 0 ? M.red : M.cream, [-0.44 + s * 0.22, 1.32, 0], [0.12, 0, 0]);
    }
    for (const sx of [-0.48, 0.48]) {
      addMesh(gCart, new THREE.CylinderGeometry(0.025, 0.025, 0.62, 8), M.woodDark, [sx, 1.00, -0.26]);
      addMesh(gCart, new THREE.CylinderGeometry(0.16, 0.16, 0.06, 16), M.woodDark, [sx * 0.78, 0.16, 0.32], [Math.PI / 2, 0, 0]);
      addMesh(gCart, new THREE.CylinderGeometry(0.16, 0.16, 0.06, 16), M.woodDark, [sx * 0.78, 0.16, -0.32], [Math.PI / 2, 0, 0]);
    }
    [-0.26, -0.06, 0.12].forEach((cx, i) => {
      addMesh(gCart, new THREE.CylinderGeometry(0.065, 0.05, 0.16, 12), i === 1 ? M.mint : M.pastelYellow, [cx, 0.82, 0.08]);
      addMesh(gCart, new THREE.CylinderGeometry(0.012, 0.012, 0.12, 6), M.red, [cx + 0.02, 0.92, 0.08], [0, 0, -0.2]);
    });
    addMesh(gCart, new THREE.CylinderGeometry(0.055, 0.055, 0.44, 12), M.red, [0.34, 0.80, -0.05], [Math.PI / 2, 0.2, 0]);
    addMesh(gCart, new THREE.CylinderGeometry(0.05, 0.05, 0.40, 12), M.mistBlue, [0.36, 0.88, -0.10], [Math.PI / 2, -0.15, 0]);

    const gTurfProps = this.addAssemblyGroup('turf_props', [0, 0.32, 0], 2.38, 0.56, 'clatter', [1, 0, 1]);
    addCornerFlag(M, gTurfProps, 3.10, 0, 2.45, M.red);
    const ball = addMesh(gTurfProps, new THREE.SphereGeometry(0.26, 22, 16), M.ball, [1.55, 0.26, 1.35]);
    let bVy = 0, bY = 0.26;
    this.markClickable(ball, () => { bVy = 0.18; sfx.dribbleTap(2); });
    this.updaters.push(() => {
      if (bY > 0.26 || bVy !== 0) {
        bY += bVy; bVy -= 0.011;
        if (bY <= 0.26) { bY = 0.26; bVy = Math.abs(bVy) > 0.03 ? -bVy * 0.45 : 0; }
        ball.position.y = bY; ball.rotation.x += 0.08;
      }
    });
    [[-3.25, 2.45], [-3.25, 0.25], [3.25, 0.25], [0.15, 2.55], [2.25, 2.55], [-1.35, 2.55]].forEach(([bx, bz], i) => {
      addPottedBush(M, gTurfProps, bx, 0, bz, 0.88 + (i % 2) * 0.1);
    });

    this.addLocalCollider(0, -1.2, 2.1);
    this.addLocalCollider(-2.25, 1.15, 0.85);
    this.addLocalCollider(-0.45, 1.75, 0.65);
  }

  // 2. 意大利夺冠围巾小木屋与空翻橘猫角
  buildItaly(M) {
    const gGround = this.addAssemblyGroup('ground', [0, 0, 0], 0.00, 0.48, 'pop', [0, -1, 0]);
    addMesh(gGround, organicTurfPatch(2.75, 2.05, 0.05), M.turf, [0.35, 0, 1.05]);
    [[-1.9, 1.6], [-1.35, 2.25], [-0.45, 2.85], [1.2, 2.9], [2.45, 2.2], [2.85, 0.45], [-2.55, 0.35], [0.15, -0.65], [1.8, -0.95]]
      .forEach(([cx, cz], i) => {
        addMesh(gGround, new THREE.SphereGeometry(0.18 + (i % 3) * 0.05, 12, 10), i % 2 === 0 ? M.creamStone : M.cloudGrey, [cx, 0.04, cz], [0, i, 0], [1.2, 0.38, 0.95]);
      });

    const gBooth = this.addAssemblyGroup('pavilion', [-1.85, 0, -1.35], 0.35, 0.60, 'rise', [-1, 0, -1]);
    addMesh(gBooth, roundedBoxGeo(2.35, 0.96, 1.48, 0.08), M.cream, [0, 0.48, 0]);
    addMesh(gBooth, roundedBoxGeo(2.48, 0.12, 1.62, 0.04), M.woodHoney, [0, 0.98, 0]);
    for (const px of [-1.06, 1.06]) {
      for (const pz of [-0.62, 0.62]) {
        addMesh(gBooth, roundedBoxGeo(0.12, 1.38, 0.12, 0.03), M.woodHoney, [px, 1.66, pz]);
      }
    }
    addMesh(gBooth, roundedBoxGeo(2.20, 1.30, 0.10, 0.04), M.cream, [0, 1.64, -0.64]);
    for (let s = 0; s < 8; s++) {
      const mat = s % 2 === 0 ? M.red : M.cream;
      const ax = -1.05 + s * 0.30;
      addMesh(gBooth, roundedBoxGeo(0.30, 0.12, 1.88, 0.04), mat, [ax, 2.42, 0.06], [0.16, 0, 0]);
      addMesh(gBooth, new THREE.SphereGeometry(0.145, 12, 10), mat, [ax, 2.24, 0.96], [0, 0, 0], [1, 0.85, 0.35]);
    }
    for (let b = 0; b < 7; b++) {
      const bx = -0.92 + b * 0.31;
      const by = 2.08 - Math.sin((b / 6) * Math.PI) * 0.10;
      addMesh(gBooth, new THREE.SphereGeometry(0.065, 10, 10), M.warmGlow, [bx, by, 0.88]);
    }

    const gScarf = this.addAssemblyGroup('scarf_stand', [-1.85, 1.04, -1.35], 0.90, 0.55, 'clatter', [0, 1, 0]);
    addMesh(gScarf, roundedBoxGeo(1.15, 0.08, 0.42, 0.03), M.woodWalnut, [0, 0.04, 0]);
    addMesh(gScarf, new THREE.CylinderGeometry(0.04, 0.04, 0.72, 10), M.woodWalnut, [-0.44, 0.40, 0]);
    addMesh(gScarf, new THREE.CylinderGeometry(0.04, 0.04, 0.72, 10), M.woodWalnut, [0.44, 0.40, 0]);
    addMesh(gScarf, new THREE.CylinderGeometry(0.038, 0.038, 1.08, 12), M.woodWalnut, [0, 0.74, 0], [0, 0, Math.PI / 2]);
    addMesh(gScarf, roundedBoxGeo(0.56, 0.14, 0.18, 0.05), M.scarf, [0, 0.76, 0]);
    addMesh(gScarf, roundedBoxGeo(0.24, 0.56, 0.08, 0.03), M.scarf, [-0.14, 0.44, 0.08], [0.12, 0, 0.06]);
    addMesh(gScarf, roundedBoxGeo(0.24, 0.62, 0.08, 0.03), M.scarf, [0.14, 0.42, -0.06], [-0.10, 0, -0.06]);
    for (let t = 0; t < 4; t++) {
      addMesh(gScarf, new THREE.CylinderGeometry(0.015, 0.012, 0.12, 8), M.gold, [-0.23 + t * 0.06, 0.12, 0.11]);
      addMesh(gScarf, new THREE.CylinderGeometry(0.015, 0.012, 0.12, 8), M.gold, [0.05 + t * 0.06, 0.08, -0.09]);
    }

    const gTrophy = this.addAssemblyGroup('trophy', [2.15, 0, -1.15], 1.35, 0.62, 'spin', [1, 0, -1]);
    addMesh(gTrophy, new THREE.CylinderGeometry(0.66, 0.74, 0.52, 20), M.woodHoney, [0, 0.26, 0]);
    addMesh(gTrophy, new THREE.CylinderGeometry(0.46, 0.54, 0.24, 20), M.woodWalnut, [0, 0.64, 0]);
    addMesh(gTrophy, new THREE.CylinderGeometry(0.14, 0.22, 0.46, 16), M.gold, [0, 0.96, 0]);
    addMesh(gTrophy, new THREE.CylinderGeometry(0.56, 0.24, 0.82, 24), M.gold, [0, 1.54, 0]);
    addMesh(gTrophy, new THREE.TorusGeometry(0.56, 0.045, 12, 26), M.gold, [0, 1.94, 0], [Math.PI / 2, 0, 0]);
    addMesh(gTrophy, new THREE.TorusGeometry(0.24, 0.045, 10, 18, Math.PI), M.gold, [-0.46, 1.62, 0], [0, 0, Math.PI / 2]);
    addMesh(gTrophy, new THREE.TorusGeometry(0.24, 0.045, 10, 18, Math.PI), M.gold, [0.46, 1.62, 0], [0, 0, -Math.PI / 2]);
    addMesh(gTrophy, new THREE.TorusGeometry(0.19, 0.04, 10, 18), M.red, [0, 1.02, 0], [Math.PI / 2, 0, 0]);
    addMesh(gTrophy, roundedBoxGeo(0.10, 0.34, 0.04, 0.02), M.red, [-0.10, 0.88, 0.16], [-0.2, 0, 0.28]);
    addMesh(gTrophy, roundedBoxGeo(0.10, 0.34, 0.04, 0.02), M.red, [0.10, 0.88, 0.16], [-0.2, 0, -0.28]);
    let trophySpin = 0;
    this.markClickable(gTrophy, () => {
      trophySpin = 0.32;
      sfx.chime(3);
      getStoryDialogueUI().showDialogue({
        speaker: '意大利冠军奖杯',
        speakerColor: '#D89A32',
        html: '这座<b class="hl">意大利冠军奖杯</b>记录了小将们的远征，北边园区还有 2026 空翻舞台。',
        hint: '点击继续 ▼',
      });
    });
    this.updaters.push(() => {
      if (trophySpin > 0.005) { gTrophy.rotation.y += trophySpin; trophySpin *= 0.94; }
    });

    const gPizza = this.addAssemblyGroup('pizza_table', [2.45, 0, 1.15], 1.80, 0.55, 'clatter', [1, 0, 1]);
    addMesh(gPizza, new THREE.CylinderGeometry(0.68, 0.68, 0.08, 22), M.cream, [0, 0.72, 0]);
    addMesh(gPizza, new THREE.CylinderGeometry(0.06, 0.08, 0.70, 12), M.woodHoney, [0, 0.35, 0]);
    addMesh(gPizza, new THREE.CylinderGeometry(0.32, 0.36, 0.06, 18), M.woodHoney, [0, 0.03, 0]);
    addMesh(gPizza, roundedBoxGeo(0.66, 0.06, 0.66, 0.02), M.cardboard, [-0.08, 0.79, 0.02]);
    addMesh(gPizza, roundedBoxGeo(0.66, 0.04, 0.66, 0.02), M.cardboard, [-0.08, 1.08, -0.34], [-1.22, 0, 0]);
    addMesh(gPizza, new THREE.CylinderGeometry(0.28, 0.28, 0.035, 22), M.pizza, [-0.08, 0.83, 0.02]);
    addMesh(gPizza, new THREE.CylinderGeometry(0.075, 0.06, 0.18, 12), M.red, [0.40, 0.85, 0.18]);
    addMesh(gPizza, new THREE.CylinderGeometry(0.075, 0.06, 0.18, 12), M.mint, [0.36, 0.85, -0.14]);

    const gCat = this.addAssemblyGroup('flip_cat', [0.05, 0.05, 1.15], 2.20, 0.60, 'spin', [0, 1, 1]);
    const catWrap = new THREE.Group();
    catWrap.position.set(0, 0.95, 0);
    gCat.add(catWrap);
    const orangeCat = addChibiAnimal(M, catWrap, 'orangeCat', [0, -0.42, 0], 0.35, { scale: 1.05, headband: true });
    addMesh(orangeCat, roundedBoxGeo(0.09, 0.34, 0.09, 0.04), M.furOrange, [0, 0.24, -0.22], [-0.7, 0, 0]);
    catWrap.rotation.x = -Math.PI * 0.78;
    let extraFlip = 0;
    this.markClickable(catWrap, () => {
      extraFlip = Math.PI * 2;
      sfx.boing(3);
      getStoryDialogueUI().showDialogue({
        speaker: '空翻小橘猫',
        speakerColor: '#E57F3E',
        html: '看我一个 <b class="hl">360° 空中大回环</b>！进球后和队友空翻庆祝，旁边桌上还有热气腾腾的意式披萨。',
        hint: '点击继续 ▼',
      });
    });
    this.updaters.push((t) => {
      catWrap.position.y = 0.96 + Math.sin(t * 2.6) * 0.14;
      if (extraFlip > 0.02) {
        const step = extraFlip * 0.14;
        catWrap.rotation.x -= step;
        extraFlip -= step;
      } else {
        catWrap.rotation.x = -Math.PI * 0.78 + Math.sin(t * 2.6) * 0.16;
      }
    });

    const ball = addMesh(gCat, new THREE.SphereGeometry(0.28, 22, 16), M.ball, [0.95, 0.28, 0.45]);
    let bVy = 0, bY = 0.28;
    this.markClickable(ball, () => { bVy = 0.18; sfx.dribbleTap(1); });
    this.updaters.push(() => {
      if (bY > 0.28 || bVy !== 0) {
        bY += bVy; bVy -= 0.011;
        if (bY <= 0.28) { bY = 0.28; bVy = Math.abs(bVy) > 0.03 ? -bVy * 0.45 : 0; }
        ball.position.y = bY; ball.rotation.z -= 0.08;
      }
    });

    const gDaisies = this.addAssemblyGroup('daisies', [0, 0, 0], 2.55, 0.52, 'pop', [0, 0, 1]);
    [[-1.85, 1.95], [1.25, 2.35], [-2.85, 0.85], [0.55, -1.65]].forEach(([dx, dz]) => {
      const dg = new THREE.Group(); dg.position.set(dx, 0, dz);
      addMesh(dg, new THREE.CylinderGeometry(0.18, 0.13, 0.22, 14), M.terracotta, [0, 0.11, 0]);
      addMesh(dg, new THREE.SphereGeometry(0.18, 12, 10), M.leaf, [0, 0.28, 0], [0, 0, 0], [1.1, 0.8, 1.1]);
      for (let f = 0; f < 3; f++) {
        const fx = (f - 1) * 0.10, fz = (f % 2) * 0.08 - 0.04;
        addMesh(dg, new THREE.SphereGeometry(0.065, 10, 10), M.cream, [fx, 0.44 + (f % 2) * 0.06, fz]);
        addMesh(dg, new THREE.SphereGeometry(0.032, 8, 8), M.pastelYellow, [fx, 0.47 + (f % 2) * 0.06, fz]);
      }
      gDaisies.add(dg);
    });

    this.addSkyRibbons(M, [0xE45E52, 0xF2C24E, 0x7AC6B2, 0x78B2E2], 5, [3.6, 4.4], 2.6);

    this.addLocalCollider(-1.85, -1.35, 1.25);
    this.addLocalCollider(2.15, -1.15, 0.82);
    this.addLocalCollider(2.45, 1.15, 0.75);
  }

  // 3. 西班牙黄昏替补席与暖灯康复角
  buildSpain(M) {
    const gWall = this.addAssemblyGroup('brick_wall', [-0.6, 0, -1.65], 0.00, 0.56, 'rise', [0, 0, -1]);
    addMesh(gWall, roundedBoxGeo(4.8, 1.18, 0.34, 0.04), M.brick, [0.4, 0.59, 0]);
    addMesh(gWall, roundedBoxGeo(4.92, 0.10, 0.42, 0.03), M.creamStone, [0.4, 1.21, 0]);
    addMesh(gWall, roundedBoxGeo(0.34, 1.18, 2.6, 0.04), M.brick, [-1.88, 0.59, 1.15]);
    addMesh(gWall, roundedBoxGeo(0.42, 0.10, 2.72, 0.03), M.creamStone, [-1.88, 1.21, 1.15]);
    [-1.4, 0.8, 2.2].forEach((vx, i) => addPottedBush(M, gWall, vx, 1.24, 0, 0.62, i % 2 === 0 ? M.leaf : M.oliveLeaf));
    addPottedBush(M, gWall, 2.95, 0, 0.35, 1.12, M.leaf);
    addPottedBush(M, gWall, -2.15, 0, 2.55, 0.92, M.leafDark);

    const gTurf = this.addAssemblyGroup('turf_island', [1.45, 0, 1.15], 0.40, 0.48, 'pop', [1, 0, 1]);
    addMesh(gTurf, organicTurfPatch(2.35, 1.75, 0.05), M.turf, [0, 0, 0]);

    const gBench = this.addAssemblyGroup('bench', [-0.15, 0, -0.35], 0.78, 0.56, 'clatter', [0, 0, -1]);
    addMesh(gBench, roundedBoxGeo(2.35, 0.12, 0.66, 0.04), M.woodHoney, [0, 0.52, 0]);
    addMesh(gBench, roundedBoxGeo(2.35, 0.44, 0.10, 0.04), M.woodHoney, [0, 0.92, -0.28]);
    for (const lx of [-0.95, 0.95]) {
      addMesh(gBench, roundedBoxGeo(0.10, 0.50, 0.56, 0.03), M.iron, [lx, 0.25, 0]);
      addMesh(gBench, roundedBoxGeo(0.08, 0.48, 0.08, 0.02), M.iron, [lx, 0.78, -0.28]);
    }
    addMesh(gBench, roundedBoxGeo(0.56, 0.14, 0.44, 0.05), M.jerseySkyWhite, [-0.42, 0.65, 0.02], [0, 0.12, 0]);
    const packG = new THREE.Group(); packG.position.set(0.58, 0.78, -0.02); packG.rotation.y = -0.22; gBench.add(packG);
    addMesh(packG, roundedBoxGeo(0.46, 0.52, 0.28, 0.11), M.cream);
    addMesh(packG, roundedBoxGeo(0.36, 0.22, 0.10, 0.05), M.woodLight, [0, -0.10, 0.15]);
    addMesh(packG, roundedBoxGeo(0.42, 0.12, 0.24, 0.05), M.skyBlue, [0, 0.20, 0.04]);

    const gCloud = this.addAssemblyGroup('raincloud', [-0.15, 2.28, -0.35], 1.22, 0.60, 'pop', [0, 1, 0]);
    const cloudWrap = new THREE.Group(); gCloud.add(cloudWrap);
    addMesh(cloudWrap, new THREE.SphereGeometry(0.32, 18, 16), M.cloudGrey, [0, 0.10, 0]);
    addMesh(cloudWrap, new THREE.SphereGeometry(0.24, 16, 14), M.cloudGrey, [-0.28, 0.02, 0.04]);
    addMesh(cloudWrap, new THREE.SphereGeometry(0.25, 16, 14), M.cloudGrey, [0.28, 0.03, -0.03]);
    addMesh(cloudWrap, new THREE.SphereGeometry(0.20, 14, 12), M.cloudGrey, [0.06, 0.04, 0.18]);
    const drops = [];
    [[-0.20, -0.26, 0.06], [0.02, -0.44, -0.02], [0.22, -0.30, 0.05]].forEach(([rx, ry, rz], i) => {
      const dg = new THREE.Group(); dg.position.set(rx, ry, rz);
      addMesh(dg, new THREE.SphereGeometry(0.055, 12, 10), M.raindrop, [0, 0, 0], [0, 0, 0], [1, 1.3, 1]);
      addMesh(dg, new THREE.ConeGeometry(0.05, 0.10, 10), M.raindrop, [0, 0.07, 0]);
      cloudWrap.add(dg);
      drops.push({ mesh: dg, baseY: ry, phase: i * 1.4 });
    });
    let cloudBounce = 0;
    this.markClickable(cloudWrap, () => { cloudBounce = 1.0; sfx.pop(3); });
    this.updaters.push((t) => {
      if (cloudBounce > 0.01) cloudBounce *= 0.90;
      cloudWrap.position.y = Math.sin(t * 1.6) * 0.09 + cloudBounce * 0.22;
      const sc = 1 + Math.sin(cloudBounce * Math.PI * 2) * 0.12;
      cloudWrap.scale.set(sc, 2 - sc, sc);
      drops.forEach((d) => { d.mesh.position.y = d.baseY + Math.sin(t * 2.8 + d.phase) * 0.06; });
    });

    const gLampBoard = this.addAssemblyGroup('lamp_board', [-2.25, 0, 0.55], 1.65, 0.58, 'rise', [-1, 0, 0]);
    addMesh(gLampBoard, new THREE.CylinderGeometry(0.24, 0.30, 0.14, 16), M.iron, [0, 0.07, 0]);
    addMesh(gLampBoard, new THREE.CylinderGeometry(0.05, 0.065, 2.55, 12), M.iron, [0, 1.32, 0]);
    addMesh(gLampBoard, new THREE.TorusGeometry(0.36, 0.045, 10, 18, Math.PI), M.iron, [0.36, 2.58, 0]);
    addMesh(gLampBoard, new THREE.SphereGeometry(0.32, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), M.iron, [0.72, 2.48, 0]);
    addMesh(gLampBoard, new THREE.SphereGeometry(0.14, 14, 12), M.warmGlow, [0.72, 2.38, 0], [0, 0, 0], [1, 0.85, 1]);
    const easel = new THREE.Group(); easel.position.set(0.55, 0, 1.35); easel.rotation.y = 0.48; gLampBoard.add(easel);
    addMesh(easel, new THREE.CylinderGeometry(0.03, 0.03, 1.32, 8), M.woodHoney, [-0.28, 0.62, 0.08], [0.14, 0, -0.10]);
    addMesh(easel, new THREE.CylinderGeometry(0.03, 0.03, 1.32, 8), M.woodHoney, [0.28, 0.62, 0.08], [0.14, 0, 0.10]);
    addMesh(easel, new THREE.CylinderGeometry(0.03, 0.03, 1.28, 8), M.woodHoney, [0, 0.60, -0.24], [-0.28, 0, 0]);
    addMesh(easel, roundedBoxGeo(0.92, 0.68, 0.07, 0.03), M.woodHoney, [0, 0.84, 0.06], [-0.14, 0, 0]);
    addMesh(easel, new THREE.PlaneGeometry(0.80, 0.56), M.chalkboard, [0, 0.84, 0.102], [-0.14, 0, 0]);

    const gRehab = this.addAssemblyGroup('rehab_kit', [1.65, 0.06, 0.85], 2.05, 0.60, 'clatter', [1, 0, 1]);
    const kit = new THREE.Group(); kit.position.set(-0.25, 0, -0.25); kit.rotation.y = -0.25; gRehab.add(kit);
    addMesh(kit, roundedBoxGeo(0.76, 0.34, 0.52, 0.06), M.red, [0, 0.17, 0]);
    const kitLid = addMesh(kit, roundedBoxGeo(0.76, 0.08, 0.52, 0.04), M.red, [0, 0.52, -0.28], [-1.15, 0, 0]);
    addMesh(kit, roundedBoxGeo(0.24, 0.08, 0.04, 0.01), M.cream, [0, 0.18, 0.26]);
    addMesh(kit, roundedBoxGeo(0.08, 0.24, 0.04, 0.01), M.cream, [0, 0.18, 0.26]);
    let kitWig = 0;
    this.markClickable(kit, () => { kitWig = 1.0; sfx.clack(3); });
    this.updaters.push(() => {
      if (kitWig > 0.01) {
        kitLid.rotation.x = -1.15 + Math.sin(kitWig * Math.PI * 3) * 0.35;
        kitWig *= 0.88;
      }
    });
    addMesh(gRehab, new THREE.CylinderGeometry(0.11, 0.11, 0.16, 16), M.cream, [0.46, 0.08, -0.32]);
    addMesh(gRehab, new THREE.CylinderGeometry(0.10, 0.10, 0.15, 16), M.cream, [0.68, 0.08, -0.14], [Math.PI / 2, 0.4, 0]);
    addMesh(gRehab, new THREE.CylinderGeometry(0.11, 0.12, 0.28, 14), M.charcoal, [0.42, 0.14, 0.24]);
    addMesh(gRehab, roundedBoxGeo(0.20, 0.12, 0.28, 0.05), M.charcoal, [0.42, 0.06, 0.32]);
    const cleats = new THREE.Group(); cleats.position.set(-0.62, 0, 0.58); cleats.rotation.y = 0.4; gRehab.add(cleats);
    for (const sx of [-0.14, 0.14]) {
      addMesh(cleats, roundedBoxGeo(0.16, 0.13, 0.34, 0.06), M.skyBlue, [sx, 0.08, 0]);
      addMesh(cleats, roundedBoxGeo(0.17, 0.04, 0.36, 0.02), M.cream, [sx, 0.02, 0]);
    }
    addMesh(gRehab, new THREE.CylinderGeometry(0.095, 0.095, 0.34, 14), M.mint, [0.98, 0.17, 0.15]);
    addMesh(gRehab, new THREE.CylinderGeometry(0.06, 0.075, 0.08, 12), M.cream, [0.98, 0.37, 0.15]);
    addMesh(gRehab, new THREE.CylinderGeometry(0.035, 0.15, 0.34, 16), M.cone, [1.22, 0.18, -0.58]);
    addMesh(gRehab, roundedBoxGeo(0.32, 0.03, 0.32, 0.01), M.cone, [1.22, 0.02, -0.58]);
    addMesh(gRehab, new THREE.CylinderGeometry(0.035, 0.15, 0.34, 16), M.cone, [0.95, 0.14, 0.85], [0.2, 0.4, Math.PI / 2 - 0.15]);

    const gGreyCat = this.addAssemblyGroup('grey_cat', [-0.45, 0.02, 1.85], 2.45, 0.58, 'pop', [0, 0, 1]);
    if (this.showGreyCat) {
      const catG = new THREE.Group(); gGreyCat.add(catG);
      addMesh(catG, roundedBoxGeo(0.46, 0.28, 0.56, 0.12), M.furGrey, [0, 0.16, 0]);
      addMesh(catG, new THREE.SphereGeometry(0.26, 20, 16), M.greyCatFace, [0, 0.36, 0.24], [0, -Math.PI / 2, 0]);
      addMesh(catG, new THREE.ConeGeometry(0.085, 0.16, 12), M.furGrey, [-0.16, 0.58, 0.24], [0, 0, 0.24]);
      addMesh(catG, new THREE.ConeGeometry(0.085, 0.16, 12), M.furGrey, [0.16, 0.58, 0.24], [0, 0, -0.24]);
      addMesh(catG, roundedBoxGeo(0.11, 0.10, 0.20, 0.04), M.cream, [-0.14, 0.06, 0.34]);
      addMesh(catG, roundedBoxGeo(0.11, 0.10, 0.20, 0.04), M.cream, [0.14, 0.06, 0.34]);
      const tail = addMesh(catG, roundedBoxGeo(0.08, 0.08, 0.34, 0.04), M.furGrey, [0, 0.14, -0.36], [0.25, 0.2, 0]);
      let purrHop = 0;
      this.markClickable(catG, () => {
        purrHop = 1.0;
        sfx.boing(2);
        getStoryDialogueUI().showDialogue({
          speaker: '西班牙场边灰猫',
          speakerColor: '#6D88AD',
          html: '喵呜~ 就算比赛遇上小雨和伤病，在<b class="hl">西班牙黄昏暖灯替补席</b>歇一歇、贴好创可贴，明天又是一条好汉！',
          hint: '点击继续 ▼',
        });
      });
      this.updaters.push((t) => {
        tail.rotation.y = Math.sin(t * 2.4) * 0.32;
        if (purrHop > 0.01) {
          catG.position.y = Math.sin(purrHop * Math.PI) * 0.22;
          purrHop *= 0.88;
        } else {
          catG.position.y = 0;
        }
      });
    }
    const ball = addMesh(gGreyCat, new THREE.SphereGeometry(0.25, 22, 16), M.ball, [0.68, 0.25, 0.08]);
    let bVy = 0, bY = 0.25;
    this.markClickable(ball, () => { bVy = 0.16; sfx.dribbleTap(2); });
    this.updaters.push(() => {
      if (bY > 0.25 || bVy !== 0) {
        bY += bVy; bVy -= 0.011;
        if (bY <= 0.25) { bY = 0.25; bVy = Math.abs(bVy) > 0.03 ? -bVy * 0.45 : 0; }
        ball.position.y = bY;
      }
    });

    this.addLocalCollider(-0.15, -0.35, 1.05);
    this.addLocalCollider(-2.2, 0.0, 0.85);
    this.addLocalCollider(0.0, -1.65, 1.45);
  }

  // 4. 拉玛西亚红蓝小拱门与魔法礼帽摊
  buildLaMasia(M) {
    const gTurf = this.addAssemblyGroup('turf', [0, 0, 0.85], 0.00, 0.46, 'pop', [0, -1, 0]);
    addMesh(gTurf, organicTurfPatch(2.85, 1.95, 0.05), M.turf, [0, 0, 0]);

    const gArch = this.addAssemblyGroup('archway', [0, 0, -1.65], 0.32, 0.62, 'rise', [0, 0, -1]);
    addMesh(gArch, roundedBoxGeo(0.74, 2.20, 0.58, 0.06), M.creamStone, [-1.20, 1.10, 0]);
    addMesh(gArch, roundedBoxGeo(0.74, 2.20, 0.58, 0.06), M.creamStone, [1.20, 1.10, 0]);
    addMesh(gArch, roundedBoxGeo(3.26, 0.72, 0.64, 0.08), M.creamStone, [0, 2.48, 0]);
    addMesh(gArch, roundedBoxGeo(3.48, 0.16, 0.74, 0.05), M.woodLight, [0, 2.88, 0]);
    for (let k = 0; k < 9; k++) {
      const a = (k / 8) * Math.PI;
      const sx = Math.cos(a) * 0.90;
      const sy = 1.48 + Math.sin(a) * 0.76;
      addMesh(gArch, roundedBoxGeo(0.26, 0.24, 0.64, 0.04), k % 2 === 0 ? M.deepBlue : M.crimson, [sx, sy, 0.02], [0, 0, a - Math.PI / 2]);
    }
    const shieldShape = new THREE.Shape();
    shieldShape.moveTo(-0.24, 0.26); shieldShape.lineTo(0.24, 0.26);
    shieldShape.lineTo(0.24, -0.02); shieldShape.quadraticCurveTo(0.20, -0.24, 0, -0.32);
    shieldShape.quadraticCurveTo(-0.20, -0.24, -0.24, -0.02); shieldShape.closePath();
    const shieldGeo = new THREE.ExtrudeGeometry(shieldShape, { depth: 0.08, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.025 });
    shieldGeo.center();
    addMesh(gArch, shieldGeo, M.gold, [0, 2.66, 0.36]);
    addMesh(gArch, roundedBoxGeo(2.30, 0.14, 0.78, 0.06), M.creamStone, [0, 0.07, 0.52]);
    addMesh(gArch, roundedBoxGeo(1.88, 0.14, 0.50, 0.05), M.creamStone, [0, 0.20, 0.36]);
    [-1.42, 1.42].forEach((lx) => {
      addMesh(gArch, new THREE.CylinderGeometry(0.14, 0.16, 0.12, 12), M.iron, [lx, 0.06, 0.65]);
      addMesh(gArch, new THREE.CylinderGeometry(0.10, 0.10, 0.24, 12), M.warmGlow, [lx, 0.24, 0.65]);
      addMesh(gArch, new THREE.ConeGeometry(0.16, 0.12, 12), M.iron, [lx, 0.40, 0.65]);
    });

    const gMagic = this.addAssemblyGroup('magic_hats', [0, 0.05, 0.75], 0.95, 0.60, 'clatter', [0, 1, 0]);
    // Sleek low circular velvet show stage: unobstructed flat top so the player stands cleanly on it
    addMesh(gMagic, new THREE.CylinderGeometry(0.90, 0.96, 0.24, 32), M.crimson, [0, 0.12, 0]);
    addMesh(gMagic, new THREE.CylinderGeometry(0.92, 0.92, 0.055, 32), M.gold, [0, 0.24, 0]);
    addMesh(gMagic, new THREE.CylinderGeometry(0.88, 0.88, 0.03, 32), M.crimson, [0, 0.275, 0]);
    this.magicStageGroup = gMagic;
    this.magicStageTopLocalY = 0.29;
    this.magicStageRadiusLocal = 0.90;

    // 3 magic top hats + bobbing soccer balls + twinkling stars lifted high overhead in a wide canopy arc
    const floatingItems = [];
    const makeFloatingHat = (parent, x, y, z, rotZ = 0, phase = 0) => {
      const hg = new THREE.Group();
      hg.position.set(x, y, z);
      hg.rotation.z = rotZ;
      addMesh(hg, new THREE.CylinderGeometry(0.29, 0.29, 0.045, 20), M.navy, [0, 0.022, 0]);
      addMesh(hg, new THREE.CylinderGeometry(0.20, 0.18, 0.30, 20), M.navy, [0, 0.18, 0]);
      addMesh(hg, new THREE.CylinderGeometry(0.192, 0.186, 0.06, 20), M.gold, [0, 0.08, 0]);
      parent.add(hg);
      floatingItems.push({ mesh: hg, baseY: y, phase, kind: 'hat' });
    };
    const canopySpecs = [
      [-1.08, 2.22, -0.14, 0.16, 0.0],
      [0.00, 2.52, -0.38, 0.00, 1.3],
      [1.08, 2.22, -0.14, -0.16, 2.6],
    ];

    const miniStarShape = new THREE.Shape();
    for (let k = 0; k < 10; k++) {
      const r = k % 2 === 0 ? 0.095 : 0.042;
      const a = (k * Math.PI) / 5;
      if (k === 0) miniStarShape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else miniStarShape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    miniStarShape.closePath();
    const miniStarGeo = new THREE.ExtrudeGeometry(miniStarShape, { depth: 0.028, bevelEnabled: true, bevelSize: 0.009, bevelThickness: 0.009 });
    miniStarGeo.center();

    canopySpecs.forEach(([hx, hy, hz, rotZ, phase], i) => {
      makeFloatingHat(gMagic, hx, hy, hz, rotZ, phase);
      const mb = addMesh(gMagic, new THREE.SphereGeometry(0.13, 16, 12), M.ball, [hx, hy + 0.56, hz]);
      floatingItems.push({ mesh: mb, baseY: hy + 0.56, phase: phase + 0.4, kind: 'ball' });
      const st = addMesh(gMagic, miniStarGeo, M.gold, [hx + (i - 1) * 0.24, hy + 0.78, hz + 0.08]);
      floatingItems.push({ mesh: st, baseY: hy + 0.78, phase: phase + 0.9, kind: 'star' });
    });
    let magicBurst = 0;
    this.markClickable(gMagic, () => { magicBurst = 1.0; sfx.chime(4); });
    this.updaters.push((t) => {
      if (magicBurst > 0.01) magicBurst *= 0.90;
      floatingItems.forEach((p) => {
        const amp = p.kind === 'hat' ? 0.045 : 0.085;
        const speed = p.kind === 'hat' ? 2.0 : 2.6;
        p.mesh.position.y = p.baseY + Math.sin(t * speed + p.phase) * amp + magicBurst * (p.kind === 'hat' ? 0.18 : 0.34);
        if (p.kind === 'star') p.mesh.rotation.y += 0.035;
        else if (p.kind === 'ball') p.mesh.rotation.y += 0.018;
      });
    });

    const gSub = this.addAssemblyGroup('yellow_sub', [2.55, 0, 0.55], 1.50, 0.62, 'spin', [1, 1, 0]);
    addMesh(gSub, new THREE.CylinderGeometry(0.08, 0.095, 0.72, 12), M.woodHoney, [0, 0.36, 0]);
    const strCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.66, 0),
      new THREE.Vector3(-0.08, 1.35, 0.04),
      new THREE.Vector3(0.04, 2.02, -0.02),
    ]);
    addMesh(gSub, new THREE.TubeGeometry(strCurve, 16, 0.016, 6, false), M.cream);
    const subWrap = new THREE.Group(); subWrap.position.set(0.04, 2.38, 0); gSub.add(subWrap);
    addMesh(subWrap, new THREE.SphereGeometry(0.56, 24, 18), M.pastelYellow, [0, 0, 0], [0, 0, 0], [1.45, 0.92, 0.92]);
    addMesh(subWrap, new THREE.CylinderGeometry(0.20, 0.24, 0.34, 16), M.pastelYellow, [0.05, 0.54, 0]);
    addMesh(subWrap, new THREE.CylinderGeometry(0.045, 0.045, 0.24, 10), M.gold, [0.05, 0.78, 0]);
    addMesh(subWrap, new THREE.CylinderGeometry(0.045, 0.045, 0.16, 10), M.gold, [0.12, 0.88, 0], [0, 0, Math.PI / 2]);
    for (const px of [-0.28, 0.08, 0.42]) {
      for (const sz of [-0.48, 0.48]) {
        addMesh(subWrap, new THREE.CylinderGeometry(0.11, 0.11, 0.06, 14), M.gold, [px, 0.04, sz], [Math.PI / 2, 0, 0]);
        addMesh(subWrap, new THREE.CylinderGeometry(0.08, 0.08, 0.08, 14), M.skyBlue, [px, 0.04, sz], [Math.PI / 2, 0, 0]);
      }
    }
    const prop = new THREE.Group(); prop.position.set(-0.84, 0, 0); subWrap.add(prop);
    addMesh(prop, new THREE.SphereGeometry(0.08, 10, 10), M.gold);
    addMesh(prop, roundedBoxGeo(0.04, 0.44, 0.10, 0.02), M.gold);
    addMesh(prop, roundedBoxGeo(0.04, 0.10, 0.44, 0.02), M.gold);
    let subBob = 0;
    this.markClickable(subWrap, () => { subBob = 1.0; sfx.boing(3); });
    this.updaters.push((t) => {
      if (subBob > 0.01) subBob *= 0.92;
      subWrap.position.y = 2.38 + Math.sin(t * 1.9) * 0.14 + subBob * 0.28;
      subWrap.rotation.z = Math.sin(t * 1.4) * 0.07;
      prop.rotation.x += 0.12 + subBob * 0.28;
    });

    const gLeft = this.addAssemblyGroup('bear_olive', [-2.25, 0.04, 0.75], 2.00, 0.58, 'pop', [-1, 0, 1]);
    const bear = addChibiAnimal(M, gLeft, 'bear', [0.15, 0, 0.15], 0.55, { scale: 1.08, bodyMat: M.jerseyBlaugrana });
    let bearCheer = 0;
    this.markClickable(bear, () => {
      bearCheer = 1.0;
      sfx.pop(4);
      getStoryDialogueUI().showDialogue({
        speaker: '拉玛西亚红蓝小熊',
        speakerColor: '#3A5FA0',
        html: '穿过这座<b class="hl">拉玛西亚红蓝拱门</b>，就像走进了传控足球的魔法课堂！点击中间礼帽还能变出三颗小足球哦~',
        hint: '点击继续 ▼',
      });
    });
    this.updaters.push((t) => {
      if (bearCheer > 0.01) {
        bear.position.y = Math.sin(bearCheer * Math.PI) * 0.32;
        bearCheer *= 0.88;
      } else {
        bear.position.y = Math.sin(t * 2.4) * 0.02;
      }
    });
    [[-0.75, -0.75], [-0.55, 1.05]].forEach(([ox, oz]) => {
      const og = new THREE.Group(); og.position.set(ox, 0, oz);
      addMesh(og, new THREE.CylinderGeometry(0.22, 0.16, 0.28, 16), M.terracotta, [0, 0.14, 0]);
      addMesh(og, new THREE.CylinderGeometry(0.05, 0.065, 0.65, 10), M.woodWalnut, [0, 0.52, 0]);
      addMesh(og, new THREE.SphereGeometry(0.32, 16, 14), M.oliveLeaf, [0, 0.96, 0]);
      addMesh(og, new THREE.SphereGeometry(0.22, 14, 12), M.leaf, [0.18, 0.86, 0.10]);
      addMesh(og, new THREE.SphereGeometry(0.20, 14, 12), M.oliveLeaf, [-0.16, 1.05, -0.08]);
      gLeft.add(og);
    });
    addCornerFlag(M, gLeft, -0.95, 0, 0.35, M.crimson);
    addCornerFlag(M, gLeft, 0.75, 0, 1.35, M.deepBlue);

    this.addLocalCollider(-1.20, -1.65, 0.65);
    this.addLocalCollider(1.20, -1.65, 0.65);
    this.addLocalCollider(2.55, 0.55, 0.55);
  }

  applyGroupTransform(it, p, idx, triggerSfx) {
    const g = it.group;
    if (p <= 0) {
      g.visible = false;
      return;
    }
    g.visible = true;
    const clamped = Math.min(1, Math.max(0, p));

    if (triggerSfx && !it.sfxPlayed) {
      const hitAt = it.effect === 'clatter' || it.effect === 'spin' ? 0.36 : 0.05;
      if (clamped >= hitAt) {
        it.sfxPlayed = true;
        if (it.effect === 'clatter') sfx.clack(idx % 5);
        else if (it.effect === 'rise') sfx.rise();
        else sfx.pop(idx % 5);
      }
    }

    g.position.copy(it.basePos);
    g.rotation.set(0, 0, 0);
    g.scale.set(1, 1, 1);
    if (clamped >= 1) return;

    if (it.effect === 'pop') {
      const s = Math.max(0.001, easeOutElastic(clamped));
      const wobble = Math.sin(clamped * Math.PI * 3) * (1 - clamped) * 0.15;
      g.scale.set(s * (1 + wobble), s * (1 - wobble * 0.8), s * (1 + wobble));
    } else if (it.effect === 'clatter') {
      const b = easeOutBounce(clamped);
      g.position.y = it.basePos.y + (1 - b) * 3.0;
      const landImpact = clamped > 0.34 && clamped < 0.56 ? Math.sin(((clamped - 0.34) / 0.22) * Math.PI) : 0;
      g.scale.set(1 + landImpact * 0.12, 1 - landImpact * 0.15, 1 + landImpact * 0.12);
      const tilt = clamped > 0.34 ? Math.sin((clamped - 0.34) * 24) * (1 - clamped) * 0.10 : (1 - clamped) * 0.07;
      g.rotation.z = tilt * (idx % 2 === 0 ? 1 : -1);
    } else if (it.effect === 'slide') {
      const e = easeOutBack(clamped);
      g.position.addScaledVector(it.slideDir, (1 - e) * 2.1);
      const s = 0.65 + 0.35 * Math.min(1, clamped * 1.4);
      g.scale.set(s, s, s);
    } else if (it.effect === 'spin') {
      const b = easeOutBounce(clamped);
      g.position.y = it.basePos.y + (1 - b) * 2.5;
      const spinE = 1 - Math.pow(1 - clamped, 3);
      g.rotation.y = (1 - spinE) * Math.PI * 2;
      const s = Math.min(1, 0.25 + clamped * 1.2);
      g.scale.set(s, s, s);
    } else if (it.effect === 'rise') {
      const e = easeOutBack(clamped);
      g.position.y = it.basePos.y - (1 - e) * 1.0;
      const sy = Math.max(0.04, Math.min(1.06, e));
      g.scale.set(1, sy, 1);
    }
  }

  applyTimeline(t, triggerSfx = false) {
    this.groups.forEach((it, idx) => {
      const p = (t - it.delay) / Math.max(0.1, it.duration);
      this.applyGroupTransform(it, p, idx, triggerSfx);
    });
    const ratio = THREE.MathUtils.clamp(t / 0.8, 0, 1);
    if (this.underShadow) this.underShadow.material.opacity = ratio * 0.52;
  }

  triggerBuild() {
    if (this.state === 'building' || this.state === 'ready') return;
    const wasCollapsing = this.state === 'collapsing';
    this.state = 'building';
    if (!wasCollapsing) {
      this.buildTime = 0;
      this.groups.forEach((it) => { it.sfxPlayed = false; });
    }
    this.syncColliders(true);
    sfx.pop(1);
  }

  triggerCollapse() {
    if (this.state !== 'ready' && this.state !== 'building') return;
    this.state = 'collapsing';
    this.syncColliders(false);
    sfx.collapse();
  }

  replayBuild(speed = 1.0) {
    this.buildSpeed = speed;
    this.state = 'dormant';
    this.buildTime = 0;
    this.groups.forEach((it) => { it.sfxPlayed = false; });
    this.applyTimeline(0, false);
    this.triggerBuild();
  }

  forceBuilt() {
    this.state = 'ready';
    this.buildTime = this.totalDuration;
    this.portalArrow.visible = false;
    this.syncColliders(true);
    this.applyTimeline(this.totalDuration, false);
  }

  handleClick(mesh) {
    if (this.state !== 'ready') return false;
    if (mesh && typeof mesh.userData.onStageClick === 'function') {
      mesh.userData.onStageClick();
      return true;
    }
    return false;
  }

  update(dt) {
    this.time += dt;

    if (this.state === 'dormant') {
      this.portalArrow.visible = true;
      this.portalArrow.material.opacity = Math.min(1, (this.portalArrow.material.opacity || 0) + dt * 4);
      this.portalArrow.position.y = 0.90 + Math.sin(this.time * 3.4) * 0.10;
      return null;
    }

    if (this.state === 'building') {
      const spd = this.buildSpeed || 1.0;
      this.buildTime += dt * spd;
      this.portalArrow.material.opacity = Math.max(0, 1 - this.buildTime * 4.5);
      if (this.portalArrow.material.opacity <= 0.01) this.portalArrow.visible = false;
      this.applyTimeline(this.buildTime, true);
      if (this.buildTime >= this.totalDuration) {
        this.buildTime = this.totalDuration;
        this.state = 'ready';
        this.applyTimeline(this.totalDuration, false);
      }
    } else if (this.state === 'collapsing') {
      // 离开区域后平滑逆向收拢（约 1.85 倍速轻快收起）
      const spd = (this.buildSpeed || 1.0) * 1.85;
      this.buildTime -= dt * spd;
      if (this.buildTime <= 0) {
        this.buildTime = 0;
        this.state = 'dormant';
        this.applyTimeline(0, false);
        this.portalArrow.visible = true;
        this.portalArrow.material.opacity = 0.1;
        return null;
      }
      this.applyTimeline(this.buildTime, false);
    }

    // 持续运行场景内微动画（球迷跳跃、小橘猫空翻悬浮、雨云浮动、黄潜螺旋桨等）
    for (const fn of this.updaters) fn(this.time, dt);
    return null;
  }
}
