import * as THREE from 'three';
import { blobShadowTexture } from '../textures.js';
import { makeDribbleBallTexture } from '../dribbleSystem.js';
import { piece } from './exhibitProps.js';
import { makeGirl,poseGirl } from './surfCupPlayers.js';
import { poseAnimal } from './taoduAnimals.js';
import { makeChibiAnimalPlayer } from './chibiFigures.js';

export const FINAL={strike:.84, equal:1.47, change:2.25, penalty:2.97, save:3.41, last:4.36, kick:5.31, win:5.82, lift:6.88, end:8.38};
const F=FINAL;
const {lerp,clamp,smoothstep:ease}=THREE.MathUtils;
const V=THREE.Vector3;
const sin=Math.sin,pi=Math.PI;
const firstNet=new V(1.24,1.39,-2.22),lastNet=new V(-1.18,.95,-2.27);
const start=new V(-.94,.57,1.82),first=new V(-.73,.57,1.19),spot=new V(0,.57,-.31);
const pulse=(t,a,b)=>sin(pi*clamp((t-a)/(b-a),0,1));
const strike=(t,hit)=>-.86*ease(t,hit-.31,hit-.12)+1.88*ease(t,hit-.12,hit+.033)-1.02*ease(t,hit+.033,hit+.42);
const step=t=>sin(t*15);

function guard(g,t){
  const push=ease(t,F.save-.34,F.save+.08),land=ease(t,F.save,F.save+.37);
  poseGirl(g,-.21*push-.19*land,-1.64+.16*push,0,t,{
    arm:.25+.56*push,lean:.15-.20*push,roll:1.22*push+.23*land,
    jump:.94*push-.58*land-.06*pulse(t,F.save-.53,F.save-.32),
  });
}

function animateGirls(girls,t,time){
  const {shi,keeper,captain}=girls;
  if(t<F.change){
    const run=ease(t,0,F.strike),follow=ease(t,F.strike,F.equal+.14);
    poseGirl(shi,-1.55+.20*run+.30*follow,1.65-.17*run-.39*follow,
      .83+1.24*ease(t,0,.51)-1.44*ease(t,F.equal,F.change),time,{
        run:.67*step(t)*pulse(t,.06,.64),kick:(.28+.07*sin(time*3.4))*(1-run)+strike(t,F.strike),
        arm:.12+.78*ease(t,F.equal,F.equal+.33),jump:.26*pulse(t,F.equal,F.equal+.6),
        lean:.082+.06*run-.14*follow,look:-.46*(1-run),
      });
    poseGirl(captain,2.21,.11,-.57,time,{look:-.17,arm:.09+.78*ease(t,F.equal,F.equal+.3),jump:.15*pulse(t,F.equal+.1,F.change)});
    poseGirl(keeper,2.69,1.82,-.54,time,{arm:.16+.67*ease(t,F.equal,F.equal+.38),look:.21});
  }else if(t<F.last){
    guard(keeper,t);
    const saved=ease(t,F.save,F.save+.3);
    poseGirl(shi,-2.80,.89,1.08,time,{arm:.15+.72*saved,jump:.23*pulse(t,F.save,F.save+.59)});
    poseGirl(captain,2.41,.33,-.79,time,{arm:.12+.81*saved,jump:.20*pulse(t,F.save+.09,F.save+.7)});
  }else{
    const run=ease(t,F.last+.07,F.kick);
    const gather=ease(t,F.win+.10,F.lift);
    const joy=ease(t,F.win,F.win+.51);
    const bounce=i=>.31*Math.max(0,sin((t-F.lift)*9.7+i))*ease(t,F.lift-.21,F.lift+.06);
    const dash=pulse(t,F.win+.10,F.lift)*step(t);
    poseGirl(shi,-2.8+1.65*gather,.89+.33*gather,1.08-.82*gather,time,{run:dash,arm:.1+.85*joy,jump:bounce(.55)});
    poseGirl(keeper,2.64-1.43*gather,.81+.33*gather,-.83+.56*gather,time,{run:-dash,arm:.15+.74*joy,jump:bounce(-.65)});
    const yaw=-.73-1.36*ease(t,F.last,F.last+.51)+2.09*ease(t,F.win,F.lift-.18);
    poseGirl(captain,1.33-.72*run-.61*gather,1.45-1.44*run+1.30*gather,yaw,time,{
      arm:.14+.86*joy,kick:strike(t,F.kick),lean:.11*run-.14*joy,
      run:.80*step(t)*pulse(t,F.last,F.kick-.19)-.6*dash,jump:bounce(0),
    });
  }
}

export function makeFinal(parent){
  const girls={shi:makeGirl(parent,'shi'),keeper:makeGirl(parent,'keeper'),captain:makeGirl(parent,'captain')};
  const bear=makeChibiAnimalPlayer(parent,'bear',1.2,0x6b9d72),dog=makeChibiAnimalPlayer(parent,'dog',1.19,0xc84e42);
  const bearSize=bear.root.scale.x,dogSize=dog.root.scale.x;
  const ball=piece(parent,new THREE.SphereGeometry(.167,28,18),
    new THREE.MeshStandardMaterial({map:makeDribbleBallTexture(),roughness:.88}),0,0,0);
  ball.castShadow=true;ball.receiveShadow=true;

  // Sample the goalkeeper's actual glove, before the assembly timeline scales the pitch.
  guard(girls.keeper,F.save);
  const wrist=girls.keeper.limbs[0].forearm;
  const savePoint=parent.worldToLocal(wrist.localToWorld(new V(0,-.14,.08)));
  savePoint.z+=.14;
  const shadowMap=blobShadowTexture(),disk=new THREE.PlaneGeometry(1,.8);
  const shadows=[girls.shi.root,girls.keeper.root,girls.captain.root,bear.root,dog.root,ball].map(target=>{
    const shadow=piece(parent,disk,new THREE.MeshBasicMaterial({map:shadowMap,transparent:true,depthWrite:false}),0,.411,0);
    shadow.renderOrder=5;shadow.rotation.x=-pi/2;
    return {shadow,target};
  });

  function goalBall(t,from,hit,kick,goal){
    const u=clamp((t-kick)/(goal-kick),0,1),age=Math.max(0,t-goal);
    ball.position.lerpVectors(from,hit,u);
    ball.position.y+=(from===spot?.18:.33)*sin(pi*u);
    if(age>0){
      ball.position.y=Math.max(.57,hit.y-4.9*age*age)+.09*pulse(age,.43,.67);
      ball.position.z+=.35*ease(age,.02,.58)-.14*pulse(age,0,.24);
      ball.position.x*=1-.16*ease(age,0,.7);
    }
  }

  function update(t,time,flexNet,fx){
    animateGirls(girls,t,time);
    // Fold the first two tableaux away at their feet, then spring the next into place.
    const d=Math.min(Math.abs(t-F.change),Math.abs(t-F.last));
    const reveal=.001+.999*ease(d,.005,.24)+.066*pulse(d,.20,.40);
    for(const girl of Object.values(girls))girl.root.scale.setScalar(reveal);
    const shootout=t>=F.change&&t<F.last;
    const won=t>=F.win;
    const dive=t-(won||t>=F.last?F.win:F.equal);
    const reach=ease(dive,-.34,.17);
    bear.root.visible=!shootout;
    bear.root.scale.setScalar(bearSize*reveal*(1-.999*ease(t,F.win+.09,F.win+.61)));
    poseAnimal(bear,.18*sin(time*2.4)*(1-reach)+.45*reach,-1.72,.47*reach+.16*pulse(dive,-.35,.26),0,.08,.11,.30+.61*reach,-1.13*reach);
    dog.root.visible=shootout;
    dog.root.scale.setScalar(dogSize*reveal);
    const approach=ease(t,F.change,F.penalty);
    poseAnimal(dog,1.06-.59*approach,1.09-1.14*approach,0,-2.18,.1,
      -.46*step(t)*pulse(t,F.change,F.penalty)-strike(t,F.penalty),.14);
    ball.scale.setScalar(reveal*(1-.999*ease(t,F.win+.27,F.lift)));
    ball.visible=t<F.lift;
    if(t<F.strike){
      ball.position.lerpVectors(start,first,ease(t,.13,F.strike-.04));
      ball.position.y+=.036*(1+sin(time*3.38))*(1-ease(t,0,.19));
    }else if(t<F.change){
      goalBall(t,first,firstNet,F.strike,F.equal);
    }else if(shootout){
      const u=clamp((t-F.penalty)/(F.save-F.penalty),0,1);
      ball.position.lerpVectors(spot,savePoint,u);
      ball.position.y+=.118*sin(pi*u);
      if(t>F.save){
        const a=t-F.save;
        ball.position.x-=2.47*a;ball.position.z+=2.83*a;
        ball.position.y=Math.max(.57,savePoint.y+1.09*a-4.9*a*a)+.13*pulse(a,.56,.86);
      }
    }else goalBall(t,spot,lastNet,F.kick,F.win);
    const spin=t?14*Math.min(t,F.win):time*.76;
    ball.rotation.set(-spin,spin*.63,.29*spin);
    flexNet(shootout?-1:dive,t<F.change?firstNet:lastNet);
    fx.trace(ball.position,(t>=F.strike&&t<F.equal+.06)||(t>=F.penalty&&t<F.save+.21)||(t>=F.kick&&t<F.win+.05));
    for(const {shadow,target} of shadows){
      const h=Math.max(0,target.position.y-(target===ball?.57:.4));
      shadow.visible=target.visible && Math.abs(target.position.x)<3.84;
      shadow.position.set(target.position.x,.411,target.position.z);
      shadow.scale.setScalar(target.scale.x*(target===ball?.49:.94));
      shadow.material.opacity=.20/(1+2*h);
    }
  }
  return {girls,ball,update,savePoint};
}
