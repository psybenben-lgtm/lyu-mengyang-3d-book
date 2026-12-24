export const SURF_MEDAL = { id:'surf_salou_2026', name:'冲浪杯冠军奖章', category:'souvenir' };

// Match photo: https://zjnews.zjol.com.cn/zjnews/202612/t20261206_32071801.shtml?v=1.0
// Presentation: https://www.sina.cn/news/detail/5370673973166526.html
export const surfCupStory = {
  title:'中国女足小将 U12\n西班牙冲浪杯夺冠',
  date:'2026.11.29', accent:'夺冠',
  subtitle:'组队才三个月，第一次出国比赛就捧回冠军。',
  place:'西班牙 · 萨洛', event:'SURF CUP',
  primaryAction:'final', cues:{final:'点我看决赛'}, replay:'再看决赛',
  source:'赛况 · 新浪看点', sourceUrl:'https://kandian.sina.cn/article_7879923918_1d5ae18ce02001loyv.html',
  pages:[
    {
      kind:'photo', tab:'扳平', img:'./stickers/surf-salou-shi.jpg',
      alt:'在西班牙比赛的石梦琪身穿红色球衣，正准备起脚踢球',
      caption:'石梦琪在西班牙的比赛中', credit:'图 · 浙江在线（受访者供图）',
      heading:'还剩最后一分钟',
      body:[
        '这是女足小将第一次出国比赛。决赛对阵阿森纳女足梯队，眼看就要吹终场哨了，姑娘们还以 0 比 1 落后。',
        '第 49 分钟，队友把球传给石梦琪。她停好球，起脚远射，球进了！比分追到 1 比 1，冠军要靠点球来决定。',
      ],
    },
    {
      kind:'photo', tab:'夺冠', img:'./stickers/surf-salou-team.jpg',
      alt:'中国女足小将在萨洛的颁奖台上展开五星红旗，和金色奖杯合影',
      caption:'女足小将在萨洛捧杯', credit:'图 · 微博 @女足小将CFG',
      heading:'五次主罚，五次命中',
      body:[
        '点球大战第一轮，门将周雨诺扑出了对方的射门。轮到小将们主罚，姑娘们一脚都没丢。',
        '队长张苗倩踢进制胜球，点球大战定格在 5 比 3。组队才三个月，姑娘们就在西班牙萨洛捧起了 U12 女童组冠军奖杯。',
      ],
    },
  ],
};

// A wave curling around the rising sun, shared by the award flight and the bag.
export function surfMedalArt(){
  const c=document.createElement('canvas'); c.width=c.height=360;
  const p=c.getContext('2d');
  p.lineJoin='round';
  function seal(path,color,outline='#714328',weight=5){
    p.fillStyle=color;p.fill(path);
    p.lineWidth=weight;p.strokeStyle=outline;p.stroke(path);
  }
  function disc(x,y,r,...args){
    const path=new Path2D();path.arc(x,y,r,0,Math.PI*2);seal(path,...args);
  }
  seal(new Path2D('M60 20H142L222 136L147 173Z'),'#347894');
  seal(new Path2D('M300 20H218L138 136L213 173Z'),'#df6452');
  disc(180,208,132,'#ef9c37');
  disc(180,198,130,'#ffe592');
  disc(180,198,110,'#ffedba','#e69f3e',6);
  disc(209,163,47,'#ffa53d','#ffa53d',1);
  seal(new Path2D('M77 220Q114 225 138 181 Q168 119 213 153 Q172 146 183 189 Q214 251 286 211 Q273 282 178 300 Q92 284 77 220 Z'),'#299aa8','#1f6177');
  seal(new Path2D('M82 224Q130 250 168 188 Q146 268 94 245Z'),'#f9ffff','#f9ffff',2);
  p.fillStyle='#fffcec';p.font='900 34px Arial';p.textAlign='center';p.fillText('U12',187,270);
  return c;
}
