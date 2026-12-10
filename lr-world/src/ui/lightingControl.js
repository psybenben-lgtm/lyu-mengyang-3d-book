// ============================================================================
// 右上角手账绘本风「光影效果实时调节台 + 全景大俯瞰一键切换」控制器（lightingControl.js）
// 功能：
//   1. 默认升级为明朗通透的「晴朗晨光」手账光照（彻底告别昏暗发灰的阴影面）
//   2. 提供 4 套一键氛围预设 + 整体明度 / 主阳光强度 / 柔和环境补光 / 冷暖色温 4 项实时滑块
//   3. 右上角极简手绘圆钮并列：全景大俯瞰 (M) + 光效调节 (☀️) + 音效小喇叭，不污染主画面
//   4. 自动记忆用户本地光效配置（localStorage），刷新即刻生效
// ============================================================================
import * as THREE from 'three';
import { FONT } from '../textures.js';
import { sfx } from '../audio.js';

const STORAGE_KEY = 'lyu_lighting_settings_v2';

export const LIGHTING_PRESETS = {
  bright: {
    id: 'bright',
    label: '☀️ 暖阳白天',
    exposure: 1.12,
    hemi: 1.24,
    key: 1.66,
    fill: 0.42,
    rim: 0.34,
    warmth: 0.12,
    sunAngle: 126,
  },
  soft: {
    id: 'soft',
    label: '☁️ 柔光绘本',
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
    exposure: 1.06,
    hemi: 0.68,
    key: 0.86,
    fill: 0.44,
    rim: 0.48,
    warmth: -0.28,
    sunAngle: 52,
  },
};

export function createTopToolsAndLightingUI({ renderer, lights, skyAtmosphere, onToggleOverview, onToggleExpandAll, onSelectCameraMode, onReplayBootIntro }) {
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
    renderer.toneMapping = THREE.LinearToneMapping;
    renderer.toneMappingExposure = settings.exposure;

    hemi.intensity = settings.hemi;
    keyLight.intensity = settings.key;
    fillLight.intensity = settings.fill;
    if (rimLight) rimLight.intensity = settings.rim;

    // 实时调节主光源与阴影投影角度（0°–360°）
    const sunRad = THREE.MathUtils.degToRad(settings.sunAngle ?? 126);
    keyLight.position.set(Math.cos(sunRad) * 28, 32, Math.sin(sunRad) * 28);

    // 按色温 (-1 冷白 ~ +1 暖金橘) 平滑插值各光源颜色，保证 3D 黏土既明亮又有层次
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

  // 注入手账风右上角双快捷圆钮 + 调光浮卡 + 全景大俯瞰顶部横幅样式
  const style = document.createElement('style');
  style.textContent = `
    .top-tool-btn {
      position: fixed;
      top: max(18px, env(safe-area-inset-top, 18px));
      z-index: 35;
      width: 42px;
      height: 42px;
      border-radius: 50%;
      border: 2.2px solid #3D3630;
      background: rgba(253, 251, 245, 0.94);
      color: #3D3630;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 3px 0 #3D3630, 0 6px 14px rgba(52, 42, 30, 0.14);
      opacity: 0;
      visibility: hidden;
      pointer-events: none;
      transform: scale(0.84);
      transition: opacity 0.28s ease, visibility 0.28s ease, transform 0.22s cubic-bezier(0.34, 1.56, 0.64, 1), background 0.18s ease;
      font-family: ${FONT};
    }
    .top-tool-btn.visible {
      opacity: 1;
      visibility: visible;
      pointer-events: auto;
      transform: scale(1);
    }
    .top-tool-btn:hover {
      transform: translateY(-2px) scale(1.07);
      background: #FFF9E6;
    }
    .top-tool-btn.active {
      background: #F6C856;
      color: #2B241E;
    }
    .top-tool-btn.light-btn {
      right: calc(max(20px, env(safe-area-inset-right, 20px)) + 52px);
    }
    .top-tool-btn.overview-btn {
      right: calc(max(20px, env(safe-area-inset-right, 20px)) + 104px);
    }

    /* 暖奶油手账风「光影调节」下拉小面板 */
    .light-popover {
      position: fixed;
      top: calc(max(18px, env(safe-area-inset-top, 18px)) + 52px);
      right: max(18px, env(safe-area-inset-right, 18px));
      z-index: 46;
      width: min(298px, calc(100vw - 32px));
      background: #FCF8EE;
      background-image:
        linear-gradient(to right, rgba(212, 204, 190, 0.34) 1px, transparent 1px),
        linear-gradient(to bottom, rgba(212, 204, 190, 0.34) 1px, transparent 1px);
      background-size: 18px 18px;
      border: 2.5px solid #3D3630;
      border-radius: 20px;
      padding: 14px 16px 15px;
      box-shadow: 0 5px 0 #3D3630, 0 14px 32px rgba(45, 36, 24, 0.22);
      font-family: ${FONT};
      color: #38312B;
      opacity: 0;
      visibility: hidden;
      pointer-events: none;
      transform: translateY(-8px) scale(0.95);
      transition: opacity 0.22s ease, visibility 0.22s ease, transform 0.24s cubic-bezier(0.34, 1.56, 0.64, 1);
    }
    .light-popover.open {
      opacity: 1;
      visibility: visible;
      pointer-events: auto;
      transform: translateY(0) scale(1);
    }
    .light-popover:not(.open) * { pointer-events: none !important; }

    .lp-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 10px;
    }
    .lp-title {
      font-size: 16px;
      letter-spacing: 0.5px;
    }
    .lp-reset {
      border: 1.5px solid #C5B9A5;
      background: #FFFDF8;
      color: #6B5F52;
      border-radius: 999px;
      padding: 3px 10px;
      font-family: ${FONT};
      font-size: 12px;
      cursor: pointer;
    }
    .lp-reset:hover { background: #F7EFE0; }

    .lp-presets {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 7px;
      margin-bottom: 12px;
    }
    .lp-preset-btn {
      border: 2px solid #D5C8B2;
      background: #FFFDF8;
      color: #463E36;
      border-radius: 12px;
      padding: 6px 8px;
      font-family: ${FONT};
      font-size: 13px;
      cursor: pointer;
      transition: transform 0.14s ease, border-color 0.14s ease, background 0.14s ease;
    }
    .lp-preset-btn:hover { transform: translateY(-1px); border-color: #B49F7E; }
    .lp-preset-btn.active {
      border-color: #3D3630;
      background: #FBE4A2;
      color: #2A231D;
      box-shadow: 0 2px 0 #3D3630;
    }

    .lp-slider-row {
      margin-bottom: 8px;
    }
    .lp-slider-row label {
      display: flex;
      justify-content: space-between;
      font-size: 12.5px;
      color: #5C5248;
      margin-bottom: 2px;
    }
    .lp-slider-row input[type="range"] {
      width: 100%;
      accent-color: #E58442;
      cursor: pointer;
    }

    /* 自由探索 / 全景大俯瞰顶部操作条（紧接视角栏下方排布，零重叠！） */
    .overview-hud-bar {
      position: fixed;
      top: calc(max(16px, env(safe-area-inset-top, 16px)) + 44px);
      left: 50%;
      transform: translateX(-50%) translateY(-10px);
      z-index: 33;
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
      justify-content: center;
      max-width: calc(100vw - 168px);
      opacity: 0;
      visibility: hidden;
      pointer-events: none;
      transition: opacity 0.26s ease, visibility 0.26s ease, transform 0.28s cubic-bezier(0.34, 1.56, 0.64, 1);
      font-family: ${FONT};
    }
    .overview-hud-bar.visible {
      opacity: 1;
      visibility: visible;
      pointer-events: auto;
      transform: translateX(-50%) translateY(0);
    }
    .overview-hud-bar:not(.visible) * { pointer-events: none !important; }
    .ov-pill {
      border: 2.2px solid #3D3630;
      background: #FCF9F0;
      color: #342E28;
      border-radius: 999px;
      padding: 7px 14px;
      font-family: ${FONT};
      font-size: 13.5px;
      box-shadow: 0 3px 0 #3D3630, 0 8px 18px rgba(42, 34, 24, 0.14);
      white-space: nowrap;
      cursor: pointer;
      transition: transform 0.16s ease;
    }
    .ov-pill:hover { transform: translateY(-2px); }
    .ov-pill.primary {
      background: #EA7A62;
      color: #FFFDF8;
    }
    .ov-pill.active {
      background: #F6C856;
    }
    .ov-tip {
      cursor: default;
      background: rgba(252, 249, 240, 0.92);
      border-style: dashed;
      border-color: #B4A58E;
      box-shadow: none;
      font-size: 12.5px;
      color: #5C5248;
    }
    @media (max-width: 680px) {
      .top-tool-btn { width: 38px; height: 38px; }
      .top-tool-btn.light-btn { right: calc(max(16px, env(safe-area-inset-right, 16px)) + 48px); }
      .top-tool-btn.overview-btn { right: calc(max(16px, env(safe-area-inset-right, 16px)) + 94px); }
      .overview-hud-bar {
        top: max(64px, calc(58px + env(safe-area-inset-top, 0px)));
        max-width: calc(100vw - 24px);
      }
      .ov-tip { display: none; }
      .ov-pill { font-size: 12.5px; padding: 6px 12px; }
    }
  `;
  document.head.appendChild(style);

  // 1. 全景大俯瞰按钮（望远镜/全图图标）
  const overviewBtn = document.createElement('button');
  overviewBtn.type = 'button';
  overviewBtn.className = 'top-tool-btn overview-btn';
  overviewBtn.id = 'btn-overview-mode';
  overviewBtn.title = '切换全景大俯瞰视角 (快捷键: M)';
  overviewBtn.setAttribute('aria-label', '切换全景大俯瞰视角');
  overviewBtn.innerHTML = `
    <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
      <polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21"/>
      <line x1="9" y1="3" x2="9" y2="18"/>
      <line x1="15" y1="6" x2="15" y2="21"/>
    </svg>
  `;
  document.body.appendChild(overviewBtn);

  // 2. 光效调节小太阳按钮
  const lightBtn = document.createElement('button');
  lightBtn.type = 'button';
  lightBtn.className = 'top-tool-btn light-btn';
  lightBtn.id = 'btn-lighting-panel';
  lightBtn.title = '调节画面明度与光影效果';
  lightBtn.setAttribute('aria-label', '调节画面光影效果');
  lightBtn.innerHTML = `
    <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
      <circle cx="12" cy="12" r="4.2" fill="#F6C856"/>
      <line x1="12" y1="2.2" x2="12" y2="4.6"/>
      <line x1="12" y1="19.4" x2="12" y2="21.8"/>
      <line x1="4.9" y1="4.9" x2="6.6" y2="6.6"/>
      <line x1="17.4" y1="17.4" x2="19.1" y2="19.1"/>
      <line x1="2.2" y1="12" x2="4.6" y2="12"/>
      <line x1="19.4" y1="12" x2="21.8" y2="12"/>
      <line x1="4.9" y1="19.1" x2="6.6" y2="17.4"/>
      <line x1="17.4" y1="6.6" x2="19.1" y2="4.9"/>
    </svg>
  `;
  document.body.appendChild(lightBtn);

  // 3. 光效调节下拉浮卡
  const popover = document.createElement('div');
  popover.className = 'light-popover';
  popover.id = 'lighting-popover';
  popover.innerHTML = `
    <div class="lp-head">
      <span class="lp-title">☀️ 画面光影调节</span>
      <button type="button" class="lp-reset" id="lp-reset-btn">恢复明朗默认</button>
    </div>
    <div class="lp-presets" id="lp-presets">
      ${Object.values(LIGHTING_PRESETS).map(p => `<button type="button" class="lp-preset-btn" data-preset="${p.id}">${p.label}</button>`).join('')}
    </div>
    <div class="lp-slider-row">
      <label><span>整体画面明度</span><b id="lp-v-exp">1.14</b></label>
      <input type="range" id="lp-s-exp" min="0.82" max="1.45" step="0.02" />
    </div>
    <div class="lp-slider-row">
      <label><span>柔和环境补光</span><b id="lp-v-hemi">1.82</b></label>
      <input type="range" id="lp-s-hemi" min="0.90" max="2.50" step="0.04" />
    </div>
    <div class="lp-slider-row">
      <label><span>主太阳光强度</span><b id="lp-v-key">1.28</b></label>
      <input type="range" id="lp-s-key" min="0.50" max="2.10" step="0.04" />
    </div>
    <div class="lp-slider-row">
      <label><span>色温 · 冷白至暖阳</span><b id="lp-v-warm">+0.12</b></label>
      <input type="range" id="lp-s-warm" min="-0.8" max="1.0" step="0.04" />
    </div>
    <div class="lp-slider-row" style="margin-bottom:10px">
      <label><span>阴影角度</span><b id="lp-v-ang">126°</b></label>
      <input type="range" id="lp-s-ang" min="0" max="360" step="2" />
    </div>
    <div style="border-top:1.5px dashed #D6C8B0;padding-top:10px;display:flex;gap:8px;justify-content:space-between;">
      <button type="button" class="lp-preset-btn" id="cam-replay-boot" style="flex:1;font-size:12px;color:#3554A8;" title="重播开机穿越动画">↻ 重播开机</button>
      <button type="button" class="lp-preset-btn" id="cam-reset-save" style="flex:1;font-size:12px;color:#C94D40;" title="清除历史缓存">🗑 重置存档</button>
    </div>
  `;
  popover.addEventListener('pointerdown', e => e.stopPropagation());
  popover.addEventListener('wheel', e => e.stopPropagation());
  document.body.appendChild(popover);

  // 4. 全景大俯瞰顶部操作条
  const overviewBar = document.createElement('div');
  overviewBar.className = 'overview-hud-bar';
  overviewBar.id = 'overview-hud-bar';
  overviewBar.innerHTML = `
    <button type="button" class="ov-pill primary" id="ov-exit-btn">回到地图</button>
    <button type="button" class="ov-pill" id="ov-expand-all">全景俯瞰</button>
    <span class="ov-pill ov-tip">WASD/左拖平移 · 右拖/Q/E转视角 · 滚轮缩放 · 轻点飞降</span>
  `;
  overviewBar.addEventListener('pointerdown', e => e.stopPropagation());
  document.body.appendChild(overviewBar);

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
    popover.querySelectorAll('.lp-preset-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.preset === settings.id);
    });
  }

  popover.querySelectorAll('.lp-preset-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const preset = LIGHTING_PRESETS[btn.dataset.preset];
      if (!preset) return;
      settings = { ...preset, skyMood: preset.id };
      applyLighting();
      saveSettings();
      syncUI();
      sfx.pop?.(2);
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
    settings = { ...LIGHTING_PRESETS.bright };
    applyLighting();
    saveSettings();
    syncUI();
    sfx.pop?.(1);
  });

  let panelOpen = false;
  function setPanelOpen(flag) {
    panelOpen = !!flag;
    popover.classList.toggle('open', panelOpen);
    lightBtn.classList.toggle('active', panelOpen);
  }

  lightBtn.addEventListener('pointerdown', e => e.stopPropagation());
  lightBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    sfx.pop?.(1);
    setPanelOpen(!panelOpen);
  });

  overviewBtn.addEventListener('pointerdown', e => e.stopPropagation());
  overviewBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    setPanelOpen(false);
    sfx.boing?.(2);
    onToggleOverview?.();
  });

  overviewBar.querySelector('#ov-exit-btn').addEventListener('click', (e) => {
    e.stopPropagation();
    sfx.pop?.(1);
    onToggleOverview?.(false);
  });

  let expandedAll = false;
  const expandBtn = overviewBar.querySelector('#ov-expand-all');
  expandBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    expandedAll = !expandedAll;
    expandBtn.classList.toggle('active', expandedAll);
    expandBtn.textContent = expandedAll ? '✓ 已展开全景' : '全景俯瞰';
    sfx.rise?.();
    onToggleExpandAll?.(expandedAll);
  });

  // 4视角模式快捷条（跟拍 / 第一视角 / 自由探索 / 乘车观景 + 重播开机）
  const camStyle = document.createElement('style');
  camStyle.textContent = `
    .cam-mode-bar {
      position: fixed;
      top: max(18px, env(safe-area-inset-top, 18px));
      left: 50%;
      transform: translateX(-50%) translateY(-10px);
      z-index: 34;
      display: flex;
      align-items: center;
      gap: 4px;
      padding: 4px 6px;
      border-radius: 999px;
      background: rgba(253, 250, 243, 0.92);
      border: 2px solid #D9CCB3;
      box-shadow: 0 5px 14px rgba(56, 45, 34, 0.12);
      font-family: ${FONT};
      opacity: 0;
      visibility: hidden;
      pointer-events: none;
      transition: opacity 0.25s ease, visibility 0.25s ease, transform 0.25s ease;
    }
    .cam-mode-bar.visible {
      opacity: 1;
      visibility: visible;
      pointer-events: auto;
      transform: translateX(-50%) translateY(0);
    }
    .cam-mode-btn {
      border: 1.5px solid transparent;
      background: transparent;
      color: #5C4F43;
      font-family: ${FONT};
      font-size: 12px;
      font-weight: 700;
      padding: 4px 10px;
      border-radius: 999px;
      cursor: pointer;
      white-space: nowrap;
      transition: all 0.15s ease;
    }
    .cam-mode-btn:hover { background: rgba(235, 223, 198, 0.65); }
    .cam-mode-btn.active {
      background: #E0675A;
      color: #FFFDF8;
      border-color: #B84A3E;
      box-shadow: 0 2px 6px rgba(224, 103, 90, 0.30);
    }
    .cam-mode-btn.replay-btn {
      border-left: 1.5px solid #E2D5BE;
      border-radius: 0 999px 999px 0;
      padding-left: 10px;
      color: #3554A8;
    }
    @media (max-width: 780px) {
      .cam-mode-bar { top: auto; bottom: max(76px, env(safe-area-inset-bottom, 76px)); gap: 2px; padding: 3px 5px; }
      .cam-mode-btn { font-size: 11px; padding: 3px 7px; }
    }
  `;
  document.head.appendChild(camStyle);

  const camBar = document.createElement('div');
  camBar.className = 'cam-mode-bar';
  camBar.innerHTML = `
    <button type="button" class="cam-mode-btn active" data-cam="roam">跟拍</button>
    <button type="button" class="cam-mode-btn" data-cam="first_person">第一视角</button>
    <button type="button" class="cam-mode-btn" data-cam="free_explore">自由探索</button>
    <button type="button" class="cam-mode-btn" data-cam="train_ride">乘车观景</button>
  `;
  camBar.addEventListener('pointerdown', (e) => e.stopPropagation());
  document.body.appendChild(camBar);

  function setCameraModeActive(mode) {
    camBar.querySelectorAll('.cam-mode-btn[data-cam]').forEach((b) => {
      b.classList.toggle('active', b.dataset.cam === mode);
    });
  }

  camBar.querySelectorAll('.cam-mode-btn[data-cam]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const mode = btn.dataset.cam;
      sfx.pop?.(1);
      setCameraModeActive(mode);
      onSelectCameraMode?.(mode);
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
    if (window.confirm('确认清除玩家进度、背包与抽卡券，以全新状态重新进入展馆？（保留 F2 画布调参台与光效设置）')) {
      try {
        localStorage.removeItem('lyu_player_profile_v1');
        localStorage.removeItem('lr_intro_seen_v1');
      } catch (_) {}
      window.location.reload();
    }
  });

  // 立即应用默认明朗晨光
  applyLighting();
  syncUI();

  return {
    setVisible(v) {
      overviewBtn.classList.toggle('visible', !!v);
      lightBtn.classList.toggle('visible', !!v);
      camBar.classList.toggle('visible', !!v);
      if (!v) setPanelOpen(false);
    },
    setCameraModeActive,
    setOverviewActive(active) {
      overviewBtn.classList.toggle('active', !!active);
      overviewBar.classList.toggle('visible', !!active);
      if (overviewBtn.classList.contains('visible')) camBar.classList.add('visible');
      if (!active) {
        expandedAll = false;
        expandBtn.classList.remove('active');
        expandBtn.textContent = '全景俯瞰';
      }
    },
    setPanelOpen,
    isPanelOpen: () => panelOpen,
    applyPreset(presetId) {
      if (LIGHTING_PRESETS[presetId]) {
        settings = { ...LIGHTING_PRESETS[presetId], skyMood: presetId };
        applyLighting();
        syncUI();
      }
    },
  };
}
