// PORTA 双冠事件内容（史实已核验，来源见 sourceUrl）
//
// 配图为联网检索到的真实现场照片，均来自自媒体平台，**授权状态未确认**：
//   porta_trophy.jpg     金杯特写，铭牌可读「PORTA FESTA U-10 CHAMPIONS」
//                        图源 · 今日头条用户贴文 https://www.toutiao.com/w/1878187761288260
//   porta_team_1004.jpg  10-04 团队合影（已裁掉图片自带的标题条与日期条）
//                        图源 · 抖音用户视频截图 https://www.douyin.com/video/7716807075637493221
// 猫爪手册要求「公开版本不要遗留待确认的图片」，正式发布前须换成已获授权的照片，
// 并同步更新 alt / caption / credit。
export const portaStory = {
  title: '中国足球小将 2016 级\n日本 PORTA FESTA ELITE 两天两冠',
  date: '2026.10.03',
  accent: '两天两冠',
  subtitle: '黄予韬制胜球，两场决赛都 1 比 0 胜 FC PORTA。',
  place: '日本 · 茨城县矢田部球场',
  event: 'PORTA FESTA ELITE',
  source: '赛况来源 · 三亚市人民政府网 2026.10.08',
  sourceUrl: 'https://www.sanya.gov.cn/sanyasite/syyw/202610/2af03a41107d4e5b9a19e33fc0778b71.shtml',
  primaryAction: 'shot',
  cues: { shot: '点我看射门' },
  replay: '再看射门',
  pages: [
    {
      kind: 'photo',
      img: './stickers/porta_trophy.jpg',
      alt: '一只手举着金色奖杯，底座铭牌写着 PORTA FESTA U-10 CHAMPIONS',
      caption: '冠军奖杯，底座铭牌写着 PORTA FESTA U-10 CHAMPIONS',
      credit: '图源 · 今日头条用户贴文（授权待确认）',
      tab: '决赛',
      heading: '一天四场，决赛一剑封喉',
      body: [
        '10 月 3 日，PORTA FESTA ELITE U10 秋季精英赛在日本茨城县矢田部球场开打。8 支球队分两个小组，中国足球小将是唯一的海外特邀队。',
        '小将们 3 比 0 胜柏太阳神、0 比 1 负横滨 FC、6 比 0 胜 FC85，以小组头名进入争冠组。决赛面对日本同年龄段全国冠军 FC PORTA，黄予韬下半场破门，1 比 0 拿下冠军。',
      ],
    },
    {
      kind: 'photo',
      img: './stickers/porta_team_1004.jpg',
      alt: '球场上，中国足球小将 2016 梯队与家长、教练合影，挥舞五星红旗，拉着应援横幅',
      caption: '10 月 4 日赛后合影，挥舞五星红旗',
      credit: '图源 · 抖音用户视频截图（授权待确认）',
      tab: '次日',
      heading: '第二天，再赢一次同一个对手',
      body: [
        '10 月 4 日，队伍接着参加另一项赛事：0 比 0 平 Buddy SC 江东、1 比 0 胜鹿岛鹿角、2 比 1 胜仙台七夕，半决赛 6 比 0 再胜鹿岛鹿角。',
        '决赛再次遇到 FC PORTA，小将们又一次以 1 比 0 取胜。两天两场决赛，同一个对手，同一个比分。',
      ],
    },
  ],
};
