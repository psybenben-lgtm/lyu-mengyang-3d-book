// 2027 新队徽投票广场 · 精简五套队徽文案、醒狮 IP 与 20 张样机映射（对齐 03_队徽文案与产品图.json）
export const PLAZA_DB = {
  name: '2027 新队徽投票广场',
  title: {
    overview: '品牌馆',
    eyebrow: '足球小将十周年队徽投票',
    heading: '2027 新队徽投票广场',
    hint: '点队徽试穿，确认后投票。',
  },
  ip: {
    name: '醒狮小将',
    summary: '从队徽中走出的少年主将，戴上战盔，披着红蓝披风迎战。',
    points: [
      ['赤焰红缨', '和盔缨醒狮同源。'],
      ['V 形护额', '蓝色折角和上扬的卷眉呼应。'],
      ['红蓝披风', '外蓝内红，沿用品牌配色。'],
    ],
  },
  partners: [
    '比亚迪',
    '农夫山泉',
    '白象',
    '伊利',
    '诺特兰德',
    '袋鼠妈妈',
    '阿什利塔',
    '南孚电池',
    '荣耀',
    '有梗的体育',
  ],
  choices: [
    {
      index: 0,
      id: '01',
      name: '盔缨醒狮',
      kit: '战盔宝蓝',
      summary: '醒狮戴上少年将领的战盔，红缨扬出盾框，像是下一秒就要冲上球场。',
      points: [
        ['红盔缨', '取自少年将领的战盔，和醒狮小将呼应。'],
        ['V 形护额', '深蓝折角收紧眉眼，V 也代表胜利。'],
        ['破框轮廓', '红缨与鬃毛跳出盾框，狮首向前探出。'],
      ],
      gallery: [
        { kind: 'brand', label: '品牌展示' },
        { kind: 'jersey', label: '主场球衣' },
        { kind: 'ball', label: '比赛足球' },
        { kind: 'pin', label: '金属徽章' },
      ],
    },
    {
      index: 1,
      id: '02',
      name: '烈焰醒狮',
      kit: '曜石黑',
      summary: '从额前的金珠到身后的焰尾，整枚队徽像一头迎风冲刺的醒狮。',
      points: [
        ['额前金珠', '一抹亮金让视线先落在醒狮眉心。'],
        ['火焰鬃毛', '鬃毛向后翻卷，带出迎风冲刺的速度。'],
        ['焰尾收尖', '底部火焰环抱字标，收成盾尖。'],
      ],
      gallery: [
        { kind: 'brand', label: '品牌展示' },
        { kind: 'jersey', label: '主场球衣' },
        { kind: 'ball', label: '比赛足球' },
        { kind: 'pin', label: '金属徽章' },
      ],
    },
    {
      index: 2,
      id: '03',
      name: '墨金骁狮',
      kit: '深森绿',
      summary: '初代队徽里的足球少年继续向前跑，身后的金狮守着他奔向下一场比赛。',
      points: [
        ['金狮侧影', '狮首在后，给前方的少年留出位置。'],
        ['少年剪影', '保留初代踢球动作，让每个孩子都能代入。'],
        ['墨绿配金', '深绿取自球场，香槟金勾出人和狮的轮廓。'],
      ],
      gallery: [
        { kind: 'brand', label: '品牌展示' },
        { kind: 'jersey', label: '主场球衣' },
        { kind: 'ball', label: '比赛足球' },
        { kind: 'pin', label: '金属徽章' },
      ],
    },
    {
      index: 3,
      id: '04',
      name: '紫金飞将',
      kit: '皇室紫',
      summary: '足球少年戴上醒狮战盔，在紫金盾牌里跃起，迎球凌空抽射。',
      points: [
        ['醒狮战盔', '把醒狮戴在少年头上，让两种形象合为一体。'],
        ['凌空抽射', '从抬起的球鞋到右上方的足球，动作沿对角线展开。'],
        ['紫金盾边', '双层金边围住深紫底色，衬出跃起的身影。'],
      ],
      gallery: [
        { kind: 'brand', label: '品牌展示' },
        { kind: 'jersey', label: '主场球衣' },
        { kind: 'ball', label: '比赛足球' },
        { kind: 'pin', label: '金属徽章' },
      ],
    },
    {
      index: 4,
      id: '05',
      name: '曜蓝金将',
      kit: '午夜蓝',
      summary: '白衣少年在金狮身前带球，午夜蓝的底色让这一刻显得沉着而专注。',
      points: [
        ['白衣少年', '留白的身影延续初代队徽里的盘带动作。'],
        ['金狮护阵', '后方的金狮注视前场，与少年的动作一静一动。'],
        ['曜蓝配金', '用午夜蓝和香槟金区分轮廓，保留清晰的层次。'],
      ],
      gallery: [
        { kind: 'brand', label: '品牌展示' },
        { kind: 'jersey', label: '主场球衣' },
        { kind: 'ball', label: '比赛足球' },
        { kind: 'pin', label: '金属徽章' },
      ],
    },
  ],
};

export function buildGalleryUrlList(baseDir = './assets/gallery') {
  const clean = baseDir.replace(/\/+$/, '');
  const list = [`${clean}/ip.jpg`];
  for (let c = 1; c <= 5; c++) {
    for (let k = 1; k <= 4; k++) {
      list.push(`${clean}/design-${c}-${k}.jpg`);
    }
  }
  return list;
}
