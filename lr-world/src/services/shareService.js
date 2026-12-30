// ============================================================================
// 阶段收获海报扫码分享服务（shareService.js）
// 严格遵循《星匣 GameSDK v2 接入简明开发手册》：
//   - 复用 brandVoteService.js 的 getPlatformSDK()（单实例初始化）
//   - 已登录玩家通过 sdk.share.create() 生成带 shareCode 的 shareUrl
//   - 未登录游客 / 本地预览模式优雅降级为无参入口链接，绝不阻断生成海报
//   - 监听 context.update 在登录态变化后重读 shareEntry（兼容 null / expired / invalid / sharer=null）
//   - 绝不向 sdk.log 输出隐私信息，绝不直接信任 entry.payload 数值发奖
// ============================================================================
import { getPlatformSDK } from './brandVoteService.js';

const DEFAULT_FALLBACK_URL = () => {
  try {
    return `${window.location.origin}${window.location.pathname}`;
  } catch {
    return 'https://game.virtualoverapp.com/';
  }
};

export function createShareService() {
  let sdk = null;
  let bound = false;
  let entry = null;
  const listeners = new Set();

  function emit() {
    const snap = { entry, platform: getPlatform(), loggedIn: isLoggedIn() };
    for (const fn of listeners) fn(snap);
  }

  function getPlatform() {
    return sdk?.context?.platform || 'web';
  }

  function isLoggedIn() {
    return Boolean(sdk?.context?.user);
  }

  function getUserName() {
    const u = sdk?.context?.user;
    if (!u) return '';
    return String(u.nickname || u.name || '').trim().slice(0, 20);
  }

  function normalizeEntry(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const status = raw.status || 'invalid';
    return {
      status,
      isSelf: Boolean(raw.isSelf),
      sharer: raw.sharer ? { openUserId: raw.sharer.openUserId || null, nickname: raw.sharer.nickname || '' } : null,
      payload: raw.payload && typeof raw.payload === 'object' ? JSON.parse(JSON.stringify(raw.payload)) : null,
    };
  }

  async function readShareEntry() {
    if (!sdk) return null;
    try {
      const raw = sdk.context?.shareEntry ?? (await sdk.share?.getEntry?.());
      entry = normalizeEntry(raw);
      emit();
      return entry;
    } catch {
      entry = null;
      return null;
    }
  }

  let lastFailAt = 0;
  async function tryConnect() {
    if (sdk) return sdk;
    // 仅在星匣宿主环境（已注入 GameSDK 或非本地直开）下尝试加载外部 SDK，避免本地断网拖慢交互
    const isLocal = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
    if (!window.GameSDK && isLocal) return null;
    if (!window.GameSDK && lastFailAt && Date.now() - lastFailAt < 45000) return null;
    const waitMs = window.GameSDK ? 6000 : 2200;
    try {
      sdk = await Promise.race([
        getPlatformSDK(),
        new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), waitMs)),
      ]);
      lastFailAt = 0;
      if (sdk && !bound) {
        bound = true;
        sdk.on?.('context.update', () => {
          void readShareEntry();
          emit();
        });
      }
      await readShareEntry();
      return sdk;
    } catch {
      if (!window.GameSDK) lastFailAt = Date.now();
      return null;
    }
  }

  // 创建分享链接：已登录返回官方 shareUrl；未登录/离线返回通用无参链接并说明原因
  async function createShareLink({ stage = 'overview', scene = 'stage_poster' } = {}) {
    const fallbackUrl = DEFAULT_FALLBACK_URL();
    const s = await tryConnect();
    if (!s) {
      return {
        url: fallbackUrl,
        shareCode: null,
        expireTime: null,
        mode: 'local',
        platform: 'web',
        notice: '当前为本地/离线预览，已使用通用入口二维码。上线至星匣后自动生成专属分享码。',
      };
    }
    const platform = s.context?.platform || 'web';
    if (!s.context?.user) {
      return {
        url: fallbackUrl,
        shareCode: null,
        expireTime: null,
        mode: 'guest',
        platform,
        notice: '当前为游客体验模式，已生成通用入口二维码；登录星匣后可生成专属分享码。',
      };
    }
    try {
      const payload = JSON.parse(JSON.stringify({ scene: String(scene).slice(0, 32), stage: String(stage).slice(0, 32) }));
      const res = await s.share.create({ payload });
      const url = res?.shareUrl || fallbackUrl;
      return {
        url,
        shareCode: res?.shareCode || null,
        expireTime: res?.expireTime || null,
        mode: 'platform',
        platform,
        notice: platform === 'wx_mini'
          ? '已同步小程序转发卡片！点击右上角「···」→「发送给朋友」即可分享。'
          : '已生成你的专属分享二维码，有效期 30 天。',
      };
    } catch (e) {
      const isSdkErr = window.GameSDK?.isPlatformSDKError?.(e);
      if (isSdkErr && e.code === 'SHARE_REQUIRE_LOGIN') {
        return {
          url: fallbackUrl,
          shareCode: null,
          expireTime: null,
          mode: 'guest',
          platform,
          notice: '登录星匣后可生成专属分享码；当前已生成通用入口二维码。',
        };
      }
      return {
        url: fallbackUrl,
        shareCode: null,
        expireTime: null,
        mode: 'fallback',
        platform,
        notice: '专属分享码暂时获取失败，已降级为通用入口二维码，不影响保存海报。',
      };
    }
  }

  function getValidReferral() {
    if (!entry || entry.status !== 'valid' || entry.isSelf || !entry.sharer?.openUserId) return null;
    return entry;
  }

  return {
    tryConnect,
    readShareEntry,
    createShareLink,
    getValidReferral,
    getPlatform,
    isLoggedIn,
    getUserName,
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
  };
}

export const shareService = createShareService();
