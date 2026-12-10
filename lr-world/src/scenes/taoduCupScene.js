import * as THREE from 'three';
import { AnniversaryStage } from './anniversaryScenes.js';
import { makeDribbleBallTexture } from '../dribbleSystem.js';
import { blobShadowTexture } from '../textures.js';
import { initAudio, sfx, taoduAmbience, taoduCheer, fadeTaoduCheer } from '../audio.js';
import { animalPlayer, animateVisitor, poseAnimal as pose } from './taoduAnimals.js';
import { piece } from './taoduPropKit.js';
import { balloonCluster, lightTexture, podiumLight, pressCamera } from './taoduPropKit.js';
import { awardArrow, matchCelebration } from './taoduCelebration.js';
import { netGoal, cupSculpture, cornerFlag } from './taoduPropKit.js';
import { createCupEffects } from './taoduPropKit.js';
import { makePitch, makeTower, makeScoreboard, makeSupporters, makeDrum, makePennants, makeConfettiCannon, makeSpot, teaPot, group } from './taoduStadium.js';

// PP体育决赛录像 00:13、00:55、01:26、02:02、02:43、03:26、03:59、04:29、04:55、05:18。
// 各队五罚，按场上进球数计分。最后小将先罚进，随后张亦驰扑出对方第五罚。
const kicks = [
  ['goal',-1.46,1.63], ['goal',1.38,.85],
  ['save',1.10,.84], ['goal',-1.29,.93],
  ['goal',1.45,1.46], ['bar',.56,2.04],
  ['goal',-1.43,.91], ['goal',1.38,1.55],
  ['goal',1.36,.97], ['save',-.96,.68],
];
const start = new THREE.Vector3(0,.64,1.13);
const zGoal=-1.79, floor=.41;
const lerp=THREE.MathUtils.lerp;
const phase=(t,a,b)=>THREE.MathUtils.clamp((t-a)/(b-a),0,1);
const smooth=(t,a,b)=>THREE.MathUtils.smoothstep(t,a,b);
const trophyZ=.02;
const strikeX=-.33, strikeZ=1.41;

function proxy(parent,key,x,y,z,w,h,d,onClick,stage){
  const mesh=piece(parent,new THREE.BoxGeometry(w,h,d),new THREE.MeshBasicMaterial({visible:false}),x,y,z);
  mesh.userData.key=key;stage.markClickable(mesh,onClick);return mesh;
}
function shadow(parent,target,size){
  const material=new THREE.MeshBasicMaterial({map:blobShadowTexture(),transparent:true,opacity:.49,depthWrite:false});
  const disk=piece(parent,new THREE.PlaneGeometry(size,size*.7),material,0,.415,0);disk.rotation.x=-Math.PI/2;
  return {disk,target};
}

export class TaoduCupScene extends AnniversaryStage {
  constructor(scene,world,options){
    super(scene,world,options);
    this.frameWidth=11.75; this.interactionRadius=Math.max(4.8, 8.4 * (this.scale || 1));
    this.index=0;this.score=[0,0];this.marks=[[],[]];this.action=null;
this.wave=0;this.elapsed=0;this.cupAge=-1;this.claimed=false;this.wasActive=false;
  }
  get standSpot(){return this.toWorld(2.7,0,4.05);}
  get focusTarget(){return this.toWorld(0,1.48,-.10);}
  async init(){
    await super.init();this.totalDuration=0;
    const assembly=(id,x,y,z,delay,effect='rise',dir)=>this.addAssemblyGroup(id,[x,y,z],delay,.65,effect,dir);
    const pitch=assembly('ceramic-field',0,0,0,0);
    makePitch(pitch);
    this.shade=piece(pitch,new THREE.PlaneGeometry(10.44,6.48),new THREE.MeshBasicMaterial({
      color:0x122d32,transparent:true,opacity:0,depthWrite:false
    }),0,.409,0);this.shade.rotation.x=-Math.PI/2;
    this.board=makeScoreboard(assembly('scoreboard',0,floor,-3.02,.22));
    const netGroup=group(assembly('goal',0,floor,zGoal,.14));
    netGroup.scale.set(1.58,1.30,1.19);this.net=netGoal(netGroup);
    this.fans=[];this.towers=[];this.flags=[];
    for(const side of [-1,1]){
      this.fans.push(...makeSupporters(assembly('terrace'+side,side*3.78,floor,-2.34,.24,'slide',[side,0,0]),side));
      this.flags.push(...makePennants(assembly('pennants'+side,side*3.69,.96,-3.12,.47),side));
      this.towers.push(makeTower(assembly('lights'+side,side*4.92,floor,-2.85,.34),side));
      cornerFlag(assembly('corner'+side,side*2.95,floor,2.62,.28,'pop'));
      makeConfettiCannon(assembly('cannon'+side,side*2.77,floor,-1.54,.31),side);
    }
    this.drum=group(assembly('supporters-drum',-4.16,floor,1.86,.55,'pop'));
    makeDrum(this.drum);this.markClickable(this.drum,()=>this.cheer());
    this.team=assembly('players',0,0,0,.48,'rise');
    this.spots=[makeSpot(this.team),makeSpot(this.team)];
    const housing=new THREE.MeshStandardMaterial({color:0x34474c,roughness:.67});
    this.lamps=[-1,1].map(side=>podiumLight(this.team,side*3.66,1.69,side===1?0xffb950:0xff7662,housing));
    this.lamps.forEach(({base})=>base.position.y=floor);
    const palette={dark:housing,steel:new THREE.MeshStandardMaterial({color:0x67787a}),
      glass:new THREE.MeshStandardMaterial({color:0x47777a}),cream:new THREE.MeshBasicMaterial({color:0xfff1bf})};
    const flashMap=lightTexture(true);
    this.cameras=[[-3.91,-.40],[4.04,-.29],[-2.92,-2.15],[3.10,-2.15]].map(([x,z],i)=>{
      const c=pressCamera(this.team,x,z,flashMap,palette,i);
      c.base.position.set(x,floor,z);c.head.rotation.y=Math.atan2(-x,-z);c.flash.visible=false;return c;
    });
    this.balloons=[-1,1].map(side=>{
      const b=balloonCluster(this.team,side*4.70,-1.72,[0xef6a55,0xffcd5b,0x62bcb0]);
      b.pivot.position.y=floor;b.pivot.scale.setScalar(.64);return b;
    });
    this.trophyRig=group(this.team,0,0,trophyZ);
    this.cup=group(this.trophyRig);this.cup.scale.setScalar(1.24);
    this.gold=cupSculpture(this.cup,'陶 都 杯');this.gold.emissive.setHex(0xffb52f);
    this.arrow=awardArrow(this.trophyRig);
    this.cupLight=makeSpot(this.team);this.cupLight.position.set(0,.423,trophyZ);
    this.party=matchCelebration(this.team);
    this.pot=teaPot(group(this.team,-4.90,.41,.91));
    this.markClickable(this.pot,()=>{initAudio();this.teaTime=1.6;sfx.chime(2);});
    this.home=animalPlayer(this.team,'cat',1.32);
    this.away=animalPlayer(this.team,'dog',1.25);
    this.keeper=animalPlayer(this.team,'bear',1.38);
    this.rival=animalPlayer(this.team,'rabbit',1.36);
    this.contacts=new Map();
    for(const [i,goalie] of [[2,this.rival],[9,this.keeper]]){
      const sign=Math.sign(kicks[i][1]);
      pose(goalie,sign*.77,zGoal+.17,.30,.08,-.07,0,1.29,-sign*1.15);
      const hands=['HandL','HandR'].map(name=>this.team.worldToLocal(goalie.root.getObjectByName(name).getWorldPosition(new THREE.Vector3())));
      this.contacts.set(i,hands.sort((a,b)=>sign*(b.x-a.x))[0]);
    }
    this.ball=piece(this.team,new THREE.SphereGeometry(.221,28,18),
      new THREE.MeshStandardMaterial({map:makeDribbleBallTexture(),roughness:.66}),0,0,0);
    this.targets={
      ball:proxy(this.team,'ball',0,.77,1.13,.97,.89,.97,()=>this.next(),this),
      cup:proxy(this.trophyRig,'cup',0,1.01,0,1.48,2.56,1.14,()=>this.liftCup(),this),
    };
    this.markClickable(this.ball,()=>this.next());
    const ringMat=new THREE.MeshBasicMaterial({color:0xffcf64,transparent:true,opacity:.85,depthWrite:false});
    this.ring=piece(this.team,new THREE.RingGeometry(.33,.39,48),ringMat,0,.423,0);
    this.ring.rotation.x=-Math.PI/2;
    this.shadows=[this.home,this.away,this.keeper,this.rival].map(p=>shadow(this.team,p.root,.97));
    this.shadows.push(shadow(this.team,this.ball,.52));
    this.fx=createCupEffects(this.team);this.fx.reset(0);
    this.addLocalCollider(-4.16,1.86,.47);
    this.board.set(this.score,this.marks);this.animate(0);this.applyTimeline(0);
  }
  updateVisitor(redPlayer, roaming){
    const onPitch=roaming && redPlayer.root.visible &&
      Math.hypot(redPlayer.position.x-this.cx,redPlayer.position.z-this.cz)<this.interactionRadius;
    if(!onPitch){
      if(this.visitorMount?.visible){
        this.visitorMount.visible=false;
        redPlayer.body.visible=this.visitorBodyVisible;
      }
      return;
    }
    if(!this.visitorMount){
      this.visitorMount=group(redPlayer.root);
      this.visitorMount.visible=false;
      this.visitor=animalPlayer(this.visitorMount,'dog',redPlayer.height,0xc93c38);
    }
    if(!this.visitorMount.visible){
      this.visitorBodyVisible=redPlayer.body.visible;
      this.visitorMount.visible=true;
      redPlayer.body.visible=false;
    }
    this.visitorMount.position.copy(redPlayer.body.position);
    this.visitorMount.quaternion.copy(redPlayer.body.quaternion);
    this.visitorMount.scale.copy(redPlayer.body.scale);
    animateVisitor(this.visitor,redPlayer);
  }
  resetMatch(){
    this.index=0;this.score=[0,0];this.marks=[[],[]];this.cupAge=-1;this.claimed=false;
    this.fx.reset(0);this.party.clear();this.board.set(this.score,this.marks);
  }
  next(){
    if(this.state!=='ready'||this.action||(this.index===10&&!this.claimed))return;
    if(this.index===10)this.resetMatch();
    initAudio();fadeTaoduCheer();
    if(this.index%2===1){this.wave=0;this.party.clear();this.fx.reset(0);}
    sfx.tryoutWhistle();
    this.action={kind:'kick',kickIndex:this.index};this.elapsed=0;
  }
  liftCup(){
    if(this.state!=='ready'||this.action||this.cupAge<1)return;
    initAudio();this.claimed=true;this.action={kind:'cup'};this.elapsed=0;
    this.party.clear();this.fx.reset(0);fadeTaoduCheer();
    this.wave=.65;
    this.party.burst(-.72,1.12,trophyZ,12,.28,true);
    this.party.burst(.72,1.12,trophyZ,12,-.28,true);
    sfx.cupSettle();sfx.taoduApplause(.32,1.65);
  }
  cheer(){initAudio();this.wave=2.0;sfx.supporterDrum();}
  cannons(count,gold=false){
    for(const side of [-1,1]){
      this.party.burst(side*2.77,1.04,-1.54,count,-side,gold);
      this.party.flash(side*2.77,1.08,-1.54,1.2);
    }
  }
  celebrateWin(){
    this.wave=2.8;this.party.hit(.19);this.cannons(76,true);
    this.party.burst(0,1.06,zGoal,58,0,true);
    this.party.flash(0,1.48,zGoal,1.9);
    sfx.confettiPop();taoduCheer(.88,true);
  }
  impact(a){
    const i=a.kickIndex,[result,x,y]=kicks[i],team=i%2,goal=result==='goal';
    this.marks[team].push(goal);
    if(goal)this.score[team]++;
    this.index++;this.board.set(this.score,this.marks,goal?team:-1);
    if(goal && team===1){
      sfx.net();
      return;
    }
    const hit=this.contacts.get(i);
    this.fx.emit(hit?.x??x,hit?.y??y,hit?.z??zGoal,goal?'flare':'dust',goal?1.15:.7);
    this.fx.ripple(x,zGoal,goal?1.75:1);
    if(i===9){sfx.net();this.celebrateWin();return;}
    if(goal){
      const decisive=i===8;
      const opener=i===0;
      this.wave=decisive?1.8:opener?.42:.84;
      this.party.hit(decisive?.15:opener?.07:.10);
      this.cannons(decisive?62:opener?16:29,decisive);
      this.party.burst(x,y,zGoal,decisive?45:opener?12:20);
      this.party.flash(x,y,zGoal,decisive?1.95:1.30);
      sfx.net();
      if(opener)sfx.taoduApplause(.22,.95);
      else taoduCheer(decisive?.65:i===4?.31:.45);
      if(decisive)sfx.confettiPop();
    }else{
      this.party.hit(.067);this.party.flash(hit?.x??x,hit?.y??y,hit?.z??zGoal,.95);
      if(result==='bar')sfx.clack(4);else sfx.net();
    }
  }
  animate(dt){
    const t=this.elapsed,m=this.time,a=this.action;
    const inKick=a&&a.kind!=='cup', i=inKick?a.kickIndex:Math.min(9,this.index);
    const awayTurn=i%2===1, [result,x,y]=kicks[i];
    const shooter=awayTurn?(i===3?this.rival:this.away):this.home;
    const goalie=awayTurn?this.keeper:this.rival;
    const waiters=[[this.home,-1.88,1.47],[this.away,-2.05,-.12],[this.keeper,3.22,.33],[this.rival,-3.02,-1.08]];
    this.wave=Math.max(0,this.wave-dt);
    const crowd=Math.min(1,this.wave), cup=a?.kind==='cup', awarded=this.cupAge>=0;
    for(const [n,person] of waiters.entries()){
      const [p,px,pz]=person;
      const b=crowd*Math.max(0,Math.sin(m*9+n))*.14;
      pose(p,px,pz,b,px<0?.45:-.50,0,Math.sin(m*2+n)*.045,.31+crowd*.83);
    }
    const run=inKick?smooth(t,.1,.77):0, flight=inKick?phase(t,.77,1.19):0;
    const dive=inKick?smooth(t,.84,1.19)*(1-smooth(t,1.62,2.28)):0;
    const sign=Math.sign(x)*(result==='goal'?-1:1);
    const leg=inKick?Math.sin(run*Math.PI*3)*.73+1.05*Math.sin(Math.PI*phase(t,.62,1.05)):0;
    pose(shooter,lerp(-1.10,strikeX,run),lerp(2.01,strikeZ,run),0,2.43+.50*run,-.09*run,leg,.34+run*.18);
    pose(goalie,sign*dive*(result==='save'?.77:1.06),zGoal+.17,dive*(result==='save'?.30:.37),
      .08,-.07,0,.75+dive*.54,-sign*dive*1.15);
    this.ball.visible=!awarded || (this.claimed&&!cup);
    this.ball.position.copy(start);
    if(awarded&&this.claimed)this.ball.position.set(-1.70,start.y,1.75);
    if(inKick && t>=.77){
      const contact=this.contacts.get(i);
      const zEnd=contact?.z??(result==='goal'?zGoal-.34:zGoal+.13);
      const yEnd=contact?.y??y;
      this.ball.position.set(lerp(start.x,contact?.x??x,flight),lerp(start.y,yEnd,flight)+Math.sin(Math.PI*flight)*.26,lerp(start.z,zEnd,flight));
      const bounce=phase(t,1.19,1.83);
      if(bounce>0){
        const rebound=Math.sin(bounce*Math.PI);
        const arc=result==='bar'?.24:result==='save'?.19:.11;
        this.ball.position.y=lerp(yEnd,.64,bounce)+arc*rebound;
        if(result==='bar')this.ball.position.z+=bounce*1.68;
        if(result==='save'){this.ball.position.x+=sign*bounce*.83;this.ball.position.z+=bounce*.81;}
      }
      if(result==='goal'&&!awayTurn&&t>1.22){
        const joy=smooth(t,1.22,1.58);
        pose(shooter,lerp(strikeX,.04,joy),lerp(strikeZ,1.71,joy),.21*Math.sin(joy*Math.PI),2.93-joy*1.9,-.05,.18, .46+.91*joy);
      }
      this.ball.rotation.x-=dt*16;
    }else{
      this.ball.position.y+=.045*(1+Math.sin(m*3))*(1-run);
      this.ball.rotation.y+=dt*.69;
    }
    this.fx.trace(this.ball.position,!!inKick&&flight>0&&flight<1);
    this.net.scale.z=1+(inKick&&result==='goal'?.34*Math.sin(phase(t,1.19,1.68)*Math.PI*3)*(1-phase(t,1.19,1.68)):0);
    const lift=cup?smooth(t,0,.66)*(1-smooth(t,2.28,3.22)):0;
    this.trophyRig.visible=awarded;
    this.targets.cup.visible=awarded&&this.cupAge>=1&&!a;
    this.targets.ball.visible=this.ball.visible&&!a;
    this.targets.ball.position.set(this.ball.position.x,.77,this.ball.position.z);
    this.cupLight.visible=awarded;
    if(awarded){
      const age=this.cupAge, fall=phase(age,0,.63),bounce=phase(age,.63,1.0);
      const hover=.10*Math.sin(m*3.15)*smooth(age,.86,1.25);
      this.trophyRig.position.y=floor+.20+4.70*(1-fall*fall)+.30*Math.sin(bounce*Math.PI)+hover+.87*lift;
      this.cup.rotation.set(0,m*.57+lift*.92,(1-fall)*.25);
      this.cup.scale.set(1.24,1.24-.12*Math.sin(bounce*Math.PI),1.24);
      this.gold.emissiveIntensity=.32+.15*Math.sin(m*3.6)+lift*.23;
      this.cupLight.scale.setScalar(.92+.18*Math.sin(m*3.15)+lift*.45);
      this.arrow.visible=!this.claimed&&age>=.80;
      this.arrow.position.set(0,1.98+.13*Math.sin(m*4.5),.20);
      this.arrow.rotation.set(-.34,0,.08*Math.sin(m*4.5));
      const gather=smooth(age,.05,.90);
      for(const [p,side] of [[this.home,-1],[this.keeper,1]]){
        const pos=p.root.position;
        const jump=.23*Math.max(0,Math.sin(m*(cup?8:4.7)+side))*(cup?1:.42);
        pose(p,lerp(pos.x,side*1.27,gather),lerp(pos.z,-.16,gather),gather*jump,
          side*-.47,0,0,.46+gather*(cup?.94:.68));
      }
      pose(this.away,-2.32,.65,0,.48,.06,0,.27);
      pose(this.rival,-2.41,-1.41,0,.58,.04,0,.28);
    }
    this.fans.forEach(({part,y:base},n)=>{part.position.y=base+(.018+crowd*.16)*Math.max(0,Math.sin(m*(crowd?8:2)+n*1.12));});
    // Continuous slow sweeps. Only the target changes at the award; lights ease into place.
    const focus=awarded?smooth(this.cupAge,.05,1.65):0;
    const damp=THREE.MathUtils.damp;
    this.towers.forEach((beam,n)=>{
      const side=n?1:-1;
      beam.rotation.z=-side*lerp(.54+.040*Math.sin(m*.44+n),.62,focus);
      const mat=beam.children[0].material;
      mat.opacity=damp(mat.opacity,.045+.035*crowd+.016*focus,2.0,dt);
    });
    this.lamps.forEach(({pivot,glow},n)=>{
      const side=n?1:-1;
      pivot.rotation.z=damp(pivot.rotation.z,side*lerp(.50+.060*Math.sin(m*.46+n),.79,focus),1.65,dt);
      pivot.rotation.x=damp(pivot.rotation.x,lerp(-.30+.035*Math.cos(m*.39+n),-.42,focus),1.65,dt);
      const power=glow.uniforms.power;
      power.value=damp(power.value,.085+crowd*.24+focus*.12,2.0,dt);
    });
    this.spots.forEach((spot,n)=>{
      const side=n?1:-1;
      spot.position.x=lerp(side*(1.61+.28*Math.sin(m*.44+n)),side*.23,focus);
      spot.position.z=lerp(-.46+.16*Math.cos(m*.39+n),trophyZ,focus);
      spot.material.opacity=damp(spot.material.opacity,.26+.19*crowd+.12*focus,2.0,dt);
    });
    this.cameras.forEach((camera,n)=>{
      const moment=(m+n*.96)%4.5;
      camera.flash.visible=!awarded && crowd>.60 && moment<.20;
      if(camera.flash.visible){camera.flash.material.opacity=.65*Math.sin(Math.PI*moment/.20);camera.flash.scale.setScalar(.80);}
    });
    this.balloons.forEach(({balloons},n)=>balloons.forEach(({bulb,tether,dx,dy,dz},j)=>{
      const sway=.065*Math.sin(m*1.8+n+2*j)*(1+crowd);
      bulb.position.set(dx+sway,dy,dz);tether.rotation.z=-sway/dy;
    }));
    this.flags.forEach((flag,n)=>flag.rotation.x=.24+.30*Math.sin(m*3.3+n*.69));
    if(this.teaTime>0){
      const before=this.teaTime;this.teaTime=Math.max(0,before-dt);
      this.pot.rotation.z=.11*Math.sin(this.teaTime*10);
      if(Math.floor(before*5)!==Math.floor(this.teaTime*5))this.fx.emit(-5.22,.99,.91,'dust',.42);
    }
    this.drum.rotation.z=crowd*.068*Math.sin(m*14);
    this.ring.visible=this.ball.visible&&!a;this.ring.position.set(this.ball.position.x,.425,this.ball.position.z);
    this.ring.scale.setScalar(1.18+.12*Math.sin(m*3.8));
    this.shadows.forEach(({disk,target})=>{disk.position.x=target.position.x;disk.position.z=target.position.z;});
    this.shadows.at(-1).disk.visible=this.ball.visible;
    this.fx.update(m,dt);this.party.update(dt);this.board.update(dt);
  }
  update(dt){
    super.update(dt);if(!this.ball)return;
    const active=this.state==='ready'||this.state==='building';
    this.shade.material.opacity=this.state==='building'?.56*(1-smooth(this.buildTime,.25,1.1)):0;
    this.shade.visible=this.shade.material.opacity>.01;
if(active || this.wasActive)taoduAmbience(active,Math.min(1,this.wave*.42));
    if(!active){
      if(this.wasActive){
        this.action=null;this.elapsed=0;this.wave=0;this.fx.reset(0);this.party.clear();
        if(this.index===10)this.cupAge=Math.max(1.1,this.cupAge);
      }
      this.wasActive=false;return;
    }
    this.wasActive=true;
    if(this.cupAge>=0){
      const was=this.cupAge;this.cupAge+=dt;
      if(was<.63&&this.cupAge>=.63){
        this.party.hit(.055);sfx.cupSettle();this.fx.ripple(0,trophyZ,1.35);
        this.party.flash(0,.74,trophyZ,.78);this.party.burst(0,.58,trophyZ,12,0,true);
      }
    }
    if(this.action){
      const prev=this.elapsed;this.elapsed+=dt;
      const crossed=at=>prev<at&&this.elapsed>=at;
      const cup=this.action.kind==='cup',i=this.action.kickIndex;
      if(cup){
        if(crossed(.76)){this.party.burst(0,1.72,trophyZ,12,0,true);this.party.flash(0,1.70,trophyZ,.68);}
      }else{
        if(crossed(.77)){sfx.kick();this.fx.emit(0,.55,1.13,'dust',.8);}
        if(crossed(1.19))this.impact(this.action);
        if(i===9&&crossed(1.70)){this.cannons(28,true);}
        if(i===9&&crossed(1.85))this.cupAge=0;
      }
      const end=cup?3.25:i===9?3.0:2.33;
      if(this.elapsed>=end){this.action=null;this.elapsed=0;}
    }
    this.animate(dt);
  }
}
