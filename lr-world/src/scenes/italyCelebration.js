import * as THREE from 'three';
import { canvasTexture, rng } from '../textures.js';
import { sfx } from '../audio.js';
import { supportersFlag } from './italyAwards.js';

const COLORS = [0xf7b940, 0xef5155, 0x3384c6, 0xffeaca, 0x319f85];
const clamp = THREE.MathUtils.clamp;
const random = rng(7119);
const soft = window.matchMedia('(prefers-reduced-motion: reduce)');

function add(parent, geometry, material, x, y, z) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

export function lightTexture(star) {
  const c = document.createElement('canvas');
  c.width = c.height = 96;
  const ctx = c.getContext('2d');
  const glow = ctx.createRadialGradient(48, 48, 2, 48, 48, 47);
  glow.addColorStop(0, '#fff9dfff');
  glow.addColorStop(0.38, star ? '#ffeabb90' : '#f6edd7a0');
  glow.addColorStop(1, '#fff7df00');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 96, 96);
  if (star) {
    ctx.fillStyle = '#fff9e1';
    ctx.beginPath();
    for (let i = 0; i < 16; i++) {
      const a = i * Math.PI / 8;
      const r = i % 2 ? 5 : (i % 4 ? 21 : 46);
      ctx.lineTo(48 + r * Math.cos(a), 48 + r * Math.sin(a));
    }
    ctx.fill();
  }
  return canvasTexture(c);
}

export function pressCamera(parent, x, z, flashMap, palette, index) {
  const base = new THREE.Group();
  parent.add(base);
  const { dark, steel, glass, cream } = palette;
  const height = 0.65 + (index % 3) * 0.13;
  const tripod = new THREE.Group();
  base.add(tripod);
  for (let i = 0; i < 3; i++) {
    const a = i * Math.PI * 2 / 3;
    const foot = new THREE.Vector3(0.27 * Math.cos(a), 0.02, 0.27 * Math.sin(a));
    const delta = new THREE.Vector3(0, height, 0).sub(foot);
    const leg = add(tripod, new THREE.CylinderGeometry(0.022, 0.032, delta.length(), 8), steel, 0, 0, 0);
    leg.position.copy(foot).addScaledVector(delta, 0.5);
    leg.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0), delta.normalize());
  }
  const head = new THREE.Group();
  base.add(head);
  head.position.y = height;
  add(head, new THREE.BoxGeometry(0.48,0.28,0.21), dark,0,0.10,0);
  add(head, new THREE.BoxGeometry(0.12,0.32,0.24), dark,-0.20,0.10,0.01);
  for (const [r, len, depth, mat] of [[0.124,0.23,0.18,steel],[0.138,0.08,0.32,dark],[0.108,0.015,0.365,glass]]) {
    add(head, new THREE.CylinderGeometry(r,r,len,18),mat,0,0.11,depth).rotation.x=Math.PI/2;
  }
  add(head,new THREE.BoxGeometry(0.08,0.13,0.08),steel,0.12,0.27,0);
  add(head,new THREE.BoxGeometry(0.21,0.115,0.12),dark,0.12,0.36,0);
  add(head,new THREE.BoxGeometry(0.18,0.08,0.02),cream,0.12,0.36,0.065);
  const flash = new THREE.Sprite(new THREE.SpriteMaterial({map:flashMap, transparent:true, depthWrite:false, toneMapped:false}));
  head.add(flash);
  flash.position.set(0.12,0.36,0.11);
  return {base, tripod, head, flash, x, z, height, last:-1};
}

function paperBatch(parent, geometry, count) {
  const batch = new THREE.InstancedMesh(geometry, new THREE.MeshBasicMaterial({side:THREE.DoubleSide}), count);
  for (let i=0;i<count;i++) batch.setColorAt(i,new THREE.Color(COLORS[i%COLORS.length]));
  batch.count=0;
  batch.frustumCulled=false;
  batch.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  parent.add(batch);
  return batch;
}

export function streamerGeometry() {
  const pts = Array.from({length:19}, (_,i)=>{
    const a = i * Math.PI / 4;
    return new THREE.Vector3(0.07*Math.cos(a), i*0.025, 0.07*Math.sin(a));
  });
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),24,0.014,4,false);
}

function speedRibbon(root,color) {
  const geometry=new THREE.BufferGeometry();
  const positions=new THREE.BufferAttribute(new Float32Array(16*6),3);
  geometry.setAttribute('position',positions);
  const indices=[];
  for(let j=0;j<15;j++) indices.push(j*2,j*2+1,j*2+2,j*2+1,j*2+3,j*2+2);
  geometry.setIndex(indices);
  const ribbon=add(root,geometry,new THREE.MeshBasicMaterial({color,side:THREE.DoubleSide,transparent:true,opacity:0.85,depthWrite:false}),0,0,0);
  ribbon.frustumCulled=false;
  return ribbon;
}

export function balloonCluster(parent, x, z, colors) {
  const pivot = new THREE.Group();
  pivot.position.set(x,0,z);
  parent.add(pivot);
  const cord = new THREE.MeshStandardMaterial({ color: 0xe2c790, roughness: 0.9 });
  add(pivot,new THREE.CylinderGeometry(0.10,0.15,0.12,10),cord,0,0.06,0);
  const balloons = [];
  for (const [i,color] of colors.entries()) {
    const dx = (i-1)*0.49, dy = 2.52 + (i===1 ? 0.42 : 0), dz = i===1 ? -0.18 : 0;
    const paint = new THREE.MeshStandardMaterial({color, roughness: 0.64});
    const string = new THREE.CatmullRomCurve3([new THREE.Vector3(0,0.10,0),
      new THREE.Vector3(dx*0.30,dy*0.46,dz+0.06),new THREE.Vector3(dx,dy-0.36,dz)]);
    const tether = add(pivot,new THREE.TubeGeometry(string,10,0.012,5,false),cord,0,0,0);
    const bulb = new THREE.Group();
    pivot.add(bulb);
    const balloon = add(bulb,new THREE.SphereGeometry(0.31,16,12),paint,0,0,0);
    balloon.scale.set(0.93,1.23,0.93);
    add(bulb,new THREE.ConeGeometry(0.052,0.09,8),paint,0,-0.39,0);
    balloons.push({bulb,tether,dx,dy,dz});
  }
  return {pivot,balloons};
}

export function podiumLight(parent, x, z, tint, housing) {
  const base = new THREE.Group();
  parent.add(base);
  base.position.set(x,0,z);
  add(base,new THREE.CylinderGeometry(0.23,0.27,0.12,16),housing,0,0.07,0);
  const pivot = new THREE.Group();
  base.add(pivot);
  pivot.position.y = 0.19;
  add(pivot,new THREE.CylinderGeometry(0.15,0.13,0.32,16),housing,0,0.13,0);
  const lens = new THREE.MeshBasicMaterial({color:tint});
  add(pivot,new THREE.CylinderGeometry(0.126,0.126,0.018,16),lens,0,0.30,0);
  const glow = new THREE.ShaderMaterial({
    uniforms: { tint: { value: new THREE.Color(tint) }, power: {value:0} },
    vertexShader: 'varying float height; void main(){height=uv.y; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader: 'uniform vec3 tint; uniform float power; varying float height; void main(){gl_FragColor=vec4(tint,power*0.52*(1.0-height)*(1.0-height));\n#include <colorspace_fragment>\n}',
    transparent:true, depthWrite:false, blending:THREE.AdditiveBlending,
  });
  add(pivot,new THREE.CylinderGeometry(0.65,0.12,3.2,24,1,true),glow,0,1.91,0);
  return {base,pivot,glow};
}

export class ItalyCelebration {
  constructor(root, podium) {
    this.root=root;
    const awardsPos = podium.position;
    this.awardsPos = awardsPos;
    this.fx=new THREE.Group();
    root.add(this.fx);
    const pigment = color => new THREE.MeshStandardMaterial({color,roughness:0.77});
    const cameraPalette={dark:pigment(0x293347),steel:pigment(0xb4a899),glass:pigment(0x47778b),cream:pigment(0xffe5aa)};
    const flashMap=lightTexture(true);
    const flagMap = supportersFlag();
    this.runFlags = [[-3.35,-0.68],[-2.20,-3.37],[0.48,-2.76]].map(([x,z],i) => {
      const geometry = new THREE.PlaneGeometry(0.76,0.50,18,6);
      const pts = geometry.attributes.position;
      for (let j=0; j<pts.count; j++) {
        const u=pts.getX(j)/0.38, v=0.5-pts.getY(j)/0.5;
        pts.setXYZ(j,pts.getX(j),pts.getY(j)-0.032*(1-u*u),
          (0.008+v*0.037)*Math.sin(u*6+0.7*i));
      }
      geometry.computeVertexNormals();
      const cloth = new THREE.MeshStandardMaterial({map:flagMap,side:THREE.DoubleSide,
        roughness:0.96,transparent:true,depthWrite:false});
      const flag = add(this.fx,geometry,cloth,x,1.48,z);
      flag.rotation.y = -0.38 + i*0.08;
      flag.visible = false;
      return flag;
    });
    this.balloons = [
      balloonCluster(this.fx,-4.55,-0.92,[0xd14d56,0xffca57,0x5c9bb9]),
      balloonCluster(this.fx,4.22,-2.76,[0x459b81,0xffdc88,0xd55261]),
    ];
    const backline = new THREE.Group();
    backline.position.copy(awardsPos);
    backline.quaternion.copy(podium.quaternion);
    this.fx.add(backline);
    this.lights = [-1,1].map((side,i) => podiumLight(backline,side*1.22,
      -1.52, i===0 ? 0xffcc6e : 0x9cdcff,cameraPalette.dark));
    this.foil = paperBatch(this.fx,new THREE.PlaneGeometry(0.085,0.115),40);
    this.flakes = Array.from({length:40},(_,i)=>{
      this.foil.setColorAt(i,new THREE.Color(i%3===0 ? 0xffeb94 : 0xf1b640));
      return { x:(random()-0.5)*3.45, z:(random()-0.5)*1.75, start:random(), speed:0.17+random()*0.13, spin:random()*6 };
    });
    this.press=[[-3.98,0.78],[-4.34,-1.75],[-2.65,-3.9],[0.35,-3.85],[1.62,-1.94]].map(([x,z],i)=>pressCamera(this.fx,x,z,flashMap,cameraPalette,i));
    this.paper=paperBatch(this.fx,new THREE.PlaneGeometry(1,1),160);
    this.curls=paperBatch(this.fx,streamerGeometry(),28);
    this.trail=paperBatch(this.fx,new THREE.OctahedronGeometry(1,0),48);
    this.ribbons=[speedRibbon(this.fx,0xffcc63),speedRibbon(this.fx,0xec5955)];
    this.history=Array.from({length:16},()=>new THREE.Vector3());
    this.dust=Array.from({length:48},()=>({pos:new THREE.Vector3(),age:10}));
    this.dustIndex=0;
    this.dummy=new THREE.Object3D();
    const smokeMap=lightTexture(false);
    this.smoke=Array.from({length:14},()=>{
      const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:smokeMap,color:0xf5e5bf,transparent:true,depthWrite:false}));
      this.fx.add(sprite);
      return sprite;
    });
    this.overlay=document.createElement('canvas');
    this.overlay.setAttribute('aria-hidden','true');
    Object.assign(this.overlay.style,{position:'fixed',inset:'0',width:'100%',height:'100%',pointerEvents:'none',zIndex:'14',display:'none'});
    document.body.append(this.overlay);
    this.screen=this.overlay.getContext('2d');
    this.screenPaper=Array.from({length:78},(_,i)=>({side:i%2?1:-1,x:random(),y:random(),v:random(),spin:random()*8,color:'#'+COLORS[i%5].toString(16).padStart(6,'0')}));
    this.flight=Array.from({length:188},(_,i)=>{
      const a=random()*Math.PI*2, speed=0.6+random()*2.3;
      return {vx:Math.cos(a)*speed,vz:Math.sin(a)*speed,vy:2.6+random()*3.8,spin:random()*6+2,phase:random()*6,w:0.048+random()*0.07, delay:i%3?random()*0.13:0};
    });
    this.reset();
  }

  reset() {
    this.fx.visible=false;
    this.age=-1;
    this.flagTime=0;
    this.runFlags.forEach(flag=>{flag.visible=false; flag.material.opacity=0;});
    this.burstTime=-1;
    this.historyTime=0;
    this.overlay.style.display='none';
    for(const p of this.dust) p.age=10;
    for(const cam of this.press) cam.last=-1;
    this.paper.count=this.curls.count=this.trail.count=0;
    this.ribbons.forEach(m=>{m.visible=false;});
    this.smoke.forEach(m=>{m.visible=false;});
  }

  start(pos) {
    const entering = !this.fx.visible;
    this.fx.visible=true;
    if (entering) this.age=0;
    this.flagTime=0;
    this.history.forEach(v=>v.copy(pos));
  }

  land(x,z) {
    if (!this.fx.visible) this.age=0;
    this.fx.visible=true;
    this.burstTime=0;
    this.origin=new THREE.Vector3(x,0,z);
    this.overlay.width=innerWidth;
    this.overlay.height=innerHeight;
    this.overlay.style.display=soft.matches?'none':'block';
    this.drawBurst(0);
    sfx.championshipLanding();
  }

  update(dt,pos,running,nearby) {
    if(!this.fx.visible) return;
    if (!nearby && this.burstTime < 0) return;
    this.age+=dt;
    if(this.age>=0) {
      this.press.forEach((cam,i)=>{
        const t=this.age-i*0.135;
        const enter=THREE.MathUtils.smoothstep(t,0,0.50);
        const open=THREE.MathUtils.smoothstep(t,0.12,0.64);
        cam.base.visible=enter>0.01;
        const slide = soft.matches ? 0 : 1-enter;
        cam.base.position.set(cam.x+slide*Math.sign(cam.x)*0.92,0,cam.z-slide*0.46);
        cam.base.scale.setScalar(0.45+0.55*enter);
        cam.tripod.scale.set(0.34+0.66*open,0.59+0.41*open,0.34+0.66*open);
        cam.head.position.y=cam.height*cam.tripod.scale.y;
        cam.head.rotation.y=Math.atan2(pos.x-cam.base.position.x,pos.z-cam.base.position.z)+(1-open)*0.55;
        cam.head.rotation.x=(1-open)*0.36-0.065*Math.sin(Math.PI*open);
        const tick=(this.age-0.26-i*0.22)/1.48;
        const n=Math.floor(tick);
        const phase=(tick-n)*1.48;
        const lit=tick>=0 && phase<0.13 && enter>0.75;
        cam.flash.visible=lit;
        if(lit) {
          cam.flash.scale.setScalar((soft.matches?0.40:1.32)*(1-phase/0.16));
          cam.flash.material.opacity=1-phase/0.14;
        }
        if(tick>=0 && n!==cam.last && enter>0.68) {
          cam.last=n;
          if (nearby) sfx.pressShutter(i);
        }
      });
    }
    this.updateTrail(dt,pos,running);
    this.flagTime += dt;
    this.runFlags.forEach((flag,i) => {
      const amount = running ? THREE.MathUtils.smoothstep(this.flagTime,0.06+i*0.23,0.42+i*0.23)
        : Math.max(0,flag.material.opacity-dt*2.5);
      flag.visible = amount>0.001;
      flag.material.opacity = amount;
      flag.position.y = 1.39+0.16*amount+(soft.matches ? 0 : 0.06*Math.sin(this.age*2+i));
      flag.rotation.z = 0.04*Math.sin(this.age*2.4+i);
    });
    this.updateDecor();
    if(this.burstTime>=0) {
      this.burstTime+=dt;
      this.drawBurst(this.burstTime);
      if(this.burstTime>3.6) this.burstTime=-1;
    }
  }

  updateDecor() {
    const t = this.age, motion = soft.matches ? 0.2 : 1;
    this.balloons.forEach(({pivot,balloons},i) => {
      pivot.rotation.z = motion*0.075*Math.sin(t*1.45+i*2);
      pivot.rotation.x = motion*0.045*Math.cos(t*1.15+i*2);
      balloons.forEach(({bulb,tether,dx,dy,dz},j)=>{
        const rise = THREE.MathUtils.smoothstep(t,0.15+0.32*i+0.11*j,1.10+0.32*i+0.11*j);
        const inflation = Math.min(1,rise*3);
        bulb.visible = tether.visible = rise>0.001;
        const lift = rise+0.12*motion*Math.sin(Math.PI*rise)*rise;
        bulb.scale.setScalar(inflation);
        bulb.position.set(dx*lift,0.12+(dy-0.12)*lift,dz*lift);
        tether.scale.set(lift,(bulb.position.y-0.36*inflation-0.10)/(dy-0.46),lift);
        tether.position.y=0.10*(1-tether.scale.y);
      });
    });
    this.lights.forEach(({base,pivot,glow},i) => {
      const unfold = THREE.MathUtils.smoothstep(t,0.22+0.3*i,0.88+0.3*i);
      base.visible = unfold>0.001;
      base.scale.setScalar(unfold);
      const side = i===0 ? 1 : -1;
      pivot.rotation.z = side*(0.88-0.63*unfold)+motion*0.16*Math.sin(t*1.52+i);
      pivot.rotation.x = -0.16+motion*0.08*Math.cos(t*0.96+i);
      glow.uniforms.power.value = THREE.MathUtils.smoothstep(unfold,0.46,1);
    });
    const m = this.dummy;
    this.foil.count = soft.matches ? 12 : this.flakes.length;
    for (let i=0; i<this.foil.count; i++) {
      const f = this.flakes[i], fall = (f.start+t*f.speed*motion)%1;
      m.position.set(this.awardsPos.x+f.x+0.16*Math.sin(8*fall+f.spin),
        0.42+2.8*(1-fall),this.awardsPos.z+f.z+0.11*Math.cos(7*fall+f.spin));
      m.rotation.set(fall*9+f.spin,fall*7,fall*4+f.spin);
      m.scale.setScalar(Math.min(1,fall*9,(1-fall)*8));
      m.updateMatrix();
      this.foil.setMatrixAt(i,m.matrix);
    }
    this.foil.instanceMatrix.needsUpdate=true;
  }

  updateTrail(dt,pos,running) {
    this.historyTime+=dt;
    if(this.historyTime>=0.028) {
      this.history.unshift(this.history.pop().copy(pos));
      this.historyTime=0;
      if(running) {
        for(let i=0;i<3;i++) {
          const p=this.dust[this.dustIndex++%this.dust.length];
          p.pos.copy(pos);
          p.pos.x+=(random()-0.5)*0.38;
          p.pos.z+=(random()-0.5)*0.3;
          p.age=0;
          p.lift=0.20+random()*0.75;
        }
      }
    }
    this.ribbons.forEach((m,k)=>{
      m.visible=running;
      if(!running) return;
      const a=m.geometry.attributes.position;
      this.history.forEach((v,j)=>{
        const width=(1-j/15)*0.038;
        const y=0.29+k*0.13+Math.sin(j*0.45+this.age*12)*0.045;
        a.setXYZ(2*j,v.x+(k-0.5)*0.22,y-width,v.z);
        a.setXYZ(2*j+1,v.x+(k-0.5)*0.22,y+width,v.z);
      });
      a.needsUpdate=true;
    });
    let count=0;
    const m=this.dummy;
    for(const p of this.dust) {
      p.age+=dt;
      if(p.age>=0.52) continue;
      m.position.copy(p.pos);
      m.position.y=0.03+p.age*p.lift;
      m.rotation.set(p.age*4,p.age*7,0);
      m.scale.setScalar(0.063*(1-p.age/0.52));
      m.updateMatrix();
      this.trail.setMatrixAt(count++,m.matrix);
    }
    this.trail.count=count;
    this.trail.instanceMatrix.needsUpdate=true;
  }

  drawBurst(time) {
    const m=this.dummy;
    let papers=0, curls=0;
    this.flight.forEach((p,i)=>{
      const t=time-p.delay;
      if(t<0 || t>2.9+p.w*4) return;
      const nozzle=i%3;
      const x=nozzle===0?this.origin.x : this.awardsPos.x+(nozzle===1?-1.9:1.77);
      const z=nozzle===0?this.origin.z : this.awardsPos.z-0.26;
      const fall=Math.max(0.035,0.07+p.vy*t-2.92*t*t);
      m.position.set(x+p.vx*t/(1+t*0.54)+0.12*Math.sin(t*5+p.phase)*t,fall,z+p.vz*t/(1+0.65*t));
      const fade=clamp((3.1+p.w*3-t)/0.6,0,1);
      m.rotation.set(fall<=0.036?-Math.PI/2:t*p.spin,t*p.spin*0.55,p.phase+t*1.5);
      const batch=i<160?this.paper:this.curls;
      if(i<160) m.scale.set(p.w*fade,p.w*(1.2+i%3)*fade,1);
      else m.scale.setScalar((0.78+p.w*3)*fade);
      m.updateMatrix();
      batch.setMatrixAt(i<160?papers++:curls++,m.matrix);
    });
    this.paper.count=papers;
    this.curls.count=curls;
    this.paper.instanceMatrix.needsUpdate=this.curls.instanceMatrix.needsUpdate=true;
    this.smoke.forEach((sprite,i)=>{
      const a=i*2.4;
      sprite.visible=time<0.95;
      sprite.position.set(this.origin.x+Math.cos(a)*(0.16+time*1.15),0.09+time*(0.30+i%3*0.16),this.origin.z+Math.sin(a)*(0.16+time*1.15));
      sprite.scale.setScalar(0.24+time*(0.65+i%3*0.25));
      sprite.material.opacity=0.80*clamp(1-time/0.95,0,1);
    });
    if(!soft.matches && time<3.2) this.drawForeground(time);
    else this.overlay.style.display='none';
  }

  drawForeground(t) {
    const ctx=this.screen,w=this.overlay.width,h=this.overlay.height;
    ctx.clearRect(0,0,w,h);
    for(const p of this.screenPaper) {
      const s=t-p.y*0.24;
      if(s<0) continue;
      const x=(p.side<0 ? 0 : w)-p.side*w*(0.03+(0.12+p.x*0.7)*s/(1+0.85*s));
      const y=h*(0.83+p.y*0.14-(0.8+p.v*0.82)*s+0.46*s*s);
      ctx.save();
      ctx.translate(x,y);
      ctx.rotate(p.spin+s*(2+p.spin));
      ctx.fillStyle=p.color;
      ctx.globalAlpha=clamp((3.1-t)/0.65,0,1);
      const size=clamp(w/185,3,7);
      ctx.fillRect(-size/2,-size,size*(0.18+Math.abs(Math.cos(p.spin+s*7))),size*(2+p.y*2));
      ctx.restore();
    }
  }

  shake(camera) {
    const t=this.burstTime;
    if(t<0 || t>0.38 || soft.matches) return;
    const amplitude=0.10*(1-t/0.38)**2;
    camera.translateX(amplitude*Math.sin(78*t));
    camera.translateY(amplitude*Math.cos(61*t));
  }
}

