// ============================================================================
// 奶油玻璃手账风全园 HUD（顶部品牌/导览/编号/换角色/4光效预设 + 底部 01-07 分区坞站 + 快捷射门/抽卡）
// （lightingControl.js）
// ============================================================================
import * as THREE from 'three';
import { FONT } from '../textures.js';
import { sfx } from '../audio.js';

const STORAGE_KEY = 'lyu_lighting_settings_v2';

export const LIGHTING_PRESETS = {
  bright: {
    id: 'bright',
    label: '☀️ 暖阳白天',
    shortLabel: '暖阳',
    exposure: 1.14,
    hemi: 1.32,
    key: 1.88,
    fill: 0.46,
    rim: 0.34,
    warmth: 0.08,
    sunAngle: 128,
  },
  soft: {
    id: 'soft',
    label: '☁️ 柔光绘本',
    shortLabel: '绘本',
    exposure: 1.10,
    hemi: 1.68,
    key: 1.18,
    fill: 0.62,
    rim: 0.30,
    warmth: 0.0,
    sunAngle: 126,
  },
  sunset: {
    id: 'sunset',
    label: '🌅 日落荣耀',
    shortLabel: '日落',
    exposure: 1.08,
    hemi: 1.05,
    key: 1.76,
    fill: 0.36,
    rim: 0.56,
    warmth: 0.78,
    sunAngle: 210,
  },
  night: {
    id: 'night',
    label: '🌙 星光夜场',
    shortLabel: '夜场',
    exposure: 1.06,
    hemi: 0.68,
    key: 0.86,
    fill: 0.44,
    rim: 0.48,
    warmth: -0.28,
    sunAngle: 52,
  },
};

const DOCK_DISTRICTS = [
  { id: 'entrance', num: '01', name: '入园站', color: '#D65B4A' },
  { id: 'gacha', num: '02', name: '星光抽卡', color: '#E59A3C' },
  { id: 'stadium_2034', num: '03', name: '2034杯', color: '#3554A8' },
  { id: 'expedition', num: '04', name: '远征列车', color: '#C26652' },
  { id: 'brand_reserved', num: '05', name: '品牌VI', color: '#7FB7A8' },
  { id: 'dream_space', num: '06', name: '军工营', color: '#6D865A' },
  { id: 'sea_bay', num: '07', name: '出海码头', color: '#3B7BA8' },
  { id: 'trophy_gallery', num: '08', name: '奖杯同行', color: '#E0B24C' },
];

export function createTopToolsAndLightingUI({
  renderer,
  lights,
  skyAtmosphere,
  onToggleOverview,
  onToggleExpandAll,
  onSelectCameraMode,
  onReplayBootIntro,
  onQuickJump,
  onToggleMiniMap,
  onOpenNotebook,
  onOpenStarterPicker,
  onToggleZoneInfo,
  onOpenQuestCenter,
  onOpenShare,
  onOpenMailbox,
}) {
  const { hemi, keyLight, fillLight, rimLight } = lights;

  let settings = { ...LIGHTING_PRESETS.bright };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      settings = { ...settings, ...parsed };
    }
  } catch (_) {}

  function applyLighting() {
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = settings.exposure;

    hemi.intensity = settings.hemi;
    keyLight.intensity = settings.key;
    fillLight.intensity = settings.fill;
    if (rimLight) rimLight.intensity = settings.rim;

    const sunRad = THREE.MathUtils.degToRad(settings.sunAngle ?? 126);
    keyLight.position.set(Math.cos(sunRad) * 28, 32, Math.sin(sunRad) * 28);

    const w = THREE.MathUtils.clamp(settings.warmth || 0, -1, 1);
    const coolSky = new THREE.Color('#F2F7FF');
    const neutSky = new THREE.Color('#FFFDF9');
    const warmSky = new THREE.Color('#FFEED6');
    const skyCol = w >= 0 ? neutSky.clone().lerp(warmSky, w) : neutSky.clone().lerp(coolSky, -w);

    const coolGnd = new THREE.Color('#E8EEF5');
    const neutGnd = new THREE.Color('#F4EAD8');
    const warmGnd = new THREE.Color('#F5D7B2');
    const gndCol = w >= 0 ? neutGnd.clone().lerp(warmGnd, w) : neutGnd.clone().lerp(coolGnd, -w);

    const keyCol = w >= 0
      ? new THREE.Color('#FFF7E8').lerp(new THREE.Color('#FFD29E'), w)
      : new THREE.Color('#FFF7E8').lerp(new THREE.Color('#F2F7FF'), -w);

    hemi.color.copy(skyCol);
    hemi.groundColor.copy(gndCol);
    keyLight.color.copy(keyCol);
    if (rimLight) {
      rimLight.color.copy(w >= 0 ? new THREE.Color('#FFEAD0').lerp(new THREE.Color('#FFC68A'), w) : new THREE.Color('#EAF4FF'));
    }
    skyAtmosphere?.setMood?.(settings.skyMood || (settings.id !== 'custom' ? settings.id : 'bright'), settings.warmth, settings.sunAngle);
  }

  function saveSettings() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch (_) {}
  }

  const style = document.createElement('style');
  style.textContent = `
    :root {
      --cream-glass: rgba(255, 251, 243, 0.88);
      --gold-line: rgba(210, 158, 72, 0.42);
      --ink-dark: #2B2825;
      --ink-muted: #766857;
      --accent-cobalt: #3554A8;
      --accent-coral: #D65B4A;
      --shadow-soft: 0 6px 20px rgba(42, 34, 24, 0.12);
    }
    .expo-hud {
      position: fixed;
      inset: 0;
      z-index: 32;
      pointer-events: none;
      opacity: 0;
      visibility: hidden;
      transition: opacity 0.25s ease, visibility 0.25s ease;
      font-family: ${FONT};
    }
    .expo-hud.visible {
      opacity: 1;
      visibility: visible;
    }
    .expo-hud:not(.visible) * { pointer-events: none !important; }

    .hud-top {
      position: fixed;
      top: max(14px, env(safe-area-inset-top, 14px));
      left: 16px;
      right: 16px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      pointer-events: none;
    }
    .hud-top-left, .hud-top-right {
      display: flex;
      align-items: center;
      gap: 10px;
      flex-wrap: wrap;
      pointer-events: auto;
    }
    .hud-top-right { padding-right: 52px; }

    .hud-circle-btn {
      position: relative;
      width: 44px;
      height: 44px;
      padding: 0;
      border-radius: 50%;
      background: #FAF7EE;
      border: 2.6px solid #3A322C;
      box-shadow: 0 3px 0 #3A322C;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      color: #3A322C;
      transition: transform 0.14s ease, background 0.14s ease;
    }
    .hud-circle-btn:hover {
      transform: translateY(-1px) scale(1.03);
      background: #FFF9E2;
    }
    .hud-circle-btn:active {
      transform: translateY(1px);
      box-shadow: 0 1px 0 #3A322C;
    }
    .hud-circle-btn.is-active, .hud-circle-btn.active {
      background: #FDE7A4;
    }
    .hud-circle-btn svg {
      width: 24px;
      height: 24px;
      display: block;
    }
    .hud-labeled-btn {
      position: relative;
      height: 44px;
      padding: 0 13px 0 10px;
      border-radius: 999px;
      background: #FAF7EE;
      border: 2.6px solid #3A322C;
      box-shadow: 0 3px 0 #3A322C;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 5px;
      cursor: pointer;
      color: #3A322C;
      font-family: "PingFang SC", "Microsoft YaHei UI", system-ui, sans-serif;
      font-size: 13px;
      font-weight: 800;
      white-space: nowrap;
      transition: transform 0.14s ease, background 0.14s ease;
    }
    .hud-labeled-btn:hover {
      transform: translateY(-1px) scale(1.02);
      background: #FFF9E2;
    }
    .hud-labeled-btn:active {
      transform: translateY(1px);
      box-shadow: 0 1px 0 #3A322C;
    }
    .hud-labeled-btn svg {
      width: 20px;
      height: 20px;
      display: block;
      flex-shrink: 0;
    }
    .hud-btn-badge {
      position: absolute;
      top: -5px;
      right: -4px;
      min-width: 18px;
      height: 18px;
      padding: 0 4px;
      border-radius: 999px;
      background: #C95749;
      border: 1.8px solid #FFFBF2;
      color: #FFFDF8;
      font-size: 10.5px;
      font-weight: 800;
      line-height: 14px;
      text-align: center;
      box-sizing: border-box;
    }
    .hud-social-group {
      display: inline-flex;
      align-items: center;
      gap: 10px;
    }
    @media (max-width: 680px) {
      .hud-top-right { gap: 6px; padding-right: 46px; }
      .hud-circle-btn { width: 38px; height: 38px; }
      .hud-social-group {
        position: fixed;
        top: calc(max(14px, env(safe-area-inset-top, 14px)) + 48px);
        right: 12px;
        flex-direction: column;
        align-items: flex-end;
        gap: 7px;
        z-index: 33;
      }
      .hud-labeled-btn { height: 36px; padding: 0 11px 0 9px; font-size: 12px; gap: 4px; }
      .hud-labeled-btn svg { width: 17px; height: 17px; }
    }

    .pill-btn, .icon-btn {
      background: var(--cream-glass);
      backdrop-filter: blur(12px);
      -webkit-backdrop-filter: blur(12px);
      color: var(--ink-dark);
      border: 1.5px solid rgba(56, 61, 71, 0.16);
      border-radius: 999px;
      box-shadow: var(--shadow-soft);
      cursor: pointer;
      font-family: ${FONT};
      font-size: 12px;
      font-weight: 700;
      transition: transform 0.15s ease, border-color 0.15s ease, background 0.15s ease;
    }
    .pill-btn {
      padding: 6px 12px;
      display: inline-flex;
      align-items: center;
      gap: 5px;
      white-space: nowrap;
    }
    .hud-zone-info-float {
      position: fixed;
      top: 222px;
      left: max(16px, env(safe-area-inset-left, 16px));
      z-index: 31;
      pointer-events: auto;
    }

    .l1-hint-pill {
      position: fixed;
      bottom: 70px;
      left: 50%;
      transform: translateX(-50%);
      padding: 6px 16px;
      border-radius: 999px;
      background: rgba(47, 51, 59, 0.78);
      backdrop-filter: blur(8px);
      -webkit-backdrop-filter: blur(8px);
      color: #FAF4E6;
      font-size: 11.5px;
      white-space: nowrap;
      pointer-events: none;
      opacity: 0;
      transition: opacity 0.22s ease;
    }
    .l1-hint-pill.visible { opacity: 1; }

    .hud-bottom {
      position: fixed;
      bottom: max(14px, env(safe-area-inset-bottom, 14px));
      left: 16px;
      right: 16px;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 10px;
      pointer-events: none;
    }
    .district-dock {
      pointer-events: auto;
      display: flex;
      align-items: center;
      gap: 4px;
      padding: 5px;
      border-radius: 999px;
      background: var(--cream-glass);
      backdrop-filter: blur(14px);
      -webkit-backdrop-filter: blur(14px);
      border: 1.5px solid var(--gold-line);
      box-shadow: var(--shadow-soft);
      max-width: calc(100vw - 490px);
      overflow-x: auto;
      scrollbar-width: none;
    }
    @media (max-width: 1180px) {
      .district-dock { max-width: calc(100vw - 380px); }
    }
    .district-dock::-webkit-scrollbar { display: none; }
    .dock-btn {
      border: none;
      background: transparent;
      color: var(--ink-dark);
      border-radius: 999px;
      padding: 5px 9px;
      display: inline-flex;
      align-items: center;
      gap: 5px;
      font-family: ${FONT};
      font-size: 11.5px;
      font-weight: 700;
      white-space: nowrap;
      cursor: pointer;
      transition: background 0.15s ease, color 0.15s ease;
    }
    .dock-btn:hover { background: rgba(56, 61, 71, 0.08); }
    .dock-btn.is-active {
      background: var(--ink-dark);
      color: #FFFDF8;
    }
    .dock-dot {
      width: 7.5px;
      height: 7.5px;
      border-radius: 50%;
      flex-shrink: 0;
    }

    .hud-quick-actions {
      pointer-events: auto;
      display: flex;
      align-items: center;
      gap: 8px;
      flex-shrink: 0;
    }
    .action-orb {
      border: 1.5px solid rgba(56, 61, 71, 0.18);
      border-radius: 999px;
      padding: 8px 15px;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-family: ${FONT};
      font-size: 12.5px;
      font-weight: 800;
      box-shadow: var(--shadow-soft);
      cursor: pointer;
      white-space: nowrap;
      transition: transform 0.15s ease;
    }
    .action-orb:hover { transform: translateY(-1px); }
    .orb-kick { background: #FFFDF7; color: var(--ink-dark); }
    .orb-gacha { background: var(--accent-coral); color: #FFFDF8; border-color: #B44132; }
    .orb-badge {
      background: rgba(255, 255, 255, 0.28);
      border-radius: 999px;
      padding: 1px 7px;
      font-size: 11px;
    }

    /* 高级光效微调下拉卡 */
    .light-popover {
      position: fixed;
      top: calc(max(14px, env(safe-area-inset-top, 14px)) + 48px);
      right: 16px;
      z-index: 46;
      width: min(296px, calc(100vw - 32px));
      background: #FCF8EE;
      border: 2px solid #D2B888;
      border-radius: 20px;
      padding: 14px 16px 15px;
      box-shadow: 0 12px 32px rgba(45, 36, 24, 0.22);
      font-family: ${FONT};
      color: #38312B;
      opacity: 0;
      visibility: hidden;
      pointer-events: none;
      transform: translateY(-8px) scale(0.95);
      transition: opacity 0.16s ease, transform 0.16s ease;
    }
    .light-popover.open {
      opacity: 1;
      visibility: visible;
      pointer-events: auto;
      transform: translateY(0) scale(1);
    }
    .light-popover:not(.open) * { pointer-events: none !important; }
    .lp-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 10px; }
    .lp-title { font-size: 15px; font-weight: 800; }
    .lp-reset { border: 1px solid #C5B9A5; background: #FFFDF8; color: #6B5F52; border-radius: 999px; padding: 3px 10px; font-family: ${FONT}; font-size: 11.5px; cursor: pointer; }
    .lp-presets { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; margin-bottom: 10px; }
    .lp-preset-btn { border: 1.5px solid #D5C8B2; background: #FFFDF8; color: #463E36; border-radius: 10px; padding: 5px 8px; font-family: ${FONT}; font-size: 12px; cursor: pointer; }
    .lp-preset-btn.active { border-color: #2B2825; background: #FBE4A2; color: #2A231D; }
    .lp-slider-row { margin-bottom: 7px; }
    .lp-slider-row label { display: flex; justify-content: space-between; font-size: 12px; color: #5C5248; margin-bottom: 2px; }
    .lp-slider-row input[type="range"] { width: 100%; accent-color: #E58442; cursor: pointer; }

    @media (max-width: 900px) {
      .l1-hint-pill { display: none; }
      .district-dock { max-width: calc(100vw - 180px); }
    }
    @media (max-width: 680px) {
      .hud-zone-info-float { top: 176px; }
      .district-dock { max-width: calc(100vw - 160px); }
      .action-orb { padding: 7px 11px; font-size: 11.5px; }
    }
  `;
  document.head.appendChild(style);

  const hud = document.createElement('div');
  hud.className = 'expo-hud';
  hud.innerHTML = `
    <header class="hud-top">
      <div class="hud-top-left">
        <button type="button" class="pill-btn hud-zone-info-float" id="btn-hud-zone-info" style="display:none">📖 展区说明</button>
      </div>
      <div class="hud-top-right">
        <div class="hud-social-group">
          <button type="button" class="hud-labeled-btn" id="btn-share-poster" title="生成探索海报并分享" aria-label="分享海报">
            <svg viewBox="0 0 24 24" fill="none" stroke="#3A322C" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
              <path d="M4 12v6a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-6"/>
              <polyline points="16 6 12 2 8 6"/>
              <line x1="12" y1="2" x2="12" y2="15"/>
            </svg>
            <span>分享</span>
          </button>
          <button type="button" class="hud-labeled-btn" id="btn-mailbox" title="打开乐园建议信箱（每天可提 3 次建议）" aria-label="建议信箱">
            <svg viewBox="0 0 24 24" fill="none" stroke="#3A322C" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
              <rect x="3" y="5" width="18" height="14" rx="2.5" fill="#FDE9B6"/>
              <path d="M3.5 7 12 13l8.5-6"/>
            </svg>
            <span>信箱</span>
            <span class="hud-btn-badge" id="hud-mailbox-badge" style="display:none">3</span>
          </button>
        </div>
        <button type="button" class="hud-circle-btn is-active" id="btn-overview-mode" title="全景沙盘 / 返回漫游" aria-label="全景沙盘">
          <svg viewBox="0 0 28 28" fill="none" stroke="#3A322C" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
            <path d="M4.5 7.2 10.6 4.8 17.4 7.4 23.5 5v15.8l-6.1 2.4-6.8-2.6-6.1 2.4V7.2Z"/>
            <path d="M10.6 4.8v15.8M17.4 7.4v15.8"/>
          </svg>
        </button>
        <button type="button" class="hud-circle-btn" id="btn-lighting-panel" title="画面光影与模式" aria-label="画面光影与模式">
          <svg viewBox="0 0 28 28" fill="none" stroke="#3A322C" stroke-width="2.2" stroke-linecap="round">
            <circle cx="14" cy="14" r="5.2" fill="#F3BE3A"/>
            <path d="M14 3.4v2.6M14 22v2.6M3.4 14h2.6M22 14h2.6M6.5 6.5l1.9 1.9M19.6 19.6l1.9 1.9M21.5 6.5l-1.9 1.9M8.4 19.6l-1.9 1.9"/>
          </svg>
        </button>
      </div>
    </header>

    <div class="l1-hint-pill" id="l1-hint-pill">点击任意主题台地或编号徽章进入区域探索 · 左键旋转 · 右键平移 · 滚轮缩放</div>

    <footer class="hud-bottom">
      <div class="district-dock" id="district-dock">
        <button type="button" class="dock-btn is-active" data-dist="__overview">🗺️ 全景沙盘</button>
        ${DOCK_DISTRICTS.map((d) => `
          <button type="button" class="dock-btn" data-dist="${d.id}">
            <span class="dock-dot" style="background:${d.color}"></span>
            <span>${d.num} ${d.name}</span>
          </button>
        `).join('')}
      </div>
    </footer>
  `;
  hud.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button, .brand-chip, .light-switcher, .district-dock')) {
      e.stopPropagation();
    }
  });
  document.body.appendChild(hud);

  const overviewBtn = hud.querySelector('#btn-overview-mode');
  const zoneInfoBtn = hud.querySelector('#btn-hud-zone-info');
  const lightBtn = hud.querySelector('#btn-lighting-panel');
  const expandEyeBtn = hud.querySelector('#btn-expand-details');
  const l1HintPill = hud.querySelector('#l1-hint-pill');
  const dockEl = hud.querySelector('#district-dock');

  const popover = document.createElement('div');
  popover.className = 'light-popover';
  popover.id = 'lighting-popover';
  popover.innerHTML = `
    <div class="lp-head">
      <span class="lp-title">☀️ 画面光影微调</span>
      <button type="button" class="lp-reset" id="lp-reset-btn">恢复默认</button>
    </div>
    <div class="lp-presets" id="lp-presets">
      ${Object.values(LIGHTING_PRESETS).map(p => `<button type="button" class="lp-preset-btn" data-preset="${p.id}">${p.label}</button>`).join('')}
    </div>
    <div class="lp-slider-row">
      <label><span>整体画面明度</span><b id="lp-v-exp">1.12</b></label>
      <input type="range" id="lp-s-exp" min="0.82" max="1.45" step="0.02" />
    </div>
    <div class="lp-slider-row">
      <label><span>柔和环境补光</span><b id="lp-v-hemi">1.24</b></label>
      <input type="range" id="lp-s-hemi" min="0.60" max="2.50" step="0.04" />
    </div>
    <div class="lp-slider-row">
      <label><span>主太阳光强度</span><b id="lp-v-key">1.66</b></label>
      <input type="range" id="lp-s-key" min="0.50" max="2.20" step="0.04" />
    </div>
    <div class="lp-slider-row">
      <label><span>色温 · 冷白至暖阳</span><b id="lp-v-warm">+0.14</b></label>
      <input type="range" id="lp-s-warm" min="-0.8" max="1.0" step="0.04" />
    </div>
    <div class="lp-slider-row" style="margin-bottom:10px">
      <label><span>阴影角度</span><b id="lp-v-ang">126°</b></label>
      <input type="range" id="lp-s-ang" min="0" max="360" step="2" />
    </div>
    <div style="border-top:1px dashed #D6C8B0;padding-top:9px;display:flex;gap:8px;">
      <button type="button" class="lp-preset-btn" id="cam-replay-boot" style="flex:1;color:#3554A8;">↻ 重播开机</button>
      <button type="button" class="lp-preset-btn" id="cam-reset-save" style="flex:1;color:#C94D40;">🗑 重置存档</button>
    </div>
  `;
  popover.addEventListener('pointerdown', e => e.stopPropagation());
  popover.addEventListener('wheel', e => e.stopPropagation());
  document.body.appendChild(popover);

  const sExp = popover.querySelector('#lp-s-exp');
  const sHemi = popover.querySelector('#lp-s-hemi');
  const sKey = popover.querySelector('#lp-s-key');
  const sWarm = popover.querySelector('#lp-s-warm');
  const sAng = popover.querySelector('#lp-s-ang');
  const vExp = popover.querySelector('#lp-v-exp');
  const vHemi = popover.querySelector('#lp-v-hemi');
  const vKey = popover.querySelector('#lp-v-key');
  const vWarm = popover.querySelector('#lp-v-warm');
  const vAng = popover.querySelector('#lp-v-ang');

  function syncUI() {
    sExp.value = String(settings.exposure);
    sHemi.value = String(settings.hemi);
    sKey.value = String(settings.key);
    sWarm.value = String(settings.warmth);
    if (sAng) sAng.value = String(settings.sunAngle ?? 126);
    vExp.textContent = settings.exposure.toFixed(2);
    vHemi.textContent = settings.hemi.toFixed(2);
    vKey.textContent = settings.key.toFixed(2);
    vWarm.textContent = (settings.warmth >= 0 ? '+' : '') + settings.warmth.toFixed(2);
    if (vAng) vAng.textContent = `${Math.round(settings.sunAngle ?? 126)}°`;
    popover.querySelectorAll('.lp-preset-btn[data-preset]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.preset === settings.id);
    });
    hud.querySelectorAll('#hud-light-switcher button').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.preset === settings.id);
    });
  }

  const selectPreset = (presetId) => {
    const preset = LIGHTING_PRESETS[presetId];
    if (!preset) return;
    settings = { ...preset, skyMood: preset.id };
    applyLighting();
    saveSettings();
    syncUI();
    sfx.pop?.(2);
  };

  popover.querySelectorAll('.lp-preset-btn[data-preset]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      selectPreset(btn.dataset.preset);
    });
  });
  hud.querySelectorAll('#hud-light-switcher button').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      selectPreset(btn.dataset.preset);
    });
  });

  const bindSlider = (inp, keyName) => {
    inp.addEventListener('input', () => {
      settings.id = 'custom';
      settings[keyName] = parseFloat(inp.value);
      applyLighting();
      saveSettings();
      syncUI();
    });
  };
  bindSlider(sExp, 'exposure');
  bindSlider(sHemi, 'hemi');
  bindSlider(sKey, 'key');
  bindSlider(sWarm, 'warmth');
  if (sAng) bindSlider(sAng, 'sunAngle');

  popover.querySelector('#lp-reset-btn').addEventListener('click', (e) => {
    e.stopPropagation();
    selectPreset('bright');
  });

  let panelOpen = false;
  function setPanelOpen(flag) {
    panelOpen = !!flag;
    popover.classList.toggle('open', panelOpen);
    lightBtn.classList.toggle('active', panelOpen);
  }

  lightBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    sfx.pop?.(1);
    setPanelOpen(!panelOpen);
  });

  hud.querySelector('#hud-brand-home')?.addEventListener('click', (e) => {
    e.stopPropagation();
    setPanelOpen(false);
    sfx.pop?.(1);
    onToggleOverview?.(true);
  });

  overviewBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    setPanelOpen(false);
    sfx.boing?.(2);
    onToggleOverview?.();
  });

  let expandedAll = false;
  expandEyeBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    expandedAll = !expandedAll;
    expandEyeBtn.classList.toggle('active', expandedAll);
    sfx.rise?.();
    onToggleExpandAll?.(expandedAll);
  });

  hud.querySelector('#btn-hud-minimap')?.addEventListener('click', (e) => {
    e.stopPropagation();
    sfx.pop?.(1);
    onToggleMiniMap?.();
  });
  hud.querySelector('#btn-hud-ticket')?.addEventListener('click', (e) => {
    e.stopPropagation();
    sfx.pop?.(1);
    onOpenNotebook?.();
  });
  hud.querySelector('#btn-hud-swap')?.addEventListener('click', (e) => {
    e.stopPropagation();
    sfx.pop?.(1);
    onOpenStarterPicker?.();
  });
  hud.querySelector('#btn-share-poster')?.addEventListener('click', (e) => {
    e.stopPropagation();
    setPanelOpen(false);
    sfx.pop?.(1);
    onOpenShare?.();
  });
  hud.querySelector('#btn-mailbox')?.addEventListener('click', (e) => {
    e.stopPropagation();
    setPanelOpen(false);
    sfx.pop?.(1);
    onOpenMailbox?.();
  });
  zoneInfoBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    sfx.pop?.(1);
    onToggleZoneInfo?.();
  });

  dockEl.querySelectorAll('.dock-btn').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const dist = btn.dataset.dist;
      dockEl.querySelectorAll('.dock-btn').forEach((b) => b.classList.toggle('is-active', b === btn));
      sfx.pop?.(1);
      if (dist === '__overview') {
        onToggleOverview?.(true);
      } else if (dist === 'expedition') {
        onQuickJump?.('star_cup');
      } else {
        onQuickJump?.(dist);
      }
    });
  });

  popover.querySelector('#cam-replay-boot')?.addEventListener('click', (e) => {
    e.stopPropagation();
    setPanelOpen(false);
    sfx.boing?.(1);
    onReplayBootIntro?.();
  });
  popover.querySelector('#cam-reset-save')?.addEventListener('click', (e) => {
    e.stopPropagation();
    if (window.confirm('确认清除玩家进度、背包与抽卡券，以全新状态重新进入展馆？')) {
      try {
        localStorage.removeItem('lyu_player_profile_v1');
        localStorage.removeItem('lr_intro_seen_v1');
      } catch (_) {}
      window.location.reload();
    }
  });

  applyLighting();
  syncUI();

  let currentOverview = false;

  return {
    setVisible(v) {
      hud.classList.toggle('visible', !!v);
      if (!v) setPanelOpen(false);
    },
    setCameraModeActive() {},
    setExpandAllActive(active) {
      expandedAll = !!active;
      expandEyeBtn?.classList.toggle('active', expandedAll);
    },
    setOverviewActive(active) {
      currentOverview = !!active;
      overviewBtn.classList.toggle('is-active', currentOverview);
      if (zoneInfoBtn) zoneInfoBtn.style.display = currentOverview ? 'none' : 'inline-flex';
      l1HintPill.classList.toggle('visible', currentOverview);
      if (currentOverview) {
        dockEl.querySelectorAll('.dock-btn').forEach((b) => b.classList.toggle('is-active', b.dataset.dist === '__overview'));
      }
      if (!active) {
        expandedAll = false;
        expandEyeBtn?.classList.remove('active');
      }
    },
    setActiveDistrict(distId) {
      const key = distId || '__overview';
      dockEl.querySelectorAll('.dock-btn').forEach((b) => b.classList.toggle('is-active', b.dataset.dist === key));
    },
    updateStats({ serial, collected = 0, total = 16, tickets = 0 } = {}) {
      const sEl = hud.querySelector('#hud-serial-text');
      const cEl = hud.querySelector('#hud-collect-text');
      const tEl = hud.querySelector('#hud-ticket-badge');
      if (sEl && serial) sEl.textContent = serial;
      if (cEl) cEl.textContent = `${collected}/${total}`;
      if (tEl) tEl.textContent = String(tickets);
    },
    setPanelOpen,
    isPanelOpen: () => panelOpen,
    setQuestBadge() {},
    setMailboxQuota(rem) {
      const b = hud.querySelector('#hud-mailbox-badge');
      if (!b) return;
      const n = Math.max(0, Number(rem) || 0);
      b.style.display = n > 0 ? 'inline-block' : 'none';
      b.textContent = String(n);
    },
    applyPreset(presetId) {
      if (LIGHTING_PRESETS[presetId]) selectPreset(presetId);
    },
  };
}
