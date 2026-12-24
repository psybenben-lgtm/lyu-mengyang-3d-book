import * as THREE from 'three';
import { AnniversaryStage } from './anniversaryScenes.js';
import { ExhibitStory } from '../ui/exhibitStory.js';
import { initAudio, sfx, taoduAmbience, taoduCheer } from '../audio.js';
import { group } from './cup2034Art.js';
import { createCupEffects } from './cup2034Effects.js';
import { matchCelebration } from './taoduCelebration.js';
import { PITCH,matchGoal,cornerFlag,starShape } from './starCupProps.js';
import { piece } from './exhibitProps.js';
import { salouBase,backdrop,surfBoard,salouTrophy } from './surfCupArt.js';
import { makeFinal,FINAL as F } from './surfCupPlay.js';
import { SURF_MEDAL,surfCupStory } from './surfCupStory.js';

const {smoothstep:ease,clamp}=THREE.MathUtils;
const pulse=(t,start,width)=>Math.sin(Math.PI*clamp((t-start)/width,0,1));
const ALBUM=[-3.77,.407,2.53];

export class SurfCupScene extends AnniversaryStage {
  constructor(scene,world,options,store,onAward){
    super(scene,world,options);
    this.store=store;this.onAward=onAward;
    this.awarded=store.profile.inventory.some(item=>item.id===SURF_MEDAL.id);
    this.story=new ExhibitStory(surfCupStory);
    this.story.dialog.addEventListener('close',()=>this.showAward());
    this.interactionRadius=options.interactionRadius;
    this.near=false;this.action=null;this.elapsed=0;
    this.center=new THREE.Vector3();
    this.frameWidth=10.65;
  }
  get standSpot(){return this.toWorld(2.09,0,4.25);}
  get focusTarget(){return this.toWorld(0,1.86,-.04);}
  get available(){return this.state==='ready'&&this.near&&!this.action&&!this.story.busy;}

  async init(){
    await super.init();
    const build=(id,x,y,z,delay,style='rise')=>this.addAssemblyGroup(id,[x,y,z],delay,.63,style);
    this.waves=salouBase(build('shore',0,0,0,0));
    this.stands=[];
    for(const s of [-1,1]){
      const fanStand=build('supporters'+s,s*3.13,0,-2.86,.21+.065*s);
      this.stands.push(backdrop(fanStand,s));
      const flag=group(build('flag'+s,s*PITCH.side,PITCH.floor,PITCH.line,.36,'pop'));
      flag.rotation.y=s<0?Math.PI:0;
      cornerFlag(flag,s<0?0xe3b85e:0xc8574a);
    }
    this.flexNet=matchGoal(build('goal',0,PITCH.floor,PITCH.line,.26));
    this.board=surfBoard(build('score',0,0,-3.10,.41,'pop'));
    const display=group(build('album',...ALBUM,.6));
    display.scale.setScalar(.82);
    this.reader=this.story.mountAlbum(display);
    const team=build('final',0,0,0,.72,'rise');
    this.play=makeFinal(team);
    this.trophy=group(build('gold',0,0,0,.59,'pop'));
    this.gold=salouTrophy(this.trophy);
    const star=starShape(),glitter=new THREE.MeshBasicMaterial({color:0xf0cf7e,toneMapped:false});
    this.stars=Array.from({length:8},()=>piece(this.trophy,star,glitter,0,0,0));
    this.party=matchCelebration(team);
    this.fx=createCupEffects(team);
    this.fx.reset(3);
    this.hit=piece(this.play.girls.shi.root,new THREE.BoxGeometry(1.18,1.79,1.14),
      new THREE.MeshBasicMaterial({visible:false}),0,.87,0);
    this.hit.userData.action=this.play.ball.userData.action='final';
    this.clickables.push(this.hit,this.play.ball,this.reader.hit);
    for(const x of [-2.86,-1.44,0,1.44,2.86]){
      this.addLocalCollider(x,0,1.21);
      this.addLocalCollider(x,-1.63,1.47);
      this.addLocalCollider(x,1.51,1.52);
    }
    this.addLocalCollider(ALBUM[0],ALBUM[2],.84);
    this.addLocalCollider(3.89,2.56,.68);
    this.totalDuration=1.63;
    this.animate(0,0);
    this.applyTimeline(0);
  }

  drawExhibit(camera,visible){
    const show=visible&&this.available;
    if(show)this.hit.getWorldPosition(this.center);
    this.story.draw(camera,show,this.center,.96*this.scale,this.awarded);
  }
  handleClick(mesh){return mesh.visible&&this.start(mesh.userData.action);}
  start(action){
    if(!this.available)return false;
    if(action==='mail'){this.story.open();return true;}
    if(action!=='final'||!this.story.beginPerformance())return false;
    initAudio();
    this.action=action;this.elapsed=0;
    this.party.clear();this.fx.reset(3);
    sfx.tryoutWhistle();
    return true;
  }
  showAward(){
    if(!this.pendingAward||this.story.busy||this.action)return;
    this.pendingAward=false;
    this.onAward(this.toWorld(3.89,1.45,2.56));
  }
  async award(){
    if(this.awarded)return;
    this.awarded=true;
    try{
      this.pendingAward=await this.store.collectItem(SURF_MEDAL);
      this.showAward();
    }catch(error){
      this.awarded=false;
      console.error('冲浪杯奖章保存失败',error);
    }
  }
  replayBuild(speed=1){
    this.story.reset();this.action=null;this.elapsed=0;
    this.party.clear();this.fx.reset(3);
    super.replayBuild(speed);
  }

  beats(before,t){
    const crossed=at=>before<at&&t>=at;
    if(crossed(F.strike)||crossed(F.penalty)||crossed(F.kick)){
      sfx.kick();sfx.whoosh();
      const first=t<F.change;
      this.fx.emit(first?-.73:0,.48,first?1.16:-.31,'dust',.88);
    }
    if(crossed(F.equal)){
      sfx.net();taoduCheer(.35);
      this.party.flash(1.21,1.43,-1.86,1.24);
      this.party.hit(.046);this.party.burst(1.5,1.29,-1.83,24);
      this.fx.ripple(1.18,-1.86,1.25);
    }
    if(crossed(F.change-.17)||crossed(F.last-.17)){
      sfx.whoosh();
      this.fx.emit(0,.58,-.56,'splash',1.5);
    }
    if(crossed(F.save)){
      const p=this.play.savePoint;
      sfx.dribbleTap(3);sfx.taoduApplause(.42,.88);this.party.hit(.058);
      this.fx.emit(p.x,p.y,p.z,'splash',1.34);
      this.party.flash(p.x,p.y,p.z,1.16);
    }
    if(crossed(F.win)){
      sfx.net();taoduCheer(.71,true);this.party.hit(.092);
      this.fx.ripple(-1.23,-1.79,1.85);
      this.party.flash(-1.2,1.03,-1.93,1.73);
      for(const side of [-1,1])this.party.burst(side*3.24,.83,-1.42,61,-side);
    }
    if(crossed(F.lift-.11)){
      sfx.confettiPop();sfx.chime(3);
      for(const side of [-1,1]){
        this.party.burst(side*2.88,.52,1.78,55,-side*.75,true);
        this.fx.emit(side*2.48,.76,1.18,'flare',.85);
      }
      this.fx.ripple(0,1.31,2.6);
    }
    if(crossed(F.lift+.13))this.party.flash(.32,3.77,1.42,.89);
    if(crossed(F.lift+.81)){sfx.cupSettle();this.fx.ripple(0,2.09,1.1);}
  }

  animate(t,dt){
    const time=this.time;
    this.play.update(t,time,this.flexNet,this.fx);
    const victory=ease(t,F.win,F.win+.28);
    const cheer=pulse(t,F.equal,.84)+.81*pulse(t,F.save,.81)+victory;
    this.stands.forEach(({rows,crest},side)=>{
      crest.position.y=.20+.042*Math.sin(2.26*time+side);
      rows.forEach((row,k)=>{
        row.position.y=.64+.28*k+.013*Math.sin(3.26*time+side+k)+.18*cheer*Math.max(0,Math.sin(10*time+2*side+k*1.7));
      });
      this.waves[side].position.y=.22+.023*Math.sin(3*time+side);
    });
    if(t>=F.win||(!this.action&&this.awarded))this.board('点球',5,3,pulse(t,F.win,.44));
    else if(t>=F.last)this.board('点球 · 张苗倩',4,3,pulse(t,F.last,.36));
    else if(t>=F.change)this.board(t>=F.save?'周雨诺扑出':'点球首轮',0,0,pulse(t,F.save,.44));
    else this.board(t>=F.equal?'石梦琪扳平':'49′',t>=F.equal?1:0,1,pulse(t,F.equal,.43));
    const lift=ease(t,F.win+.26,F.lift);
    // Toss the cup above the team, then settle it on the grass like the podium photo.
    const land=clamp((t-F.lift-.08)/.73,0,1);
    const bounce=.21*pulse(t,F.lift+.81,.28)+.068*pulse(t,F.lift+1.09,.17);
    const y=.51+.054*Math.sin(time*2.96)*(1-lift)+2.52*Math.sin(lift*Math.PI*.5)-2.62*land*land+bounce;
    this.trophy.position.set(3.89*(1-lift),y,2.56-1.21*lift+.74*land);
    this.trophy.rotation.set(-.22*lift,Math.PI*2*lift-.21*(1-lift)+.12*Math.sin(time*2),.066*Math.sin(time*3)*(1-land));
    this.trophy.scale.setScalar(1.22-.18*lift-.11*land);
    this.gold.emissiveIntensity=.13+.08*Math.sin(time*3.4)+.28*lift;
    this.stars.forEach((o,i)=>{
      const a=time*1.13+i*Math.PI*.25;
      o.position.set(.71*Math.cos(a),.60+.36*Math.sin(a*2+time),.54*Math.sin(a));
      o.scale.setScalar((.052+.036*Math.sin(time*4+i))*(1+lift*.46));
      o.rotation.set(-.25,0,a*1.32);
    });
    this.party.update(dt);this.fx.update(time,dt);
  }

  update(dt,player){
    super.update(dt);
    this.near=!!player&&Math.hypot(player.position.x-this.cx,player.position.z-this.cz)<this.interactionRadius;
    const active=this.near&&this.state==='ready'&&!this.story.isOpen;
    if(active||this.wasActive)taoduAmbience(active,this.elapsed>=F.win ? 1 : this.action ? .44 : .12);
    this.wasActive=active;
    if(this.state==='dormant')return;
    if(this.action){
      const before=this.elapsed;
      this.elapsed+=dt*(.58+.42*ease(Math.abs(before-F.save),.028,.18));
      this.beats(before,this.elapsed);
      if(this.elapsed>=F.end){
        this.action=null;this.story.completePerformance();this.award();
      }
    }
    this.story.update(dt,this.near||!!this.action);
    if(!this.story.busy&&!this.action)this.elapsed=0;
    this.animate(this.elapsed,dt);
  }
}
