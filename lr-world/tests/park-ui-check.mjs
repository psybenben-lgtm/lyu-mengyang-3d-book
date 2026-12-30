import assert from 'node:assert/strict';
globalThis.document={createElement:()=>({})};
const {PlayerStore}=await import('../src/services/playerStore.js');
import {ONBOARDING_TASK,ZONE04_EVENT_TASKS} from '../src/services/rewardTasks.js';
import {ZONE04_ORDER} from '../src/ui/exhibitNav.js';
let stored;
globalThis.localStorage={getItem:()=>stored,setItem:(_,v)=>{stored=v}};
const store=new PlayerStore();
await store.init();
const card={id:'test',name:'test',packId:'QA'};
const foil={key:'blue',rank:1};
const before=stored;
assert.equal((await store.drawPack(card,foil)).outcome,'preview');
assert.equal(stored,before);
assert.equal(store.getCollectedCardIds().size,0);
const reward=()=>store.grantExplorationTask(ONBOARDING_TASK.id,ONBOARDING_TASK.reward);
await Promise.all([reward(),reward()]);
assert.equal(store.getGachaTickets(),5);
const first=await Promise.allSettled([store.drawPack(card,foil),store.drawPack(card,foil)]);
assert.equal(first[0].value.outcome,'new');
assert.equal(first[1].status,'rejected');
assert.equal(store.getGachaTickets(),4);
for(let i=0;i<3;i++)assert.equal((await store.drawPack(card,{key:'gold',rank:3})).outcome,'repeat');
const next=new PlayerStore();
await next.init();
assert.equal(next.getGachaTickets(),1);
assert.equal(next.getStardust(),0);
assert.equal(next.profile.stats.gachaDraws,4);
assert.equal(next.getCollectedCardIds().size,1);
assert.equal(next.getCardCount('test'),4);
assert.equal(next.profile.inventory.find(x=>x.id==='card_test').meta.finish,'rare');
const original=JSON.stringify(next.profile);
localStorage.setItem=()=>{throw new Error('test failure')};
await assert.rejects(()=>next.drawPack({id:'second'},foil));
assert.equal(JSON.stringify(next.profile),original);
assert.deepEqual(ZONE04_ORDER.map(x=>x.id),ZONE04_EVENT_TASKS.map(x=>x.stageId));
console.log('PASS: trial, onboarding, double-click, duplicate, finish upgrade, reload, failed save, expedition route');
import {createQuestCenterUI} from '../src/ui/questCenterUI.js';
import {createOnboardingGuide} from '../src/ui/onboardingGuide.js';
import {sfx} from '../src/audio.js';
for(const k of ['boing','pop','treasure'])sfx[k]=()=>{};
const elements=new Map();
class Element {
  constructor(){this.style={};this.dataset={};this.events={};this.scrollTop=0;this.classes=new Set();
    this.classList={contains:n=>this.classes.has(n),add:n=>this.classes.add(n),remove:n=>this.classes.delete(n)};
  }
  set innerHTML(v){
    this.html=v;
    for(const [,id] of v.matchAll(/ id="([^"]+)"/g))elements.set('#'+id,new Element());
  }
  querySelector(id){return elements.get(id)}
  querySelectorAll(sel){
    if(!this.html)return [];
    const buttons=[];
    for(const [,attrs] of this.html.matchAll(/<button ([^>]+)>/g)){
      if(!attrs.includes(sel.slice(1,-1))) continue;
      const b=new Element();
      for(const [,key,v] of attrs.matchAll(/data-([a-z-]+)="([^"]+)"/g))b.dataset[key.replace(/-([a-z])/g,(_,c)=>c.toUpperCase())]=v;
      elements.set(sel+buttons.length,b);buttons.push(b);
    }
    return buttons;
  }
  addEventListener(name,func){this.events[name]=func}
  click(){return this.events.click({stopPropagation(){},target:this})}
  getBoundingClientRect(){return {left:10,top:20,width:80,height:30}}
}
globalThis.document={createElement:()=>new Element(),head:{appendChild(){}},body:{appendChild(){}}};
let back='',visit='';
localStorage.setItem=(_,v)=>{stored=v};stored=undefined;
const fresh=new PlayerStore();await fresh.init();
const guide=createOnboardingGuide({playerStore:fresh,onComplete:()=>back='tour'});
guide.open();
for(let i=0;i<3;i++)await elements.get('#ob-next-btn').click();
assert.equal(back,'tour');assert.equal(fresh.getGachaTickets(),5);
const quests=createQuestCenterUI({playerStore:fresh,onOpenMailbox:()=>visit='mail',onOpenShare:()=>visit='share',onGoGacha:()=>visit='packs',onJumpStage:id=>visit=id});
for(const [selector,target] of [['[data-open-mailbox]0','mail'],['[data-open-share]0','share'],['[data-jump]0','cup2034'],['[data-jump]1','recruit'],['[data-jump]2','entrance'],['#qc-go-gacha-btn','packs']]){
  quests.open();await elements.get(selector).click();assert.equal(visit,target);assert.equal(quests.isOpen(),false);
}
quests.open();await elements.get('[data-daily-claim]0').click();await elements.get('[data-daily-claim]0').click();
assert.equal(fresh.getGachaTickets(),6);
console.log('PASS: guide, task routes to mail/share/cup/expedition/entrance/packs, daily limit (DOM stub)');
import {createServer} from 'vite';
const server=await createServer({configFile:false,optimizeDeps:{noDiscovery:true},server:{middlewareMode:true,hmr:false,watch:null},appType:'custom'});
try{
 const {districts,guideMarkup,bindGuide,icon}=await server.ssrLoadModule('/src/parkUI/guide.js');
 const route=['entrance','gacha','stadium_2034','recruit','trophy_gallery','brand_reserved','sea_bay','dream_space'];
 assert.deepEqual(districts.map(d=>d.id),route);
 const html=guideMarkup(districts);
 const commands={};
 for(const [,key] of html.matchAll(/data-guide="(\w+)"/g))commands[key]={dataset:{guide:key}};
 const parts={};
 const part=k=>parts[k]??={hidden:true,style:{},setAttribute(){},querySelector:part};
 const hud={querySelector:part,querySelectorAll:()=>Object.values(commands)};
 document.body.dataset={};document.body.removeAttribute=()=>{delete document.body.dataset.tour};document.addEventListener=()=>{};
 let action;
 let starts=0, exits=0;
 const frames=[];
 const api=bindGuide(hud,districts,{prepare(){},frame:(id,card)=>{
   assert.equal(card.hidden,false);
   frames.push(id);
 },endTour:()=>exits++,map:v=>action=v,pick:()=>action='pick',intro:()=>action='intro',overview:()=>{starts++;action='overview'},jump:id=>action=id});
 commands.tour.onclick();assert.equal(action,'overview');
 for (let i=1;i<route.length;i++) commands.next.onclick();
 assert.deepEqual(frames,route);
 assert.equal(starts,1);
 assert.equal(exits,0);
 commands.prev.onclick();assert.equal(frames.at(-1),'sea_bay');
 commands.next.onclick();assert.equal(frames.at(-1),'dream_space');
 commands.next.onclick();assert.equal(exits,1);
 assert.equal(api.open(),false);
 assert.equal(document.body.dataset.tour,undefined);
 api.visit(0);commands.close.onclick();assert.equal(exits,2);
 commands.tour.onclick();
 for(const [i,d] of districts.entries()){
   assert.ok(icon(d.art));assert.equal(document.body.dataset.tour,d.id);
   commands.go.onclick();assert.equal(action,d.id==='entrance'?'pick':d.id);assert.equal(api.open(),false);
   api.visit(i);commands.next.onclick();
 }
 assert.equal(api.open(),false);
 commands.map.onclick();assert.equal(action,true);api.close();assert.equal(action,false);
 commands.pick.onclick();assert.equal(action,'pick');
 commands.intro.onclick();assert.equal(action,'intro');
 // Drive the real camera and scene adapters without a GPU or persistent game state.
 const {createTourLens,previewBounds}=await import('../src/parkUI/tourLens.js');
 const {createTourPreview}=await import('../src/parkUI/tourPreview.js');
 const {DEFAULT_MANIFEST:m}=await import('../src/config/bookManifest.js');
 const {Vector3,PerspectiveCamera}=await import('three');
 const cfg=Object.fromEntries(m.stages.map(c=>[c.id,c]));
 for (const [w,h,dt] of [[1366,768,1/60],[844,390,.16]]){
   const levels=new Map(),played=[],jumps=[];
   const actors={};
   for(const id of [...route,'cup2034',...ZONE04_ORDER.map(s=>s.id)]) {
     actors[id]={setDetailLevel:v=>levels.set(id,v),thumbProxy:{
       root:{position:cfg[id]},body:{scale:{x:1.48}}
     }};
   }
   actors.entrance.scale=1;
   actors.entrance.localToWorld=(x,y,z)=>new Vector3(x+cfg.entrance.x,y,z+cfg.entrance.z);
   const preview=createTourPreview(actors,{setDetailLevel:v=>levels.set('ground',v)},
     {setTourLineup:v=>levels.set('players',v),updateTourLineup(){}});
   const lens=createTourLens(),camera=new PerspectiveCamera(28,w/h,.12,360);
   camera.position.set(-6,45,61);
   const target=new Vector3(2.8,.45,.4);
   camera.lookAt(target);
   const rotation=camera.quaternion.clone();
   part('.pk-tour').getBoundingClientRect=()=>({left:w-(h<500?253:320),top:76,bottom:280});
   const guide=bindGuide(hud,districts,{
     overview:()=>lens.start(camera,target,1),expedition:ZONE04_ORDER,
     frame(id,panel,shot,eventId){
       played.push(eventId||id);
       preview.visit(id);
       lens.focus(previewBounds(id,cfg,m.seaBay,actors,shot,eventId),panel);
     },
     endTour(){preview.end();lens.end()},pick:()=>jumps.push('pick'),jump:id=>jumps.push(id)
   });
   const advance=()=>{
     const reading=lens.settled;
     const step=document.hidden || (guide.paused()&&reading) ? 0 : dt;
     lens.update(camera,step,w,h);
     preview.update(step,lens.travel);
     guide.tick(step,reading&&lens.settled);
     assert.ok(rotation.equals(camera.quaternion));
     assert.ok(camera.projectionMatrix.elements.every(Number.isFinite));
     if(preview.cupVisible)assert.equal(levels.get('ground'),1);
   };
   commands.tour.onclick();
   assert.ok(levels.get('players'));
   commands.pause.onclick();guide.tick(10,true);assert.ok(guide.paused());
   commands.pause.onclick();document.hidden=true;guide.tick(10,true);document.hidden=false;
   assert.deepEqual(played,['entrance']);
   let elapsed=0;
   while(lens.active && elapsed<90){advance();elapsed+=dt}
   assert.deepEqual(played,['entrance','entrance','gacha','stadium_2034',...ZONE04_ORDER.map(s=>s.id),...route.slice(4)]);
   assert.deepEqual(jumps,[]);
   assert(!lens.active&&!guide.open()&&!camera.view.enabled);
   assert([...levels.values()].every(v=>!v));
   assert(!levels.has('recruit'));
   console.log('PASS: automatic playback, no interaction, scene cleanup',w,h,elapsed.toFixed(1)+'s');
   guide.visit(3);
   commands.pause.onclick();
   for(let n=0;n<6/dt;n++) advance();
   assert(lens.settled && guide.paused());
   assert.equal(played.at(-1),ZONE04_ORDER[0].id);
   commands.pause.onclick();
   for(let i=0;i<400 && played.at(-1)===ZONE04_ORDER[0].id;i++) advance();
   commands.go.onclick();
   assert.deepEqual(jumps,[ZONE04_ORDER[1].id]);
   guide.visit(0);commands.next.onclick();commands.prev.onclick();commands.close.onclick();
   assert([...levels.values()].every(v=>!v));
 }
 console.log('PASS: eight guided stops, assets, map toggle, picker, replay (DOM stub)');
}finally{await server.close()}
