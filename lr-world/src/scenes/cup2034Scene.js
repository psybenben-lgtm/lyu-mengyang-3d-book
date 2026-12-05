import * as THREE from 'three';
import { AnniversaryStage } from './anniversaryScenes.js';
import { player, pose } from './exhibitPlayers.js';
import { group, makeProps } from './cup2034Art.js';
import { buildCupVenue } from './cup2034Venues.js';
import { preparePerformer, perform } from './cup2034Performance.js';
import { createCupEffects } from './cup2034Effects.js';
import { programme } from './cup2034Program.js';
import { markPitch } from './cup2034Markings.js';
import { makeYearbook, bookSpot } from './cup2034Book.js';
import { popPart, setPopAnchor, posePopPart } from './cup2034Transition.js';
import { initAudio, sfx } from '../audio.js';

const floor=.40, TAU=Math.PI*2;
const clamp=x=>Math.max(0,Math.min(1,x));
const ease=x=>{const p=clamp(x);return p*p*(3-2*p);};
const ramp=(x,a,b)=>ease((x-a)/(b-a));
const mix=THREE.MathUtils.lerp;
const runs={
  goal:2.7,equalise:2.7,winner:2.7,penalties:6.65,highlights:5.3,
  mvp:2.8,shine:2.25,lift:2.25,teamLift:3.15,romeLift:2.8,
  salute:2.25,scores:2.4,sign:2.6,lights:2.35,wave:2.5,bronze:2.3,
  coach:2.9,message:3.15,roar:2.6,timeline:6.0,info:3.6,
};
const actorKeys=['one','two','three'];
// Local x/z positions are on the tabletop, with the pitch surface at y=.40.
const layout={
  board:[-1.92,-1.39],penaltyBoard:[-.02,-1.35],goal:[1.62,-1.28],
  ball:[-.50,.79],spot:[-.50,.79],cup:[2.52,1.02],medal:[.3,.85],
  stadium:[-1.60,.32],desk:[.48,1.04],logo:[2.46,-.63],
  crowd:[-1.37,-1.14],rome:[1.70,.45],scarf:[-.12,1.12],
};
const placements=[
  {board:[-1.18,-1.89],goal:[3.07,-1.61],cup:[3.53,1.06],ball:[-1.51,1.03]},
  {board:[-2.30,-1.93],penaltyBoard:[-.32,-1.85],goal:[2.88,-1.69],spot:[1.0,.94],ball:[1.0,.94]},
  {board:[-.65,-2.01],goal:[2.80,-1.67],cup:[3.17,1.63],ball:[-2.15,1.01]},
  {board:[-2.34,-2.13],stadium:[-2.05,-.16],desk:[1.06,1.18],logo:[3.46,-.22]},
  {board:[2.16,-2.28],crowd:[-1.27,-1.55],goal:[2.52,.97],medal:[-.91,1.37]},
  {board:[-.47,-2.15],goal:[3.22,-1.61],cup:[2.31,1.62],ball:[-.93,1.16]},
  {board:[-3.21,-2.32],crowd:[-1.95,-1.28],rome:[1.86,1.17],scarf:[-.64,1.34]},
];
const poses=[
  [[-2.24,1.22,1.1],[.14,-.22,-.44]],
  [[.46,1.37,1.72],[2.88,-1.45,.05]],
  [[-2.69,.99,1.10],[.43,.65,.74]],
  [[.03,.73,.85],[2.03,.81,-.67]],
  [[-2.54,.58,-.08],[.58,.52,.20]],
  [[-2.51,.94,.74],[-1.34,1.00,1.32],[.70,-.35,-.62]],
  [[-.64,1.34,.12],[3.26,.57,-.72]],
];
const shooting=new Set(['goal','equalise','winner','penalties','highlights']);
const turnSplit=.35,turnSeconds=1.85;
const sceneryProps=new Set(['board','penaltyBoard','goal','stadium','crowd','desk','tactics']);

export class Cup2034Scene extends AnniversaryStage {
  get mapLabel(){return '苏州 · 2034杯赛历';}
  get standSpot(){return this.toWorld(4.30,0,3.72);}
  get focusTarget(){return this.toWorld(-.24,.65,1.54);}
  get frameWidth(){return 15.5;}
  get patchRenderOrder(){return -2;}
  get interactionRadius(){return 9.15*this.scale;}
  focusDistance(x,z){
    const pitchDistance=Math.hypot(x-this.cx,z-this.cz);
    return Math.min(pitchDistance,Math.hypot(x-this.bookCenter.x,z-this.bookCenter.z)+2.9*this.scale);
  }

  async init(){
    await super.init();
    this.totalDuration=1.35;
    this.venueBase=this.addAssemblyGroup('suzhou-venues',[0,0,0],0,.72,'rise');
    this.set=group(this.addAssemblyGroup('events',[0,-.345,0],.22,.86,'rise'));
    this.book=makeYearbook(this.addAssemblyGroup('yearbook',[0,0,0],.08,.77,'rise'));
    this.bookCenter=this.toWorld(bookSpot.x,0,bookSpot.z);
    this.pages=[];this.memories=new Map();
    this.art=makeProps(this.set);
    this.fx=createCupEffects(this.set);
    this.actors=await Promise.all(['v1','v2','v1'].map((v,i)=>player(this.set,v,[1.40,1.30,1.25][i])));
    this.actors.forEach((actor,i)=>{preparePerformer(actor);this.art.props[actorKeys[i]]=actor.root;});
    this.popProps=new Map();
    const props={...this.art.props,tactics:this.art.tactics};
    for(const [key,obj] of Object.entries(props)){
      if(key==='scarf')continue;
      const playerIndex=actorKeys.indexOf(key);
      const kind=playerIndex>=0?'player':sceneryProps.has(key)?'feature':'prop';
      const part=popPart(this.set,kind,0,0);
      part.contents.add(obj);
      this.popProps.set(key,part);
    }
    this.popProps.get('one').contents.add(this.art.props.scarf,this.art.medal);
    this.art.shadows.forEach(shadow=>{shadow.material=shadow.material.clone();});
    for(let i=0;i<3;i++)this.addLocalCollider(0,0,.1);
    for(const offset of [-1.55,0,1.55])this.addLocalCollider(bookSpot.x+offset,bookSpot.z,.82);
    this.action=null;this.elapsed=0;
    this.mountChapter(0);this.book.show(0);
    this.applyTimeline(this.state==='ready'?this.totalDuration:this.buildTime,false);
  }

  mountChapter(index){
    if(this.venue){
      this.memories.set(this.selected,{lit:this.lit,signed:this.signed,awarded:this.awarded,restScore:this.restScore});
      this.venue.root.visible=false;
    }
    if(!this.pages[index]){
      const venue=buildCupVenue(this.venueBase,index);
      venue.lettering=markPitch(venue.root,index,{...layout,...placements[index]},poses[index]);this.pages[index]=venue;
    }
    this.venue=this.pages[index];this.venue.root.visible=true;this.fx.reset(index);
    this.selected=index;
    this.chapter=programme[index];this.intro=0;
    this.restScore=this.chapter.score;
    this.lit=false;this.signed=false;this.awarded=false;
    Object.assign(this,this.memories.get(index));
    this.anchors={...layout,...placements[index]};
    const lettering=this.venue.lettering;
    const {props}=this.art;
    for(const [key,obj] of Object.entries(props)){
      obj.visible=key==='board'||this.chapter.props.includes(key)||actorKeys.indexOf(key)>=0&&actorKeys.indexOf(key)<poses[index].length;
      if(this.anchors[key])obj.position.set(this.anchors[key][0],floor,this.anchors[key][1]);
      obj.scale.setScalar(1);obj.rotation.set(0,0,0);
    }
    props.goal.scale.setScalar(1.23);props.cup.scale.setScalar(1.22);
    if(index===1)props.board.scale.setScalar(.91);
    if(index===3){props.board.scale.setScalar(.86);props.stadium.scale.setScalar(1.53);props.desk.scale.setScalar(1.29);props.logo.scale.setScalar(1.22);}
    this.art.eastWing.visible=index===6;
    if(index===4||index===6){
      if(index===4){props.goal.scale.setScalar(1.06);props.crowd.scale.setScalar(1.33);props.medal.scale.setScalar(1.32);}
      if(index===6){
        props.crowd.scale.setScalar(1.06);props.board.position.y=floor+.76;props.rome.scale.setScalar(1.29);
      }
    }
    for(const [key,part] of this.popProps){
      const actorIndex=actorKeys.indexOf(key);
      const [x,z]=actorIndex>=0?(poses[index][actorIndex]||[0,0]):
        key==='tactics'?[-3.59,.37]:this.anchors[key];
      setPopAnchor(part,x,floor,z);
      part.stagger=actorIndex>=0?actorIndex*.049:.09*clamp((x+4)/8);
      posePopPart(part,1,1);
    }
    this.clickables.length=0;
    this.chapter.actions.forEach(([key,act],i)=>{
      this.markClickable(props[key],()=>this.start(i));
      props[key].traverse(o=>{if(o.isMesh)o.userData.cupAction=act;});
    });
    // A tap on the ball on the penalty mark or the second score also counts.
    if(index===1){
      this.markClickable(props.ball,()=>this.start(0));
      props.ball.traverse(o=>{if(o.isMesh)o.userData.cupAction='penalties';});
      this.markClickable(props.penaltyBoard,()=>this.start(2));
    }
    if(index===6)this.markClickable(props.scarf,()=>this.start(1));
    this.clickables=this.clickables.filter(mesh=>{
      for(let obj=mesh;obj&&obj!==this.set;obj=obj.parent)if(!obj.visible)return false;
      return true;
    });
    lettering.forEach((m,i)=>{
      if(!m)return;
      m.userData.cupAction=this.chapter.actions[i][1];this.markClickable(m,()=>this.start(i));
    });
    this.clickables.push(this.book.left,this.book.right);
    const obstacles=[
      ['board','cup',[-3.1,-2.37,1.10]],['board','penaltyBoard',[-4.4,-.55,.75]],
      ['board','cup',[4.67,.93,.43]],['stadium','desk','logo'],
      ['crowd','board','medal'],['board','cup',[-4.34,-1.48,1.0]],['crowd','board','rome'],
    ][index];
    obstacles.forEach((obstacle,i)=>{
      const point=Array.isArray(obstacle)?obstacle:[...this.anchors[obstacle],({stadium:1.3,desk:.82,crowd:1.23,board:.77})[obstacle]||.42];
      const c=this.localCircles[i];[c.lx,c.lz,c.r]=point;
    });
    this.syncColliders(this.state==='ready');
    this.animate();
    this.onChapterChange?.(this.chapter, index);
  }
  directKey(mesh){
    const key=mesh.userData.cupAction;
    if(key==='previousPage'||key==='nextPage')return key;
    return ['goal','penalties','sign','shine','bronze','lift','romeLift','teamLift'].includes(key)?key:null;
  }
  beginDrag(key){
    if(this.turn&&!this.turn.held)return;
    this.cancelDrag();
    if(this.action)this.finish(false);
    this.dragKey=key;this.dragValue=0;
    if(key==='previousPage'||key==='nextPage'){
      const dir=key==='nextPage'?1:-1;
      this.beginTurn(dir);return;
    }
    if(key==='sign'){this.start(this.chapter.actions.findIndex(a=>a[1]===key));this.awaiting='sign';}
    else {
      const [target]=this.chapter.actions.find(a=>a[1]===key);
      const p=this.art.props[target].position;this.fx.ripple(p.x,p.z,.83);
    }
  }
  drag(key,amount){
    if(key!==this.dragKey)return;
    this.dragValue=THREE.MathUtils.clamp(amount,-1,1);
    if(key==='previousPage'||key==='nextPage'){
      if(Math.abs(amount)>.14){
        const dir=amount<0?1:-1;
        if(!this.turn||this.turn.dir!==dir){this.finishTurn();this.beginTurn(dir);}
        if(this.turn)this.turn.p=Math.min(turnSplit-.035,Math.abs(amount)*.42);
      }
      return;
    }
    if(key==='sign'&&this.awaiting==='sign')this.input('ink',Math.abs(this.dragValue));
  }
  endDrag(key){
    if(key!==this.dragKey)return;
    const amount=this.dragValue;this.dragKey=null;
    if(key==='previousPage'||key==='nextPage'){
      if(this.turn){this.turn.held=false;sfx.fabric();}
      return;
    }
    if(key==='sign'){this.awaiting=null;return;}
    this.start(this.chapter.actions.findIndex(a=>a[1]===key));
    this.aim=amount*.88;if(!shooting.has(key))this.spin=amount*TAU;
  }
  beginTurn(dir){
    const to=dir===1?(this.selected+1)%programme.length:this.selected-1;
    if(to<0)return;
    this.turn={to,dir,p:0,held:true,swapped:false,landed:new Set(),underlay:null};
    this.book.start(this.selected,to,dir);this.book.progress(0);
  }
  cancelDrag(){
    this.dragKey=null;this.dragValue=0;if(this.awaiting==='sign')this.finish(false);
    if(this.turn?.held)this.finishTurn();
  }
  finishTurn(){
    if(!this.turn)return;
    const {underlay}=this.turn;
    if(underlay)underlay.removeFromParent();
    this.turn=null;
    this.venue.sweep(1,1);
    this.book.finish(this.selected);
    for(const part of this.venue.parts)posePopPart(part,1,1);
    for(const part of this.popProps.values())posePopPart(part,1,1);
    this.art.shadows.forEach(shadow=>{shadow.material.opacity=.57;});
    this.venue.lettering.forEach(m=>{m.material.opacity=1;});
  }
  advanceTurn(dt){
    const v=this.turn;
    if(!v.held)v.p=clamp(v.p+dt/turnSeconds);
    this.book.progress(ease(v.p/.83));
    if(!v.swapped&&v.p>=turnSplit){
      const ground=this.venue.ground;
      v.underlay=new THREE.Mesh(ground.geometry,ground.material);
      v.underlay.position.copy(ground.position);v.underlay.position.y-=.013;
      v.underlay.rotation.copy(ground.rotation);
      v.underlay.renderOrder=-1;this.venueBase.add(v.underlay);
      this.mountChapter(v.to);v.swapped=true;
    }
    if(v.p>=1)this.finishTurn();
  }
  animateTurn(){
    const v=this.turn;
    const reveal=v.swapped?(v.p-turnSplit)/(1-turnSplit):1-v.p/turnSplit;
    this.venue.sweep(v.swapped?ramp(reveal,0,.48):1,v.dir);
    for(const part of this.venue.parts)posePopPart(part,reveal,v.dir);
    this.venue.lettering.forEach((m,i)=>{m.material.opacity=ramp(reveal,.68+i*.04,.88+i*.04);});
    for(const [key,part] of this.popProps){
      const phase=posePopPart(part,reveal,v.dir);
      const i=actorKeys.indexOf(key);
      if(i>=0||key==='ball'){
        const airtime=Math.sin(Math.PI*ease(phase/.64));
        this.art.shadows[i>=0?i:3].material.opacity=.57*ease(phase/.42)*(1-.49*airtime);
        if(i>=0&&this.actors[i].root.visible){
          const actor=this.actors[i];
          const landing=Math.sin(Math.PI*ramp(phase,.57,.91));
          actor.torso.rotation.x+=.20*landing;actor.head.rotation.x-=.16*airtime;
          for(const limb of actor.limbs){
            limb.arm.rotation.z+=limb.side*.53*airtime;
            limb.thigh.rotation.x-=.34*landing;limb.shin.rotation.x+=.53*landing;
          }
        }
      }
      if(v.swapped&&phase>=.65&&!v.landed.has(key)&&this.art.props[key]?.visible&&(i>=0||key==='cup'||key==='rome')){
        v.landed.add(key);
        this.fx.emit(part.x,floor+.06,part.z,i>=0?'dust':'flare',i>=0?.56:.32);
        if(i===0)sfx.pop(v.to%3);
      }
    }
  }
  triggerCollapse(){
    this.cancelDrag();if(this.action)this.finish(false);
    this.finishTurn();
    super.triggerCollapse();
  }
  start(slot){
    if(this.state!=='ready'||this.turn)return false;
    if(this.action)this.finish(false);
    const act=this.chapter.actions[slot][1];
    initAudio();
    this.action=act;this.elapsed=0;this.lastBeat=-1;this.lastKick=-1;this.lastCue=-1;
    this.shooter=0;this.kickPhase=0;this.aim=0;this.spin=0;this.energy=0;this.ink=0;
    this.awaiting=null;
    this.target=this.art.props[this.chapter.actions[slot][0]];
    this.fx.ripple(this.target.position.x,this.target.position.z,1.08);
    const sound={sign:'pencil',lights:'lightOn',wave:'cheer',roar:'cheer',coach:'tryoutWhistle',bronze:'cupSettle',mvp:'fanfare',teamLift:'fanfare',romeLift:'rise'};
    sfx[sound[act]||(shooting.has(act)?'dribbleTap':'chime')](1);
    this.animate();return true;
  }
  input(value,amount){
    if(!this.action)return;
    if(this.awaiting==='sign'&&value==='ink'){
      this.ink=Math.max(this.ink,amount);
      this.elapsed=.62+1.43*this.ink;
      if(this.ink>=.98){this.awaiting=null;sfx.stampCollect(1);}
    }else if(value==='turn'){this.spin+=Math.PI*.70;sfx.cupSettle();}
    else if(value==='cheer'){
      this.energy=Math.min(1.7,this.energy+.53);const pos=this.target.position;
      this.fx.emit(pos.x,pos.y+1.12,pos.z,'flare',.70);this.fx.ripple(pos.x,pos.z,2.24);sfx.cheer();
    }
    this.animate();
  }
  playingTap(ray){
    if(!this.target||!ray.intersectObject(this.target,true).length)return false;
    if(['wave','roar'].includes(this.action)){this.input('cheer');return true;}
    if(['shine','lift','bronze','teamLift','romeLift'].includes(this.action)){this.input('turn');return true;}
    return false;
  }
  finish(commit=true){
    if(!this.action)return;
    if(commit){
      if(this.action==='equalise')this.restScore='1 : 1';
      if(this.action==='winner')this.restScore='2 : 1';
      if(this.action==='lights')this.lit=true;
      if(this.action==='sign')this.signed=true;
      if(this.action==='mvp')this.awarded=true;
    }
    this.action=null;this.awaiting=null;this.elapsed=0;
    this.animate();
  }
  actor(i,x,z,yaw,lift=0,lean=0,stride=0,arms=.12,tilt=0){
    pose(this.actors[i],x,z,lift,yaw,lean,stride,arms,tilt);
  }
  restActors(){
    poses[this.selected].forEach(([x,z,yaw],i)=>{
      const breath=.009*(1+Math.sin(this.time*2.6+.9*i));
      const tired=this.selected===1&&i===0?.13:0;
      this.actor(i,x,z,yaw,breath,tired,0,.12);
    });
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
  shot(t){
    const a=this.action,{props,board,net}=this.art;
    const pk=a==='penalties',series=a==='highlights';
    const count=pk?9:series?5:1,period=pk?.64:series?.90:1.76;
    const n=Math.min(count-1,Math.floor(t/period)),phase=clamp((t-n*period)/period);
    const kick=ramp(phase,.17,.35),flight=ramp(phase,.32,.76);
    const isWinner=a==='winner';
    let who=isWinner?1:0;
    if(series)who=n%2===0?1:2;
    if(pk)who=n%2===0?1:0;
    const [homeX,homeZ]=poses[this.selected][who];
    this.shooter=who;this.kickPhase=phase;
    const x=pk?this.anchors.spot[0]:isWinner?1.16:series?-.77+(n%3)*.54:this.anchors.ball[0];
    const z=pk?this.anchors.spot[1]:isWinner?.75:series?1.22-(n%2)*.60:this.anchors.ball[1];
    const cross=pk&&n===5;
    let offset=n%2?-.67:.67;
    if(a==='goal'||pk&&n===1)offset=this.aim;
    if(cross)offset=1.47;
    const tx=props.goal.position.x+offset;
    const tz=props.goal.position.z-.24;
    const yaw=Math.atan2(tx-x,tz-z);
    const setFoot=ramp(phase,0,.27);
    const stride=Math.sin(Math.PI*ramp(phase,.04,.30))*.67-Math.sin(Math.PI*ramp(phase,.26,.53))*1.26;
    this.actor(who,mix(pk?x-.35:homeX,x-.23,setFoot),mix(pk?z+.20:homeZ,z+.12,setFoot),yaw,0,-.12*kick,stride,.39);
    const bend=a==='winner'?.71:a==='equalise'?-.46:series?(n%3-1)*.63:.13;
    props.ball.position.set(mix(x,tx,flight)+bend*Math.sin(flight*Math.PI),.625+(cross?.27:.40)*flight+Math.sin(flight*Math.PI)*(.52+n%2*.30),mix(z,tz,flight));
    if(isWinner&&phase<.28){
      const pass=ramp(phase,0,.26),[px,pz]=poses[2][0];
      this.actor(0,px+.29*pass,pz,1.58,0,-.09,.75*Math.sin(pass*Math.PI),.46);
      props.ball.position.set(mix(px+.38,x,pass),.64+.25*Math.sin(pass*Math.PI),mix(pz,z,pass));
    }
    if(phase>.25&&phase<.75&&this.lastKick!==n){
      this.lastKick=n;sfx.kick();this.fx.ripple(x,z,.96);this.fx.emit(x,.53,z,pk?'splash':'dust',.72);
    }
    this.art.ball.rotation.set(t*10,0,-t*4);
    net.scale.z=1+(!cross?.26:0)*Math.sin(Math.PI*ramp(phase,.68,.95));
    if(pk){
      const dive=Math.sin(Math.PI*ramp(phase,.35,.94));
      this.actor(1-who,props.goal.position.x+(n%2?-.79:.79)*dive,props.goal.position.z+.19,0,.32*dive,-.17*dive,0,.2+1.8*dive,(n%2?-1:1)*dive*.90);
      const taken=n+(flight>.84?1:0);
      const boys=Math.floor(taken/2)-(taken>=6?1:0),opponent=Math.ceil(taken/2);
      this.art.penaltyBoard.set(boys+' : '+opponent,'点球决胜');
      this.art.board.caption(t<5.60?'点球大战情景演绎 · '+(who===0?'小将':'对手')+'主罚':'常规时间 1∶1，点球 3∶5，小将获得亚军');
    }else{
      let before='3 : 1',after='4 : 1',caption='红队破门，以 4∶1 赢下首届决赛';
      if(series){before=n+' : 0';after=(n+1)+' : 0';caption='决赛进球集锦 · 第 '+(n+1)+' 球';}
      if(a==='equalise'){before='0 : 1';after='1 : 1';caption='唐华健破门，小将扳平比分';}
      if(isWinner){before='1 : 1';after='2 : 1';caption='杨皓焜打入制胜球，逆转夺冠';}
      board.set(flight>.84?after:before,this.chapter.scoreLabel);
      this.art.board.caption(caption);
      if(!series&&phase>.74){
        const u=ramp(phase,.74,1),wave=u*Math.max(0,Math.sin((t-period*.70)*8));
        this.actor(who,x-.23,z+.12,mix(yaw,.12,u),.16*wave,0,0,.38+u*1.8);
      }
    }
    if(flight>.84&&this.lastBeat!==n){
      this.lastBeat=n;sfx[cross?'clack':'net']();
      this.fx.emit(tx,props.ball.position.y,tz,pk?'splash':'flare',series?.6:.95);
      this.fx.ripple(tx,tz,1.54);
      if(!pk&&(!series||n===count-1)){this.fx.emit(tx,1.30,tz,'paper',1.4);sfx.cheer();}
    }
  }

  honour(t){
    const a=this.action,{props,medal,cupGold,romeGold}=this.art;
    const p=clamp(t/runs[a]),arc=Math.sin(Math.PI*p),g=a==='romeLift'?props.rome:props.cup;
    if(a==='mvp'){
      const [homeX,homeZ]=poses[this.selected][0],reach=ramp(p,.17,.54),step=ramp(p,0,.32)*(1-ramp(p,.78,1)),x=homeX+.45*step,z=homeZ+.09*step;
      this.actor(0,x,z,.08,0,.21*Math.sin(Math.PI*ramp(p,0,.50)),.32*Math.sin(step*TAU),.10+reach*1.68);
      medal.visible=true;medal.position.set(x,1.20+(1-reach)*1.12,z+.29);
      medal.scale.setScalar(ramp(p,0,.16));this.burst(x,1.39,z,arc,t);
      this.art.board.caption('邝兆镭上前领取首届赛事 MVP 荣誉');return;
    }
    if(a==='teamLift'||a==='romeLift'){
      const reach=ramp(p,0,.35)*(1-ramp(p,.78,1));
      const lift=Math.sin(Math.PI*ramp(p,.22,.91));
      const gx=a==='romeLift'?.60:.50,gz=1.04;
      g.position.x=mix(this.anchors[a==='romeLift'?'rome':'cup'][0],gx,reach);
      g.position.z=mix(this.anchors[a==='romeLift'?'rome':'cup'][1],gz,reach);
      g.position.y=floor+reach*.80+lift*.45;
      poses[this.selected].forEach(([x,z,yaw],i)=>{
        const side=[-.52,.50,.09][i],depth=[.05,.13,-.53][i];
        const stride=Math.sin(reach*TAU*1.8+i)*Math.sin(reach*Math.PI)*.63;
        this.actor(i,mix(x,gx+side,reach),mix(z,gz+depth,reach),mix(yaw,Math.atan2(-side,-depth),reach),lift*.12,0,stride,.12+reach*2);
      });
      this.art.board.caption(a==='romeLift'?'托起从罗马带回的奖杯':'教练和队员围拢，一同举起冠军杯');
    }else{
      g.position.y=floor+(a==='lift'?.80:.20)*arc;
      g.rotation.y=(a==='lift'?1.2:TAU)*ease(p);
      this.art.board.caption(a==='lift'?'两粒进球完成逆转，冠军奖杯升起':'金光绕过杯身，点亮首届冠军奖杯');
    }
    const metal=a==='romeLift'?romeGold:cupGold;
    metal.emissive.setHex(0xffbd48);metal.emissiveIntensity=arc*(.29+.28*Math.sin(t*9)**2);
    this.burst(g.position.x,g.position.y+.72,g.position.z,arc,t);
  }

  ceremony(t){
    const a=this.action,{props,table,stadiumLights,board,penaltyBoard,tactics,wish}=this.art;
    const p=clamp(t/runs[a]),arc=Math.sin(Math.PI*p);
    switch(a){
      case 'timeline':{
        const i=Math.min(programme.length-1,Math.floor(t/.82));
        const ch=programme[i];board.set(String(ch.year),ch.edition+' · 2034杯');
        board.caption(ch.title);
        if(this.lastCue!==i){this.lastCue=i;sfx.tick();this.fx.ripple(props.logo.position.x,props.logo.position.z,1.08);}
        props.logo.rotation.y=.28*Math.sin(t*3.8);break;
      }
      case 'info':{
        const phase=Math.min(2,Math.floor(t/1.14));
        const facts=[['2024','第四届 2034 杯'],['10,000+','决赛现场观众'],['季 军','中国足球小将']];
        board.set(...facts[phase]);board.caption('万人赴约，赛场沸腾');
        if(this.lastCue!==phase){this.lastCue=phase;sfx.tick();this.fx.ripple(props.goal.position.x,props.goal.position.z,1.16);}
        props.medal.rotation.y=.39*Math.sin(t*2.9);break;
      }
      case 'salute': {
        const bow=Math.sin(Math.PI*ramp(p,.16,.79));
        poses[1].forEach(([x,z],i)=>this.actor(i,x,z,.05,0,(i?.36:.51)*bow-.07,0,.30+1.22*ramp(p,.60+i*.04,.93)));
        this.art.board.caption('小将向看台鞠躬致意，再次昂首');break;
      }
      case 'scores': {
        const fade=1-ramp(p,.62,.96);
        board.face.material.opacity=(.50+.50*Math.cos(p*12)**2)*fade;
        penaltyBoard.face.material.opacity=(.36+.64*Math.sin(p*12)**2)*fade;
        this.art.board.caption('常规时间 1∶1 · 点球 3∶5');break;
      }
      case 'sign': {
        const ink=ramp(p,.23,.79);
        table.document.scale.x=Math.max(.025,ramp(p,0,.24));
        table.inkStroke.scale.x=Math.max(.001,ink);
        table.pen.position.set(-.30+.48*ink,.80+.12*(1-arc),.11-.07*ink+.04*Math.sin(ink*23));
        this.art.board.caption('签约文件铺开，2034 杯总决赛永久落户苏州工业园区');break;
      }
      case 'lights':
        stadiumLights.forEach((l,i)=>{const lit=ramp(p,i*.052,i*.052+.11);
          l.material.emissive.setHex(0xffcd73);l.material.emissiveIntensity=lit*1.18;});
        this.art.board.caption('从主入口开始，苏州奥体场馆灯光依次亮起');break;
      case 'wave':case 'roar':
        this.art.crowd(this.time,arc*(a==='roar'?1.35:1)+this.energy*.7,Math.min(1,arc*(a==='roar'?.95:.50)+this.energy*.30));
        if(a==='roar')this.burst(-1.42,1.65,-1.21,arc,t);
        this.art.board.caption(a==='wave'?'欢呼声从看台一端传向另一端':'三万多名观众为场上的少年欢呼');break;
      case 'bronze':
        props.medal.rotation.y=TAU*ease(p);props.medal.position.y=floor+arc*.27;
        this.burst(props.medal.position.x,1.04,props.medal.position.z,arc*.65,t);
        this.art.board.caption('第四届 · 中国足球小将季军奖牌');break;
      case 'coach': {
        const pointing=arc*(.68+.32*Math.sin(t*5));
        const [cx,cz]=poses[5][0];this.actor(0,cx,cz,.94,0,.16*pointing,0,.25+pointing*.6);
        this.actors[0].limbs[0].arm.rotation.z+=pointing*1.12;
        const dash=ramp(p,.25,.74)*(1-ramp(p,.81,1));
        this.actor(1,-1.34+2.04*dash,1.00-.88*dash,1.95,Math.abs(Math.sin(t*10))*.07*dash,0,.78*Math.sin(t*10)*arc,.24);
        this.actor(2,.70+1.01*dash,-.35+.49*dash,1.22,0,-.09*dash,.58*Math.sin(t*10+.5)*arc,.31);
        props.ball.position.set(-.93+2.03*dash,.63+.09*Math.abs(Math.sin(t*8)),-.12+1.28*(1-dash));
        tactics.visible=true;tactics.scale.setScalar(.66+.34*arc);
        this.art.board.caption('李玮锋示意跑位，队员接应向前');break;
      }
      case 'message':
        this.actor(0,poses[6][0][0],poses[6][0][1],.12,0,-.05*arc,0,.18+.87*arc);
        this.actors[0].limbs[0].arm.rotation.z+=arc*(.72+.22*Math.sin(t*9));
        wish.visible=true;wish.scale.set(Math.max(.001,ramp(p,0,.24)*(1-ramp(p,.86,1))),1,1);
        wish.rotation.x=.06*Math.sin(t*4);
        this.art.board.caption('少年寄语 · 与扎西次旺一起，带着梦想上场');break;
    }
  }
  animate(){
    const {props,board,penaltyBoard,net,table,stadiumLights,tactics,wish,medal,stars,cupGold,romeGold,shadows}=this.art;
    const t=this.time,age=this.elapsed;
    this.restActors();
    const sport=this.selected!==3;
    const [ballX,ballZ]=this.anchors.ball;
    props.ball.position.set(ballX,.63+.048*(1+Math.sin(t*3)),ballZ);
    this.art.ball.rotation.set(.08*Math.sin(t),t*.65,0);
    for(const key of ['rome','cup','medal']){
      props[key].position.set(this.anchors[key][0],floor,this.anchors[key][1]);
      props[key].position.y=floor+.019*Math.sin(t*2);
      props[key].rotation.y=.115*Math.sin(t*.85);
    }
    net.scale.z=1;stars.visible=false;wish.visible=false;
    medal.visible=this.awarded;medal.scale.setScalar(1);
    if(this.awarded)medal.position.set(props.one.position.x,1.21,props.one.position.z+.29);
    cupGold.emissiveIntensity=0;if(romeGold)romeGold.emissiveIntensity=0;
    tactics.visible=this.selected===5;tactics.position.set(-3.59,floor,.37);tactics.scale.setScalar(1.07);
    if(props.crowd.visible&&this.action!=='roar'&&this.action!=='wave'){
      const reveal=Math.sin(Math.PI*clamp(this.intro/1.38));
      this.art.crowd(t,.20*reveal,.66*reveal);
    }
    if(props.stadium.visible){
      stadiumLights.forEach(l=>{l.material.emissive.setHex(0xffcd73);l.material.emissiveIntensity=this.lit?1.18:.10;});
      table.document.scale.x=Math.max(.02,ramp(this.intro,0,.78));table.inkStroke.scale.x=this.signed?1:.001;
      table.pen.position.set(.46,.83,.22);
    }
    const reveal=ramp(this.intro,.08,.56);
    board.face.material.opacity=.50+.50*reveal;
    props.penaltyBoard.scale.setScalar(.78+.22*ramp(this.intro,.31,.89));
    penaltyBoard.face.material.opacity=1;
    if((!shooting.has(this.action)||this.action==='penalties')&&this.action!=='timeline'&&this.action!=='info'){
      let score=this.restScore;
      if(this.selected===2&&!this.action&&this.intro<1.35)score=this.intro<.61?'0 : 1':'1 : 1';
      board.set(score,this.chapter.scoreLabel);
    }
    if(props.penaltyBoard.visible&&this.action!=='penalties')penaltyBoard.set('3 : 5','点球决胜');
    if(this.action){
      if(shooting.has(this.action))this.shot(age);
      else if(['mvp','shine','lift','teamLift','romeLift'].includes(this.action))this.honour(age);
      else this.ceremony(age);
    }else this.art.board.caption(this.chapter.slogan);

    if(this.awaiting==='sign')this.art.board.caption('签约仪式');
    this.venue.update(t);
    this.book.idle(t);
    perform(this,runs[this.action]);
    if(this.action&&this.spin)this.target.rotation.y+=this.spin;
    if(this.dragKey&&!this.turn&&!['previousPage','nextPage','sign'].includes(this.dragKey)&&!shooting.has(this.dragKey)){
      const [key]=this.chapter.actions.find(a=>a[1]===this.dragKey);
      props[key].rotation.y+=this.dragValue*TAU;
    }
    this.fx.trace(props.ball.position,shooting.has(this.action)&&!this.awaiting&&this.kickPhase>.28&&this.kickPhase<.88);
    if(shooting.has(this.dragKey)){
      this.fx.drawTrajectory(props.ball.position,props.goal.position.x+.88*this.dragValue,props.goal.position.z,1,1.01);
    }else if(this.action==='coach'){
      this.fx.drawTrajectory({x:-1.34,y:.423,z:1},1.78,-.69,ramp(age,.10,1.15),.01);
    }
    if(this.action&&!this.awaiting){
      const celebration=['mvp','shine','lift','teamLift','romeLift','bronze','wave','roar'].includes(this.action);
      const cue=age>1.48?2:age>.80?1:0;
      if(cue>0&&cue!==this.lastCue&&celebration){
        this.lastCue=cue;const pos=this.target.position,wide=['wave','roar','teamLift','romeLift'].includes(this.action);
        const s=cue===1?-1:1;
        this.fx.emit(pos.x+s*(wide?1.62:.54),pos.y+1.05,pos.z,'paper',wide?1.0:.68);
        this.fx.emit(pos.x-s*(wide?1.39:.49),pos.y+1.14,pos.z,'flare',.65);
        this.fx.ripple(pos.x,pos.z,wide?2.43:1.41);
        if(cue===1)sfx.confettiPop();
      }
      if(this.action==='sign'&&age>2.07&&this.lastCue<1){
        this.lastCue=1;this.fx.ripple(props.desk.position.x,props.desk.position.z,1.80);
        this.fx.emit(props.desk.position.x,1.38,props.desk.position.z,'flare',.57);
      }
    }
    if(props.scarf.visible){
      props.scarf.position.copy(props.one.position);props.scarf.quaternion.copy(props.one.quaternion);
    }
    const targets=[props.one,props.two,props.three,props.ball];
    shadows.forEach((shadow,i)=>{
      const target=targets[i];shadow.visible=target.visible&&sport;
      if(shadow.visible){shadow.position.set(target.position.x,.405,target.position.z);shadow.scale.setScalar(i===3?.53:1);}
    });
  }
  update(dt){
    super.update(dt);
    if(this.state==='dormant'||!this.venue)return null;
    this.intro+=dt;
    if(this.turn)this.advanceTurn(dt);
    if(this.action){
      this.energy=Math.max(0,this.energy-dt*.68);
      if(this.awaiting==='sign'&&!this.ink)this.elapsed=Math.min(.62,this.elapsed+dt);
      if(!this.awaiting)this.elapsed+=dt;
      if(this.elapsed>=runs[this.action]){this.finish();return null;}
    }
    this.animate();
    if(this.turn)this.animateTurn();
    this.fx.update(this.time,dt);return null;
  }
}