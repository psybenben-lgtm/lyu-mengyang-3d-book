import * as THREE from 'three';
import { group,box,tube,batchFittings,bead,hoop,cylinder,shadow,label,
  red,rouge,ink,teal,green,gold,cream,clay,floor,TAU,smooth,mix,
  layers,sign,miniatures,cupMark,drawCupBall } from './cup2034Moments.js';
import { makeCupPlayer,fitCupPose } from './cup2034Players.js';
import { pose } from './exhibitPlayers.js';
import { sfx } from '../audio.js';
import { makeDribbleBallTexture } from '../dribbleSystem.js';
import { enableClayShadows } from './chibiFigures.js';

const {sin,cos,PI}=Math;
// Harmonized warm matte clay palette for the 2021 training ground opening parade.
const sky=clay(0x5b8fae),glass=clay(0x455b70),white=clay(0xf6eedb);
const sage=clay(0x6e9c74),warm=clay(0xa47452);
const teams=[0xdfae5b,0x5a84ab,0xc95d4e,0x6c9d7e,0x9b7088,0x6478a3,0xb86655,0x5d9692];

function coachBus(parent,s){
  const g=group(parent,3.44*s,floor,-1.91);
  g.rotation.y=-s*.38;
  const stripe=s<0?sky:gold;
  box(g,cream,0,.59,0,2.26,.98,.88,.16);
  box(g,stripe,0,.37,0,2.31,.43,.92,.098);
  box(g,cream,0,.22,0,2.35,.112,.95,.047);
  box(g,stripe,0,.99,0,2.26,.19,.90,.09);
  box(g,cream,0,1.096,0,1.29,.089,.53,.042);
  for(const d of [-1,1]){
    box(g,glass,d*1.116,.755,0,.062,.394,.674);
    for(const z of [-.26,.26])bead(g,cream,d*1.164,.371,z,.03,.076,.094);
    for(const x of [-.75,.75]){
      cylinder(g,ink,x,.206,d*.425,.212,.135).rotation.x=PI/2;
      cylinder(g,cream,x,.206,d*.502,.107,.025).rotation.x=PI/2;
      cylinder(g,stripe,x,.206,d*.521,.051,.022).rotation.x=PI/2;
    }
    for(let k=-2;k<=2;k++){
      box(g,glass,.409*k,.758,d*.442,.363,.35,.063,.028);
      box(g,sky,.409*k-.075,.813,d*.477,.039,.206,.008).rotation.z=-.41;
    }
  }
  sign(g,'2034',0,.407,.471,.78,.249,s>0?'#7d4332':'#faf3e0',.89);
  batchFittings(g);
  shadow(g,0,.02,2.54).position.y=.006;
}

function sideline(parent,side){
  const g=group(parent),x=side*4.96;
  for(const [dx,z,h] of [[-.17,-1.04,1.77],[.31,-.42,1.28],[.53,.39,.95],[-.53,-1.59,1.69]]){
    const a=x+side*dx;
    tube(g,warm,[a,.39,z],[a,h,z],.069);
    bead(g,sage,a,h,z,.414,.49,.41);
    bead(g,green,a-.097,h+.18,z+.041,.365,.45,.361);
  }
  // Spectators outside the pitch fence.
  for(const dx of [-.22,.22]){
    const X=side*(4.44+dx*.05);
    tube(g,teal,[X,.79+dx,-1.03],[X,.79+dx,2.19],.014);
  }
  for(let j=0;j<5;j++)tube(g,teal,[side*4.44,.4,-1.03+j*.805],[side*4.44,1.07,-1.03+j*.805],.022);
  const lines=[];
  for(let k=0;k<17;k++)for(const d of [-1,1]){
    const z=-.88+k*.181;
    lines.push(side*4.44,.57,z,side*4.44,.996,z+.151*d);
  }
  const fence=new THREE.BufferGeometry();fence.setAttribute('position',new THREE.Float32BufferAttribute(lines,3));
  const colour=side<0?red:sky;
  const tent=group(g,side*4.66,0,2.08);
  for(const i of [-1,1])for(const d of [-1,1])tube(tent,teal,[i*.632,.4,d*.411],[i*.632,1.34,d*.411],.023);
  box(tent,cream,0,.79,.14,1.31,.085,.46);
  for(let j=-3;j<=3;j++){
    for(const d of [-1,1]){
      box(tent,j%2?colour:white,j*.218,1.497,d*.296,.223,.073,.674,.023).rotation.x=d*.49;
    }
    box(tent,j%2?colour:white,j*.218,1.277,.59,.221,.244,.054,.027);
  }
  for(let j=0;j<4;j++){
    cylinder(tent,j%2?teal:gold,j*.22-.36,.943,.225,.072,.193);
    cylinder(tent,cream,j*.22-.36,1.054,.225,.044,.041);
  }
  for(let j=0;j<2;j++){
    const a=side*(3.61+j*.35);
    box(g,j?gold:teal,a,.654,2.69,.308,.44,.267,.06);
    box(g,cream,a,.65,2.83,.2,.129,.014);
    for(const d of [-1,1]){
      tube(g,ink,[a+d*.083,.86,2.66],[a+d*.083,1.018,2.66],.016);
      bead(g,ink,a+d*.096,.44,2.69,.044);
    }
    box(g,ink,a,1.02,2.66,.204,.046,.044);
  }
  // A small basket of balls on either side of the parade strip.
  const basket=group(g,side*4.19,.409,2.87);
  for(const h of [.029,.19])hoop(basket,teal,0,h,0,.21,.023).rotation.x=PI/2;
  for(let k=0;k<8;k++){
    const a=k*PI/4; tube(basket,teal,[.21*sin(a),0,.21*cos(a)],[.21*sin(a),.188,.21*cos(a)],.011);
  }
  const football=clay(0xffffff);football.map=makeDribbleBallTexture();
  bead(basket,football,0,.195,0,.178);
  for(let i=0;i<=3;i++){
    const xx=side*(2.48+i*.625),zz=-2.74+.17*i,hh=2.56-.093*i;
    tube(g,cream,[xx,.4,zz],[xx,hh,zz],.024);
    bead(g,gold,xx,hh,zz,.058);
    box(g,[gold,teal,red,sky][i],xx+.217*side,hh-.216,zz,.456,.369,.048,.022).rotation.z=side*.091;
    box(g,white,xx+.231*side,hh-.22,zz+.025,.085,.334,.016).rotation.z=-.42;
  }
  batchFittings(g);
  const net=new THREE.LineSegments(fence,new THREE.LineBasicMaterial({color:0x587c76,transparent:true,opacity:.48}));
  g.add(net);
  coachBus(parent,side);
}

// Low covered stand and a cloth on the halfway line, as in the 30 April footage.
function stand(g){
  const frame=group(g,0,floor,-2.91);
  box(frame,teal,0,.42,-.57,5.42,.87,.78,.09);
  box(frame,sky,0,.23,.025,5.42,.46,.58,.06);
  box(frame,cream,0,.18,.338,5.44,.34,.075,.026);
  for(const s of [-1,1]){
    for(const i of [1.14,2.55])tube(frame,cream,[s*i,.11,-.68],[s*i,1.86,-.68],.049);
    box(frame,cream,s*2.67,.48,-.31,.124,1.03,1.34,.049).rotation.x=-.28;
  }
  box(frame,cream,0,1.91,-.42,5.96,.163,1.36,.075).rotation.x=-.08;
  box(frame,red,0,1.92,.217,5.89,.15,.096,.04);
  const title=group(frame,0,1.87,.29);title.rotation.x=-.46;
  box(title,gold,0,0,0,3.92,.81,.15,.071);
  box(title,rouge,0,0,.071,3.83,.742,.092,.042);
  cupMark(title,-1.52,0,.176,.337);
  sign(title,'首届 2034 杯',.31,0,.123,2.83,.674,'#faf2dc',.78);
  batchFittings(frame);
  const crowd=miniatures(g,teams,24,{feet:false});
  crowd.begin();
  for(let j=0;j<12;j++)for(let row=0;row<2;row++){
    crowd.add((j*3+row)%8,(j-5.5)*.408,floor+.46+.42*row,-2.77-row*.56,.86,0);
  }
  crowd.end();
}

function fieldCloth(g){
  const cloth=group(g,0,floor+.034,.54);
  cylinder(cloth,cream,0,0,0,1.268,.045);
  const face=label(cloth,0,.027,0,2.51,2.51,drawCupBall,512,512);
  face.mesh.rotation.x=-PI/2;
  return age=>{
    const k=smooth(age,2.3,3.86);
    cloth.scale.setScalar(.84+.16*k+.035*sin(k*PI));
    cloth.position.y=floor+.034+.085*sin(k*PI);
  };
}

function cameraStand(g){
  const stand=group(g,2.90,floor,3.18);
  for(let i=0;i<3;i++){
    const a=i*TAU/3;
    tube(stand,ink,[0,.66,0],[sin(a)*.332,.012,cos(a)*.334],.03);
    bead(stand,warm,sin(a)*.332,.021,cos(a)*.334,.053);
  }
  const cam=group(stand,0,.798,0);
  box(cam,teal,0,0,0,.92,.54,.44,.079);
  box(cam,cream,0,.124,0,.93,.26,.453,.063);
  box(cam,ink,0,.301,0,.329,.148,.247);
  box(cam,cream,0,.304,.134,.243,.093,.026);
  cylinder(cam,red,.286,.296,0,.082,.085);
  box(cam,gold,-.302,.115,.239,.158,.086,.025);
  for(const [r,z,m] of [[.228,.262,ink],[.197,.299,gold],[.156,.343,glass],[.112,.371,sky]]){
    cylinder(cam,m,0,-.019,z,r,.057).rotation.x=PI/2;
  }
  bead(cam,white,-.042,.038,.408,.031);
  batchFittings(cam);
  return (t,aim,hidden)=>{
    stand.visible=!hidden;
    cam.rotation.set(-.29+.12*aim,PI*aim-.29*(1-aim),.04*sin(t*2.44),'YXZ');
    cam.position.y=.79+.034*sin(t*3);
  };
}

function parade(parent){
  const field=miniatures(parent,teams,62);
  const captains=['curl','sprint'].map(id=>{
    const p=makeCupPlayer(id);p.root=group(parent);p.root.add(p.model);
    p.shadow=shadow(parent,0,0,.91);p.model.scale.multiplyScalar(.87);
    return p;
  });
  const entries=[];
  // Fifty team representatives in columns. Twelve more form the circle,
  // with two captains at the front. The run-in is a short game transition.
  for(const side of [-1,1])for(let col=0;col<5;col++)for(let row=0;row<5;row++){
    const tx=side*(1.91+col*.483),tz=1.76-row*.731;
    entries.push({side,tx,tz,team:(col+(side>0?3:0))%8,
      startX:side*(2.36+.396*col),startZ:-1.09-row*.10,
      delay:.19+row*.433+col*.069,seed:row*2.42+col,ring:false});
  }
  for(const side of [-1,1])for(let i=0;i<6;i++){
    const angle=(i+.5)*PI/6;
    entries.push({side,tx:side*1.435*sin(angle),tz:.54-1.486*cos(angle),
      team:(i+(side>0?2:0))%8,startX:side*(.39+(5-i)*.427),startZ:-1.82,
      delay:.08+(5-i)*.40,seed:i*1.47,ring:true});
  }
  return (t,age,poseTime,calm)=>{
    const settle=smooth(age,3.84,4.52);
    const cheer=poseTime>0?smooth(poseTime,0,.26)*(1-smooth(poseTime,.75,1.24)):0;
    field.begin();
    for(const {side,tx,tz,team,startX,startZ,delay,seed,ring} of entries){
      const p=smooth(age,delay,delay+1.56),move=sin(PI*p);
      const show=delay<.49?1:smooth(age,delay-.3,delay);
      if(!show)continue;
      const x=mix(startX,tx,p)+(ring?side*.51*move:0);
      const z=mix(startZ,tz,p);
      const step=sin(17*t+seed)*move;
      const jump=calm?0:.072*Math.abs(step)+.006*(1+sin(t*3+seed))+.052*cheer;
      const yaw=side*(.33*move-(ring?.67:.12)*p);
      field.add(team,x,floor,z,show*(.84+.164*p-.037*settle),yaw,jump,step,.076*step+.019*sin(t*2+seed),settle);
    }
    field.end();
    captains.forEach((p,i)=>{
      const s=i?1:-1,a=smooth(age,.02,2.18),run=sin(a*PI),step=sin(16*t+i*PI)*run;
      const x=s*(1.45+.37*a+.37*run),z=-1.29+3.87*a;
      const lift=calm?0:.012*(1+sin(2.8*t+i))+.103*Math.abs(step)+.09*cheer;
      pose(p,x,z,lift,s*(.36*run-.31*a),.13*run,step,.25+1.59*cheer+.32*settle,.042*sin(3.2*t+i));
      fitCupPose(p,step,.25+1.59*cheer+.32*settle,t);
      p.shadow.position.set(x,floor+.011,z);
    });
  };
}

export function createParade(parent,fx){
  const stage=layers(parent),{part}=stage;
  stand(part('feature',0,-2.91));
  const cloth=fieldCloth(part('prop',0,.54));
  for(const s of [-1,1])sideline(part('wing',s*4.5,.14,s>0?.058:0),s);
  const parents=miniatures(part('player',0,.21),teams,16,{feet:false});
  const enter=parade(part('player',0,-1.64,.029));
  const rig=part('prop',3,3.1,.06),camera=cameraStand(rig);
  enableClayShadows(stage.root,{cast:true,receive:true});
  const schedule=[.24,.74,1.22,1.77,2.31,2.84,3.37,4.13,4.53];
  let step=0,shutter=false;
  return {root:stage.root,
    begin(act){
      if(act==='parade')step=0;
      if(act==='photo')shutter=false;
    },
    update(state){
      const {time:t,elapsed,action,arrived,calm,reveal,dir}=state;
      stage.pose(reveal,dir);
      const age=action==='parade'?elapsed:arrived?6:0;
      const snap=action==='photo'?elapsed:0;
      cloth(age);
      enter(t,age,snap,calm);
      camera(t,smooth(snap,0,.27)*(1-smooth(snap,.73,1.1)),snap>.31&&snap<.82);
      parents.begin();
      for(let j=0;j<16;j++){
        const s=j<8?-1:1,n=j%8;
        parents.add(j,s*(4.622+n%2*.34),floor,-.86+.30*n,1.11,-s*.76,
          .063*Math.max(0,sin(4.4*t+j))**4,0,.085*sin(t*2+j));
      }
      parents.end();
      if(action==='parade')while(step<schedule.length&&age>=schedule[step]){
        const i=step++;
        if(i<7){
          sfx.sprintStep(i%2?1:-1);
          for(const s of [-1,1])fx.emit(.9*s,.52,-1.16,'dust',.64);
        }else if(i===7)sfx.fabric();
        else sfx.cheer();
      }
      if(snap>=.39&&!shutter){shutter=true;sfx.pressShutter(0);state.capture();}
      return null;
    }};
}
