import * as THREE from 'three';
import { group,box,tube,batchFittings,bead,cylinder,shadow,batch,stamp,red,ink,teal,
  gold,cream,light,ball,star,clay,floor,TAU,smooth,mix,layers,label,sign,type,miniatures,cupMark } from './cup2034Moments.js';
import { matchGoal } from './starCupProps.js';
import { at } from './cup2034Crowd.js';
import { makeDribbleBallTexture } from '../dribbleSystem.js';
import { sfx,taoduCheer } from '../audio.js';
import { enableClayShadows } from './chibiFigures.js';

const {cos,sin,PI}=Math;
// Harmonized warm matte clay palette for the 2026 Suzhou Olympic Sports Centre final.
const blue=clay(0x4c688f),navy=clay(0x3a4d6a),plum=clay(0xa85560);
const cyan=new THREE.MeshBasicMaterial({color:0x8fd0db,toneMapped:false});
const shirts=[0xc95d4e,0xdfc174,0x6b94a8,0x9f6478,0x5d82ab,0xe8d9b8,0xb86752,0x639884];
const OPENING=14558,FINAL=31289;
const format=n=>n.toLocaleString('en-US');

function display(parent){
  const g=group(parent,0,0,-2.73);
  const foot=group(g);
  for(const s of [-1,1]){
    box(foot,blue,s*1.36,1.14,0,.178,1.45,.184);
    box(foot,navy,s*1.36,.47,0,.379,.14,.382);
  }
  batchFittings(foot);
  const screen=group(g,0,1.96,0);
  screen.rotation.x=-.39;
  box(screen,navy,0,0,0,3.92,1.61,.251,.119);
  box(screen,blue,0,0,.07,3.858,1.555,.186,.083);
  box(screen,navy,0,0,.153,3.723,1.415,.072);
  for(const s of [-1,1]){
    for(let i=-2;i<=2;i++)bead(screen,cyan,1.78*s,i*.217,.191,.037);
    box(screen,cyan,s*1.17,.738,.166,.89,.025,.018);
  }
  batchFittings(screen);
  let number=OPENING,mode='opening';
  const print=label(screen,0,0,.194,3.467,1.345,(c,W,H)=>{
    c.fillStyle='#354965';c.fillRect(0,0,W,H);
    const title={opening:'07.25  开幕式现场',arriving:'08.01  决赛入场中',record:'08.01 决赛 · 观赛新纪录'}[mode];
    type(c,title,W*.5,57,74,mode==='record'?'#f3cf7f':'#a8dbe6',W-34);
    c.font='900 184px "Arial Black", "Microsoft YaHei UI", sans-serif';c.textAlign='center';c.textBaseline='middle';
    c.fillStyle=mode==='opening'?'#faf2de':'#f4cf72';c.fillText(format(number),W*.46,214,706);
    type(c,'人',W*.90,239,79,'#faf2de',91);
  },860,324);
  return (n,phase,u)=>{
    if(number!==n||mode!==phase){number=n;mode=phase;print.paint();}
    screen.position.y=1.91+.27*u;screen.scale.setScalar(1+.134*u);
  };
}

function ticket(parent){
  const root=group(parent,0,1.016,3.28);
  const main=group(root,-.469,0,0),stub=group(root,1.045,0,0);
  const shadowMesh=shadow(parent,0,3.05,3.68);
  shadowMesh.scale.y=.40;
  box(main,plum,0,-.03,-.061,3.00,1.24,.106,.05);
  box(main,cream,0,0,0,3.03,1.205,.078,.036);
  label(main,0,0,.044,2.977,1.158,(c,w,h)=>{
    c.fillStyle='#f8f0db';c.fillRect(0,0,w,h);
    c.fillStyle='#a84c54';c.fillRect(0,0,w,105);
    type(c,'新建元 2034 杯',w*.5,58,75,'#faf1dc',w-28);
    type(c,'决赛门票',w*.57,209,133,'#384c66',w*.748);
    c.fillStyle='#bf906a';c.fillRect(27,291,w-54,3);
    type(c,'08.01    苏州奥体    A 区 06 排',w/2,343,43,'#61473c',w-40);
  },990,386);
  cupMark(main,-1.189,-.05,.065,.292);
  batchFittings(main);
  // A flexible stub peels across the perforation from top to bottom.
  const geometry=new THREE.PlaneGeometry(.935,1.20,15,14).translate(.4675,0,0);
  const cut=label(stub,0,0,.025,1,1,(c,w,h)=>{
    c.fillStyle='#dfb063';c.beginPath();c.roundRect(0,0,w,h,19);c.fill();
    c.fillStyle='#f2d288';c.fillRect(4,12,w-10,h-24);
    c.fillStyle='#a86f46';for(let j=0;j<14;j++)c.fillRect(4,j*30,6,18);
    type(c,'入场',w/2,97,84,'#7c3e36',w-45);
    c.strokeStyle='#9e443e';c.lineWidth=17;c.lineJoin='round';c.lineCap='round';
    c.beginPath();c.moveTo(82,202);c.lineTo(126,243);c.lineTo(216,155);c.stroke();
    for(let i=0;i<39;i++){c.fillStyle='#593d3f';c.fillRect(45+i*5.25,286,1+(i*7)%4,58);}
  },300,388);
  cut.mesh.geometry.dispose();cut.mesh.geometry=geometry;
  const v=geometry.attributes.position,base=v.array.slice();
  const outer=group(root);
  for(let i=0;i<8;i++)bead(outer,plum,1.024,-.53+i*.15,.045,.012,.038,.011);
  batchFittings(outer);
  let last=-1;
  function flex(p){
    if(p===last)return;
    last=p;
    for(let i=0;i<v.count;i++){
      const x=base[i*3],y=base[i*3+1],bend=smooth(p,.09+.52*(.5-y/1.21),1);
      const a=bend*1.35*x+.38*p*x;
      v.setXYZ(i,x*cos(a*.55)+.381*bend,y-.15*bend,.07*p+.24*sin(a)+.26*bend);
    }
    v.needsUpdate=true;
  }
  return (t,age,arrived)=>{
    const pull=arrived?1:smooth(age,0,.44);
    const rip=arrived?1:smooth(age,.37,1.25);
    const leave=arrived?1:smooth(age,.67,1.48);
    flex(pull);
    root.visible=leave<1;
    root.rotation.set(-.668-.046*pull,-.045,-.067-.07*pull+.018*sin(2.7*t));
    root.position.y=1.065+.048*sin(t*2.48)+.16*pull-.58*leave;
    main.position.x=-.469-.16*pull-1.66*leave;
    main.rotation.z=.20*leave;
    main.scale.setScalar(1-leave);
    outer.visible=rip<.05;
    outer.position.x=-.16*pull;
    stub.position.set(1.045+1.99*rip,-.54*rip+.61*sin(rip*PI),.15*rip);
    stub.rotation.set(0,-.16*pull,rip*-1.67);
    stub.scale.setScalar(1-rip);
    shadowMesh.visible=root.visible;shadowMesh.scale.x=1-leave;
  };
}

function gates(parent){
  const gates=[];
  for(const s of [-1,1]){
    const g=group(parent,s*4.07,floor,2.27);
    g.rotation.y=-s*.36;
    const fixed=group(g);
    for(const d of [-1,1]){
      box(fixed,blue,.448*d,.357,0,.178,.72,.31);
      box(fixed,cyan,.448*d,.657,.155,.139,.064,.036);
    }
    box(fixed,navy,0,.99,0,1.24,.39,.37,.053);
    sign(fixed,'检票口',0,.992,.193,1.13,.336,'#faf1dc',.81);
    for(const d of [-1,1]){
      box(fixed,ink,.448*d,.79,.14,.204,.188,.114,.02);
      bead(fixed,cyan,.448*d,.80,.204,.058,.058,.018);
    }
    batchFittings(fixed);
    const arm=group(g,-.366,.542,.14);
    box(arm,red,.37,0,0,.743,.096,.081);
    gates.push(arm);
  }
  const fans=miniatures(parent,shirts,12);
  return (t,progress)=>{
    fans.begin();
    for(const arm of gates)arm.rotation.z=1.36*smooth(progress,0,.105)*(1-smooth(progress,.89,1));
    for(let i=0;i<12;i++){
      const s=i<6?-1:1,j=i%6;
      // Queue at the turnstile, then pass through its centre before taking a seat.
      const step=progress*8.4-j-(s>0?.27:0);
      const place=Math.max(0,-step),through=smooth(step,0,2.18);
      const x=s*(3.89-place*.315+.31*through);
      const z=2.79+.145*sin(place*2.17)-1.40*through;
      const size=.858*(1-smooth(through,.56,1));
      const walk=sin(14*t+i)*smooth(progress,0,.061);
      fans.add(i,x,floor,z,size,s*(1.12+smooth(step,-.73,.21)*1.74),
        .018*(1+sin(t*5+i))+.025*Math.abs(walk),walk);
    }
    fans.end();
  };
}

function match(parent){
  const masks=group(parent);
  for(const s of [-1,1]){
    const net=group(parent,3.211*s,floor,.018);
    net.scale.setScalar(.433);net.rotation.y=-s*PI/2;matchGoal(net);
    for(const f of [-1,1]){
      const x=3.21*s,z=.018+f*1.8;
      tube(masks,cream,[x,floor,z],[x,.83,z],.015);
      box(masks,gold,x+.082*s,.778,z,.183,.113,.017);
    }
  }
  batchFittings(masks);
  const sides=miniatures(parent,[0xc45044,0x5483ac,0xdcb15c,0x6c9e7d],18);
  const surface=clay(0xffffff);surface.map=makeDribbleBallTexture();
  const football=bead(parent,surface,0,.5,0,.108);
  const ballShadow=shadow(parent,0,0,.29);
  // Two groups of nine. The loop is match ambience, independent of the gate counter.
  const formation=[[2.94,0],[2.13,-.49],[2.26,.76],[1.48,1.26],[1.29,-1.15],[.94,.12],[.55,-.68],[-.34,1.04],[-.97,-.43]];
  return t=>{
    const phase=t*.86;
    const bx=1.56*sin(phase),bz=.82*cos(phase*1.64);
    sides.begin();
    for(let i=0;i<18;i++){
      const j=i%9,s=i<9?1:-1,[x,z]=formation[j];
      const dx=s*x+bx*(j?.24:.007)+.112*sin(phase*2.16+i);
      const dz=s*z+.16*cos(t*2.11+i)+(j?.22:.40)*bz;
      sides.add(j?(s>0?1:0):(s>0?3:2),dx,floor,dz,.811,
        Math.atan2(bx-dx,bz-dz),.041*Math.abs(sin(9*t+i)),sin(9*t+i)*.81);
    }
    sides.end();
    football.position.set(bx,.526+.17*Math.abs(sin(t*4.32)),bz);
    ballShadow.position.set(bx,.417,bz);
    football.rotation.set(t*3,0,-t*5);
  };
}

// The seats, rim lights and scarves all sample the same moving wave.
export const SECTIONS=14;
function sectionAngle(i){return (i<7?-1:1)*(.45+.252*(i<7?6-i:i-7));}
export function sectionAt(i){
  return at(sectionAngle(i),.39,1.41);
}
function floodlights(g){
  const base=group(g);
  for(const s of [-1,1]){
    const post=group(base,s*4.56,0,-1.11);post.rotation.y=-s*.46;
    tube(post,blue,[0,.42,0],[0,3.72,0],.05);
    box(post,navy,0,3.77,0,1.11,.58,.14,.063);
    for(let j=0;j<10;j++)bead(post,light,(j%5-2)*.19,3.77+(j<5?-.109:.109),.081,.084,.084,.051);
    const cam=group(base,s*2.87,.4,2.014);
    cam.rotation.y=-s*2.44;
    for(let j=0;j<3;j++){
      const a=TAU*j/3;tube(cam,ink,[0,.45,0],[.20*sin(a),0,.20*cos(a)],.022);
    }
    box(cam,navy,0,.568,0,.321,.232,.418);
    cylinder(cam,ink,0,.58,.239,.114,.197).rotation.x=PI/2;
    bead(cam,red,.08,.703,0,.045);
    for(let j=0;j<4;j++){
      const angle=s*(.68+.286*j);
      const flag=group(base,...at(angle,.98,1.72));
      flag.rotation.y=-angle*.72;
      tube(flag,cream,[0,0,0],[0,.539,0],.011);
      box(flag,j%2?teal:plum,.153,.412,0,.31,.214,.033);
      box(flag,cream,.153,.412,.019,.075,.20,.007).rotation.z=-.50;
    }
  }
  batchFittings(base);
}
function lights(g){
  const tint=new THREE.Color();
  const dots=batch(g,ball,new THREE.MeshBasicMaterial({toneMapped:false}),126);
  const sparks=batch(g,star,light,48);
  // Two offset bursts arc above the roof and fall away behind the stands.
  const tails=batch(g,new THREE.SphereGeometry(1,5,4),new THREE.MeshBasicMaterial({toneMapped:false}),384);
  const pts=[];
  for(const s of [-1,1])for(let j=0;j<63;j++){
    const a=s*(.36+1.64*j/62);
    pts.push({p:at(a,.06,2.31+.74*sin(a)**2),u:(a/2.02+1)/2});
  }
  return (t,age,house,blast)=>{
    pts.forEach(({p,u},i)=>{
      const glint=house.seats===1&&!house.celebrating?
        .37*Math.max(0,1-8*Math.abs((t*.53)%1.42-u)):0;
      const fire=house.crest(u,0)+.54*house.trail(u)+glint;
      stamp(dots,i,...p,0,0,0,.039+.053*fire);
      dots.setColorAt(i,tint.setHex(fire>.30?0xf2cf72:i%3?0x8ccbd8:0xfaf1dc));
    });
    dots.instanceMatrix.needsUpdate=dots.instanceColor.needsUpdate=true;
    for(let j=0;j<48;j++){
      const s=j%2?1:-1,a=s*(.41+1.53*((j*17)%47)/47);
      const u=(a/2.02+1)/2,peak=house.crest(u,j%3);
      const drift=sin(t*3+j*13);
      const p=at(a,-.25+j%3*.29,1.32+j%3*.19+peak*.48+.1*drift);
      const size=.016+.035*Math.max(0,drift)**5+peak*.132;
      stamp(sparks,j,...p,-.65,0,t+j,size);
    }
    sparks.instanceMatrix.needsUpdate=true;
    tails.count=0;
    if(blast)for(let k=0;k<4;k++){
      const s=k%2?1:-1;
      const ageOfBurst=age-[0,.255,.85,1.11][k];
      if(ageOfBurst<0||ageOfBurst>1.52)continue;
      for(let j=0;j<24;j++)for(let b=0;b<4;b++){
        const u=(ageOfBurst-b*.032)/1.36;
        if(u<=0||u>=1)continue;
        const a=j*2.39996+k,reach=(1-(1-u)**3)*(j%2?1.16:.73);
        const r=(1-u**2)*(b===0?.063:.038-b*.006);
        const x=s*(k<2?3.84:3.29)+cos(a)*reach,y=3.34+sin(a)*reach-.82*u*u;
        const n=tails.count++;
        stamp(tails,n,x,y,-2.1+.21*sin(9*a),-.58,0,a,r*1.42,r,r);
        tails.setColorAt(n,tint.setHex([0xf2ce78,0xfaf2d6,0xeb9c7f,0x9ad7d9][(j+k)%4]));
      }
    }
    if(tails.count)tails.instanceMatrix.needsUpdate=tails.instanceColor.needsUpdate=true;
  };
}

function makeStadiumWave(fx){
  let now=0,party=-100,origin=0;
  // One tap starts a wave at the selected bank, then carries it round the bowl.
  const distance=u=>(u-origin+1)%1;
  return {
    seats:OPENING/FINAL,
    get achieved(){return party>=0;},
    get celebrating(){return now-party<2.85;},
    reset(){party=-100;origin=0;},
    update(t){now=t;return t-party;},
    crest(u,row){
      const age=now-party;
      if(age<0||age>=2.85)return 0;
      const phase=age*1.12-distance(u)-row*.044;
      const swell=Math.max(0,cos(phase*TAU))**3;
      return swell*(1-smooth(age,2.35,2.85));
    },
    trail(u){
      const age=now-party;
      return age>=0&&age*1.12>=distance(u)?1-smooth(age,2.34,2.85):0;
    },
    wave(i,t){
      if(t-party<2.85)return false;
      origin=(sectionAngle(i)/2.08+1)*.5;party=now=t;
      sfx.confettiPop();taoduCheer(.56,true);
      for(const side of [-1,1])fx.emit(2.24*side,1.26,.86,'paper',1.36);
      return true;
    }
  };
}

export function createFinal(parent,fx){
  const stage=layers(parent),{part}=stage;
  const board=display(part('feature',0,-2.73));
  const tear=ticket(part('prop',0,3.28,.03));
  const check=gates(part('wing',0,2.6));
  const play=match(part('player',0,0));
  const shine=lights(part('feature',0,-1.28));
  floodlights(part('wing',0,-1.3,.052));
  enableClayShadows(stage.root,{cast:true,receive:true});
  const house=makeStadiumWave(fx);
  let played=0;
  return {root:stage.root,house,
    begin(){house.reset();played=0;sfx.tearStep(.22);},
    update({time:t,elapsed,action,admitted,calm,reveal,dir}){
      stage.pose(reveal,dir);
      const age=action==='admit'?elapsed:admitted?6:0;
      const entry=smooth(age,.59,3.28),bump=sin(PI*smooth(age,3.2,4.19));
      house.seats=mix(OPENING/FINAL,1,entry);
      const total=Math.round(mix(OPENING,FINAL,entry));
      if(action==='admit'){
        const beats=[.34,.61,1.36,2.22,3.28,3.65];
        while(played<beats.length&&age>=beats[played]){
          switch(played++){
            case 0:sfx.tearRip();break;
            case 1:sfx.clack();break;
            case 2:sfx.taoduApplause(.24,.88);break;
            case 3:sfx.taoduApplause(.36,1.07);break;
            case 4:
              taoduCheer(.53);sfx.confettiPop();
              for(const s of [-1,1])fx.emit(3.08*s,1.08,-.48,'flare',1.16);
              break;
            case 5:for(const s of [-1,1])fx.emit(1.97*s,1.68,-.24,'paper',1.26);break;
          }
        }
      }
      board(total,age<.59?'opening':age<3.28?'arriving':'record',bump);
      tear(t,age,admitted);check(t,entry);play(t);
      const party=house.update(t);
      const flash=action==='admit'?age-3.08:party;
      shine(t,flash,house,!calm&&flash>=0&&flash<2.69);
      return house;
    }};
}
