import * as THREE from 'three';
import { AnniversaryStage } from './anniversaryScenes.js';
import { sfx } from '../audio.js';
import { makeHandDrawnStarCanvas } from '../ui/bagAndShowcase.js';
import { ExhibitStory } from '../ui/exhibitStory.js';
import { exhibitGlow } from './exhibitGlow.js';
import { starCupStory } from './starCupStory.js';
import { PITCH, field, coach, matchGoal, scoreSign, cornerFlag, silverCup, terraces, rail, starShape, piece } from './starCupProps.js';
import { makePlay, KICK, HEADER, GOAL, END, HIT } from './starCupPlay.js';
import { matchEffects } from './starCupEffects.js';
import './starCupScene.css';

export const STAR_CUP_ITEM = { id: 'star_cup_2018', name: '广域星空杯冠军星章', category: 'souvenir' };
const CUP=[3.89,.404,2.56], BOOK=[-3.77,.404,2.53];
const length={goal:END, cup:2.16, bus:2.28};
const {clamp}=THREE.MathUtils;
const child=parent=>{const obj=new THREE.Group();parent.add(obj);return obj;};

export class StarCupScene extends AnniversaryStage {
  constructor(scene,world,options,store,onAward) {
    super(scene,world,options);
    this.store=store;
    this.onAward=onAward;
    this.awarded=store.profile.inventory.some(item=>item.id===STAR_CUP_ITEM.id);
    this.seenGoal=this.awarded || !!store.profile.stats.starCupHeaderSeen;
    this.seenCup=this.awarded || !!store.profile.stats.starCupTrophySeen;
    this.action=null;
    this.elapsed=0;
    this.interactionRadius=options.interactionRadius || 5.5;
    this.near=false;
    const standArt=makeHandDrawnStarCanvas('2018',256).toDataURL('image/png');
    this.story=new ExhibitStory({...starCupStory,pages:[{...starCupStory.pages[0],standArt}]});
    this.story.dialog.classList.add('star-cup-book');
    this.story.dialog.addEventListener('close',()=>this.showAward());
    this.reduced=matchMedia('(prefers-reduced-motion: reduce)');
    this.center=new THREE.Vector3();
  }
  get standSpot() { return this.toWorld(-1.05,0,3.94); }
  get focusTarget() { return this.toWorld(0,1.62,-.20); }
  // The bus and trophy occupy opposite corners during the turn on portrait screens.
  get frameWidth() {return 10.78+.96*this.headerView;}
  get headerView() {
    if(this.action!=='goal' || this.reduced.matches)return 0;
    return THREE.MathUtils.smoothstep(this.elapsed,.48,1.56)*(1-THREE.MathUtils.smoothstep(this.elapsed,1.95,3.20));
  }
  get available() {return this.state==='ready' && !this.action && !this.story.busy && this.near;}

  async init() {
    await super.init();
    this.totalDuration=1.74;
    const assemble=(id,x,y,z,delay,effect='rise',duration=.59)=>this.addAssemblyGroup(id,[x,y,z],delay,duration,effect);
    field(assemble('pitch',0,0,0,0));
    this.bus=child(assemble('coach',-2.79,0,-3.57,.15,'slide',.79));
    this.bus.rotation.y=.05;
    coach(this.bus);
    this.rows=terraces(assemble('stands',2.85,0,-3.11,.23));
    rail(assemble('pennants',0,0,-3.93,.34));
    const goal=assemble('goal',0,PITCH.floor,PITCH.line,.19);
    this.flexNet=matchGoal(goal);
    this.score=scoreSign(assemble('score',0,0,-3.25,.35));
    for (const side of [-1,1]) {
      const flag=child(assemble('flag'+side,side*PITCH.side,PITCH.floor,PITCH.line,.39,'pop'));
      if(side===-1)flag.rotation.y=Math.PI;
      flag.scale.y=1.24;
      cornerFlag(flag,side===-1?0xe5b858:undefined);
    }
    this.trophy=child(assemble('silver',...CUP,.67,'pop',.73));
    const {silver,rim}=silverCup(this.trophy);
    this.glowCup=exhibitGlow([silver,rim],{intensity:.35,color:0xffdb79});
    const display=child(assemble('exhibit',...BOOK,.58));
    display.scale.setScalar(.87);
    this.reader=this.story.mountAlbum(display);
    this.team=assemble('players',0,0,0,.74,'rise',.70);
    this.play=await makePlay(this.team);
    this.effects=matchEffects(this.team,this.play);
    this.orbit=child(this.trophy);
    const geometry=starShape();
    const gold=new THREE.MeshStandardMaterial({color:0xe6b858,emissive:0xd99b36,emissiveIntensity:.35,metalness:.18,roughness:.52});
    this.stars=Array.from({length:12},()=>piece(this.orbit,geometry,gold,0,0,0));

    const target=(parent,w,h,d,y,action)=>{
      const obj=piece(parent,new THREE.BoxGeometry(w,h,d),new THREE.MeshBasicMaterial({visible:false}),0,y,0);
      obj.userData.action=action;
      this.clickables.push(obj);
      return obj;
    };
    this.strikerHit=target(this.play.striker.root,.94,1.32,.93,.68,'goal');
    this.trophyHit=target(this.trophy,1.30,1.83,1.23,.90,'cup');
    this.busHit=target(this.bus,2.67,1.40,1.03,.67,'bus');
    this.play.ball.userData.action='goal';
    this.clickables.push(this.play.ball,this.reader.hit);
    this.addLocalCollider(BOOK[0],BOOK[2],.75);
    this.addLocalCollider(CUP[0],CUP[2],.62);
    this.addLocalCollider(-2.79,-3.57,1.02);
    this.addLocalCollider(2.85,-3.34,1.01);
    for(const x of [-2.76,-1.38,0,1.38,2.76])this.addLocalCollider(x,-.17,1.68);
    this.animate(0);
    this.applyTimeline(0);
  }

  drawExhibit(camera,visible) {
    const show=visible && this.available;
    if(show)this.strikerHit.getWorldPosition(this.center);
    this.story.draw(camera,show,this.center,.82*this.scale,this.seenGoal);
  }

  handleClick(mesh) {
    return mesh.visible && this.start(mesh.userData.action);
  }

  start(action) {
    if(!this.available)return false;
    if(action==='mail'){this.story.open();return true;}
    if(!Object.hasOwn(length,action) || (action==='bus' && !this.seenGoal))return false;
    if(action==='goal' && !this.story.beginPerformance())return false;
    this.action=action;
    this.elapsed=0;
    if(action==='goal')sfx.dribbleTap(2);
    else if(action==='cup')sfx.chime(2);
    else sfx.cheer();
    this.animate(0);
    return true;
  }

  animate(t) {
    const goal=this.action==='goal', cup=this.action==='cup', bus=this.action==='bus';
    const age=goal?t-GOAL:bus?t:-1;
    this.play.update(goal||bus?t:0,this.time,bus);
    this.effects(t,this.action);
    this.flexNet(goal?age:-1,HIT);
    const pop=goal && age>0?Math.sin(Math.PI*clamp(age/.48,0,1)):0;
    this.score(goal?t>=GOAL:this.seenGoal,pop);
    for(const [i,row] of this.rows.entries()){
      const wave=age>.09*i && age<2.34?Math.max(0,Math.sin(8.5*age-i))*(1-clamp((age-1.53)/.81,0,1)):0;
      row.position.y=.54+.38*i+.14*wave+.009*Math.sin(this.time*2.8+i);
      row.rotation.z=.039*wave*(i?1:-1);
    }
    this.bus.rotation.z=bus?.036*Math.sin(t*11)*Math.sin(Math.PI*t/length.bus):0;
    this.busHit.visible=this.seenGoal;
    const u=cup?clamp(t/length.cup,0,1):0;
    const lift=Math.sin(u*Math.PI);
    this.trophy.position.y=.019*(1+Math.sin(this.time*2.9))+.34*lift;
    this.trophy.rotation.y=.1*Math.sin(this.time*.93)+Math.PI*2*u*u*(3-2*u);
    this.glowCup(this.time,this.available||cup);
    this.orbit.visible=cup;
    if(cup)this.stars.forEach((star,i)=>{
      const phase=i*Math.PI/6+t*4.3, radius=.53+.37*lift;
      star.position.set(radius*Math.cos(phase),.94+.31*Math.sin(phase)+.17*Math.sin(t*3),radius*Math.sin(phase));
      star.scale.setScalar((i%3===0?.115:.074)*lift);
      star.rotation.set(-.18,phase+.4,t*2+i);
    });
  }

  // Defer the inventory celebration until the player closes the match story.
  showAward() {
    if(!this.pendingAward || this.story.busy || this.action)return;
    this.pendingAward=false;
    this.onAward(this.toWorld(CUP[0],1.32,CUP[2]));
  }

  async complete(action) {
    if(action==='goal' && !this.seenGoal) {
      this.seenGoal=true;
      await this.store.incrementStat('starCupHeaderSeen');
    }
    if(action==='cup' && !this.seenCup) {
      this.seenCup=true;
      await this.store.incrementStat('starCupTrophySeen');
    }
    if(this.awarded||!this.seenCup||!this.seenGoal)return;
    this.awarded=true;
    try {
      this.pendingAward=await this.store.collectItem(STAR_CUP_ITEM);
      this.showAward();
    } catch(error) {this.awarded=false;console.error('星空杯藏品保存失败',error);}
  }

  replayBuild(speed=1) {
    this.story.reset();
    this.action=null;
    this.elapsed=0;
    super.replayBuild(speed);
  }

  update(dt,player) {
    super.update(dt);
    this.near=!!player && Math.hypot(player.position.x-this.cx,player.position.z-this.cz)<this.interactionRadius;
    if(this.state==='dormant')return null;
    if(this.action){
      const before=this.elapsed;
      // Let the viewer read the change of direction at the forehead without a cut.
      const normalRate=THREE.MathUtils.smoothstep(Math.abs(before-HEADER),.038,.26);
      this.elapsed+=dt*(this.action==='goal' ? .49+.51*normalRate : 1);
      if(this.action==='goal'){
        const crossed=at=>before<at && this.elapsed>=at;
        if(crossed(KICK)){sfx.kick();sfx.whoosh();}
        if(crossed(HEADER))sfx.dribbleTap(3);
        if(crossed(GOAL)){sfx.net();sfx.championshipLanding();}
        if(crossed(GOAL+.56))sfx.confettiPop();
      }
      if(this.elapsed>=length[this.action]){
        const finished=this.action;
        this.action=null;this.elapsed=0;
        if(finished==='goal')this.story.completePerformance();
        this.complete(finished).catch(console.error);
      }
    }
    this.story.update(dt, this.near || !!this.action);
    this.animate(this.elapsed);
    return null;
  }
}
