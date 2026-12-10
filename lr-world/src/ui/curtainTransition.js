// ============================================================================
// curtainTransition.js — 像素风足球小将快速拉幕过场动画（~0.82s，透明磨砂纸帘）
// 进入 / 离开「我的小将家园」时触发：像素小将拽着半透明手账幕布从左向右快速拉开切换
// ============================================================================
import { FONT } from '../textures.js';

function drawPixelKidFrame(ctx, frame = 0) {
  ctx.clearRect(0, 0, 24, 24);
  const px = (x, y, w, h, col) => {
    ctx.fillStyle = col;
    ctx.fillRect(x, y, w, h);
  };
  // 棕色小刺头 + 奶油肤色圆脸 + 蓝白头带
  px(7, 2, 10, 3, '#3D2E25');
  px(6, 4, 2, 2, '#3D2E25');
  px(15, 1, 2, 2, '#3D2E25');
  px(7, 5, 10, 1, '#3B7DD8'); // 发带
  px(7, 6, 10, 5, '#FFE0C2'); // 脸
  px(9, 8, 2, 2, '#2B221D');  // 左眼
  px(14, 8, 2, 2, '#2B221D'); // 右眼
  px(8, 9, 1, 1, '#F29B9B');  // 腮红
  px(15, 9, 1, 1, '#F29B9B');

  // 10号蓝白间条小将球衣
  px(8, 11, 8, 6, '#3B7DD8');
  px(10, 11, 2, 6, '#FFFDF8');
  px(14, 11, 2, 6, '#FFFDF8');

  // 向左抓拉幕绳的小手（挂在幕布右边缘拽着往右奔跑！）
  const armY = frame === 0 ? 12 : 13;
  px(4, armY, 4, 2, '#FFE0C2');
  px(3, armY, 2, 2, '#F2C866'); // 金色幕绳拉环
  // 另一只挥动小手
  px(16, frame === 0 ? 12 : 11, 2, 3, '#FFE0C2');

  // 蓝色球裤 + 两帧快速奔跑双腿与小红球鞋
  px(8, 17, 8, 2, '#274C8C');
  if (frame === 0) {
    px(7, 19, 3, 3, '#FFE0C2');
    px(6, 22, 4, 2, '#E0675A');
    px(13, 19, 3, 2, '#FFE0C2');
    px(13, 21, 4, 2, '#E0675A');
  } else {
    px(9, 19, 3, 2, '#FFE0C2');
    px(9, 21, 4, 2, '#E0675A');
    px(14, 19, 3, 3, '#FFE0C2');
    px(14, 22, 4, 2, '#E0675A');
  }
}

export function createCurtainTransition() {
  const overlay = document.createElement('div');
  overlay.id = 'home-curtain-overlay';
  overlay.style.cssText = [
    'position:fixed',
    'inset:0',
    'z-index:960',
    'display:none',
    'pointer-events:auto',
    'overflow:hidden',
    `font-family:${FONT}`,
  ].join(';');

  const curtain = document.createElement('div');
  curtain.style.cssText = [
    'position:absolute',
    'top:0',
    'bottom:0',
    'left:-106vw',
    'width:106vw',
    'background:linear-gradient(90deg, rgba(250,244,230,0.92) 0%, rgba(252,248,238,0.88) 92%, rgba(252,248,238,0.72) 100%)',
    'background-image:linear-gradient(to right, rgba(215,204,182,0.22) 1px, transparent 1px), linear-gradient(to bottom, rgba(215,204,182,0.22) 1px, transparent 1px)',
    'background-size:28px 28px',
    'backdrop-filter:blur(4px)',
    'border-right:6px solid #E0675A',
    'box-shadow:12px 0 36px rgba(58,50,44,0.22), inset -8px 0 0 #F2C866',
    'display:flex',
    'align-items:center',
    'justify-content:center',
  ].join(';');

  const labelPill = document.createElement('div');
  labelPill.style.cssText = [
    'padding:10px 24px',
    'border-radius:999px',
    'border:2.5px solid #3A322C',
    'background:#FFFDF7',
    'color:#3A322C',
    'font-size:18px',
    'font-weight:900',
    'box-shadow:0 5px 0 #3A322C',
    'letter-spacing:1px',
  ].join(';');
  curtain.appendChild(labelPill);

  // 像素小将精灵挂在幕布右边缘前方拉幕奔跑
  const sprite = document.createElement('canvas');
  sprite.width = 24;
  sprite.height = 24;
  sprite.style.cssText = [
    'position:absolute',
    'right:-56px',
    'top:50%',
    'transform:translateY(-50%)',
    'width:76px',
    'height:76px',
    'image-rendering:pixelated',
    'filter:drop-shadow(0 4px 8px rgba(42,36,30,0.28))',
  ].join(';');
  const sCtx = sprite.getContext('2d');
  drawPixelKidFrame(sCtx, 0);
  curtain.appendChild(sprite);

  overlay.appendChild(curtain);
  document.body.appendChild(overlay);

  let playing = false;

  function play({ label = '🏠 正在切换场景...', onMidpoint = null, onDone = null } = {}) {
    if (playing) return;
    playing = true;
    labelPill.textContent = label;
    overlay.style.display = 'block';
    curtain.style.left = '-106vw';
    curtain.style.opacity = '0.25';

    let midpointFired = false;
    let lastFrameTick = 0;
    let frameIdx = 0;
    const t0 = performance.now();

    function step(now) {
      const elapsed = (now - t0) / 1000;
      if (now - lastFrameTick >= 70) {
        lastFrameTick = now;
        frameIdx = 1 - frameIdx;
        drawPixelKidFrame(sCtx, frameIdx);
      }

      if (elapsed < 0.30) {
        // 阶段一：0 -> 0.30s 从左向右快速拉入遮盖全屏
        const u = elapsed / 0.30;
        const easeOut = 1 - Math.pow(1 - u, 3);
        curtain.style.left = `${(-106 + 106 * easeOut).toFixed(2)}vw`;
        curtain.style.opacity = `${(0.25 + 0.75 * easeOut).toFixed(3)}`;
      } else if (elapsed < 0.42) {
        // 阶段二：0.30 -> 0.42s 瞬时在透明帷幕后完成场景切换并稍作缓冲
        curtain.style.left = '0vw';
        curtain.style.opacity = '1';
        if (!midpointFired) {
          midpointFired = true;
          onMidpoint?.();
        }
      } else if (elapsed < 0.82) {
        // 阶段三：0.42 -> 0.82s 继续向右拉出并淡出揭开新世界
        if (!midpointFired) {
          midpointFired = true;
          onMidpoint?.();
        }
        const u = (elapsed - 0.42) / 0.40;
        const easeInOut = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
        curtain.style.left = `${(106 * easeInOut).toFixed(2)}vw`;
        curtain.style.opacity = `${Math.max(0, 1 - u * 0.92).toFixed(3)}`;
      } else {
        if (!midpointFired) onMidpoint?.();
        overlay.style.display = 'none';
        playing = false;
        onDone?.();
        return;
      }
      requestAnimationFrame(step);
    }

    requestAnimationFrame(step);
  }

  return {
    play,
    isPlaying: () => playing,
  };
}
