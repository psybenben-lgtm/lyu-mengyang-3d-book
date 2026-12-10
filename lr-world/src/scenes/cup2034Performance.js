const TAU=Math.PI*2;
const clamp=x=>Math.max(0,Math.min(1,x));
const ease=x=>{const u=clamp(x);return u*u*(3-2*u);};
const pulse=(x,a,b)=>Math.sin(Math.PI*ease((x-a)/(b-a)));

const NOOP_BONE={rotation:{x:0,y:0,z:0,set(){}}};
export function preparePerformer(p){
  const skinned=p.root.getObjectByProperty('isSkinnedMesh',true);
  const rig=skinned?.skeleton;
  p.torso=rig?.getBoneByName('Torso')||NOOP_BONE;
  p.hips=rig?.getBoneByName('Hips')||NOOP_BONE;
  p.limbs.forEach((joint,i)=>{joint.hand=rig?.getBoneByName(i?'HandR':'HandL')||NOOP_BONE;});
}
function reach(p,side,raise,bend,forward=0){
  const arm=p.limbs[side],s=arm.side;
  arm.arm.rotation.z+=s*raise;arm.arm.rotation.y+=s*forward;arm.elbow.rotation.y-=s*bend;
  arm.hand.rotation.z+=s*bend*.25;
}
export function perform(stage,duration){
  const action=stage.action,id=stage.selected,t=stage.time,age=stage.elapsed,u=clamp(age/(duration||1));
  stage.actors.forEach((p,i)=>{
    if(!p.root.visible)return;
    const beat=t*(1.81+i*.11)+i*2.16,breathe=Math.sin(beat),weight=.5+.5*Math.sin(beat*.56);
    p.hips.rotation.set(.018*breathe,.049*Math.sin(beat*.53),.031*(weight-.5));
    p.torso.rotation.set(.026*breathe,.046*Math.sin(beat*.62+i),-.045*(weight-.5));
    p.head.rotation.y=.115*Math.sin(beat*.62-.37);p.head.rotation.z=.035*Math.cos(beat*.58);
    p.limbs.forEach(l=>{l.hand.rotation.set(0,0,0);l.elbow.rotation.x+=.06*breathe*l.side;l.shin.rotation.x+=.07*weight;});
    if(!action){
      if(id===1){p.head.rotation.x+=.16+.08*breathe;p.torso.rotation.x+=.10;}
      if(id===5&&i===0){p.head.rotation.y+=.25;reach(p,0,.27+.17*weight,.46,.20);}
      if(id===3){p.head.rotation.y+=(i===0?.25:-.23);reach(p,i%2,.14,.27,.07);}
      if(id===4||id===6){const wave=pulse((t*.20+i*.43)%1,.12,.75);reach(p,i%2,.90*wave,.32*wave);p.head.rotation.z-=.10*wave;}
      return;
    }
    const wind=pulse(u,.02,.36),impact=pulse(u,.21,.52),settle=pulse(u,.44,.88);
    if(['goal','penalties','equalise','winner','highlights'].includes(action)){
      const n=stage.shooter,phase=stage.kickPhase||0;
      if(i===n){
        const coil=pulse(phase,.03,.32),follow=pulse(phase,.27,.70),plant=pulse(phase,.13,.58);
        p.hips.rotation.y+=.28*coil-.46*follow;p.torso.rotation.y-=.50*coil-.62*follow;
        p.head.rotation.x+=.22*coil-.13*follow;p.head.rotation.y-=.24*coil;
        p.torso.rotation.z+=.18*plant;p.limbs[0].thigh.rotation.z-=.18*plant;
        p.limbs[1].shin.rotation.x+=.83*coil;p.limbs[1].boot.rotation.x-=.40*follow;
        reach(p,0,.63*plant,.24+.30*follow,.45*coil);reach(p,1,.37*coil,.63*coil,-.42*follow);
        if(action==='winner')reach(p,1,.60*settle,.24*settle);
      }else{p.head.rotation.y+=.30*Math.sin(phase*Math.PI);p.torso.rotation.y-=.14*impact;reach(p,1,.32*settle,.52*settle);}
      return;
    }
    if(['shine','lift','teamLift','romeLift','mvp','bronze'].includes(action)){
      const lift=ease((u-.18)/.32)*(1-ease((u-.76)/.24)),dip=pulse(u,.03,.36);
      p.torso.rotation.x+=.24*dip-.14*lift;p.head.rotation.x+=.18*dip-.24*lift;
      p.hips.rotation.z+=.12*wind-.08*impact;
      reach(p,0,.32*lift,.57*lift,.32*lift);reach(p,1,.21*lift,.46*lift,.39*lift);
      p.limbs.forEach(l=>{l.thigh.rotation.x-=dip*.25;l.shin.rotation.x+=dip*.46;l.boot.rotation.x-=dip*.20;});return;
    }
    if(action==='sign'){
      p.torso.rotation.x+=(i===0?.32:.16)*impact;p.head.rotation.x+=.29*(wind+impact);
      reach(p,1,(i===0?.67:.28)*impact,.65*impact,.58*impact);p.head.rotation.y+=.22*settle;
    }else if(action==='coach'&&i===0){
      p.torso.rotation.y+=.48*wind-.26*settle;p.head.rotation.y+=.30*wind-.31*settle;
      reach(p,1,.62*impact,.34*impact,.50*impact);
    }else if(action==='salute'){
      p.torso.rotation.x+=.29*impact;p.head.rotation.x+=.22*impact-.15*settle;
      reach(p,0,.85*settle,.38*settle);p.limbs[0].hand.rotation.y=.48*Math.sin(u*TAU*3)*settle;
    }else if(['wave','roar','message'].includes(action)){
      const wave=Math.max(0,Math.sin(age*7.6+i*1.8)),w=.24+.74*wave;
      reach(p,0,w,.52*w);reach(p,1,(action==='message'?.18:.78)*w,.28*w);
      p.hips.rotation.z+=.10*wave;p.torso.rotation.z-=.19*wave;p.head.rotation.z+=.12*wave;
      p.limbs[0].hand.rotation.y=Math.sin(age*11.2)*w*.73;
    }
  });
}