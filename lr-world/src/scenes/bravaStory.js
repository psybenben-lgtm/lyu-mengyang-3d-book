// The game stages a single kick. The reader reports the result of the full shootout.
export const bravaStory = {
  title: '中国足球小将 2018 级\n西班牙 Brava\u00a0杯九战全胜夺冠',
  accent: '夺冠',
  subtitle: '乔治坐上李昊炎的肩头，挥起蓝色球衣。',
  date: '2026.09.13',
  place: '西班牙',
  event: 'Brava 杯',
  primaryAction: 'george',
  cueAbove: true,
  cues: { george: '点乔治射门' },
  replay: '再看射门',
  pages: [
    {
      kind: 'photo',
      img: './stickers/brava-shoulders.png',
      alt: '乔治坐在李昊炎肩上，一手举起蓝色球衣，一手拉着五星红旗',
      caption: '赢了！乔治在李昊炎肩上挥起球衣',
      tab: '庆祝',
      heading: '球场上，乔治被高高举起',
      body: [
        '决赛的对手是科尔内利亚，球队老板是梅西。乔治长途奔袭，连过四个人，打进全场第一球。之后他创造了一个点球，自己主罚，被对方门将扑出。队友连峻泽再进一球，小将一度 2 比 0 领先，科尔内利亚连追两球，常规时间 2 比 2。',
        '点球大战，对方第一个主罚的队员踢中门柱，小将这边的球全部罚进。点球 3 比 2，总比分 5 比 4。',
        '九场球，乔治打进 17 个，最佳射手和 MVP 都归他。这支队伍平均年龄 8 岁，九战全胜。',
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
    },
  ],
};
