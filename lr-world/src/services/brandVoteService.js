import { VOTE_KEY, readPool, addVote, publicVote } from './brandVotePool.js';
let sdkReady;
export function getPlatformSDK() {
  if (!sdkReady) sdkReady = (async () => {
    if (!window.GameSDK) {
      window.__SL_ALLOW_TEXT_SELECT__ = true;
      await new Promise((resolve, reject) => {
        const el = document.createElement('script');
        el.src = 'https://game.virtualoverapp.com/api/developer/game-sdk/v2/sdk.iife.js';
        el.onload = resolve; el.onerror = () => reject(new Error('共享票池暂时无法连接'));
        document.head.appendChild(el);
      });
    }
    return window.GameSDK.init();
  })().catch(e => { sdkReady = null; throw e; });
  return sdkReady;
}
const wait = ms => new Promise(r => setTimeout(r, ms));
async function deadline(promise) {
  let timer;
  try { return await Promise.race([promise, new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('连接超时，请稍后重试')), 12000); })]); }
  finally { clearTimeout(timer); }
}
export function createBrandVoteService({ platform, fetcher = (...args) => fetch(...args), local } = {}) {
  const listeners = new Set();
  let sdk, provider, refreshTask, polling = false;
  let state = { counts: [0, 0, 0, 0], myVote: null, ready: false, busy: false, mode: '', error: '' };
  function emit(patch) { state = { ...state, ...patch }; for (const fn of listeners) fn(state); return state; }
  async function connect() {
    if (provider) return;
    const useLocal = local ?? (!window.GameSDK && ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname));
    if (useLocal) { provider = 'local'; return; }
    sdk = await deadline(platform ? platform() : getPlatformSDK()); provider = 'platform';
    sdk.on?.('context.update', () => { emit({ ready: false, myVote: null }); void refresh(); });
  }
  const uid = () => {
    const user = sdk?.context?.user;
    if (!user) throw new Error('请在游戏入口登录后投票');
    const value = user.id ?? user.openUserId;
    if (value == null || !String(value)) throw new Error('暂时无法确认账号，请重新登录');
    return String(value);
  };
  async function localRequest(choice) {
    const response = await deadline(fetcher('./api/brand-votes', choice === undefined
      ? { credentials: 'same-origin', cache: 'no-store' }
      : { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ choice }) }));
    if (!response.ok) throw new Error('共享票池暂时不可用，请稍后重试');
    const data = await response.json();
    if (!Array.isArray(data.counts) || data.counts.length !== 4 || !data.counts.every(n => Number.isSafeInteger(n) && n >= 0) || data.myVote !== null && (!Number.isInteger(data.myVote) || data.myVote < 0 || data.myVote > 3)) throw new Error('投票数据暂时无法读取');
    return data;
  }
  async function refresh() {
    if (refreshTask) return refreshTask;
    if (state.busy) return state;
    refreshTask = (async () => {
      try {
        await connect();
        const voter = provider === 'platform' ? uid() : null;
        const data = provider === 'local' ? await localRequest() : publicVote(readPool((await deadline(sdk.storage.get({ key: VOTE_KEY, scope: 'game' }))).value), voter, 'platform');
        return emit({ ...data, error: '' });
      } catch (e) { return emit({ ready: false, error: e.message || '共享票池暂时不可用' }); }
      finally { refreshTask = null; }
    })();
    return refreshTask;
  }
  async function vote(choice) {
    if (state.busy) return null;
    if (!Number.isInteger(choice) || choice < 0 || choice > 3) throw new Error('请选择一个方案');
    emit({ busy: true, error: '' });
    try {
      if (refreshTask) await refreshTask;
      await connect();
      let result;
      if (provider === 'local') result = await localRequest(choice);
      else {
        const voter = uid();
        for (let attempt = 0; attempt < 5; attempt++) {
          const current = await deadline(sdk.storage.get({ key: VOTE_KEY, scope: 'game' }));
          const next = addVote(current.value, voter, choice);
          if (!next.added) { result = { ...publicVote(next.pool, voter, 'platform'), added: false }; break; }
          try {
            await deadline(sdk.storage.set({ key: VOTE_KEY, scope: 'game', value: next.pool, ifVersion: current.version ?? 0 }));
            result = { ...publicVote(next.pool, voter, 'platform'), added: true }; break;
          } catch (e) {
            const sdkError = window.GameSDK?.isPlatformSDKError?.(e) ?? !!platform;
            if (!sdkError || !['STORAGE_CONFLICT', 'STORAGE_RATE_LIMITED'].includes(e.code) || attempt === 4) throw e;
            await wait(140 * 2 ** attempt + Math.random() * 120);
          }
        }
      }
      emit({ ...result, error: '' });
      return result;
    } catch (e) {
      emit({ error: e.message || '投票暂未确认，请刷新票数后重试' });
      throw e;
    } finally { emit({ busy: false }); }
  }
  return {
    get state() { return state; }, refresh, vote,
    subscribe(fn) { listeners.add(fn); fn(state); return () => listeners.delete(fn); },
    poll() { if (polling || state.busy) return; polling = true; void refresh().finally(() => { polling = false; }); },
  };
}

