import photo from '../assets/exhibit/recruit-2017-shanghai.jpg';

// 01 · 2017·08 · 一纸招募（中国足球小将 创队起点）
// 事实与照片：乐播足球（网易号）2017.08.31；项目成立于 2017 年 8 月。
// 同事件另有上海站看台照片（recruit-2017-shanghai-crowd.jpg）。
export const recruitStory = {
  title: '中国足球小将 2009 级\n一纸招募',
  date: '2017.08',
  accent: '招募',
  subtitle: '董路线上发布招募，首批 2009 级小将由此聚齐，共同启程',
  place: '中国',
  event: '一纸招募',
  source: '来源 · 乐播足球 2017.08.31',
  sourceUrl: 'https://www.163.com/dy/article/CT6F1Q8E0529A8UK.html',
  primaryAction: 'recruit',
  cues: { recruit: '点我翻开招募令' },
  replay: '再看集结',
  pages: [{
    kind: 'photo',
    img: photo,
    tab: '起点',
    alt: '2017年8月，董路与中国足球小将的小球员及家长在场边交流',
    caption: '2017年8月，董路与小将们在一起',
    credit: '图源 · 乐播足球（网易号）',
    heading: '从一纸招募开始',
    body: [
      '2017 年 8 月，足球评论员董路决定发起中国足球小将项目。他把目光放在 8 至 10 岁的孩子身上，希望让青少年比赛被更多人看见。',
      '8 月 27 日，巡回赛首站在上海打响。现场来了三四百名观众，五个机位直播；赛后观众走进场内，拉着七八岁的孩子合影交流。',
      '这是中国足球小将的第一站比赛，场上那批七八岁的孩子，是第一批 2009 级小将。',
    ],
  }],
};
