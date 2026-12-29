// ============================================================================
// 全站主展示字体统一开关（fontTheme.js）
//   - 默认使用项目内置 975 圆体，DOM 和场景字牌共用一份配置
//   - 一键回退到站酷快乐体：将下方 DEFAULT_FONT_PRESET 改为 'zcool' 即可全局回退
//   - 临时对照预览：无需改代码，在浏览器网址后加 ?font=zcool 或 ?font=sans 即可切换
// ============================================================================
export const FONT_PRESETS = {
  rounded: '"975Maru SC", "YouYuan", "Microsoft YaHei UI", "PingFang SC", sans-serif',
  system_sans: '"Microsoft YaHei UI", "PingFang SC", "Hiragino Sans GB", "Noto Sans SC", system-ui, sans-serif',
  zcool: '"ZCOOL KuaiLe", "YouYuan", "Microsoft YaHei UI", sans-serif',
};

export const DEFAULT_FONT_PRESET = 'rounded';

function resolveInitialPreset() {
  if (typeof window === 'undefined') return DEFAULT_FONT_PRESET;
  const param = new URLSearchParams(window.location.search).get('font');
  if (param === 'zcool' || param === 'zcool_kuaile') return 'zcool';
  if (param === 'sans' || param === 'system_sans' || param === 'heiti') return 'system_sans';
  return DEFAULT_FONT_PRESET;
}

export const ACTIVE_FONT_PRESET = resolveInitialPreset();
export const ACTIVE_DISPLAY_FONT = FONT_PRESETS[ACTIVE_FONT_PRESET];
export const ACTIVE_DIALOGUE_FONT =
  ACTIVE_FONT_PRESET === 'zcool'
    ? '"975Maru SC", "ZCOOL KuaiLe", "YouYuan", "Microsoft YaHei UI", sans-serif'
    : '"975Maru SC", "Microsoft YaHei UI", "PingFang SC", "Hiragino Sans GB", system-ui, sans-serif';

export function applyFontPresetToDocument() {
  if (typeof document !== 'undefined' && document.documentElement) {
    document.documentElement.dataset.fontPreset = ACTIVE_FONT_PRESET;
  }
}

// 模块加载即同步 html[data-font-preset]，保证首帧 CSS var(--font-display) 与 Canvas FONT 同步
applyFontPresetToDocument();
