import * as THREE from 'three';

function focalPoint(camera, target) {
  if (target?.isVector3) {
    const point = target.clone().project(camera);
    if (Math.abs(point.x) < .86 && Math.abs(point.y) < .86 && Math.abs(point.z) <= 1) {
      return { x: (point.x + 1) / 2, y: (1 - point.y) / 2 };
    }
  }
  return { x: .5, y: .5 };
}

// 窄屏上直接横裁会截掉建筑顶部。沿用相机姿态，向两侧补景，仅读回一帧。
// 不调整主画布尺寸，也不把拍照镜头渲染到玩家屏幕上。
async function wideSnapshot(renderer, scene, camera, target) {
  const width = 1156, height = 680;
  const lens = camera.clone();
  lens.aspect = width / height;
  lens.zoom *= Math.max(1, .84 / camera.aspect);
  lens.updateProjectionMatrix();
  const buffer = new THREE.WebGLRenderTarget(width, height, { colorSpace: THREE.SRGBColorSpace });
  const previous = renderer.getRenderTarget();
  try {
    try {
      renderer.setRenderTarget(buffer);
      renderer.render(scene, lens);
    } finally {
      renderer.setRenderTarget(previous);
    }
    const focus = focalPoint(lens, target);
    const pixels = new Uint8Array(width * height * 4);
    await renderer.readRenderTargetPixelsAsync(buffer, 0, 0, width, height, pixels);
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    canvas.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(pixels.buffer), width, height), 0, 0);
    return { canvas, focus, flipY: true }; // WebGL 读回的原点在左下角
  } finally {
    buffer.dispose();
  }
}

export async function captureShareFrame({ renderer, scene, camera, target, render, usePost }) {
  if (!usePost && camera.isPerspectiveCamera && camera.aspect < 1.22) {
    try { return await wideSnapshot(renderer, scene, camera, target); }
    catch { /* 低配设备读回失败时，仍允许使用当前画面。 */ }
  }
  const src = renderer.domElement;
  // 主渲染器已开启 preserveDrawingBuffer，仅在画布未就绪时补渲染一帧，避免打开分享时重复跑整帧 WebGL/后期管线。
  const hasBuffer = Boolean(src && src.width > 0 && src.height > 0 && renderer.getContextAttributes?.()?.preserveDrawingBuffer);
  if (!hasBuffer) render();
  const canvas = document.createElement('canvas');
  // 票面照片槽最大为 860×453 / 814×484，中间帧上限 1280px 即可保持清晰并大幅减少读回像素。
  const scale = Math.min(1, 1280 / Math.max(src.width, src.height));
  canvas.width = Math.round(src.width * scale);
  canvas.height = Math.round(src.height * scale);
  canvas.getContext('2d').drawImage(src, 0, 0, canvas.width, canvas.height);
  return { canvas, focus: focalPoint(camera, target) };
}

