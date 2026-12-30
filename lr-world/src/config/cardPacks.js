// ============================================================================
// 足球小将十周年 · 3 大卡组统一配置注册表（唯一数据源：cardPacks.js）
// - 收录 3 个完整卡组共 37 张实体球星卡（小动物全明星典藏卡 9 张 + 2014级夺冠纪念典藏卡 14 张 + 09-10级小将纪念典藏卡 14 张）
// - 同组卡面共享组内统一卡背；跨系列重名自动格式化为「系列-人物名」便于区分
// - 4 档重复卡合成进阶：1 张「普通」→ 3 张「进阶」→ 5 张「镭射」→ 9 张「钻闪」（无概率公示文案）
// ============================================================================

const ANIMALS_BACK = './assets/gacha/cards/animals/back.webp';
const SERIES14_BACK = './assets/gacha/cards/series14/back.webp';
const SERIES0910_BACK = './assets/gacha/cards/series0910/back.webp';

export const TIER_ORDER = ['normal', 'rare', 'laser', 'diamond'];
export const TIER_THRESHOLDS = [1, 3, 5, 9];

export const FINISH_TIERS = {
  normal:  { key: 'normal',  label: '普通', badge: '普通', threshold: 1, shaderType: 0, rank: 0, accent: '#16A34A', color: '#15803D', softBg: '#DCFCE7', desc: '普通卡面' },
  rare:    { key: 'rare',    label: '进阶', badge: '进阶', threshold: 3, shaderType: 1, rank: 1, accent: '#0284C7', color: '#0369A1', softBg: '#E0F2FE', desc: '进阶卡面' },
  laser:   { key: 'laser',   label: '镭射', badge: '镭射', threshold: 5, shaderType: 2, rank: 2, accent: '#9333EA', color: '#7E22CE', softBg: '#F3E8FF', desc: '镭射卡面' },
  diamond: { key: 'diamond', label: '钻闪', badge: '钻闪', threshold: 9, shaderType: 3, rank: 3, accent: '#CA8A04', color: '#A16207', softBg: '#FEF9C3', desc: '钻闪卡面' },
};

const LEGACY_FINISH_ALIAS = {
  gold: 'diamond',
  prism: 'rare',
};

export function rollCardFinish() {
  return FINISH_TIERS.normal;
}

export function getFinishInfo(finishKey) {
  const key = LEGACY_FINISH_ALIAS[finishKey] || finishKey;
  return FINISH_TIERS[key] || FINISH_TIERS.normal;
}

export function getTierByCount(count = 1) {
  const n = Math.max(1, Number(count) || 1);
  if (n >= 9) return FINISH_TIERS.diamond;
  if (n >= 5) return FINISH_TIERS.laser;
  if (n >= 3) return FINISH_TIERS.rare;
  return FINISH_TIERS.normal;
}

export function getNextTierInfo(count = 1) {
  const n = Math.max(1, Number(count) || 1);
  if (n >= 9) return { current: FINISH_TIERS.diamond, next: null, prevAt: 9, nextAt: 9, remaining: 0, progress: 1 };
  if (n >= 5) return { current: FINISH_TIERS.laser,   next: FINISH_TIERS.diamond, prevAt: 5, nextAt: 9, remaining: 9 - n, progress: (n - 5) / 4 };
  if (n >= 3) return { current: FINISH_TIERS.rare,    next: FINISH_TIERS.laser,   prevAt: 3, nextAt: 5, remaining: 5 - n, progress: (n - 3) / 2 };
  return           { current: FINISH_TIERS.normal,  next: FINISH_TIERS.rare,    prevAt: 1, nextAt: 3, remaining: 3 - n, progress: (n - 1) / 2 };
}

const RAW_PACKS = [
  {
    id: 'animal_series',
    shortTag: '小动物',
    name: '小动物全明星典藏卡',
    subtitle: '共 9 张',
    badge: '共 9 张',
    status: 'ready',
    packFrontImg: './assets/gacha/packs/animals/pack_front.webp',
    packBackImg: './assets/gacha/packs/animals/pack_back.webp',
    backImg: ANIMALS_BACK,
    accentColor: '#5B8FD9',
    glowColor: '#FDE047',
    cards: [
      { id: 'ani_hanchengjun', baseName: '韩承均', en: 'HANCHENGJUN', grade: '2018级', num: '30', cardImg: './assets/gacha/cards/animals/ani_01_hanchengjun.webp', accent: '#60A5FA' },
      { id: 'ani_lyumengyang', baseName: '吕孟洋', en: 'LYUMENGYANG', grade: '2009级', num: '7',  cardImg: './assets/gacha/cards/animals/ani_02_lyumengyang.webp', accent: '#3B82F6' },
      { id: 'ani_lihaoyan',    baseName: '李昊炎', en: 'LIHAOYAN',    grade: '2012级', num: '8',  cardImg: './assets/gacha/cards/animals/ani_03_lihaoyan.webp',    accent: '#F59E0B' },
      { id: 'ani_zhangmiaoqian', baseName: '张苗倩', en: 'ZHANGMIAOQIAN', grade: '2015级', num: '6', cardImg: './assets/gacha/cards/animals/ani_04_zhangmiaoqian.webp', accent: '#EC4899' },
      { id: 'ani_liukaiyuan',  baseName: '刘凯源', en: 'LIUKAIYUAN',  grade: '2010级', num: '7',  cardImg: './assets/gacha/cards/animals/ani_05_liukaiyuan.webp',  accent: '#FACC15' },
      { id: 'ani_wangxiuhao',  baseName: '汪修昊', en: 'WANGXIUHAO',  grade: '2009级', num: '10', cardImg: './assets/gacha/cards/animals/ani_06_wangxiuhao.webp',  accent: '#EF4444' },
      { id: 'ani_huangzijie',  baseName: '黄子杰', en: 'HUANGZIJIE',  grade: '2014级', num: '15', cardImg: './assets/gacha/cards/animals/ani_07_huangzijie.webp',  accent: '#84CC16' },
      { id: 'ani_lixibin',     baseName: '李锡滨', en: 'LIXIBIN',     grade: '2017级', num: '7',  cardImg: './assets/gacha/cards/animals/ani_08_lixibin.webp',     accent: '#A855F7' },
      { id: 'ani_donglu',      baseName: '董路',   en: 'DONGLU',      grade: '教练 · 1969级', num: 'COACH', cardImg: './assets/gacha/cards/animals/ani_09_donglu.webp', accent: '#475569' },
    ],
  },
  {
    id: 'series_14',
    shortTag: '2014级夺冠',
    name: '2014级夺冠纪念典藏卡',
    subtitle: '共 14 张',
    badge: '共 14 张',
    status: 'ready',
    packFrontImg: './assets/gacha/packs/series14/pack_front.webp',
    packBackImg: './assets/gacha/packs/series14/pack_back.webp',
    backImg: SERIES14_BACK,
    accentColor: '#E0675A',
    glowColor: '#FDE047',
    cards: [
      { id: 's14_sunhuayang',  baseName: '孙华阳', en: 'SUNHUAYANG',  grade: '2014级', num: '7',  cardImg: './assets/gacha/cards/series14/s14_01_sunhuayang.webp',  accent: '#60A5FA' },
      { id: 's14_maizikui',    baseName: '麦子逵', en: 'MAIZIKUI',    grade: '2014级', num: '22', cardImg: './assets/gacha/cards/series14/s14_02_maizikui.webp',    accent: '#14B8A6' },
      { id: 's14_zhangjunrui', baseName: '章俊睿', en: 'ZHANGJUNRUI', grade: '2014级', num: '23', cardImg: './assets/gacha/cards/series14/s14_03_zhangjunrui.webp', accent: '#EC4899' },
      { id: 's14_dongyuhao',   baseName: '董宇浩', en: 'DONGYUHAO',   grade: '2014级', num: '24', cardImg: './assets/gacha/cards/series14/s14_04_dongyuhao.webp',   accent: '#84CC16' },
      { id: 's14_zhongyuzhe',  baseName: '钟予哲', en: 'ZHONGYUZHE',  grade: '2014级', num: '15', cardImg: './assets/gacha/cards/series14/s14_05_zhongyuzhe.webp',  accent: '#3B82F6' },
      { id: 's14_qinqien',     baseName: '秦崎恩', en: 'QINQIEN',     grade: '2014级', num: '11', cardImg: './assets/gacha/cards/series14/s14_06_qinqien.webp',     accent: '#E11D48' },
      { id: 's14_guojunxian',  baseName: '郭俊贤', en: 'GUOJUNXIAN',  grade: '2014级', num: '17', cardImg: './assets/gacha/cards/series14/s14_07_guojunxian.webp',  accent: '#F472B6' },
      { id: 's14_zhouyanqi',   baseName: '周延岐', en: 'ZHOUYANQI',   grade: '2014级', num: '4',  cardImg: './assets/gacha/cards/series14/s14_08_zhouyanqi.webp',   accent: '#65A30D' },
      { id: 's14_chensiyuan',  baseName: '陈思源', en: 'CHENGSIYUAN', grade: '2014级', num: '1',  cardImg: './assets/gacha/cards/series14/s14_09_chensiyuan.webp',  accent: '#38BDF8' },
      { id: 's14_mengxinyi',   baseName: '孟新艺', en: 'MENGXINGYI',  grade: '2014级', num: '9',  cardImg: './assets/gacha/cards/series14/s14_10_mengxinyi.webp',   accent: '#991B1B' },
      { id: 's14_jinminyu',    baseName: '金岷骏', en: 'JINGMINGJUN', grade: '2014级', num: '77', cardImg: './assets/gacha/cards/series14/s14_11_jinminyu.webp',    accent: '#EAB308' },
      { id: 's14_fanyuchu',    baseName: '樊禹初', en: 'FANYUCHU',    grade: '2014级', num: '29', cardImg: './assets/gacha/cards/series14/s14_12_fanyuchu.webp',    accent: '#8B5CF6' },
      { id: 's14_tianjunming', baseName: '田峻铭', en: 'TIANJUNMING', grade: '2014级', num: '8',  cardImg: './assets/gacha/cards/series14/s14_13_tianjunming.webp', accent: '#F59E0B' },
      { id: 's14_chenyile',    baseName: '陈奕乐', en: 'CHENYILE',    grade: '2014级', num: '18', cardImg: './assets/gacha/cards/series14/s14_14_chenyile.webp',    accent: '#D97706' },
    ],
  },
  {
    id: 'series_0910',
    shortTag: '09-10级',
    name: '09-10级小将纪念典藏卡',
    subtitle: '共 14 张',
    badge: '共 14 张',
    status: 'ready',
    packFrontImg: './assets/gacha/packs/series0910/pack_front.webp',
    packBackImg: './assets/gacha/packs/series0910/pack_back.webp',
    backImg: SERIES0910_BACK,
    accentColor: '#3B82F6',
    glowColor: '#93C5FD',
    cards: [
      { id: 's0910_wangchangyu',  baseName: '王昌宇', en: 'WANGCHANGYU',  grade: '2010级', num: '1',  cardImg: './assets/gacha/cards/series0910/s0910_01_wangchangyu.webp',  accent: '#8B5CF6' },
      { id: 's0910_zhaosongyuan', baseName: '赵松源', en: 'ZHAOSONGYUAN', grade: '2009级', num: '9',  cardImg: './assets/gacha/cards/series0910/s0910_02_zhaosongyuan.webp', accent: '#84CC16' },
      { id: 's0910_huangzijie',   baseName: '黄子杰', en: 'HUANGZIJIE',   grade: '2009级', num: '12', cardImg: './assets/gacha/cards/series0910/s0910_03_huangzijie.webp',   accent: '#F59E0B' },
      { id: 's0910_wanxiang',     baseName: '万项',   en: 'WAN XIANG',    grade: '2009级', num: '10', cardImg: './assets/gacha/cards/series0910/s0910_04_wanxiang.webp',     accent: '#2563EB' },
      { id: 's0910_langdacheng',  baseName: '郎达成', en: 'LANGDACHENG',  grade: '2010级', num: '11', cardImg: './assets/gacha/cards/series0910/s0910_05_langdacheng.webp',  accent: '#16A34A' },
      { id: 's0910_liukaiyuan',   baseName: '刘凯源', en: 'LIUKAIYUAN',   grade: '2010级', num: '7',  cardImg: './assets/gacha/cards/series0910/s0910_06_liukaiyuan.webp',   accent: '#A855F7' },
      { id: 's0910_zhanglindong', baseName: '张林峒', en: 'ZHANGLINDONG', grade: '2010级', num: '6',  cardImg: './assets/gacha/cards/series0910/s0910_07_zhanglindong.webp', accent: '#0D9488' },
      { id: 's0910_lyumengyang',  baseName: '吕孟洋', en: 'LYUMENGYANG',  grade: '2009级', num: '7',  cardImg: './assets/gacha/cards/series0910/s0910_08_lyumengyang.webp',  accent: '#1D4ED8' },
      { id: 's0910_lvmengzhou',   baseName: '吕孟洲', en: 'LVMENGZHOU',   grade: '2009级', num: '3',  cardImg: './assets/gacha/cards/series0910/s0910_09_lvmengzhou.webp',   accent: '#DC2626' },
      { id: 's0910_lidongchen',   baseName: '李东辰', en: 'LIDONGCHEN',   grade: '2010级', num: '17', cardImg: './assets/gacha/cards/series0910/s0910_10_lidongchen.webp',   accent: '#DB2777' },
      { id: 's0910_liyouan',      baseName: '李佑安', en: 'LIYOUAN',      grade: '2010级', num: '20', cardImg: './assets/gacha/cards/series0910/s0910_11_liyouan.webp',      accent: '#0891B2' },
      { id: 's0910_wangxiuhao',   baseName: '汪修昊', en: 'WANGXIUHAO',   grade: '2009级', num: '10', cardImg: './assets/gacha/cards/series0910/s0910_12_wangxiuhao.webp',   accent: '#D97706' },
      { id: 's0910_lihaoyan',     baseName: '李昊炎', en: 'LIHAOYAN',     grade: '2012级', num: '8',  cardImg: './assets/gacha/cards/series0910/s0910_13_lihaoyan.webp',     accent: '#EA580C' },
      { id: 's0910_kuangzhaolei', baseName: '邝兆镭', en: 'KUANGZHAOLEI', grade: '2009级', num: '11', cardImg: './assets/gacha/cards/series0910/s0910_14_kuangzhaolei.webp', accent: '#2563EB' },
    ],
  },
];

// 统计跨系列重名：重复的人物名统一格式化为「系列名-人物名」
const baseNameCounts = new Map();
RAW_PACKS.forEach((p) => {
  p.cards.forEach((c) => {
    baseNameCounts.set(c.baseName, (baseNameCounts.get(c.baseName) || 0) + 1);
  });
});

export const CARD_PACKS = RAW_PACKS.map((p) => {
  const cards = p.cards.map((c) => {
    const duplicated = (baseNameCounts.get(c.baseName) || 0) > 1;
    return {
      ...c,
      packId: p.id,
      seriesName: p.name,
      backImg: c.backImg || p.backImg,
      name: duplicated ? `${p.shortTag}-${c.baseName}` : c.baseName,
      displayName: duplicated ? `${p.shortTag}-${c.baseName}` : c.baseName,
    };
  });
  return {
    ...p,
    plannedCardSlots: cards.length,
    cards,
  };
});

export const ANIMAL_SERIES_CARDS = CARD_PACKS[0].cards;
export const ALL_GACHA_CARDS = CARD_PACKS.flatMap((p) => p.cards);

export function getPackById(packId) {
  return CARD_PACKS.find((p) => p.id === packId) || CARD_PACKS[0];
}

export function getEffectiveCardsForPack(packId) {
  const pack = getPackById(packId);
  if (pack.cards && pack.cards.length > 0) return pack.cards;
  return ANIMAL_SERIES_CARDS;
}
