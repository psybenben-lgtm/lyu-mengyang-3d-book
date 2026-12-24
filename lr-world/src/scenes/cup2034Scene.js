import * as THREE from 'three';
import { AnniversaryStage } from './anniversaryScenes.js';
import { player, pose } from './exhibitPlayers.js';
import { group, makeProps } from './cup2034Art.js';
import { buildCupVenue } from './cup2034Venues.js';
import { preparePerformer, perform } from './cup2034Performance.js';
import { createCupEffects } from './cup2034Effects.js';
import { lineups, makeCupPlayer, fitCupPose } from './cup2034Players.js';
import { programme } from './cup2034Program.js';
import { makeYearbook, bookSpot } from './cup2034Book.js';
import { popPart, setPopAnchor, posePopPart } from './cup2034Transition.js';
import { initAudio, sfx } from '../audio.js';
import { poseAnimal } from './taoduAnimals.js';
import { enableClayShadows, makeChibiAnimalPlayer } from './chibiFigures.js';
import { PITCH } from './starCupProps.js';
import { ExhibitStory } from '../ui/exhibitStory.js';
import { cup2034Story } from './cup2034Story.js';
import './cup2034Story.css';
import { exhibitGlow } from './exhibitGlow.js';

const floor=PITCH.floor, TAU=Math.PI*2;
const clamp=x=>Math.max(0,Math.min(1,x));
const ease=x=>{const p=clamp(x);return p*p*(3-2*p);};
const ramp=(x,a,b)=>ease((x-a)/(b-a));
const mix=THREE.MathUtils.lerp;
const runs={
  goal:2.7,equalise:2.7,winner:2.7,penalties:7.55,highlights:5.75,
  mvp:2.8,shine:2.25,lift:2.25,teamLift:3.15,romeLift:2.8,
  salute:2.25,scores:2.4,wave:3.25,bronze:2.3,
  coach:2.9,message:3.15,roar:3.2,info:3,
};
const actors=['one','two','three'];
const shooting=new Set(['goal','equalise','winner','penalties','highlights']);
const pages=new Set(['previousPage','nextPage','turnPage']);
const turnSplit=.35;
const autoStoryDelay=1.5;
const calm=matchMedia('(prefers-reduced-motion: reduce)');
const layout={
  board:[0,-3.03],goal:[0,PITCH.line],cup:[2.64,1.60],medal:[2.49,1.43],
  crowd:[-3.79,-1.62],rome:[0,.73],tactics:[-3.12,2.14],
  keeper:[0,PITCH.line+.27],
};
const radii={ball:.45,one:.77,two:.77,crowd:.85,rome:.90};
const modulo=i=>(i+programme.length)%programme.length;
function target(parent,x,y,z,w,h,d){
  const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshBasicMaterial({visible:false}));
  m.position.set(x,y,z);parent.add(m);return m;
}
export class Cup2034Scene extends AnniversaryStage {
  get mapLabel(){return '苏州 · 2034杯赛历';}
  get standSpot(){return this.toWorld(4.91,0,4.43);}
  get focusTarget(){
    const portrait=this.book?.portrait.matches;
    // Leave room for the open title on short phones without shrinking the touch targets.
    const unit=innerWidth/this.frameWidth;
    const top=portrait?Math.min(253,166+innerWidth*.217):0;
    const offset=portrait?Math.max(0,top+.36*innerWidth-innerHeight*.5)/(.83*unit):.12;
    return this.toWorld(0,1.00+offset,portrait?1.27:2.05);
  }
  get frameWidth(){return 12.95;}
  get interactionRadius(){return 9.15*this.scale;}
  focusDistance(x,z){
    return Math.min(Math.hypot(x-this.cx,z-this.cz),Math.hypot(x-this.bookCenter.x,z-this.bookCenter.z)+2.9*this.scale);
  }
  async init(){
    await super.init();
    this.totalDuration=1.53;
    this.venue=buildCupVenue(this.addAssemblyGroup('suzhou-venues',[0,0,0],0,.74,'rise'));
    this.set=group(this.addAssemblyGroup('events',[0,0,0],.28,.85,'rise'));
    this.book=makeYearbook(this.addAssemblyGroup('yearbook',[0,0,0],.19,.75,'rise'));
    this.bookCenter=this.toWorld(bookSpot.x,0,bookSpot.z);
    this.hit=new THREE.Vector3();this.center=new THREE.Vector3();
    this.story=new ExhibitStory({...cup2034Story,cues:{...cup2034Story.cues}});
    const display=group(this.addAssemblyGroup('cup-album',[0,0,0],.52,.69,'rise'));
    this.reader=this.story.mountAlbum(display,[this.story.data.pages[4],this.story.data.pages[3]]);
    this.reader.hit.userData.onStageClick=()=>this.story.onAction('read');
    this.readHint=document.createElement('button');
    this.readHint.type='button';
    this.readHint.className='cup-read-hint';
    this.readHint.textContent='点我看六届故事';
    this.readHint.onclick=()=>this.story.onAction('read');
    this.story.root.append(this.readHint);
    this.display=display;this.displayPoint=new THREE.Vector3();
    this.memories=new Map();
    this.art=makeProps(this.set);this.fx=createCupEffects(this.set);
    const kuang=await player(this.set,'kuang',1.29);
    preparePerformer(kuang);
    kuang.id='kuang';kuang.model=kuang.root.children[0];
    kuang.material=kuang.model.getObjectByProperty('isSkinnedMesh',true).material;
    kuang.material.roughness=Math.max(kuang.material.roughness??0,.88);
    enableClayShadows(kuang.root,{cast:true,receive:true});
    kuang.root.removeFromParent();
    this.keeper=makeChibiAnimalPlayer(this.set,'bear',1.09,0x5f967a);
    enableClayShadows(this.book.stand,{cast:true,receive:true});
    enableClayShadows(display,{cast:true,receive:true});
    const {props,tactics,shadows}=this.art;
    // Permanent slots own the click targets and pop transforms. Only swap
    // their contents at the fold, reusing the same figures on every visit.
    this.slots=actors.map(key=>props[key]=group(this.set));
    this.squad=new Map([['kuang',kuang]]);
    this.actors=[];
    props.keeper=this.keeper.root;props.tactics=tactics;
    this.popProps=new Map();
    for(const [key,obj] of Object.entries(props)){
      if(key==='scarf'||key==='crowd')continue;
      const kind=actors.includes(key)||key==='keeper'?'player':['board','goal','tactics'].includes(key)?'feature':'prop';
      const part=popPart(this.set,kind,0,0);
      part.contents.add(obj);this.popProps.set(key,part);
    }
    this.popProps.get('one').contents.add(props.scarf,this.art.medal);
    shadows.forEach(shadow=>{shadow.material=shadow.material.clone();});
    this.hits={
      board:target(props.board,0,2.01,0,2.87,1.15,.25),
      ball:target(props.ball,0,0,0,.73,.78,.73),
      one:target(props.one,0,.69,0,.92,1.4,.9),
      two:target(props.two,0,.65,0,.92,1.34,.90),
      cup:target(props.cup,0,.63,0,1.18,1.39,.87),
      medal:target(props.medal,0,.69,0,.94,1.42,.56),
      rome:target(props.rome,0,.74,0,1,1.51,.9),
      crowd:target(props.crowd,0,.87,0,1.34,1.55,1.34),
    };
    this.rows=[];
    for(const side of [-1,1])for(const angle of [.54,.91,1.32,1.70,1.97]){
      this.rows.push(target(this.set,side*4.73*Math.sin(angle),1.17,.19-3.78*Math.cos(angle),1.53,1.64,1.46));
    }
    this.tacticsHit=target(tactics,0,.86,0,1.13,1,.30);
    for(const x of [-3.32,-1.64,0,1.64,3.32])this.addLocalCollider(x,.23,1.96);
    for(const s of [-1,1])this.addLocalCollider(s*4.89,-1.04,1.22);
    this.addLocalCollider(3.22,6.54,.8);
    const albumContact=this.localCircles.at(-1);
    const offsets=[-2.81,-1.4,0,1.4,2.81];
    for(const x of offsets)this.addLocalCollider(bookSpot.x+x,bookSpot.z,.83);
    const contacts=this.localCircles.slice(-offsets.length);
    const placeBook=()=>{
      this.book.layout();
      const small=this.book.portrait.matches;
      display.scale.setScalar(small?1.27:.92);
      display.position.set(small?3.35:3.08,0,small?8.45:6.59);
      albumContact.lx=display.position.x;albumContact.lz=display.position.z;
      albumContact.r=display.scale.x*.84;
      const {position,scale}=this.book.stand;
      this.bookCenter=this.toWorld(position.x,0,position.z);
      contacts.forEach((hit,i)=>{
        hit.lx=position.x+offsets[i]*scale.x;
        hit.lz=position.z;hit.r=.83*scale.x;
      });
      this.syncColliders(this.state==='ready');
    };
    this.book.portrait.addEventListener('change',placeBook);
    placeBook();
    this.elapsed=0;this.action=null;this.energy=0;this.turn=null;this.autoStoryTimer=null;
    this.mountChapter(0);this.book.show(0);this.animate();
    this.applyTimeline(this.state==='ready'?this.totalDuration:this.buildTime,false);
  }
  mountChapter(index){
    if(this.chapter)this.memories.set(this.selected,{awarded:this.awarded,restScore:this.restScore});
    this.selected=index;this.chapter=programme[index];
    this.onChapterChange?.(this.chapter, this.selected);
    const {poses,actions,ball=[0,0]}=this.chapter;
    for(const actor of this.actors){
      actor.glow(this.time,false);
      actor.model.removeFromParent();
    }
    this.actors=lineups[this.chapter.year].map((id,i)=>{
      if(!this.squad.has(id))this.squad.set(id,makeCupPlayer(id));
      const actor=this.squad.get(id);
      actor.root=this.slots[i];actor.root.add(actor.model);
      actor.glow=exhibitGlow([actor.material],{phase:i*1.5,intensity:.26});
      return actor;
    });
    const {props}=this.art;
    this.venue.select(index);this.fx.reset([0,1,2,4,5,6][index]);
    this.restScore=this.chapter.score;this.awarded=false;this.energy=0;
    Object.assign(this,this.memories.get(index));
    this.anchors={...layout,ball,spot:ball};
    const visible=new Set(['board','goal',...actions.map(a=>a[0])]);
    if(this.chapter.ball){visible.add('ball');visible.add('keeper');}
    if(index===1)visible.add('spot');
    if(index===4)visible.add('tactics');
    if(index===5)visible.add('scarf');
    actors.forEach((name,i)=>{if(poses[i])visible.add(name);});
    for(const [key,obj] of Object.entries(props)){
      obj.visible=visible.has(key);
      if(this.anchors[key])obj.position.set(this.anchors[key][0],floor,this.anchors[key][1]);
      if(key!=='keeper')obj.scale.setScalar(1);
      obj.rotation.set(0,0,0);
    }
    props.cup.scale.setScalar(1.24);props.rome.scale.setScalar(1.27);props.medal.scale.setScalar(1.12);
    for(const [key,part] of this.popProps){
      const i=actors.indexOf(key);
      const [x,z]=i>=0?(poses[i]||[0,0]):this.anchors[key];
      setPopAnchor(part,x,floor,z);
      part.stagger=i>=0?i*.041:.084*clamp((x+4)/8);
      posePopPart(part,1,1);
    }
    this.clickables=[this.book.left,this.book.right,this.book.center,this.reader.hit];
    const bind=(obj,i)=>{
      obj.userData.cupAction=actions[i][1];
      obj.userData.onStageClick=()=>this.start(i);
      this.clickables.push(obj);
    };
    actions.forEach(([key],i)=>{
      bind(this.hits[key],i);
      if(key==='crowd')this.rows.forEach(o=>bind(o,i));
    });
    if(index===2){
      bind(this.hits.ball,0);
      this.hits.ball.userData.onStageClick=()=>this.start(this.primarySlot);
    }
    if(index===4)bind(this.tacticsHit,1);
  }
  get primarySlot(){
    return this.selected===2&&this.restScore==='1 : 1'?1:0;
  }
  getSelectedIndex(){
    return this.selected ?? 0;
  }
  setOnYearComplete(fn){
    this.onYearComplete=typeof fn==='function'?fn:null;
  }
  cancelAutoStory(){
    this.autoStoryTimer=null;
  }
  queueAutoStory(delay=autoStoryDelay){
    if(this.state!=='ready'||!this.near||this.story?.busy||this.turn||this.dragKey){
      this.autoStoryTimer=null;
      return false;
    }
    this.autoStoryTimer=Math.max(0,delay);
    return true;
  }
  selectYear(index){
    const idx=modulo(index);
    this.cancelAutoStory();
    if(this.turn)this.finishTurn();
    if(this.action)this.finish(false);
    this.mountChapter(idx);
    this.book?.show?.(idx);
    this.animate();
    this.queueAutoStory();
    return idx;
  }
  openStory(){
    if(this.state!=='ready'||!this.near||this.story.busy||this.turn||this.dragKey)return false;
    this.cancelAutoStory();
    if(this.action)this.finish(false);
    this.story.open(this.selected);
    this.onYearComplete?.(this.chapter?.year, this.display?.getWorldPosition?.(new THREE.Vector3()) || this.center?.clone?.());
    return true;
  }
  drawExhibit(camera,visible){
    const show=visible&&this.near&&this.state==='ready'&&!this.story.busy&&!this.turn&&!this.action&&!this.dragKey;
    let key;
    if(show){
      [key]=this.chapter.actions[this.primarySlot];
      this.story.data.cues.play=this.primarySlot===1?'看制胜进球':this.chapter.cue;
      const span=(camera.top!=null&&camera.bottom!=null)?(camera.top-camera.bottom):12;
      const pixelsPerUnit=this.scale*camera.zoom*innerHeight/span;
      // Leave the tabby's face clear on narrow phones in the 2025 chapter.
      this.story.data.cueBelow=(key==='rome'||this.chapter.year===2025) && pixelsPerUnit<43;
      this.story.data.cueOffsetX=this.story.data.cueBelow?32:0;
      const p=this.display.getWorldPosition(this.displayPoint).project(camera);
      const x=THREE.MathUtils.clamp((1+p.x)*innerWidth/2,59,innerWidth-59);
      this.readHint.style.left=x+'px';
      this.readHint.style.top=Math.min(innerHeight-39,(1-p.y)*innerHeight/2+9)+'px';
      this.hits[key].getWorldPosition(this.center);
    }
    this.story.draw(camera,show,this.center,(radii[key]||.7)*this.scale);
  }
  directKey(mesh){
    const k=mesh.userData.cupAction;
    return pages.has(k)||['goal','penalties','shine','bronze','lift','romeLift','teamLift'].includes(k)?k:null;
  }
  beginDrag(key){
    if(this.story.busy||this.turn||this.dragKey)return false;
    this.cancelAutoStory();
    if(this.action)this.finish(false);
    this.dragKey=key;this.dragValue=0;
    if(pages.has(key))this.beginTurn(key==='previousPage'?-1:1);
    return true;
  }
  drag(key,amount){
    if(key!==this.dragKey)return;
    this.dragValue=THREE.MathUtils.clamp(amount,-1,1);
    if(!pages.has(key)||!this.turn?.held)return;
    const dir=amount<0?1:-1;
    if(Math.abs(amount)>.13&&dir!==this.turn.dir){this.finishTurn();this.beginTurn(dir);}
    this.turn.p=Math.min(turnSplit-.04,Math.abs(amount)*.31);
  }
  endDrag(key){
    if(key!==this.dragKey)return;
    const amount=this.dragValue;this.dragKey=null;this.dragValue=0;
    if(pages.has(key)){
      if(this.turn){this.turn.held=false;sfx.fabric();}
      return;
    }
    if(this.start(this.chapter.actions.findIndex(a=>a[1]===key))){
      this.aim=amount*1.19;if(!shooting.has(key))this.spin=amount*TAU;
    }
  }
  cancelDrag(){
    this.dragKey=null;this.dragValue=0;
    if(this.turn?.held)this.finishTurn();
  }
  beginTurn(dir){
    this.cancelAutoStory();
    const to=modulo(this.selected+dir);
    this.turn={to,dir,p:0,held:true,swapped:false,landed:new Set()};
    this.book.start(this.selected,to,dir);
    this.fx.reset([0,1,2,4,5,6][this.selected]);
  }
  finishTurn(){
    if(!this.turn)return;
    this.turn=null;this.book.finish(this.selected);
    for(const part of this.popProps.values())posePopPart(part,1,1);
    this.art.shadows.forEach(s=>s.material.opacity=.22);
    this.venue.update(this.time,1,1,0,0);
  }
  advanceTurn(dt){
    const v=this.turn;
    const duration=calm.matches?.54:v.to>=3?1.89:1.46;
    if(!v.held)v.p=clamp(v.p+dt/duration);
    this.book.progress(ease(v.p/.70));
    if(!v.swapped&&v.p>=turnSplit){
      this.mountChapter(v.to);v.swapped=true;
    }
    if(v.p>=1){
      this.finishTurn();
      this.queueAutoStory();
    }
  }
  animateTurn(reveal){
    const v=this.turn;
    for(const [key,part] of this.popProps){
      const phase=posePopPart(part,reveal,v.dir);
      const i=actors.indexOf(key);
      const shadow=i>=0?i:key==='ball'?3:key==='keeper'?4:-1;
      if(shadow>=0)this.art.shadows[shadow].material.opacity=.22*ease(phase/.47);
      if(i>=0&&this.actors[i]?.root.visible){
        const actor=this.actors[i],lift=Math.sin(Math.PI*ease(phase/.64));
        actor.torso.rotation.x+=.20*Math.sin(Math.PI*ramp(phase,.57,.91));
        actor.head.rotation.x-=.16*lift;
        for(const l of actor.limbs)l.arm.rotation.z+=l.side*.58*lift;
      }
      if(v.swapped&&phase>=.65&&!v.landed.has(key)&&this.art.props[key]?.visible&&(i>=0||key==='cup'||key==='rome')){
        v.landed.add(key);
        this.fx.emit(part.x,floor+.06,part.z,i>=0?'dust':'flare',i>=0?.56:.32);
        if(i===0)sfx.pop(v.to%3);
      }
    }
  }
  triggerCollapse(){
    this.cancelAutoStory();
    this.story.reset();this.cancelDrag();if(this.action)this.finish(false);
    this.finishTurn();super.triggerCollapse();
  }
  start(slot){
    if(this.state!=='ready'||this.story.busy||this.turn||this.dragKey||!this.chapter.actions[slot])return false;
    this.cancelAutoStory();
    if(this.action)this.finish(false);
    const [target,act]=this.chapter.actions[slot];
    initAudio();
    this.action=act;this.elapsed=0;this.lastBeat=-1;this.lastKick=-1;this.lastCue=-1;
    this.shooter=0;this.kickPhase=0;this.aim=0;this.spin=0;this.energy=0;
    this.target=this.art.props[target];
    this.fx.ripple(this.target.position.x,this.target.position.z,1.08);
    const sound={wave:'cheer',roar:'cheer',coach:'tryoutWhistle',bronze:'cupSettle',mvp:'fanfare',teamLift:'fanfare',romeLift:'rise'};
    sfx[sound[act]||(shooting.has(act)?'dribbleTap':'chime')](1);
    this.animate();return true;
  }
  playingTap(ray){
    const key=this.chapter.actions.find(a=>a[1]===this.action)?.[0];
    if(!key)return false;
    const areas=key==='crowd'?this.rows:[this.hits[key]];
    if(!ray.intersectObjects(areas,false).length)return false;
    if(['wave','roar'].includes(this.action)){
      this.energy=Math.min(1.7,this.energy+.53);this.fx.emit(0,2,-2,'flare',.80);sfx.cheer();return true;
    }
    if(['shine','lift','bronze','teamLift','romeLift'].includes(this.action)){
      this.spin+=Math.PI*.70;sfx.cupSettle();return true;
    }
    return false;
  }
  finish(commit=true){
    if(!this.action)return;
    if(commit){
      if(this.action==='equalise')this.restScore='1 : 1';
      if(this.action==='winner')this.restScore='2 : 1';
      if(this.action==='mvp')this.awarded=true;
      const wp=this.target?.getWorldPosition?.(new THREE.Vector3()) || this.center?.clone?.();
      this.onYearComplete?.(this.chapter?.year, wp);
    }
    this.action=null;this.elapsed=0;this.spin=0;this.energy=0;this.animate();
  }
  actor(i,x,z,yaw,lift=0,lean=0,stride=0,arms=.12,tilt=0){
    const p=this.actors[i];
    if(!p)return;
    pose(p,x,z,lift,yaw,lean,stride,arms,tilt);
    fitCupPose(p,stride,arms,this.time);
  }
  burst(x,y,z,amount,t){
    const stars=this.art.stars;stars.visible=amount>.005;
    if(!stars.visible)return;
    stars.position.set(x,y,z);
    stars.children.forEach((p,i)=>{
      const a=i*2.39996+t*2.1,r=(.34+(i%4)*.13)*(.7+.55*amount);
      p.position.set(Math.cos(a)*r,.22*Math.sin(a)+(i%3)*.22+amount*.25,Math.sin(a)*r);
      p.rotation.set(.14,a*.45,t*2+i);p.scale.setScalar((i%3===0?.093:.058)*amount);
    });
  }
  honour(t){
    const a=this.action,{props,medal,cupGold,romeGold}=this.art;
    const p=clamp(t/runs[a]),arc=Math.sin(Math.PI*p),g=a==='romeLift'?props.rome:props.cup;
    if(a==='mvp'){
      const [homeX,homeZ]=this.chapter.poses[0],reach=ramp(p,.17,.54),step=ramp(p,0,.32)*(1-ramp(p,.78,1)),x=homeX+.45*step,z=homeZ+.09*step;
      this.actor(0,x,z,.08,0,.21*Math.sin(Math.PI*ramp(p,0,.50)),.32*Math.sin(step*TAU),.10+reach*1.68);
      medal.visible=true;medal.position.set(x,.88+(1-reach)*1.33,z+.29);
      medal.scale.setScalar(.70*ramp(p,0,.16));this.burst(x,1.39,z,arc,t);
      return;
    }
    if(a==='teamLift'||a==='romeLift'){
      const reach=ramp(p,0,.35)*(1-ramp(p,.78,1));
      const lift=Math.sin(Math.PI*ramp(p,.22,.91));
      const gx=a==='romeLift'?0:.32,gz=1.08;
      g.position.x=mix(this.anchors[a==='romeLift'?'rome':'cup'][0],gx,reach);
      g.position.z=mix(this.anchors[a==='romeLift'?'rome':'cup'][1],gz,reach);
      g.position.y=floor+reach*.63+lift*.25;
      this.chapter.poses.forEach(([x,z,yaw],i)=>{
        const side=[-.52,.50,.09][i],depth=[.05,.13,-.53][i];
        const stride=Math.sin(reach*TAU*1.8+i)*Math.sin(reach*Math.PI)*.63;
        this.actor(i,mix(x,gx+side*1.10,reach),mix(z,gz+depth*1.32,reach),mix(yaw,Math.atan2(-side,-depth),reach),lift*.18,0,stride,.12+reach*1.68);
      });
    }else{
      g.position.y=floor+(a==='lift'?.80:.20)*arc;
      g.rotation.y=(a==='lift'?1.2:TAU)*ease(p);
    }
    const metal=a==='romeLift'?romeGold:cupGold;
    metal.emissive.setHex(0xffbd48);metal.emissiveIntensity=arc*(.29+.28*Math.sin(t*9)**2);
    this.burst(g.position.x,g.position.y+.72,g.position.z,arc,t);
  }

  shot(t){
    const a=this.action,{props,board,flexNet}=this.art;
    const pk=a==='penalties',series=a==='highlights',isWinner=a==='winner';
    const count=pk?9:series?5:1,period=pk?.755:series?.99:1.88;
    const n=Math.min(count-1,Math.floor(t/period)),phase=clamp((t-n*period)/period);
    const kick=ramp(phase,.16,.34),flight=ramp(phase,.32,.76);
    let who=isWinner?1:0;
    if(series)who=n%2===0?1:2;
    if(pk)who=n%2===0?1:0;
    const [homeX,homeZ]=this.chapter.poses[who];
    this.shooter=who;this.kickPhase=phase;
    const x=pk?0:isWinner?.91:series?[-.36,1.26,-1.25,.57,-.74][n]:this.anchors.ball[0];
    const z=pk?this.anchors.spot[1]:isWinner?.75:series?1.13-(n%2)*.60:this.anchors.ball[1];
    const missed=pk&&n===5;
    let offset=(n%2?-.92:.95);
    if(a==='goal'||pk&&n===1)offset=Math.abs(this.aim)>.12?this.aim:1.04;
    if(missed)offset=-1.97;
    const tx=offset,tz=PITCH.line-.31;
    const yaw=Math.atan2(tx-x,tz-z);
    const plant=ramp(phase,0,.28),recover=series||pk?ramp(phase,.69,1):0;
    const reach=plant-recover;
    const stride=Math.sin(Math.PI*ramp(phase,.04,.30))*.67-Math.sin(Math.PI*ramp(phase,.26,.53))*1.26;
    this.actor(who,mix(homeX,x-.19,reach),mix(homeZ,z+.21,reach),mix(this.chapter.poses[who][2],yaw,reach),0,-.12*kick*reach,stride,.39);
    const bend=isWinner?.31:a==='equalise'?-.31:series?(n%3-1)*.29:.10;
    const drop=ramp(phase,.77,1);
    const h=.63+(.29+n%3*.11)*flight*(1-drop)+Math.sin(flight*Math.PI)*(.57+n%2*.16);
    props.ball.position.set(mix(x,tx,flight)+bend*Math.sin(flight*Math.PI),h,mix(z,tz,flight)+drop*.27);
    if(isWinner&&phase<.32){
      const pass=ramp(phase,0,.29),[px,pz]=this.chapter.poses[0];
      this.actor(0,px+.29*pass,pz,1.58,0,-.09,.75*Math.sin(pass*Math.PI),.46);
      props.ball.position.set(mix(px+.38,x,pass),.64+.25*Math.sin(pass*Math.PI),mix(pz,z,pass));
    }
    const vanish=1-ramp(phase,.84,.99);
    const reset=ramp(t,2.29,2.52);
    if(!series&&!pk&&t>2.5)props.ball.position.set(this.anchors.ball[0],.63,this.anchors.ball[1]);
    const returning=series||pk?(n>0?ramp(phase,0,.13):1):ramp(t,2.52,2.7);
    props.ball.scale.setScalar(series||pk?vanish*returning:1-reset+returning);
    if((pk||series)&&t>count*period){
      props.ball.position.set(this.anchors.ball[0],.63,this.anchors.ball[1]);
      props.ball.scale.setScalar(ramp(t,count*period,count*period+.26));
    }
    if(phase>.25&&this.lastKick!==n){
      this.lastKick=n;sfx.kick();this.fx.ripple(x,z,.96);this.fx.emit(x,.53,z,pk?'splash':'dust',.72);
    }
    this.art.ball.rotation.set(t*10,0,-t*4);
    const dive=Math.sin(Math.PI*ramp(phase,.39,.99));
    const dir=missed?-1:pk?(n%2===0?-1:1):-Math.sign(tx||1);
    poseAnimal(this.keeper,dir*.76*dive,PITCH.line+.27+.14*dive,.37*dive,0,
      .23*Math.sin(kick*Math.PI),0,.24+.88*dive,-dir*1.18*dive);
    const hitTime=period*(n+.76),age=t-hitTime;
    this.hit.set(tx,.92+n%3*.11,tz);
    if(!missed)flexNet(age,this.hit);
    board.pulse(age>0?Math.sin(Math.PI*clamp(age/.40)):0);
    if(pk){
      const taken=n+(flight>.92?1:0);
      const boys=Math.floor(taken/2)-(taken>=6?1:0),opponent=Math.ceil(taken/2);
      board.set(boys+' : '+opponent,'点球');
    }else{
      let before='3 : 1',after='4 : 1';
      if(series){before=n+' : 0';after=(n+1)+' : 0';}
      if(a==='equalise'){before='0 : 1';after='1 : 1';}
      if(isWinner){before='1 : 1';after='2 : 1';}
      board.set(flight>.92?after:before,'决赛');
      if(!series&&phase>.74){
        const u=ramp(phase,.74,1),wave=u*Math.max(0,Math.sin((t-period*.70)*8));
        const back=ramp(t,2.07,2.7);
        this.actor(who,mix(x-.19,homeX,back),mix(z+.21,homeZ,back),mix(yaw,.12,u),.16*wave,0,0,.38+u*1.8*(1-back));
      }
    }
    if(flight>.92&&this.lastBeat!==n){
      this.lastBeat=n;sfx[missed?'clack':'net']();
      this.fx.emit(tx,props.ball.position.y,tz,pk?'splash':'flare',series?.6:.95);
      this.fx.ripple(tx,tz,1.45);
      if(!pk&&(!series||n===count-1)){
        for(const s of [-1,1])this.fx.emit(1.96*s,1.30,tz,'paper',1.13);
        sfx.cheer();
      }
    }
    if(!pk&&age>0)this.wave=.80*Math.sin(Math.PI*clamp(age/1.34));
  }
  ceremony(t){
    const a=this.action,{props,board,tactics,wish}=this.art;
    const p=clamp(t/runs[a]),arc=Math.sin(Math.PI*p);
    switch(a){
      case 'info':
        board.set(p<.50?'1万+':'季军',p<.50?'现场观众':'中国足球小将');
        props.medal.rotation.y=TAU*ease(p);break;
      case 'salute': {
        const bow=Math.sin(Math.PI*ramp(p,.17,.79));
        this.chapter.poses.forEach(([x,z],i)=>this.actor(i,x,z,.05,0,(i?.36:.51)*bow-.07,0,.30+1.22*ramp(p,.60+i*.04,.93)));
        break;
      }
      case 'scores':
        board.set(p<.55?'1 : 1':'3 : 5',p<.55?'常规时间':'点球');
        board.pulse(Math.sin(Math.PI*((p*2)%1)));break;
      case 'wave':case 'roar':
        this.wave=arc*((a==='roar'?1.15:1)+this.energy*.53);
        if(a==='roar')this.burst(0,1.95,-1.61,arc,t);
        break;
      case 'bronze':
        props.medal.rotation.y=TAU*ease(p);props.medal.position.y=floor+arc*.43;
        this.burst(props.medal.position.x,1.04,props.medal.position.z,arc*.65,t);break;
      case 'coach': {
        const pointing=arc*(.68+.32*Math.sin(t*5));
        const [cx,cz]=this.chapter.poses[0];
        this.actor(0,cx,cz,.94,0,.16*pointing,0,.25+pointing*.6);
        this.actors[0].limbs[0].arm.rotation.z+=pointing*1.12;
        const dash=ramp(p,.25,.74)*(1-ramp(p,.81,1));
        this.actor(1,-1.43+2.32*dash,1.57-.88*dash,1.95,Math.abs(Math.sin(t*10))*.07*dash,0,.78*Math.sin(t*10)*arc,.24);
        this.actor(2,1.22+.62*dash,.22-.58*dash,1.22,0,-.09*dash,.58*Math.sin(t*10+.5)*arc,.31);
        props.ball.position.set(-.36+1.69*dash,.63+.09*Math.abs(Math.sin(t*8)),1.13-.72*dash);
        tactics.scale.setScalar(1+.13*arc);
        this.fx.drawTrajectory(props.ball.position,1.99,-.49,ramp(t,.10,1.15),.01);break;
      }
      case 'message':
        this.actors[0].limbs[0].arm.rotation.z+=arc*(.72+.22*Math.sin(t*9));
        wish.visible=true;wish.scale.setScalar(Math.max(.001,ramp(p,0,.24)*(1-ramp(p,.86,1))));
        wish.rotation.x=-.4+.06*Math.sin(t*4);break;
    }
  }
  animate(){
    const {props,board,flexNet,tactics,wish,medal,stars,cupGold,romeGold,shadows}=this.art;
    const t=this.time,age=this.elapsed,action=this.action;
    const idle=!action&&!this.dragKey&&!this.turn&&this.state==='ready';
    this.chapter.poses.forEach(([x,z,yaw],i)=>{
      this.actor(i,x,z,yaw,.011*(1+Math.sin(t*2.6+i)),this.selected===1&&i===0?.13:0);
    });
    this.actors.forEach((actor,i)=>actor.glow(t,idle&&this.chapter.actions.some(([k],j)=>k===actors[i]&&j!==this.primarySlot)));
    this.wave=0;
    poseAnimal(this.keeper,0,PITCH.line+.27,.012*(1+Math.sin(t*2.9)),0,0,0,.28);
    props.ball.position.set(this.anchors.ball[0],.63+.036*(1+Math.sin(t*3)),this.anchors.ball[1]);
    props.ball.scale.setScalar(1);
    this.art.ball.rotation.set(.08*Math.sin(t),t*.65,0);
    for(const key of ['rome','cup','medal']){
      props[key].position.set(this.anchors[key][0],floor+.03*(1+Math.sin(t*2)),this.anchors[key][1]);
      props[key].rotation.y=.15*Math.sin(t*.85);
    }
    flexNet(-1,this.hit);
    stars.visible=false;wish.visible=false;
    medal.visible=this.awarded;medal.scale.setScalar(1);
    if(this.awarded){
      medal.position.set(props.one.position.x+.17,.88,props.one.position.z+.21);
      medal.scale.setScalar(.70);
    }
    cupGold.emissive.setHex(0xffbb43);cupGold.emissiveIntensity=idle?.14+.14*Math.sin(t*2):0;
    romeGold.emissiveIntensity=0;tactics.scale.setScalar(1);
    board.pulse(0);
    board.glow(idle && (this.selected===1||this.selected===3) ? .20+.18*Math.sin(t*2.4) : 0);
    if(!shooting.has(action)&&!['scores','info'].includes(action)){
      board.set(this.restScore,this.chapter.label);
    }
    const prize=props.cup.visible?props.cup:props.medal.visible?props.medal:null;
    this.art.shimmer(idle&&prize,.84,t);
    if(action){
      if(shooting.has(action))this.shot(age);
      else if(['mvp','shine','lift','teamLift','romeLift'].includes(action))this.honour(age);
      else this.ceremony(age);
    }
    this.book.idle(t);perform(this,runs[action]);
    if(action&&this.spin)this.target.rotation.y+=this.spin*ease(age/runs[action]);
    if(this.dragKey&&!this.turn&&!shooting.has(this.dragKey)){
      const [key]=this.chapter.actions.find(a=>a[1]===this.dragKey);
      props[key].rotation.y+=this.dragValue*TAU;
    }
    if(action!=='coach')this.fx.trace(props.ball.position,shooting.has(action)&&this.kickPhase>.30&&this.kickPhase<.84);
    if(shooting.has(this.dragKey))this.fx.drawTrajectory(props.ball.position,1.19*this.dragValue,PITCH.line,1,.82);
    if(action){
      const celebration=['mvp','shine','lift','teamLift','romeLift','bronze','wave','roar'].includes(action);
      const cue=age>1.47?2:age>.73?1:0;
      if(celebration){
        this.wave=Math.max(this.wave,.83*Math.sin(Math.PI*clamp(age/runs[action])));
        if(cue>0&&cue!==this.lastCue){
          this.lastCue=cue;const wide=['wave','roar','teamLift','romeLift'].includes(action);
          const pos=wide?this.set.position:this.target.position,s=cue===1?-1:1;
          this.fx.emit(pos.x+s*(wide?2.55:.54),pos.y+1.13,pos.z,'paper',wide?1.2:.68);
          this.fx.emit(pos.x-s*(wide?2.28:.49),pos.y+1.35,pos.z,'flare',.82);
          this.fx.ripple(pos.x,pos.z,wide?2.26:1.24);
          if(cue===1)sfx.confettiPop();
        }
      }
    }
    if(props.scarf.visible){
      props.scarf.position.copy(props.one.position);props.scarf.quaternion.copy(props.one.quaternion);
    }
    const targets=[props.one,props.two,props.three,props.ball,props.keeper];
    shadows.forEach((shadow,i)=>{
      const target=targets[i];shadow.visible=target.visible&&target.scale.x>.02;
      if(shadow.visible){
        shadow.position.set(target.position.x,.409,target.position.z);
        shadow.scale.setScalar(i===3?.55*target.scale.x:1);
      }
    });
    const v=this.turn;
    const reveal=!v?1:v.swapped?(v.p-turnSplit)/(1-turnSplit):1-v.p/turnSplit;
    if(v)this.animateTurn(reveal);
    const opening=calm.matches ? 1 : v?.swapped ? ramp(reveal,.53,.94) :
      this.state==='building' ? ramp(this.buildTime,.85,1.46) : 1;
    this.venue.update(t,reveal,v?.dir||1,calm.matches?0:this.wave,age,v?.swapped?ramp(reveal,0,.45):1,opening);
  }
  update(dt,player){
    super.update(dt);
    this.near=!!player&&this.state!=='dormant'&&this.focusDistance(player.position.x,player.position.z)<this.interactionRadius;
    if(this.state==='dormant'||!this.venue){this.cancelAutoStory();return null;}
    this.story.update(dt,this.near&&!this.turn);
    if(!this.near||this.state!=='ready'||this.story.busy||this.action||this.dragKey){
      this.cancelAutoStory();
    }else if(this.autoStoryTimer!==null&&!this.turn){
      this.autoStoryTimer-=dt;
      if(this.autoStoryTimer<=0){
        this.autoStoryTimer=null;
        this.openStory();
      }
    }
    if(this.turn)this.advanceTurn(dt);
    if(this.action){
      this.energy=Math.max(0,this.energy-dt*.68);this.elapsed+=dt;
      if(this.elapsed>=runs[this.action])this.finish();
    }
    this.animate();
    this.fx.update(this.time,dt);return null;
  }
  setDetailLevel(factor=1){
    const f=THREE.MathUtils.clamp(factor,0,1);
    this.root.visible=!this.root.userData?.studioHidden&&f>0.25;
  }
}