// ============================================================================
// 乐园私密加密信箱 · 浏览器原生 WebCrypto 混合加密模块（mailboxCrypto.js）
// 零第三方依赖，直接使用 window.crypto.subtle：
//   - 投递端：随机一次性 AES-GCM (256-bit, 12-byte IV) 加密建议 JSON -> ct，
//             再用 RSA-OAEP (2048-bit, SHA-256) 公钥加密 AES 密钥 -> ek
//   - 解密端：仅在作者手动粘贴私钥到内存时，解开 ek -> AES 密钥 -> 解密 ct
//   - 严禁把任何私钥写入此文件、localStorage、sessionStorage 或 sdk.storage
// ============================================================================

/**
 * 【配置位置】请运行：
 *   cd lr-world && node scripts/gen-mailbox-keys.mjs
 * 将输出的「公钥 SPKI PEM」（-----BEGIN PUBLIC KEY----- ... -----END PUBLIC KEY-----）
 * 粘贴到下面反引号内即可启用加密投递：
 */
export const MAILBOX_PUBLIC_KEY_PEM = ``.trim();

function getSubtle() {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) {
    throw new Error('当前环境不支持安全加密（需要 HTTPS 或 localhost）。');
  }
  return subtle;
}

function bytesToBase64(bytes) {
  const u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  if (typeof Buffer !== 'undefined' && typeof btoa !== 'function') {
    return Buffer.from(u8).toString('base64');
  }
  let bin = '';
  const chunk = 0x8000;
  for (let i = 0; i < u8.length; i += chunk) {
    bin += String.fromCharCode(...u8.subarray(i, i + chunk));
  }
  return btoa(bin);
}

function base64ToBytes(b64) {
  const clean = String(b64 || '').replace(/\s+/g, '');
  if (typeof Buffer !== 'undefined' && typeof atob !== 'function') {
    return new Uint8Array(Buffer.from(clean, 'base64'));
  }
  const bin = atob(clean);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function pemToArrayBuffer(pem, expectedLabel) {
  const raw = String(pem || '').trim();
  if (!raw) throw new Error('密钥内容为空');
  const re = new RegExp(`-----BEGIN ${expectedLabel}-----([\\s\\S]*?)-----END ${expectedLabel}-----`);
  const match = raw.match(re);
  if (!match) {
    throw new Error(`密钥格式不正确，请粘贴完整的 ${expectedLabel} PEM 内容`);
  }
  const bytes = base64ToBytes(match[1]);
  if (!bytes.byteLength) throw new Error('密钥内容无效');
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
}

export function isPublicKeyConfigured(pem = MAILBOX_PUBLIC_KEY_PEM) {
  return typeof pem === 'string' && pem.includes('-----BEGIN PUBLIC KEY-----') && pem.includes('-----END PUBLIC KEY-----');
}

export async function importMailboxPublicKey(pem = MAILBOX_PUBLIC_KEY_PEM) {
  if (!isPublicKeyConfigured(pem)) {
    throw new Error('信箱加密公钥尚未配置，请制作团队先运行 scripts/gen-mailbox-keys.mjs 配置公钥。');
  }
  const spki = pemToArrayBuffer(pem, 'PUBLIC KEY');
  return getSubtle().importKey(
    'spki',
    spki,
    { name: 'RSA-OAEP', hash: 'SHA-256' },
    false,
    ['encrypt'],
  );
}

export async function importMailboxPrivateKey(pem) {
  const pkcs8 = pemToArrayBuffer(pem, 'PRIVATE KEY');
  try {
    return await getSubtle().importKey(
      'pkcs8',
      pkcs8,
      { name: 'RSA-OAEP', hash: 'SHA-256' },
      false,
      ['decrypt'],
    );
  } catch {
    throw new Error('私钥解析失败，请确认粘贴的是对应的 PKCS#8 RSA-OAEP (SHA-256) 私钥。');
  }
}

/**
 * 使用混合加密将建议载荷加密为纯 JSON 对象 { ek, iv, ct }（不含任何明文）
 */
export async function encryptMailboxPayload(payloadObj, publicKeyPem = MAILBOX_PUBLIC_KEY_PEM) {
  const subtle = getSubtle();
  const rsaPub = await importMailboxPublicKey(publicKeyPem);
  const aesKey = await subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt']);
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(12));
  const plainBytes = new TextEncoder().encode(JSON.stringify(payloadObj));
  const ctBuf = await subtle.encrypt({ name: 'AES-GCM', iv }, aesKey, plainBytes);
  const rawAes = await subtle.exportKey('raw', aesKey);
  const ekBuf = await subtle.encrypt({ name: 'RSA-OAEP' }, rsaPub, rawAes);
  return {
    ek: bytesToBase64(new Uint8Array(ekBuf)),
    iv: bytesToBase64(iv),
    ct: bytesToBase64(new Uint8Array(ctBuf)),
  };
}

/**
 * 使用内存中的 RSA 私钥 CryptoKey 解密单条密文记录
 */
export async function decryptMailboxRecord(record, privateKey) {
  const subtle = getSubtle();
  if (!record || typeof record.ek !== 'string' || typeof record.iv !== 'string' || typeof record.ct !== 'string') {
    throw new Error('密文结构不完整');
  }
  const ekBytes = base64ToBytes(record.ek);
  const ivBytes = base64ToBytes(record.iv);
  const ctBytes = base64ToBytes(record.ct);
  const rawAesBuf = await subtle.decrypt({ name: 'RSA-OAEP' }, privateKey, ekBytes);
  const aesKey = await subtle.importKey('raw', rawAesBuf, { name: 'AES-GCM' }, false, ['decrypt']);
  const plainBuf = await subtle.decrypt({ name: 'AES-GCM', iv: ivBytes }, aesKey, ctBytes);
  const text = new TextDecoder().decode(plainBuf);
  const parsed = JSON.parse(text);
  return {
    id: String(record.id || ''),
    zone: String(parsed?.zone || record.zone || 'all'),
    ts: Number(parsed?.ts || record.ts) || 0,
    uid: String(parsed?.uid || ''),
    name: String(parsed?.name || '小将游客'),
    text: String(parsed?.text || ''),
  };
}
