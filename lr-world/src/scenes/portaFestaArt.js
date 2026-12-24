import * as THREE from 'three';
import { canvasTexture, crayonGrain, FONT, roughLine, subdivide } from '../textures.js';
import { box, piece } from './exhibitProps.js';

export const PORTA_SCARF = { id: 'porta_scarf', name: 'PORTA 双冠纪念围巾', category: 'scarf' };

const clay = color => new THREE.MeshStandardMaterial({ color, roughness: .82 });
export const FLOOR = .22;

function paintedMaterial(width, height, paint) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  paint(canvas.getContext('2d'));
  return new THREE.MeshBasicMaterial({
    map: canvasTexture(canvas), transparent: true, depthWrite: false, toneMapped: false,
  });
}


const pencil = (ctx, points, color, width, seed = 17) =>
  roughLine(ctx, subdivide(points, 10), { color, width, seed, jitter: 3.2, passes: 3, alpha: .77 });

function cupSketch(ctx) {
  const gold = '#DBA046';
  const outline = [[71, 44], [250, 42], [237, 96], [214, 128], [193, 141], [169, 148],
    [148, 141], [117, 125], [91, 95], [71, 44]];
  ctx.fillStyle = '#F4CE77';
  ctx.beginPath();
  outline.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  ctx.fill();
  pencil(ctx, outline, gold, 6);
  pencil(ctx, [[74, 58], [43, 54], [33, 66], [37, 95], [58, 116], [105, 123]], gold, 8);
  pencil(ctx, [[247, 59], [277, 54], [288, 69], [281, 96], [263, 115], [221, 124]], gold, 8, 22);
  pencil(ctx, [[165, 145], [165, 199], [128, 208], [207, 208]], gold, 13, 27);
  pencil(ctx, [[111, 224], [227, 223]], '#55967B', 22);
  pencil(ctx, [[245, 108], [257, 146], [261, 166]], '#D9735F', 10);
  pencil(ctx, [[76, 106], [67, 133], [57, 153]], '#689AC0', 10);
}

function goalSketch(ctx) {
  const cream = '#FFF9E5';
  ctx.fillStyle = 'rgba(102, 150, 128, .22)';
  ctx.fillRect(39, 37, 360, 162);
  for (let x = 59; x <= 386; x += 32) pencil(ctx, [[x, 45], [x - 3, 192]], cream, 3, x);
  for (let y = 61; y < 200; y += 24) pencil(ctx, [[40, y], [398, y - 2]], cream, 3, y);
  const posts = [[39, 207], [38, 37], [401, 33], [402, 207]];
  pencil(ctx, posts, '#567F74', 13);
  pencil(ctx, posts, cream, 7);
}

function boardSketch(ctx) {
  pencil(ctx, [[70, 232], [78, 109]], '#AD885B', 14);
  pencil(ctx, [[371, 232], [363, 108]], '#AD885B', 14, 24);
  const frame = [[29, 28], [407, 30], [408, 165], [33, 174], [29, 28]];
  ctx.fillStyle = '#FFF2D4';
  ctx.beginPath();
  frame.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  ctx.fill();
  pencil(ctx, frame, '#548AB2', 12);
  pencil(ctx, [[45, 51], [394, 51]], '#74A3C3', 30, 12);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#FFF9E7';
  ctx.font = 'bold 24px ' + FONT;
  ctx.fillText('PORTA FESTA', 216, 59);
  ctx.fillStyle = '#3C6785';
  ctx.font = 'bold 38px ' + FONT;
  ctx.fillText('1 : 0   ·   1 : 0', 216, 119);
  ctx.font = 'bold 19px ' + FONT;
  ctx.fillText('DAY 1  /  DAY 2', 216, 150);
}

function fieldSketch(ctx) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(33, 57);
  ctx.quadraticCurveTo(420, 22, 806, 46);
  ctx.lineTo(817, 528);
  ctx.quadraticCurveTo(438, 548, 30, 528);
  ctx.closePath();
  ctx.clip();
  for (let y = 40; y < 570; y += 14) {
    pencil(ctx, [[24, y], [313, y - 14], [583, y + 3], [826, y - 12]], '#9FC385', 19, y);
  }
  ctx.restore();
  const line = '#FFFBE9';
  pencil(ctx, [[55, 72], [789, 63], [797, 504], [53, 517], [55, 72]], line, 7, 16);
  pencil(ctx, [[421, 69], [420, 508]], line, 5, 29);
  const arc = Array.from({ length: 19 }, (_, i) => {
    const a = i * Math.PI / 9;
    return [421 + 72 * Math.cos(a), 288 + 68 * Math.sin(a)];
  });
  pencil(ctx, arc, line, 6, 37);
  pencil(ctx, [[551, 66], [551, 176], [747, 176], [746, 66]], line, 5, 42);
  pencil(ctx, [[55, 398], [166, 398], [168, 516]], line, 5, 51);
}

const DRAWINGS = {
  field: { pixels: [840, 574], draw: fieldSketch },
  goal: { pixels: [440, 228], draw: goalSketch },
  board: { pixels: [440, 250], draw: boardSketch },
  cup: { pixels: [320, 244], draw: cupSketch },
};

export function portaDrawing(id) {
  const { pixels, draw } = DRAWINGS[id];
  return paintedMaterial(...pixels, ctx => {
    draw(ctx);
    crayonGrain(ctx, ...pixels, .42, 62);
  });
}

export function portaEntryInk(kind) {
  return paintedMaterial(192, 192, ctx => {
    if (kind === 'ring') {
      const ring = Array.from({ length: 33 }, (_, i) => {
        const angle = i * Math.PI / 16;
        return [96 + 75 * Math.cos(angle), 96 + 75 * Math.sin(angle)];
      });
      pencil(ctx, ring, '#DAAA50', 9, 34);
      pencil(ctx, ring, '#FFF6CC', 4, 37);
    } else {
      pencil(ctx, [[81, 5], [93, 58], [84, 117], [100, 187]], '#FFD975', 24, 58);
      pencil(ctx, [[89, 5], [99, 61], [93, 119], [105, 186]], '#FFF8D8', 14, 35);
    }
    crayonGrain(ctx, 192, 192, .44, 39);
  });
}

export function buildTurf(group) {
  box(group, clay(0x7eb887), 0, .07, 0, 6.3, .14, 4.38, .065);
  box(group, clay(0xffefd0), 0, .153, 0, 6.23, .041, 4.31, .019);
  box(group, clay(0xb5d799), 0, .188, 0, 6.19, .062, 4.26, .03);
  const turf = paintedMaterial(960, 658, ctx => {
    ctx.fillStyle = '#A7CF8F';
    ctx.fillRect(0, 0, 960, 658);
    ctx.fillStyle = '#B8D99C';
    for (let x = 0; x < 960; x += 240) ctx.fillRect(x, 0, 120, 658);
    ctx.strokeStyle = '#FFFCEF';
    ctx.lineWidth = 4;
    ctx.strokeRect(21, 20, 918, 618);
    ctx.strokeRect(496, 20, 401, 226);
    ctx.strokeRect(567, 20, 258, 104);
    ctx.beginPath();
    ctx.arc(696, 225, 102, .23, Math.PI - .23);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(696, 182, 4, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFCEF';
    ctx.fill();
  });
  piece(group, new THREE.PlaneGeometry(6.12, 4.20), turf, 0, FLOOR + .002, 0).rotation.x = -Math.PI / 2;
  const label = paintedMaterial(820, 96, ctx => {
    ctx.fillStyle = '#528353';
    ctx.beginPath();
    ctx.roundRect(0, 0, 820, 96, 26);
    ctx.fill();
    ctx.fillStyle = '#FFF7E2';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 53px ' + FONT;
    ctx.fillText('两日两胜 · 同一对手 · 连夺双冠', 410, 51, 780);
  });
  piece(group, new THREE.PlaneGeometry(2.82, .28), label, 0, FLOOR + .005, 1.87).rotation.x = -Math.PI / 2;

}

export function storyBoard(group) {
  const pages = [
    ['循环赛  1 : 0  FC PORTA', 'DAY 1 · 神栖市矢田部球场 · 首冠'],
    ['D场决赛  1 : 0  FC PORTA', 'DAY 2 · 神栖市矢田部球场 · 两日两冠'],
  ];
  const blue = '#4A87BD';
  const leg = clay(0xbf935e);
  for (const x of [-.87, .87]) box(group, leg, x, .34, 0, .10, .68, .13);
  box(group, clay(blue), 0, 1.06, 0, 2.50, 1.03, .17, .07);
  const pageMaterials = pages.map(([title, note]) => paintedMaterial(840, 340, ctx => {
    ctx.fillStyle = '#FFFAED';
    ctx.fillRect(0, 0, 840, 340);
    ctx.fillStyle = blue;
    ctx.fillRect(0, 0, 840, 87);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 48px ' + FONT;
    ctx.fillStyle = '#fffdf6';
    ctx.fillText('2016级 · 日本 PORTA FESTA ELITE', 420, 47, 780);
    ctx.fillStyle = '#25475B';
    ctx.font = 'bold 88px ' + FONT;
    ctx.fillText(title, 420, 174, 775);
    roughLine(ctx, [[74, 248], [420, 248], [766, 248]], { color: '#E4CC9A', width: 4, seed: 21 });
    ctx.fillStyle = '#475D63';
    ctx.font = 'bold 43px ' + FONT;
    ctx.fillText(note, 420, 289, 775);
  }));
  const face = piece(group, new THREE.PlaneGeometry(2.33, .91), pageMaterials[0], 0, 1.06, .09);
  return page => { face.material = pageMaterials[page]; };
}

export function portaScarfArt() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 360;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#FFF9E7';
  ctx.beginPath();
  ctx.roundRect(34, 49, 292, 262, 43);
  ctx.fill();
  ctx.fillStyle = '#D7514E';
  ctx.beginPath();
  ctx.roundRect(63, 115, 234, 108, 14);
  ctx.fill();
  ctx.fillStyle = '#FCE4A1';
  ctx.fillRect(69, 124, 222, 9);
  ctx.fillRect(69, 204, 222, 9);
  for (let y = 125; y < 218; y += 12) {
    ctx.fillRect(52, y, 16, 4);
    ctx.fillRect(292, y, 16, 4);
  }
  ctx.textAlign = 'center';
  ctx.fillStyle = '#25475B';
  ctx.font = 'bold 25px ' + FONT;
  ctx.fillText('两日双冠', 180, 272);
  return canvas;
}