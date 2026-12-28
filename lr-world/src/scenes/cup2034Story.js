import { programme } from './cup2034Program.js';
import { ExhibitStory } from '../ui/exhibitStory.js';
import { CupPhoto, framePhoto } from './cup2034Photo.js';

// Local photos only. Research links stay in the handoff.
const byYear = {
  2021: {
    date:'04.30', heading:'64 支球队齐聚苏州',
    img:'./stickers/cup2034/opening-2021.jpg',
    frame:{ratio:2.17,align:'bottom'},
    alt:'傍晚的苏州奥体训练场，孩子们按队列坐在草坪上，中圈铺着彩色会徽。',
    caption:'首届开幕式，孩子们在中圈周围列队',
    credit:'董路频道开幕式录像 · FTV 足球频道',
    body:[
      '4 月 30 日，首届“2034 杯”在苏州开幕。来自全国 31 个省区市的 64 支球队，在奥体中心的室外训练场上列队。',
      '决赛当天，800 张门票卖光了，围栏外也站满了人。中国足球小将红队以 4 比 1 战胜深圳西班牙竞技，夺得首届冠军。'
    ]
  },
  2026: {
    date:'08.01', photoDate:'2026 年 · 苏州', heading:'31,289 人到场，刷新观赛纪录',
    img:'./stickers/cup2034/stands-2026.jpg',
    frame:{ratio:16/9,align:'top'},
    alt:'身穿红色球衣的球迷挤满看台，举起双手为孩子们加油。',
    caption:'第六届“2034 杯”看台上的球迷',
    credit:'“2034 杯”赛事官方供图 · 潮新闻',
    body:[
      '7 月 25 日，第六届“新建元 2034 杯”在苏州奥体中心主体育场开幕。当天，14,558 名观众到场。',
      '8 月 1 日，亚洲明星联队与杭州足管争夺冠军。五年前，首届决赛只有 800 张门票。这一晚，31,289 人坐上了看台。'
    ]
  }
};

export const cup2034Story = {
  title:'2034 杯全国小学生足球大会\n从训练场到三万人看台',
  date:'2021',endYear:'2026',accent:'三万人看台',
  subtitle:'首届，64 支球队在苏州集合。五年后，三万多人来看决赛。',
  place:'苏州',yearTabs:true,primaryAction:'play',cueAbove:true,
  minCueRadius:23,cues:{play:programme[0].cue},
  pages:programme.map(({year,edition})=>({
    ...byYear[year],kind:'photo',tab:String(year),
    chapter:year+'.'+byYear[year].date+' · '+edition
  }))
};

export class CupStory extends ExhibitStory {
  constructor(data){
    super(data);
    this.photo=new CupPhoto();
    this.viewer=this.photo.dialog;
    const figure=this.dialog.querySelector('figure');
    // This exhibit uses the year tabs and arrow buttons for every page turn.
    figure.onpointerdown=figure.onpointerup=figure.onpointercancel=null;
    const zoom=document.createElement('button');
    zoom.type='button';zoom.className='cup-zoom';zoom.textContent='看大图';
    figure.append(zoom);
    figure.onclick=()=>this.photo.open(this.data.pages[this.index]);
    this.dialog.addEventListener('close',()=>this.viewer.close());
  }
  get isOpen(){return super.isOpen||!!this.viewer?.open;}
  reset(){this.viewer?.close();super.reset();}
  keepsake(){
    if(!this.isOpen)this.photo.open(this.data.pages[0],true);
  }
  show(index){
    super.show(index);
    const page=this.data.pages[this.index];
    framePhoto(this.dialog.querySelector('figure img'),page);
    this.footer.hidden=false;
    this.footer.textContent='图片来源　'+page.credit;
    if(this.viewer.open)this.photo.show(page);
  }
}
