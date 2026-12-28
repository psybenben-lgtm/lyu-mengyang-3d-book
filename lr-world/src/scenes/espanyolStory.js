import photo from '../assets/exhibit/espanyol-lyu.jpg';

// 14 · 2026·09 · 吕孟洋加盟西班牙人
// 事实来源：皇家西班牙人俱乐部官方中文公告 2026.09.15；照片同源。
// 官方另有一张手持球衣照片（espanyol-lyu-shirt.jpg）；本页单图版式同 03，未使用。
export const espanyolStory = {
  title: '中国足球小将 2009 级\n吕孟洋加盟西班牙人',
  date: '2026.09.15',
  accent: '加盟',
  subtitle: '吕孟洋加盟西班牙人青年B队，成为鹦鹉军团新援。',
  place: '西班牙',
  event: '西班牙人青年B队',
  source: '来源 · 皇家西班牙人俱乐部官方 2026.09.15',
  sourceUrl: 'https://campaigns.rcdespanyol.com/cn/new-cn/%e5%90%95%e5%ad%9f%e6%b4%8b%ef%bc%8c%e9%b9%a6%e9%b9%89%e5%86%9b%e5%9b%a2%ef%bc%81/20759',
  primaryAction: 'outfit',
  cues: { outfit: '点我看换装' },
  replay: '再看换装',
  pages: [{
    kind: 'photo',
    img: photo,
    tab: '官宣',
    alt: '吕孟洋身穿西班牙人蓝白条纹球衣，在俱乐部队徽前双臂交叉留影',
    caption: '吕孟洋身穿西班牙人球衣留影',
    credit: '图源 · 皇家西班牙人俱乐部官方',
    heading: '从欧罗巴到西班牙人',
    body: [
      '西班牙人俱乐部与吕孟洋达成协议，这位 2009 年出生的中国球员从欧罗巴体育会转会加盟，将加入维克托・桑切斯执教的青年 B 队。',
      '吕孟洋出生于江苏徐州，目前定居巴塞罗那，司职边锋，也能出任前腰。他 14 岁到西班牙，先在奥斯皮塔莱特 U16B，后到欧罗巴 U19B；今年 8 月的马德里 Best 杯，他在对巴萨 U18 的比赛里左脚低射破门，四场比赛 1 个进球、3 次助攻。',
    ],
  }],
};
