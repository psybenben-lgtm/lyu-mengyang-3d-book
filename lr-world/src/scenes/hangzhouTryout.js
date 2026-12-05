import * as THREE from 'three';
import { AnniversaryStage } from './anniversaryScenes.js';
import { sfx } from '../audio.js';
import { TRYOUT_PASS } from './hangzhouArt.js';
import { piece, cue } from './exhibitProps.js';
import { makeTrainingGround, makeTrainingEquipment, makeNotice, makeWhistleDock, makeWhistle, contactShadow, SURFACE } from './hangzhouProps.js';
import { createTryoutPlayer, createMiaomiaoTryoutPlayer, poseTryoutPlayer } from './hangzhouPlayers.js';

const statKey={notice:'hangzhouNoticeRead',whistle:'hangzhouWhistleHeard'};
const ease=(t,a,b)=>THREE.MathUtils.smoothstep(t,a,b);
const lerp=THREE.MathUtils.lerp;
const DURATION={notice:2.35,whistle:2.65};
const whistleX=-2.06,whistleZ=1.09;

export class HangzhouTryout extends AnniversaryStage {
  constructor(scene,world,config,store,onAward) {
    super(scene,world,config);
    this.store=store;
    this.onAward=onAward;
    this.action=null;
    this.elapsed=0;
    this.prepared=false;
    this.posted=false;
  }
  get standSpot() { return this.toWorld(2.47,0,3.16); }
  get focusTarget() { return this.toWorld(0,1.04,.04); }
  async init() {
    await super.init();
    this.totalDuration=1.65;
    const assemble=(id,x,y,z,delay)=>this.addAssemblyGroup(id,[x,y,z],delay,.79,'rise');
    makeTrainingGround(assemble('training_ground',0,0,0,0));
    const hardware=assemble('training_gear',0,SURFACE,0,.14);
    makeTrainingEquipment(hardware);
    const board=assemble('noticeboard',-1.64,SURFACE,-.98,.18);
    this.board=board;
    this.notice=makeNotice(board);
    this.addLocalCollider(-1.63,-.98,1.16);
    const dock=assemble('whistle',whistleX,SURFACE,whistleZ,.42);
    makeWhistleDock(dock);
    this.whistle=new THREE.Group();
    dock.add(this.whistle);
    makeWhistle(this.whistle);
    this.addLocalCollider(whistleX,whistleZ,.63);
    const waves=new THREE.Group();
    waves.position.set(.46,.60,.04);dock.add(waves);
    this.waves=Array.from({length:3},()=>{
      const g=new THREE.TorusGeometry(.26,.018,8,24,1.58);
      g.rotateZ(-.79);
      return piece(waves,g,new THREE.MeshBasicMaterial({color:0xffe897,transparent:true,depthWrite:false}),0,0,0);
    });
    this.players=[];
    for(let index=0;index<4;index++){
      const x=-.29+index*.953, z=.56-index*.219;
      const lane=assemble('runner_'+index,x,SURFACE,z,.32+index*.115);
      contactShadow(lane,0,.04,.66,.55);
      const runner=index===0 ? await createMiaomiaoTryoutPlayer(lane) : createTryoutPlayer(lane,index);
      runner.root.scale.setScalar([1.02,.97,1.07,.99][index]);
      runner.root.rotation.y=-.13-index*.024;
      this.players.push(runner);
    }
    const prompts=assemble('prompts',0,0,0,.74);
    this.tags={
      notice:cue(prompts,'看告示',-1.66,2.80,-.97,1.12),
      whistle:cue(prompts,'吹哨',whistleX,1.48,whistleZ,1.02),
    };
    for(const [name,target] of Object.entries({notice:board,whistle:dock})){
      this.markClickable(target,()=>this.start(name));
      this.tags[name].userData.onStageClick=()=>this.start(name);
      this.clickables.push(this.tags[name]);
    }
    // The translucent halo and travelling sound arcs extend beyond the actual props.
    this.clickables=this.clickables.filter(o=>o!==this.notice.halo && !this.waves.includes(o));
    this.finishes=new Map();
    this.house.traverse(({material})=>{
      if(material?.isMeshStandardMaterial && !this.finishes.has(material)) this.finishes.set(material,material.color.clone());
    });
    this.animate();
    this.applyTimeline(0);
  }

  applyTimeline(t,sound=false) {
    super.applyTimeline(t,sound);
    if(!this.finishes) return;
    const light=lerp(.57,1,ease(t,0,this.totalDuration));
    for(const [material,color] of this.finishes) material.color.copy(color).multiplyScalar(light);
  }
  triggerCollapse() {
    if(this.action) return;
    super.triggerCollapse();
    this.prepared=false;
    this.posted=false;
  }
  start(action) {
    if(this.state!=='ready'||this.action) return;
    this.action=action;
    this.elapsed=0;
    if(action==='whistle') sfx.tryoutWhistle();
    else sfx.pencil();
    this.animate();
  }
  animate() {
    const t=this.elapsed, blowing=this.action==='whistle', reading=this.action==='notice';
    const reveal=reading?ease(t,.12,.69):Number(this.posted);
    this.notice.reveal.visible=reveal>0;
    this.notice.face.visible=reveal<1;
    this.notice.face.material.opacity=1-reveal;
    this.notice.reveal.position.set(0,1.44+.11*reveal,.156+.022*reveal);
    this.notice.reveal.material.opacity=reveal;
    this.notice.halo.material.opacity=.37+.08*Math.sin(this.time*2.6)+.29*reveal;
    const lift=blowing?Math.sin(Math.PI*ease(t,0,1.3)):0;
    this.whistle.position.set(0,.52+lift*.23+.012*Math.sin(this.time*2.2),0);
    this.whistle.rotation.set(-.13,-.34,-.17+lift*.25);
    this.waves.forEach((wave,i)=>{
      const age=(t-i*.145)/.78;
      wave.visible=blowing&&age>0&&age<1;
      if(!wave.visible) return;
      wave.position.set(age*.70,age*.15,-age*.05);
      wave.scale.setScalar(.46+age*1.58);
      wave.material.opacity=Math.sin(age*Math.PI);
    });
    this.players.forEach((player,i)=>{
      const cueTime=.23+i*.095;
      let ready=Number(this.prepared);
      if(blowing) ready=Math.max(ready*(1-ease(t,0,.23)),ease(t,cueTime,cueTime+.52));
      poseTryoutPlayer(player,ready,this.time,i);
    });
    for(const tag of Object.values(this.tags)) tag.visible=!this.action && this.state==='ready';
  }
  async finish(action) {
    const key=statKey[action];
    if(!this.store.profile.stats[key]) await this.store.incrementStat(key);
    const {stats,inventory}=this.store.profile;
    if(!stats[statKey.notice]||!stats[statKey.whistle]||inventory.some(i=>i.id===TRYOUT_PASS.id)) return;
    if(await this.store.collectItem(TRYOUT_PASS)) this.onAward(this.toWorld(-1.60,1.66,-.90));
  }

  update(dt) {
    super.update(dt);
    if(this.state==='dormant') return null;
    if(this.action){
      this.elapsed+=dt;
      if(this.elapsed>=DURATION[this.action]){
        const done=this.action;
        if(done==='whistle') this.prepared=true;
        if(done==='notice') this.posted=true;
        this.action=null;
        this.finish(done).catch(console.error);
      }
    }
    this.animate();
    return null;
  }
}