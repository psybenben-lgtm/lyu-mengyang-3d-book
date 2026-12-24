// The game stages a single kick. The reader reports the result of the full shootout.
export const bravaStory = {
  title: '中国足球小将 2018 级\n西班牙 Brava\u00a0杯九战全胜夺冠',
  accent: '夺冠',
  subtitle: '乔治坐上队友的肩头，挥起蓝色球衣。',
  date: '2026.09.13',
  place: '西班牙',
  event: 'Brava 杯',
  source: '赛况来源 · 中国足球小将资料站',
  sourceUrl: 'https://www.xiaojiangfc.com/events/brava-2026/index.html',
  primaryAction: 'george',
  cueAbove: true,
  cues: { george: '点乔治射门' },
  replay: '再看射门',
  pages: [
    {
      kind: 'photo',
      img: './stickers/brava-shoulders.png',
      alt: '乔治坐在队友肩上，一手举起蓝色球衣，一手拉着五星红旗',
      caption: '赢了！乔治在队友肩上挥起球衣',
      tab: '庆祝',
      heading: '球场上，乔治被高高举起',
      body: [
        '点球大战结束了。队友把乔治扛上肩头，他一手挥着蓝色球衣，一手拉着五星红旗。',
        '这是中国足球小将 2018 级在西班牙 Brava 杯的第九场胜利。从第一场到决赛，他们一场都没输。',
      ],
    },
    {
      kind: 'photo',
      img: './stickers/brava-cup.png',
      alt: '戴着绿色队长袖标的小球员和队友一起庆祝，双手高举银色奖杯',
      caption: '九战全胜，小将们捧起冠军奖杯',
      tab: '决赛',
      heading: '从 2 比 2 到捧起奖杯',
      body: [
        '决赛对手是西班牙的科尔内利亚队。乔治连过四人，打进第一球。连峻泽又进一球，对手随后把比分追到 2 比 2。',
        '常规时间没分出胜负，双方轮流罚点球。小将们罚进三球，对手罚进两球。总比分 5 比 4，冠军到手！',
      ],
    },
    {
      kind: 'photo',
      img: './stickers/brava-mvp.png',
      alt: '韩承均身穿蓝色球衣，手捧金靴奖杯和 MVP 奖牌',
      caption: '乔治拿下金靴和最有价值球员奖',
      tab: '乔治',
      heading: '九场比赛，十七个进球',
      body: [
        '队友们叫他“乔治”，他叫韩承均。这届比赛，他在九场球里一共打进了 17 球。',
        '颁奖时，乔治带回了两份荣誉。进球最多的他拿到了金靴奖，还当选了本届赛事的最有价值球员（MVP）。',
      ],
      credit: '球员数据 · 深圳新闻网',
    },
  ],
};
