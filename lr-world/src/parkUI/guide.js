
import './park.css';
const icons=import.meta.glob('./*.webp',{eager:true,query:'?url',import:'default'});
export const icon = name => icons[`./${name}.webp`];
export const districts = [
 ['entrance','入园站','入园欢迎站','gate','在欢迎站挑选一位小将，和他一起逛乐园。'],
 ['gacha','抽卡','星光抽卡台','packs','选一包喜欢的球星卡，沿虚线撕开。抽卡券可以从任务里领。'],
 ['stadium_2034','2034杯','2034杯 · 成长看台','football','目前收录了 2021 首届与 2026 第六届，切换年份翻开相册看故事。'],
 ['recruit','远征','远征列车','train','从首次招募出发，左右切换八个站点，点开故事册看比赛。'],
 ['trophy_gallery','荣耀台','荣耀纪念台','cup','记录了小将夺冠时刻获得的奖杯，走近欣赏吧。'],
 ['brand_reserved','品牌馆','小将品牌馆','ballot','这里有并肩战斗的伙伴，也能为新 logo 投出宝贵一票。'],
 ['sea_bay','码头','出海码头','light','放空发呆的好地方，象征小将要驶向的前方。'],
 ['dream_space','军工营','军工造梦营','tent','走近帐篷，逛逛联名货架。点商品就能看细节。'],
].map(([id,short,name,art,tip],i)=>({id,short,name,art,tip,num:String(i+1).padStart(2,'0')}));
export function guideMarkup(list){
 return `<section class="pk-guide" hidden aria-label="全园导览">
 <div class="pk-heading"><strong>全园导览</strong><button class="pk-pick" data-guide="pick">选小将</button><button data-guide="close" aria-label="关闭导览">×</button></div>
 <div class="pk-grid">${list.map(d=>`<button data-dist="${d.id}" class="dock-btn"><img src="${icon(d.art)}" alt="">${d.name}</button>`).join('')}</div>
 <div class="pk-actions"><button data-guide="tour">逐站介绍</button><button data-guide="map">小地图</button><button data-guide="intro">入园指引</button></div></section>
 <aside class="pk-tour" hidden aria-label="逐站介绍">
   <div class="pk-heading">
     <img alt=""><strong aria-live="polite"></strong>
     <small></small>
     <button data-guide="close" aria-label="结束介绍">×</button>
   </div>
   <p></p>
   <div class="pk-playback">
     <button data-guide="pause" aria-label="暂停导览" aria-pressed="false">暂停</button>
     <div class="pk-track" aria-hidden="true"><i></i></div>
   </div>
   <div class="pk-actions">
     <button data-guide="prev">上一站</button>
     <button data-guide="next">下一站</button>
     <button data-guide="go">去看看</button>
   </div>
 </aside>`;
}

const tourActions = {
  entrance:'选小将', gacha:'去抽卡', stadium_2034:'看赛历', recruit:'看故事',
  trophy_gallery:'看荣誉', brand_reserved:'去投票', sea_bay:'去码头', dream_space:'逛货架',
};

export function bindGuide(hud,list,actions){
 const menu=hud.querySelector('.pk-guide'),tour=hud.querySelector('.pk-tour');
 const trigger=hud.querySelector('#pk-guide-btn');
 const pause=tour.querySelector('[data-guide=pause]');
 const track=tour.querySelector('.pk-track i');
 const route=actions.expedition || [];
 let index=0, map=false, shot=0, paused=false, hold=0, progress=-1;

 function setPaused(value) {
   paused=value;
   pause.textContent=paused?'继续':'暂停';
   pause.setAttribute('aria-label',paused?'继续导览':'暂停导览');
   pause.setAttribute('aria-pressed',String(paused));
 }
 function close(){
   const touring=!tour.hidden;
   menu.hidden=tour.hidden=true;
   if (touring) {
     setPaused(false);
     actions.endTour?.();
   }
   trigger.setAttribute('aria-expanded','false');
   document.body.removeAttribute('data-tour');
   if(map){ map=false; actions.map(false); }
 }
 function shotCount(id) {
   if (id==='recruit') return Math.max(1,route.length);
   return id==='entrance'?2:1;
 }
 function holdSeconds(id) {
   if (id==='recruit' && route.length) return 1.25;
   if (id==='entrance') return shot===0?1.65:4;
   return 3.8;
 }
 function shotProgress(id,fraction) {
   if(id==='entrance') return shot===0 ? .3*fraction : .3+.7*fraction;
   return (shot+fraction)/shotCount(id);
 }
 function drawProgress(ratio) {
   const value=Math.round(100*ratio);
   if(progress===value) return;
   progress=value;
   track.style.width=value+'%';
 }
 function present(){
   const d=list[index];
   const item=d.id==='recruit'?route[shot]:null;
   hold=0;
   let text=d.tip;
   if(d.id==='entrance') text='想和谁一起逛？点「选小将」，再点场上的搭档，确认出发。';
   if(item) text='第 '+(shot+1)+' 幕 · '+item.title;
   tour.querySelector('p').textContent=text;
   drawProgress(shotProgress(d.id,0));
   actions.frame?.(d.id,tour,shot,item?.id);
 }
 function visit(i){
   if(tour.hidden){
     close();
     setPaused(false);
     actions.overview();
   }
   index=(i+list.length)%list.length;
   shot=0;
   const d=list[index];
   tour.hidden=false;
   document.body.dataset.tour=d.id;
   tour.querySelector('strong').textContent=d.id==='stadium_2034'?d.short:d.name;
   tour.querySelector('small').textContent=(index+1)+' / '+list.length;
   tour.querySelector('img').src=icon(d.art);
   tour.querySelector('[data-guide=next]').textContent=index===list.length-1?'逛完了':'下一站';
   tour.querySelector('[data-guide=go]').textContent=tourActions[d.id] || '去看看';
   present();
 }
 function next(){ if(index===list.length-1) close(); else visit(index+1); }

 // Use the render clock. A slow camera move or a background tab never eats into reading time.
 function tick(dt,settled){
   if(tour.hidden || paused || document.hidden || !settled) return;
   const id=list[index].id, duration=holdSeconds(id), count=shotCount(id);
   hold+=dt;
   drawProgress(shotProgress(id,Math.min(1,hold/duration)));
   if(hold<duration) return;
   if(shot+1<count) { shot++; present(); }
   else next();
 }
 function go(){
   const id=list[index].id;
   const dest=id==='recruit' ? route[shot]?.id || id : id;
   close();
   if(id==='entrance') actions.pick();
   else actions.jump(dest);
 }
 const open=()=>!menu.hidden||!tour.hidden||map;
 trigger.onclick=()=>{
   const was=open();
   close();
   actions.prepare();
   menu.querySelector('[data-guide=tour]').textContent = actions.offerFirstTour?.() ? '新手导览' : '逐站介绍';
   menu.hidden=was;
   trigger.setAttribute('aria-expanded',String(!was));
 };
 const commands={
   close,go,
   next:()=>{setPaused(false);next();},
   prev:()=>{setPaused(false);visit(index-1);},
   pause:()=>setPaused(!paused),
   pick:()=>{close();actions.pick()},
   tour:()=>{ if(actions.offerFirstTour?.()){close();actions.onFirstTour();} else visit(0); },
   intro:()=>{close();actions.intro()},
   map:()=>{close();map=true;actions.map(true)}
 };
 hud.querySelectorAll('[data-guide]').forEach(b=>b.onclick=()=>commands[b.dataset.guide]());
 document.addEventListener('pointerdown',e=>{
   if(!open() || e.target.closest('.pk-guide,.pk-tour,#pk-guide-btn,.minimap-wrap')) return;
   if(!tour.hidden && e.target.closest('canvas')) e.stopPropagation();
   close();
 },true);
 return {close,open,visit,tick,paused:()=>paused};
}
