// ============================================================================
// 建议信箱前置本地敏感词与隐私识别模块（mailboxFilter.js）
// 原则：
//   - 作为免费前置护栏（省去让玩家扣星光币做 AI 审核）
//   - 归一化全角/零宽/字间干扰符后检测
//   - 同时拦截手机号、邮箱、身份证号、微信号/QQ号引导，保护公开留言墙玩家隐私
//   - 命中时仅返回友好提示类型，绝不把原文写进日志或报错栈
// ============================================================================

export const MAILBOX_MIN_LEN = 15;
export const MAILBOX_MAX_LEN = 150;

// 基础敏感词库（按类别维护，后续上线前可按运营规范扩充或接入平台 AI 复审）
const BLOCK_RULES = [
  {
    category: 'abuse',
    label: '不友善或攻击性用语',
    words: [
      '傻逼', '煞笔', '沙比', '操你妈', '草泥马', '他妈的', '你妈的', '你妈死了', '你妈逼',
      '死全家', '妈的', '操你', '草你', '垃圾东西', '废物玩意', '滚蛋', '去死吧', '贱人',
      '狗娘养', '脑残', '智障', '弱智', '妈卖批', '操蛋', 'fuck', 'shit', 'bitch', 'asshole', 'nmsl', 'cnm',
    ],
  },
  {
    category: 'spam_ad',
    label: '疑似广告、赌博或引流内容',
    words: [
      '加微信', '加vx', '加v信', 'vx号', '微信号', '加qq', '加扣扣', '兼职刷单',
      '免费领红包', '代理加盟', '棋牌', '博彩', '赌球', '外围', '盘口', '代购',
      '色情', '约炮', '裸聊', '黄色网站', '成人视频', '办证', '发票', '贷款秒批',
      '点击链接', 'telegram', 't.me/',
    ],
  },
  {
    category: 'illegal',
    label: '涉及违法违规或危险内容',
    words: [
      '毒品', '冰毒', '大麻', '枪支弹药', '炸弹制作', '自杀方法', '翻墙梯子',
      'vpn购买', '法轮功', '恐怖袭击',
    ],
  },
];

// 零宽字符 + 常见插空符号归一化，避免简单隔字绕过
function normalizeText(raw) {
  const s = String(raw || '')
    // 全角 ASCII 转半角
    .replace(/[\uFF01-\uFF5E]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xfee0))
    .replace(/\u3000/g, ' ')
    // 去零宽字符
    .replace(/[\u200B-\u200F\u202A-\u202E\uFEFF]/g, '')
    .toLowerCase();
  const compact = s.replace(/[\s\-_.*·•,|/\\`~'"!！?？，,。；;：:（）()【】\[\]]+/g, '');
  return { raw: s, compact };
}

function hasExcessiveRepeat(text) {
  return /(.)\1{7,}/.test(text);
}

function detectPrivacy(text) {
  // 11 位中国大陆手机号
  if (/(?<!\d)1[3-9]\d{9}(?!\d)/.test(text)) {
    return '检测到类似手机号的信息。为保护个人隐私，请删除后再投递。';
  }
  // 18 位身份证号
  if (/(?<!\d)\d{17}[\dXx](?!\d)/.test(text)) {
    return '检测到类似身份证号的信息。为保护个人隐私，请勿填写证件号。';
  }
  // 电子邮箱
  if (/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i.test(text)) {
    return '检测到邮箱地址。为保护个人隐私，请勿留联系方式。';
  }
  // 常见 QQ / 微信联系方式表达（带 5 位以上数字或字母号）
  if (/(?:wx|vx|weixin|微信|qq|扣扣)\s*[:：号是]?\s*[a-z0-9_-]{5,}/i.test(text)) {
    return '检测到疑似微信或 QQ 联系方式。为保护个人隐私，请勿留个人联系方式。';
  }
  return '';
}

export function sanitizeSuggestionText(raw) {
  return String(raw || '')
    .replace(/[\u200B-\u200F\u202A-\u202E\uFEFF]/g, '')
    .replace(/\r\n?/g, '\n')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/**
 * 校验建议文本
 * @returns {{ ok: boolean, text: string, reason: string, category: string }}
 */
export function checkMailboxText(input) {
  const text = sanitizeSuggestionText(input);
  if (!text) {
    return { ok: false, text, reason: '请先写下你的建议内容再投递哦。', category: 'empty' };
  }
  if (text.length < MAILBOX_MIN_LEN) {
    return { ok: false, text, reason: `再多写一点吧，至少需要 ${MAILBOX_MIN_LEN} 个字哦。`, category: 'too_short' };
  }
  if (text.length > MAILBOX_MAX_LEN) {
    return { ok: false, text, reason: `内容稍微长了一点，最多 ${MAILBOX_MAX_LEN} 个字。`, category: 'too_long' };
  }
  if (/^[\s\p{P}\p{S}]+$/u.test(text)) {
    return { ok: false, text, reason: '请填写有实际意义的文字建议，不要只发符号。', category: 'symbols' };
  }

  const { raw, compact } = normalizeText(text);
  if (hasExcessiveRepeat(compact)) {
    return { ok: false, text, reason: '检测到较多重复字符，请整理成简洁的建议后再投递。', category: 'spam_repeat' };
  }

  const privacyHint = detectPrivacy(raw);
  if (privacyHint) {
    return { ok: false, text, reason: privacyHint, category: 'privacy' };
  }

  for (const rule of BLOCK_RULES) {
    for (const w of rule.words) {
      const target = w.toLowerCase().replace(/\s+/g, '');
      if (target && compact.includes(target)) {
        return {
          ok: false,
          text,
          reason: `内容包含${rule.label}，请文明友善地修改后再投递。`,
          category: rule.category,
        };
      }
    }
  }

  return { ok: true, text, reason: '', category: '' };
}
