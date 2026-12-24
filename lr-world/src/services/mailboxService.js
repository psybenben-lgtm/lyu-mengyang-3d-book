// ============================================================================
// 私密加密建议信箱数据服务（mailboxService.js）
// 严格遵循需求与《星匣 GameSDK v2 接入简明开发手册》：
//   - 仅使用星匣 GameSDK v2 的 sdk.storage（scope: 'game' 存密文桶，scope: 'user' 存当日计数）
//   - 严禁使用 localStorage / sessionStorage / IndexedDB / 本地文件接口存业务数据
//   - 前端混合加密（RSA-OAEP 2048 + AES-GCM 256），云端单条记录不含任何明文建议
//   - 分桶 key：mailbox:all:0, mailbox:all:1, ...（单桶满 300 条自动翻桶，上限 150 桶）
//   - 写入必带 ifVersion 乐观锁 CAS + 最多 4 次有界重试（指数退避 + 随机抖动）
//   - STORAGE_READ_UNAVAILABLE 严禁当空桶覆盖写入
//   - 日志隐私红线（L3）：sdk.log 仅允许记录非敏感状态码，严禁写入建议原文或隐私
//   - 作者解密导出仅在内存中短暂持有点对点粘贴的 PKCS#8 私钥，绝不落盘
// ============================================================================
import { getPlatformSDK } from './brandVoteService.js';
import { checkMailboxText } from './mailboxFilter.js';
import {
  MAILBOX_PUBLIC_KEY_PEM,
  isPublicKeyConfigured,
  encryptMailboxPayload,
  importMailboxPrivateKey,
  decryptMailboxRecord,
} from './mailboxCrypto.js';

function getLocalDateKey(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export const MAILBOX_LIST_PREFIX = 'mailbox:';
export const MAILBOX_KEY_PREFIX = 'mailbox:all:';
export const MAILBOX_QUOTA_KEY = 'mailbox:quota:v1';
export const MAILBOX_BUCKET_LIMIT = 300;
export const MAILBOX_MAX_BUCKETS = 150;
export const MAILBOX_DAILY_LIMIT = 3;
const MAX_RETRIES = 4;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function withDeadline(promise, ms = 12000) {
  let timer;
  try {
    return await Promise.race([
      promise,
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error('连接超时，请稍后再试')), ms);
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}

function isSdkError(err, code) {
  const flag = globalThis.window?.GameSDK?.isPlatformSDKError?.(err);
  if (flag === true) return code ? err?.code === code : true;
  if (flag === false) return false;
  return Boolean(code && err?.code === code);
}

function logEvent(sdk, code) {
  try {
    // 严格遵守 L3 日志隐私红线：仅传非敏感状态码，绝不包含建议内容/用户隐私
    sdk?.log?.(code);
  } catch {
    // ignore logging failure
  }
}

export function bucketKeyForIndex(index) {
  return `${MAILBOX_KEY_PREFIX}${index}`;
}

export function parseBucketIndex(key) {
  if (typeof key !== 'string' || !key.startsWith(MAILBOX_KEY_PREFIX)) return -1;
  const num = Number(key.slice(MAILBOX_KEY_PREFIX.length));
  return Number.isInteger(num) && num >= 0 ? num : -1;
}

export function isBucketKey(key) {
  if (typeof key !== 'string' || !key.startsWith(MAILBOX_LIST_PREFIX)) return false;
  if (key.startsWith('mailbox:quota:')) return false;
  const parts = key.split(':');
  return parts.length >= 3 && Number.isInteger(Number(parts[parts.length - 1])) && Number(parts[parts.length - 1]) >= 0;
}

function normalizeCipherBucket(raw) {
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.items)) {
    return { v: 2, items: [] };
  }
  const items = raw.items.filter(
    (it) => it && typeof it === 'object' && typeof it.ek === 'string' && typeof it.iv === 'string' && typeof it.ct === 'string',
  );
  return { v: Number(raw.v) || 2, items };
}

function normalizeQuota(raw, today) {
  if (!raw || typeof raw !== 'object') return { day: today, count: 0 };
  if (raw.day !== today) return { day: today, count: 0 };
  const n = Number(raw.count);
  return { day: today, count: Number.isInteger(n) && n >= 0 ? n : 0 };
}

function makeUuid() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function csvCell(val) {
  const s = String(val ?? '').replace(/\r\n?/g, ' ').replace(/\n/g, ' ');
  return `"${s.replace(/"/g, '""')}"`;
}

export function buildMailboxCSV(items) {
  const header = ['桶编号', '建议ID', '展区', '时间', '提交人', '用户ID', '建议内容'].map(csvCell).join(',');
  const rows = items.map((it) => [
    it.bucket ?? '',
    it.id ?? '',
    it.zone ?? '',
    it.ts ? new Date(it.ts).toISOString() : '',
    it.name ?? '',
    it.uid ?? '',
    it.text ?? '',
  ].map(csvCell).join(','));
  // UTF-8 BOM 头防止 Excel 打开中文乱码
  return `\uFEFF${[header, ...rows].join('\n')}`;
}

export function triggerDownload(items, format = 'csv') {
  const day = getLocalDateKey();
  const isJson = format === 'json';
  const content = isJson
    ? JSON.stringify({ exportedAt: new Date().toISOString(), total: items.length, items }, null, 2)
    : buildMailboxCSV(items);
  const blob = new Blob([content], { type: isJson ? 'application/json;charset=utf-8' : 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `小将乐园私密建议_${day}.${isJson ? 'json' : 'csv'}`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return { count: items.length, format };
}

export function createMailboxService({ platform, publicKeyPem } = {}) {
  let sdk = null;
  let connecting = null;
  let sdkReady = false;
  let state = {
    sdkAvailable: false,
    loggedIn: false,
    usedToday: 0,
    dailyLimit: MAILBOX_DAILY_LIMIT,
    loading: false,
    submitting: false,
    error: '',
  };
  const listeners = new Set();

  function emit(patch) {
    state = { ...state, ...patch };
    for (const fn of listeners) fn(state);
    return state;
  }

  function getActivePublicKeyPem() {
    return typeof publicKeyPem === 'string' ? publicKeyPem : MAILBOX_PUBLIC_KEY_PEM;
  }

  function getUserInfo() {
    const user = sdk?.context?.user;
    if (!user) return null;
    const rawId = user.id ?? user.openUserId;
    if (rawId == null || !String(rawId)) return null;
    const uid = String(rawId);
    const name = String(user.nickname || user.name || '小将游客').trim().slice(0, 20) || '小将游客';
    return { uid, name };
  }

  async function ensureSDK() {
    if (sdkReady && sdk) return sdk;
    if (connecting) return connecting;
    connecting = (async () => {
      try {
        sdk = await withDeadline(platform ? platform() : getPlatformSDK(), 8000);
        sdkReady = true;
        sdk.on?.('context.update', () => {
          void refreshQuota();
        });
        return sdk;
      } catch {
        sdkReady = false;
        sdk = null;
        return null;
      } finally {
        connecting = null;
      }
    })();
    return connecting;
  }

  async function readUserQuota(today) {
    const cur = await withDeadline(sdk.storage.get({ key: MAILBOX_QUOTA_KEY, scope: 'user' }));
    const quota = normalizeQuota(cur?.value, today);
    return { version: cur?.version ?? 0, ...quota };
  }

  async function incrementUserQuota(today) {
    for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
      const cur = await readUserQuota(today);
      const next = JSON.parse(JSON.stringify({ day: today, count: cur.count + 1 }));
      try {
        await withDeadline(sdk.storage.set({
          key: MAILBOX_QUOTA_KEY,
          scope: 'user',
          value: next,
          ifVersion: cur.version,
        }));
        return next.count;
      } catch (e) {
        if ((isSdkError(e, 'STORAGE_CONFLICT') || isSdkError(e, 'STORAGE_RATE_LIMITED')) && attempt + 1 < MAX_RETRIES) {
          await sleep(150 * (2 ** attempt) + Math.floor(Math.random() * 150));
          continue;
        }
        throw e;
      }
    }
    return null;
  }

  async function refreshQuota() {
    emit({ loading: true, error: '' });
    try {
      const s = await ensureSDK();
      if (!s) {
        return emit({ sdkAvailable: false, loggedIn: false, loading: false, error: '' });
      }
      const user = getUserInfo();
      if (!user) {
        return emit({ sdkAvailable: true, loggedIn: false, usedToday: 0, loading: false, error: '' });
      }
      const today = getLocalDateKey();
      const q = await readUserQuota(today);
      return emit({
        sdkAvailable: true,
        loggedIn: true,
        usedToday: q.count,
        dailyLimit: MAILBOX_DAILY_LIMIT,
        loading: false,
        error: '',
      });
    } catch (e) {
      logEvent(sdk, 'mailbox:quota-read-fail');
      let msg = '';
      if (isSdkError(e, 'STORAGE_REQUIRE_LOGIN')) msg = '请先登录星匣后再投递建议。';
      else if (isSdkError(e, 'STORAGE_READ_UNAVAILABLE')) msg = '网络异常，暂时无法同步今日次数，请稍后重试。';
      return emit({ sdkAvailable: Boolean(sdk), loggedIn: Boolean(getUserInfo()), loading: false, error: msg });
    }
  }

  async function listGameBucketKeys() {
    try {
      if (typeof sdk.storage.list === 'function') {
        const res = await withDeadline(sdk.storage.list({ prefix: MAILBOX_LIST_PREFIX, scope: 'game' }));
        const rawKeys = Array.isArray(res) ? res : (res?.keys || res?.items || []);
        const keys = rawKeys
          .map((k) => (typeof k === 'string' ? k : k?.key))
          .filter((k) => isBucketKey(k));
        return keys;
      }
    } catch (e) {
      if (isSdkError(e, 'STORAGE_READ_UNAVAILABLE') || isSdkError(e, 'STORAGE_REQUIRE_LOGIN')) {
        throw e;
      }
    }
    return [];
  }

  async function resolveWriteBucketKey() {
    const keys = await listGameBucketKeys();
    const allIndices = keys.map(parseBucketIndex).filter((n) => n >= 0);
    if (allIndices.length === 0) return bucketKeyForIndex(0);
    const maxIdx = Math.max(...allIndices);
    return bucketKeyForIndex(maxIdx);
  }

  async function submit(rawText, zoneId = 'all') {
    if (state.submitting) return { ok: false, reason: '正在加密投递中，请稍候…' };
    const checked = checkMailboxText(rawText);
    if (!checked.ok) return { ok: false, reason: checked.reason, category: checked.category };

    emit({ submitting: true, error: '' });
    try {
      const s = await ensureSDK();
      if (!s) {
        const reason = '请在星匣平台内打开并登录后投递建议。';
        emit({ submitting: false, sdkAvailable: false, error: reason });
        return { ok: false, reason };
      }

      const user = getUserInfo();
      if (!user) {
        logEvent(s, 'mailbox:require-login');
        const reason = '请先登录星匣账号后再投递建议。';
        emit({ submitting: false, sdkAvailable: true, loggedIn: false, error: reason });
        return { ok: false, reason };
      }

      const pem = getActivePublicKeyPem();
      if (!isPublicKeyConfigured(pem)) {
        logEvent(s, 'mailbox:missing-pubkey');
        const reason = '信箱加密公钥尚未配置，请制作团队先运行 scripts/gen-mailbox-keys.mjs 配置公钥。';
        emit({ submitting: false, error: reason });
        return { ok: false, reason };
      }

      const today = getLocalDateKey();
      const quota = await readUserQuota(today);
      if (quota.count >= MAILBOX_DAILY_LIMIT) {
        logEvent(s, 'mailbox:quota-exceeded');
        const reason = `今日 ${MAILBOX_DAILY_LIMIT}/${MAILBOX_DAILY_LIMIT} 次投递机会已用完，明天再来吧～`;
        emit({ submitting: false, usedToday: quota.count, error: reason });
        return { ok: false, reason };
      }

      const safeZone = String(zoneId || 'all').replace(/[^a-z0-9_-]/gi, '').slice(0, 32) || 'all';
      const ts = Date.now();
      const cipher = await encryptMailboxPayload(
        { text: checked.text, zone: safeZone, uid: user.uid, name: user.name, ts },
        pem,
      );
      const entry = JSON.parse(JSON.stringify({
        id: makeUuid(),
        zone: safeZone,
        ts,
        ek: cipher.ek,
        iv: cipher.iv,
        ct: cipher.ct,
      }));

      for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
        let targetKey = await resolveWriteBucketKey();
        let targetIdx = parseBucketIndex(targetKey);
        if (targetIdx < 0) { targetIdx = 0; targetKey = bucketKeyForIndex(0); }

        const cur = await withDeadline(s.storage.get({ key: targetKey, scope: 'game' }));
        let bucketData = normalizeCipherBucket(cur?.value);
        let version = cur?.version ?? 0;

        if (bucketData.items.length >= MAILBOX_BUCKET_LIMIT) {
          const nextIdx = targetIdx + 1;
          if (nextIdx >= MAILBOX_MAX_BUCKETS) {
            logEvent(s, 'mailbox:capacity-full');
            const reason = '信箱容量暂满，请联系乐园制作团队归档后再试。';
            emit({ submitting: false, error: reason });
            return { ok: false, reason };
          }
          targetKey = bucketKeyForIndex(nextIdx);
          const nextCur = await withDeadline(s.storage.get({ key: targetKey, scope: 'game' }));
          bucketData = normalizeCipherBucket(nextCur?.value);
          version = nextCur?.version ?? 0;
        }

        const nextValue = JSON.parse(JSON.stringify({
          v: 2,
          items: [...bucketData.items, entry],
        }));

        try {
          await withDeadline(s.storage.set({
            key: targetKey,
            scope: 'game',
            value: nextValue,
            ifVersion: version,
          }));
          logEvent(s, 'mailbox:submit-ok');

          let usedNext = quota.count + 1;
          try {
            const synced = await incrementUserQuota(today);
            if (typeof synced === 'number') usedNext = synced;
          } catch {
            logEvent(s, 'mailbox:quota-sync-warn');
          }

          emit({ submitting: false, usedToday: usedNext, loggedIn: true, sdkAvailable: true, error: '' });
          return { ok: true, usedToday: usedNext };
        } catch (e) {
          const retryable = isSdkError(e, 'STORAGE_CONFLICT') || isSdkError(e, 'STORAGE_RATE_LIMITED');
          if (retryable && attempt + 1 < MAX_RETRIES) {
            logEvent(s, isSdkError(e, 'STORAGE_RATE_LIMITED') ? 'mailbox:rate-limited' : 'mailbox:conflict');
            await sleep(150 * (2 ** attempt) + Math.floor(Math.random() * 150));
            continue;
          }
          if (retryable) {
            logEvent(s, 'mailbox:retry-exhausted');
            const busyMsg = '当前投递人数较多，请稍后再试';
            emit({ submitting: false, error: busyMsg });
            return { ok: false, reason: busyMsg };
          }
          throw e;
        }
      }

      const busyMsg = '当前投递人数较多，请稍后再试';
      emit({ submitting: false, error: busyMsg });
      return { ok: false, reason: busyMsg };
    } catch (e) {
      let reason = e?.message || '投递失败，请稍后重试。';
      if (isSdkError(e, 'STORAGE_REQUIRE_LOGIN')) {
        logEvent(sdk, 'mailbox:require-login');
        reason = '请先登录星匣后再投递建议。';
      } else if (isSdkError(e, 'STORAGE_READ_UNAVAILABLE')) {
        logEvent(sdk, 'mailbox:read-unavailable');
        reason = '网络异常，请稍后重试（原数据不受影响）。';
      } else {
        logEvent(sdk, 'mailbox:submit-error');
      }
      emit({ submitting: false, error: reason });
      return { ok: false, reason };
    }
  }

  /**
   * 作者隐藏面板调用：仅在内存中临时导入私钥，拉取并解密全部 mailbox:* 分桶记录
   */
  async function decryptAllForAuthor(privateKeyPem) {
    const s = await ensureSDK();
    if (!s) throw new Error('当前无法连接星匣存储服务，请在星匣环境内使用。');
    const privateKey = await importMailboxPrivateKey(privateKeyPem);
    const keys = await listGameBucketKeys();
    const sortedKeys = [...new Set(keys)].sort((a, b) => {
      const ia = Number(a.split(':').pop()) || 0;
      const ib = Number(b.split(':').pop()) || 0;
      return ia - ib;
    });

    const items = [];
    let total = 0;
    let okCount = 0;
    let failCount = 0;
    let bucketCount = 0;

    for (const key of sortedKeys) {
      const cur = await withDeadline(s.storage.get({ key, scope: 'game' }));
      if (!cur?.value) continue;
      const bucketData = normalizeCipherBucket(cur.value);
      bucketCount++;
      for (const rec of bucketData.items) {
        total++;
        try {
          const plain = await decryptMailboxRecord(rec, privateKey);
          items.push({ bucket: key, ...plain });
          okCount++;
        } catch {
          failCount++;
        }
      }
    }

    items.sort((a, b) => (b.ts || 0) - (a.ts || 0));
    logEvent(s, 'mailbox:author-decrypt-ok');
    return { bucketCount, total, okCount, failCount, items };
  }

  return {
    get state() { return state; },
    refresh: refreshQuota,
    submit,
    decryptAllForAuthor,
    exportDecrypted: triggerDownload,
    subscribe(fn) {
      listeners.add(fn);
      fn(state);
      return () => listeners.delete(fn);
    },
  };
}

export const mailboxService = createMailboxService();
