import * as THREE from 'three';
import { canvasTexture } from '../textures.js';
import { programme } from './cup2034Program.js';

const verbs=[
  ['划球射门','邝兆镭 · 领奖','转动金杯'],['在点球点主罚','向看台致意','回看比分'],
  ['唐华健 · 扳平','杨皓焜 · 制胜','举起金杯'],['划过文件签约','点亮奥体','回看六届赛事'],
  ['拍看台助威','转动奖牌','本届赛况'],['跟教练跑位','决赛五球','一起捧杯'],
  ['托起罗马奖杯','扎西次旺 · 寄语','拍看台助威'],
];
function print(g,w,h,draw,pixels=640){
  const c=document.createElement('canvas');c.width=pixels;c.height=Math.max(96,Math.round(pixels*h/w));
  draw(c.getContext('2d'),c.width,c.height);
  const mat=new THREE.MeshBasicMaterial({map:canvasTexture(c),transparent:true,depthWrite:false,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-2});
  const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),mat);m.rotation.x=-Math.PI/2;m.renderOrder=3;g.add(m);return m;
}
function text(c,str,x,y,font,ink,align='left',max){
  c.font=font;c.fillStyle=ink;c.textAlign=align;c.textBaseline='middle';c.fillText(str,x,y,max);
}
export function markPitch(g,index,anchors,actors){
  const ch=programme[index];
  return ch.actions.map(([name],i)=>{
    const a=anchors[name]||actors[['one','two','three'].indexOf(name)];if(!a)return;
    const m=print(g,2.40,.47,(c,w,h)=>{
      c.shadowColor='rgba(19,39,34,.6)';c.shadowBlur=5;c.shadowOffsetY=2;
      text(c,verbs[index][i],w/2,h*.49,'bold '+h*.64+'px "Microsoft YaHei",sans-serif','#fff4cc','center',w*.94);
    });
    const delta=name==='board'?-1.12:name==='crowd'?1.02:name==='spot'?.78:.61;
    m.position.set(a[0],.073,a[1]+delta);
    if(index===0&&name==='one')m.position.set(-3.10,.073,.68);
    if(index===0&&name==='ball')m.position.set(-.89,.073,1.79);
    if(index===1&&name==='one')m.position.set(-.24,.073,2.19);
    if(index===1&&name==='spot')m.position.set(1.84,.073,1.56);
    if(name==='board')m.position.set(a[0]+.06,.073,a[1]+.44);
    return m;
  });
}