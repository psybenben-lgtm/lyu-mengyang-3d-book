import * as THREE from 'three';
import { AnniversaryStage } from './anniversaryScenes.js';
import { group } from './cup2034Art.js';
import { buildCupVenue } from './cup2034Venues.js';
import { createParade } from './cup2034Parade.js';
import { createFinal, SECTIONS, sectionAt } from './cup2034Final.js';
import { createCupEffects } from './cup2034Effects.js';
import { programme } from './cup2034Program.js';
import { makeYearbook, bookSpot } from './cup2034Book.js';
import { initAudio, sfx } from '../audio.js';
import { CupStory, cup2034Story } from './cup2034Story.js';
import { enableClayShadows } from './chibiFigures.js';
import './cup2034Story.css';

const clamp=x=>Math.max(0,Math.min(1,x));
const ease=x=>{const p=clamp(x);return p*p*(3-2*p);};
const ramp=(x,a,b)=>ease((x-a)/(b-a));
const pages=new Set(['previousPage','nextPage','turnPage']);
const turnSplit=.35;
const calm=matchMedia('(prefers-reduced-motion: reduce)');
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
    // Leave room for the open title on short phones and clear the bottom dock on desktop.
    const unit=innerWidth/this.frameWidth;
    const top=portrait?Math.min(253,166+innerWidth*.217):0;
    const offset=portrait?Math.max(0,top+.36*innerWidth-innerHeight*.5)/(.83*unit):.08;
    return this.toWorld(0,(portrait?1.06:.88)+offset,portrait?1.27:.72);
  }
  get frameWidth(){return 12.95;}
  get interactionRadius(){return 9.15*this.scale;}
  focusDistance(x,z){
    return Math.min(Math.hypot(x-this.cx,z-this.cz),Math.hypot(x-this.bookCenter.x,z-this.bookCenter.z)+2.9*this.scale);
  }
  async init(){
    await super.init();
    this.totalDuration=1.53;
    this.venueRoot=this.addAssemblyGroup('suzhou-venues',[0,0,0],0,.74,'rise');
    this.venue=buildCupVenue(this.venueRoot);
    this.set=group(this.addAssemblyGroup('events',[0,0,0],.28,.85,'rise'));
    this.book=makeYearbook(this.addAssemblyGroup('yearbook',[0,0,0],.19,.75,'rise'));
    this.bookCenter=this.toWorld(bookSpot.x,0,bookSpot.z);
    this.center=new THREE.Vector3();
    this.story=new CupStory({...cup2034Story,cues:{...cup2034Story.cues}});
    const display=group(this.addAssemblyGroup('cup-album',[0,0,0],.52,.69,'rise'));
    this.reader=this.story.mountAlbum(display,[...this.story.data.pages].reverse());
    enableClayShadows(display,{cast:true,receive:true});
    this.reader.hit.userData.onStageClick=()=>this.story.onAction('read');
    this.readHint=document.createElement('button');
    this.readHint.type='button';
    this.readHint.className='cup-read-hint';
    this.readHint.textContent='翻看相册';
    this.readHint.onclick=()=>this.story.onAction('read');
    this.story.root.append(this.readHint);
    this.display=display;this.displayPoint=new THREE.Vector3();

    this.fx=createCupEffects(this.set);
    this.moments=new Map();
    this.arrived=false;this.admitted=false;this.pendingTap=null;
    this.emblem=target(this.set,0,.48,.36,2.64,.55,2.36);
    this.standSign=target(this.set,0,2.31,-2.71,4.51,1.13,.83);
    this.cameraStand=target(this.set,2.91,1.17,3.18,1.32,1.65,1.02);
    this.ticket=target(this.set,0,1.06,3.28,4.13,1.25,1.02);
    this.ticket.userData.cupAction='tear';
    this.emblem.userData.onStageClick=this.standSign.userData.onStageClick=
      this.cameraStand.userData.onStageClick=()=>this.story.onAction('play');
    this.rows=Array.from({length:SECTIONS},(_,i)=>{
      const m=target(this.set,...sectionAt(i),1.37,1.62,1.49);
      m.userData.cupAction='wave'+i;
      return m;
    });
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
      display.scale.setScalar(small?1.37:.94);
      display.position.set(small?3.35:3.08,0,small?10.76:5.52);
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
    this.elapsed=0;this.action=null;this.turn=null;
    this.mountChapter(0);this.book.show(0);this.animate();
    this.applyTimeline(this.state==='ready'?this.totalDuration:this.buildTime,false);
  }
  mountChapter(index){
    const safe=Math.max(0,Math.min(programme.length-1,index|0));
    if(this.moment)this.moment.root.visible=false;
    this.selected=safe;this.chapter=programme[safe];
    this.onChapterChange?.(this.chapter,this.selected);
    const night=this.chapter.year===2026;
    if(night)this.admitted=false;
    else this.arrived=false;
    this.venue.select(this.chapter.venue);this.fx.reset(this.chapter.palette);
    if(!this.moments.has(safe))this.moments.set(safe,(night?createFinal:createParade)(this.set,this.fx));
    this.moment=this.moments.get(safe);this.moment.root.visible=true;
    this.moment.house?.reset();
    this.syncTargets();
  }
  syncTargets(){
    const night=this.selected===1;
    this.mainTarget=night?(this.admitted?this.rows[4]:this.ticket):(this.arrived?this.cameraStand:this.emblem);
    this.hotspots=night?(this.admitted?this.rows:[this.ticket]):
      (this.arrived?[this.cameraStand]:[this.emblem,this.standSign]);
    this.clickables=[this.book.left,this.book.right,this.book.center,this.reader.hit,...this.hotspots];
    this.story.data.cueBelow=!(night&&this.admitted);
    this.story.data.cues.play=night&&this.admitted?'掀起人浪':
      !night&&this.arrived?'按下快门':this.chapter.cue;
  }
  get primarySlot(){return 4;}
  getSelectedIndex(){return this.selected ?? 0;}
  setOnYearComplete(fn){this.onYearComplete=typeof fn==='function'?fn:null;}
  selectYear(index){
    const idx=modulo(index);
    if(this.turn)this.finishTurn();
    if(this.action)this.finish(false);
    this.mountChapter(idx);
    this.book?.show?.(idx);
    this.animate();
    return idx;
  }
  openStory(){
    if(this.state!=='ready'||!this.near||this.story.busy||this.turn||this.pendingTap)return false;
    if(this.action)this.finish(false);
    this.story.open(this.selected);
    const wp=this.display?.getWorldPosition?.(new THREE.Vector3()) || this.center?.clone?.();
    this.onYearComplete?.(this.chapter?.year, wp);
    return true;
  }
  drawExhibit(camera,visible){
    const show=visible&&this.near&&this.state==='ready'&&!this.story.busy&&!this.turn&&!this.action&&!this.pendingTap;
    const night=this.selected===1;
    if(show){
      this.story.data.cueAbove=!(innerHeight<=540&&innerWidth>innerHeight&&
        (night?!this.admitted:this.arrived));
      const p=this.display.getWorldPosition(this.displayPoint).project(camera);
      const x=THREE.MathUtils.clamp((1+p.x)*innerWidth/2,59,innerWidth-59);
      this.readHint.style.left=x+'px';
      this.readHint.style.top=Math.min(innerHeight-(this.book?.portrait.matches?52:102),(1-p.y)*innerHeight/2+9)+'px';
      if(night&&!this.admitted)this.center.copy(this.toWorld(1.49,1.06,3.28));
      else this.mainTarget.getWorldPosition(this.center);
      const hide=night&&this.admitted&&this.moment.house.achieved;
      this.story.root.toggleAttribute('data-wave-done',hide);
    }
    const radius=night?(this.admitted ? .66 : .63):(this.arrived ? .56 : .68);
    this.story.draw(camera,show,this.center,radius*this.scale);
  }
  directKey(mesh){
    const key=mesh.userData.cupAction;
    return pages.has(key)||key==='tear'||key?.startsWith('wave')?key:null;
  }
  // The shared map forwards pointer events through these hooks. Only a release
  // commits a tap. Movement cancels it and never advances an animation.
  beginDrag(key){
    if(this.story.busy||this.turn||this.pendingTap)return false;
    this.pendingTap=key;
    return true;
  }
  drag(key,amount){
    if(Math.abs(amount)*Math.min(155,innerWidth*.30)>9)this.cancelDrag();
  }
  endDrag(key){
    if(this.pendingTap!==key)return;
    this.pendingTap=null;
    if(pages.has(key)){
      if(this.action)this.finish(false);
      this.beginTurn(key==='previousPage'?-1:1);
    }else if(key==='tear')this.story.onAction('play');
    else this.start(Number(key.slice(4)));
  }
  cancelDrag(){this.pendingTap=null;}
  beginTurn(dir){
    initAudio();sfx.fabric();
    const to=modulo(this.selected+dir);
    this.turn={to,dir,p:0,swapped:false};
    this.book.start(this.selected,to,dir);
    this.fx.reset(this.chapter.palette);
  }
  finishTurn(){
    if(!this.turn)return;
    this.turn=null;this.book.finish(this.selected);
    this.animate();
  }
  advanceTurn(dt){
    const v=this.turn;
    const duration=calm.matches?.54:v.to===1?1.89:1.46;
    v.p=clamp(v.p+dt/duration);
    this.book.progress(ease(v.p/.70));
    if(!v.swapped&&v.p>=turnSplit){
      this.mountChapter(v.to);v.swapped=true;sfx.pop(v.to);
    }
    if(v.p>=1)this.finishTurn();
  }
  triggerCollapse(){
    this.story.reset();this.cancelDrag();if(this.action)this.finish(false);
    this.finishTurn();super.triggerCollapse();
  }
  start(section=this.primarySlot){
    if(this.state!=='ready'||this.story.busy||this.turn||this.pendingTap||this.action)return false;
    initAudio();
    if(this.selected===1&&this.admitted){
      return this.moment.house.wave(section,this.time);
    }
    this.action=this.selected===0&&this.arrived?'photo':this.chapter.action;this.elapsed=0;
    this.moment.begin(this.action);this.animate();return true;
  }
  playingTap(ray){
    return ray.intersectObjects(this.hotspots,false).length>0;
  }
  finish(commit=true){
    if(commit&&this.action==='parade')this.arrived=true;
    if(commit&&this.action==='admit')this.admitted=true;
    if(commit&&(this.action==='parade'||this.action==='admit'||this.action==='photo')){
      const wp=this.mainTarget?.getWorldPosition?.(new THREE.Vector3()) || this.center?.clone?.();
      this.onYearComplete?.(this.chapter?.year, wp);
    }
    this.action=null;this.elapsed=0;
    this.syncTargets();this.animate();
  }
  animate(){
    this.book.idle(this.time);
    const v=this.turn;
    const reveal=!v?1:v.swapped?(v.p-turnSplit)/(1-turnSplit):1-v.p/turnSplit;
    const house=this.moment.update({time:this.time,elapsed:this.elapsed,action:this.action,
      arrived:this.arrived,admitted:this.admitted,calm:calm.matches,reveal,dir:v?.dir||1,
      capture:()=>{if(this.near)this.story.keepsake();}});
    const opening=calm.matches ? 1 : v?.swapped ? ramp(reveal,.53,.94) :
      this.state==='building' ? ramp(this.buildTime,.85,1.46) : 1;
    this.venue.update(this.time,reveal,v?.dir||1,house,v?.swapped?ramp(reveal,0,.45):1,opening);
  }
  update(dt,player){
    super.update(dt);
    this.near=!!player&&this.state!=='dormant'&&this.focusDistance(player.position.x,player.position.z)<this.interactionRadius;
    if(this.state==='dormant'||!this.venue)return null;
    this.story.update(dt,this.near&&!this.turn);
    if(this.turn)this.advanceTurn(dt);
    if(this.action){
      this.elapsed+=dt;
      if(this.elapsed>=(this.action==='photo'?1.3:this.chapter.duration))this.finish();
    }
    this.animate();this.fx.update(this.time,dt);return null;
  }
  setDetailLevel(factor=1){
    const f=THREE.MathUtils.clamp(factor,0,1);
    this.root.visible=!this.root.userData?.studioHidden&&f>0.25;
  }
}
