// ============================================================================
// studioToggle.js — 可完整剥离的 F2 开发建造台开关入口
// 发布正式版时只需设置构建环境变量 VITE_ENABLE_STUDIO=false，Vite Tree-Shaking
// 会自动剥离整个 studioInspector / externalModelLoader / propWarehouse 模块。
// ============================================================================
export const IS_STUDIO_ENABLED = import.meta.env.VITE_ENABLE_STUDIO !== 'false';

export async function mountDevStudioIfEnabled(opts) {
  if (!IS_STUDIO_ENABLED) return null;
  const { mountStudioInspector } = await import('./studioInspector.js');
  return mountStudioInspector(opts);
}
