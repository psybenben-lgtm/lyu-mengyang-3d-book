import { programme } from './cup2034Program.js';

// Keep the album in programme order, with separate credits for the image and the match.
const byYear = {
  2021: {
    date: '05.04', heading: '在训练场上捧起第一座奖杯',
    alt: '首届赛事中，两队球员在夜场的球门前争抢',
    caption: '首届赛场，湘铝学校队的门前攻防',
    credit: '红网时刻 · 首届比赛画面', photoUrl: 'https://hn.rednet.cn/content/2021/05/10/9326010.html',
    source: '中国足球小将资料站', sourceUrl: 'https://www.xiaojiangfc.com/about/index.html',
    body: [
      '第一届 2034 杯，64 支球队来到苏州。孩子们在奥体中心的室外训练场踢球，观众就站在场边给他们加油。',
      '决赛中，中国足球小将红队以 4 比 1 战胜深圳西班牙竞技，赢下首届冠军。队长邝兆镭还拿到了最有价值球员奖。'
    ]
  },
  2022: {
    date: '07.30', heading: '又遇老对手，这次踢到了点球',
    alt: '夜幕下的第二届比赛，红衣球迷在场边看球',
    caption: '灯光亮起，球迷在场边等着进球',
    credit: '猫狗体育 Pro · 新浪体育', photoUrl: 'https://k.sina.cn/article_1304621502_4dc2f1be001012909.html?from=sports&subch=cnfootball',
    source: '第二届决赛报道', sourceUrl: 'https://k.sina.com.cn/article_1304621502_4dc2f1be001012909.html',
    body: [
      '一年后，站在决赛场上的又是中国足球小将和深圳西班牙竞技。终场哨响，比分停在 1 比 1，冠军得靠点球决定。',
      '球员们轮流走向点球点。小将们踢进了三球，对手踢进了五球。这一次，他们带着银牌离开苏州。'
    ]
  },
  2023: {
    date: '07.23', heading: '先追平，再反超',
    alt: '两名身穿红色球衣的中国足球小将伸手庆祝进球',
    caption: '杨皓焜和队友庆祝进球',
    credit: '新华社记者 李博 · 红网', photoUrl: 'https://sports.rednet.cn/content/646741/62/12905212.html',
    source: '直播吧 · 第三届决赛', sourceUrl: 'https://m.zhibo8.com/news/web/zuqiu/2023-07-23/64bd20c08e091native.htm',
    body: [
      '第三届决赛搬进了苏州奥体中心主体育场。面对长沙天马德馨园小学队，中国足球小将先丢了一球。',
      '唐华健把比分追成 1 比 1，杨皓焜又打进制胜球。终场比分 2 比 1，时隔两年，小将们再次捧起冠军奖杯。'
    ]
  },
  2024: {
    date: '07.20', heading: '一万多人，来看孩子们踢球',
    alt: '苏州奥体中心看台上的球迷起身挥手助威',
    caption: '第四届决赛，欢呼声从看台传来',
    credit: '苏州工业园区发布 · 澎湃新闻', photoUrl: 'https://www.thepaper.cn/newsDetail_forward_28144472',
    source: '苏州工业园区管委会', sourceUrl: 'https://www.sipac.gov.cn/szgyyq/mtjj/202407/fc91aaf5449c456e951694fa4978e2dc.shtml',
    body: [
      '这一年，2034 杯总决赛永久落户苏州工业园区。中国足球小将拿到季军，广州铭途和陕西师大附小闯进决赛。',
      '7 月 20 日晚上，超过一万人走进苏州奥体中心。看台上，两队的球迷挥着旗子，轮流为场上的孩子们加油。'
    ]
  },
  2025: {
    date: '07.26', heading: '两个年龄段，一起捧杯',
    alt: '红衣小将们站在第五届冠军拱门下，一起高举奖杯',
    caption: '混编 A 队在冠军拱门下举杯',
    credit: '苏州新时代文体会展集团', photoUrl: 'https://www.necse.cn/status/2025-07-30/129.html',
    source: '苏州工业园区管委会', sourceUrl: 'https://www.sipac.gov.cn/szgyyq/mtjj/202507/2d4c92541c9845309a2165580e79e9eb.shtml',
    body: [
      '这支小将 A 队里，既有 2012 年出生的孩子，也有 2013 年出生的孩子。他们一起闯进决赛，对手是北京梦之队。',
      '5 比 0，小将们一球没丢。终场哨响，现场的 12,786 名观众见证了中国足球小将第三次夺得 2034 杯冠军。'
    ]
  },
  2026: {
    date: '08.01', heading: '三万人的看台，给少年喝彩',
    alt: '第六届开幕式上，各队小球员沿着苏州奥体中心球场列队入场',
    caption: '第六届开幕式，小球员们列队入场',
    credit: '苏州工业园区发布 · 上观新闻', photoUrl: 'https://www.shobserver.cn/wx/detail.do?id=1150629',
    source: '苏州工业园区管委会', sourceUrl: 'https://www.sipac.gov.cn/szgyyq/dthg202608/202608/27777503700149ac8fee1d70d83faea3.shtml',
    body: [
      '从第一届的 64 支球队，到这一届的 128 支球队，来苏州参加总决赛的队伍翻了一倍。中国足球小将红队拿到了季军。',
      '8 月 1 日，三万多名观众来到苏州奥体中心，看亚洲明星联队和杭州足管争夺冠军。当年训练场边的加油声，如今响遍了整座体育场。'
    ]
  }
};

export const cup2034Story = {
  title: '2034 杯全国小学生足球大会\n中国足球小将的六届征程',
  date: '2021', endYear: '2026', accent: '六届征程',
  subtitle: '从训练场边的加油声，到三万人现场助威。',
  place: '苏州', yearTabs: true, primaryAction: 'play',
  cueAbove: true, minCueRadius: 22, cues: {play: programme[0].cue},
  pages: programme.map(({year,edition}) => ({
    ...byYear[year], kind:'photo', tab:String(year),
    chapter: year + '.' + byYear[year].date + ' · ' + edition,
    img: './stickers/cup2034/' + year + (year===2021 ? '.png' : '.jpg')
  }))
};
