// The programme follows the order of the seven entries in the museum brief.
// Targets name real objects in the diorama; the same actions are available by keyboard.
export const programme = [
  {
    year: 2021, edition: '首届', title: '小将红队夺冠', slogan: '首届启航，少年登顶',
    score: '4 : 1', scoreLabel: '决赛全场', props: ['goal','ball','cup','one','two'],
    actions: [
      ['ball','goal','决赛进球'], ['one','mvp','邝兆镭领奖'], ['cup','shine','点亮冠军杯'],
    ],
  }, {
    year: 2022, edition: '第二届', title: '点球决胜，小将获亚军', slogan: '点球憾负，虽败犹荣',
    score: '1 : 1', scoreLabel: '常规时间', props: ['goal','ball','spot','one','two','penaltyBoard'],
    actions: [
      ['spot','penalties','点球大战'], ['one','salute','赛后致意'], ['board','scores','回看比分'],
    ],
  }, {
    year: 2023, edition: '第三届', title: '小将逆转夺冠', slogan: '逆风翻盘，逆转称王',
    score: '2 : 1', scoreLabel: '逆转夺冠', props: ['goal','ball','one','two','cup'],
    actions: [
      ['one','equalise','唐华健扳平'], ['two','winner','杨皓焜制胜'], ['cup','lift','升起冠军杯'],
    ],
  }, {
    year: 2024, edition: '落户苏州', title: '总决赛永久落户苏州工业园区', slogan: '扎根苏州，长久赴约',
    score: '苏 州', scoreLabel: '总决赛永久落户', props: ['desk','stadium','logo'],
    actions: [
      ['desk','sign','签约仪式'], ['stadium','lights','点亮奥体'], ['logo','timeline','赛事时间线'],
    ],
  }, {
    year: 2024, edition: '第四届', title: '决赛现场超过一万人', slogan: '万人赴约，赛场沸腾',
    score: '10,000+', scoreLabel: '决赛现场观众', props: ['crowd','goal','medal'],
    actions: [
      ['crowd','wave','看台人浪'], ['medal','bronze','转动季军奖牌'], ['goal','info','决赛信息'],
    ],
  }, {
    year: 2025, edition: '第五届', title: '2012/2013 级混编 A 队夺冠', slogan: '锋领少年，大胜夺冠',
    score: '5 : 0', scoreLabel: '新建元2034杯 · 决赛', props: ['goal','ball','cup','one','two','three'],
    actions: [
      ['one','coach','李玮锋执教'], ['ball','highlights','五球集锦'], ['cup','teamLift','全队捧杯'],
    ],
  }, {
    year: 2026, edition: '第六届', title: '128 队参赛，决赛到场超三万', slogan: '三万目光，梦想同频',
    score: '30,000+', scoreLabel: '128 支参赛队', props: ['crowd','rome','one','scarf'],
    actions: [
      ['rome','romeLift','托起罗马奖杯'], ['one','message','少年寄语'], ['crowd','roar','全场欢呼'],
    ],
  },
];