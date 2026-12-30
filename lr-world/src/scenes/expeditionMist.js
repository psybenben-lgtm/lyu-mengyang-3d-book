import * as THREE from 'three';
import { ACTIVE_DISPLAY_FONT } from '../config/fontTheme.js';

// 远征列车的未开放区域只是一处布景，不登记为事件。
function texture(width, height, paint) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  paint(canvas.getContext('2d'));
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

// 雾的轮廓和明暗只画一次。较冷的底色、向阳的雾顶和透光边缘沿用乐园的浅色调。
function puff(ctx, x, y, rx, ry, opacity, haze = false) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(rx, ry);
  ctx.globalAlpha = opacity;
  const g = ctx.createRadialGradient(-.16, -.29, .05, 0, 0, 1);
  if (haze) {
    g.addColorStop(0, '#f1fafc');
    g.addColorStop(.55, '#e1eff9c9');
    g.addColorStop(1, '#d5f2ff00');
  } else {
    g.addColorStop(0, '#fffef5');
    g.addColorStop(.43, '#f4faff');
    g.addColorStop(.66, '#deebf8fa');
    g.addColorStop(.80, '#c6dbecc0');
    g.addColorStop(.92, '#bed8ed47');
    g.addColorStop(1, '#b9dcf100');
  }
  ctx.fillStyle = g;
  ctx.fillRect(-1, -1, 2, 2);
  ctx.restore();
}

// 在雾片接触地面之前先淡出，避免低视角下出现水平切边。
function fadeBase(ctx) {
  const alpha = ctx.createLinearGradient(0,211,0,364);
  alpha.addColorStop(0,'#fff');
  alpha.addColorStop(.62,'#ffffff8c');
  alpha.addColorStop(1,'#ffffff00');
  ctx.globalCompositeOperation = 'destination-in';
  ctx.fillStyle = alpha;
  ctx.fillRect(0,0,768,384);
}

function cloudMap() {
  return texture(768, 384, ctx => {
    puff(ctx, 384, 209, 380, 171, .79, true);
    puff(ctx, 366, 268, 355, 98, .95, true);
    for (const [x,y,rx,ry] of [
      [167,212,92,82], [251,171,105,108], [525,188,133,122],
      [381,152,157,147], [603,226,100,76], [655,254,89,53],
      [112,257,106,62], [216,243,112,82], [459,237,135,96],
      [335,253,118,83], [551,274,133,62], [280,300,130,50],
    ]) puff(ctx, x, y, rx, ry, .88);
    puff(ctx, 384, 273, 368, 102, .76, true);
    fadeBase(ctx);
  });
}

function veilMap() {
  return texture(768,384,ctx => {
    puff(ctx,365,208,358,167,.79,true);
    puff(ctx,152,210,152,97,.88,true);
    puff(ctx,283,156,203,151,.83,true);
    puff(ctx,525,216,236,143,.94,true);
    puff(ctx,410,234,240,88,.68,true);
    puff(ctx,578,155,148,96,.68,true);
    fadeBase(ctx);
  });
}

// 带黄白道闸纹和小警示灯的站牌，支脚下半截藏进前景薄雾。
function stationMap() {
  return texture(768, 384, ctx => {
    function rect(x,y,w,h,r,color) {
      ctx.beginPath();
      ctx.roundRect(x,y,w,h,r);
      ctx.fillStyle = color;
      ctx.fill();
    }
    function vertical(y0,y1,...colors) {
      const gradient = ctx.createLinearGradient(0,y0,0,y1);
      colors.forEach((color,i) => gradient.addColorStop(i/(colors.length-1),color));
      return gradient;
    }
    for (const x of [130,594]) {
      rect(x,256,44,126,10,'#876044');
      rect(x+6,256,29,124,8,'#dca65e');
      rect(x+8,256,8,119,4,'#ffda8a');
    }
    rect(349,8,70,90,35,'#b36c32');
    rect(355,12,58,80,29,vertical(12,77,'#fff77d','#ffbe30','#f28423'));
    rect(365,23,12,25,6,'#fffde2');
    rect(330,64,108,28,10,'#30635c');
    for (const side of [-1,1]) {
      ctx.save();
      ctx.translate(384+side*65,36);
      ctx.rotate(side*.8);
      rect(-6,-18,12,36,6,'#ffb43f');
      ctx.restore();
    }
    rect(14,89,740,210,47,'#29534d');
    rect(14,78,740,209,45,vertical(78,287,'#80b8a0','#3a8277','#286a66'));
    rect(27,90,714,177,34,vertical(90,267,'#fffff9','#fff0ce'));
    rect(38,101,692,151,27,vertical(101,252,'#ffedc1','#fffcf0'));
    ctx.fillStyle = '#254840';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '900 112px ' + ACTIVE_DISPLAY_FONT;
    ctx.fillText('新站筹建中',384,182,593);
    for (const x of [59,678]) {
      rect(x,164,31,32,15,'#a9783d');
      rect(x+2,164,26,24,12,'#f1bd59');
      rect(x+6,166,12,8,4,'#fff7b1');
    }
    ctx.save();
    rect(67,253,634,31,9,'#fff8de');
    ctx.clip();
    ctx.fillStyle = '#f0a53a';
    for (let x=53; x<730; x+=79) {
      ctx.beginPath();
      ctx.moveTo(x,286); ctx.lineTo(x+24,252);
      ctx.lineTo(x+65,252); ctx.lineTo(x+41,286);
      ctx.fill();
    }
    ctx.restore();
  });
}

export function createExpeditionMist(railGroup, curve) {
  // 根据实际轨道的东弯定位，给最末一座展台和进站的车头留出空间。
  const bend = curve.points.reduce((east,p) => p.x > east.x ? p : east);
  const group = new THREE.Group();
  group.name = 'ExpeditionStationInProgress';
  group.position.set(bend.x + .65, 0, bend.z - 1.6);
  railGroup.add(group);
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const veil = veilMap();
  function layer(map, name, x, y, z, width, opacity, order) {
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
      map, opacity, transparent:true, depthWrite:false, toneMapped:false,
    }));
    sprite.name = name;
    sprite.position.set(x, y, z);
    sprite.scale.set(width, width / 2, 1);
    sprite.renderOrder = order;
    group.add(sprite);
    return sprite;
  }
  const back = layer(cloudMap(),'MistBank',0,2.36,-.65,13.3,.9,1);
  const sign = layer(stationMap(),'FutureStationSign',0,2.6,0,5.85,1,2);
  const front = layer(veil,'MistVeil',0,1.18,1.22,12.2,.85,3);
  const wisp = layer(veil,'MistWisp',0,.68,2.06,8.7,.68,4);
  back.scale.y = 5.35;
  front.scale.y = 2.42;
  wisp.scale.y = 1.40;
  sign.material.rotation = .026;

  const eye = new THREE.Vector3();
  let density = 1;
  function update(time, dt, camera, player) {
    if (!railGroup.visible) return;
    // 小屏全图保留可读的站名，走近后给人物和轨道让出空间。
    if (camera?.isPerspectiveCamera) {
      const depth = -eye.copy(group.position).applyMatrix4(camera.matrixWorldInverse).z;
      const unit = window.innerHeight * camera.projectionMatrix.elements[5] / (2 * Math.max(1,depth));
      const pixels = THREE.MathUtils.clamp(5.85 * unit, player ? 0 : 82, 246);
      const width = THREE.MathUtils.clamp(pixels / unit, 3.1, 11.4);
      const extra = Math.max(0,width-5.85);
      sign.scale.set(width,width*.5,1);
      sign.position.set(-extra*.2,2.6+extra*.18,0);
    }
    const distance = player ? Math.hypot(player.x-group.position.x, player.z-group.position.z) : Infinity;
    const target = .25+.75*THREE.MathUtils.smoothstep(distance,2.8,6.4);
    density = reduced.matches ? target : THREE.MathUtils.damp(density,target,6,dt);
    const t = reduced.matches ? 0 : time;
    back.material.opacity = .38 + .50 * density;
    front.material.opacity = .84 * density;
    back.position.x = -.35 + .32 * Math.sin(t*.28);
    front.position.x = .45 + .53 * Math.sin(t*.39 + 1.5);
    front.position.y = 1.18 + .06 * Math.sin(t*.57);
    wisp.position.x = -1.15 + 1.05 * Math.sin(t*.36 - .4);
    wisp.material.opacity = density * (.62 + .13 * Math.cos(t*.46));
  }

  // 全图点到牌面时在弯道外侧落脚。雾和透明留白不拦截原有场景点击。
  function landingAtSign(raycaster) {
    if (!railGroup.visible) return null;
    const hit = raycaster.intersectObject(sign, false)[0];
    if (!hit || hit.uv.y < .20 || hit.uv.y > .82) return null;
    return new THREE.Vector3(bend.x + 1.25, 0, bend.z + 2.65);
  }
  return { update, landingAtSign };
}
