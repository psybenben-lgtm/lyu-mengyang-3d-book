import * as THREE from 'three';
import { ACTIVE_DISPLAY_FONT } from '../config/fontTheme.js';
import { makePlushAnimalRow, enableClayShadows } from './chibiFigures.js';
import { piece, box, tube } from './exhibitProps.js';
export { piece, cue } from './exhibitProps.js';
import { canvasTexture } from '../textures.js';
import { batchFittings } from './italyAwards.js';

const clay = (color, metalness = 0) => new THREE.MeshStandardMaterial({color, roughness: .88, metalness});
const pine = clay(0x455c7f), mint = clay(0x88ab76), navy = clay(0x3d5270);
const ivory = clay(0xf5eddb), gold = clay(0xe5b868, .18), amber = clay(0xc98b54, .16);
const rubber = clay(0x3a404a), windowBlue = clay(0x5f7e9e), red = clay(0xc95a4b);
function litPrint(w,h,draw) {
  const c=document.createElement('canvas'); c.width=w; c.height=h;
  const ctx=c.getContext('2d'); draw(ctx,w,h);
  return new THREE.MeshStandardMaterial({map:canvasTexture(c),roughness:.94,metalness:0});
}
function print(w,h,draw) {
  const c=document.createElement('canvas'); c.width=w; c.height=h;
  const ctx=c.getContext('2d'); draw(ctx,w,h);
  return new THREE.MeshBasicMaterial({map:canvasTexture(c),transparent:true,depthWrite:false,toneMapped:false});
}
function lettering(text, ink, paper, size=56) {
  return print(1024,128,(ctx,w,h)=>{
    ctx.fillStyle=paper; ctx.fillRect(0,0,w,h);
    ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.fillStyle=ink;
    ctx.font='bold '+size+'px ' + ACTIVE_DISPLAY_FONT; ctx.fillText(text,w/2,h/2,w-32);
  });
}
// World units in the exhibit frame. The spot, flags, net and painted boxes all
// share the goal line. A corner is taken at the attacking end of the pitch.
export const PITCH = { line:-1.87, side:3.48, goal:3.19, bar:1.55, depth:.73, floor:.40 };
const white = clay(0xf6eedb), wine=clay(0x98464a), sky = clay(0x7e9eb8);
export function field(group) {
  const w=7.94,d=5.62,mid=.07;
  box(group,pine,0,.14,mid,w+.14,.265,d+.14,.135);
  box(group,gold,0,.267,mid,w+.063,.043,d+.064,.022);
  box(group,mint,0,.335,mid,w,.12,d,.057);
  // Round side platforms keep the trophy and the open album clear of the white line.
  for (const [x,z,r] of [[3.89,2.56,.72],[-3.77,2.53,.78]]) {
    for (const [y,h,color] of [[.14,.25,pine],[.27,.038,gold],[.343,.11,mint]]) {
      piece(group,new THREE.CylinderGeometry(r,r,h,40),color,x,y,z);
    }
  }
  const W=w-.12,D=d-.12;
  const surface=litPrint(1536,1080,(c,width,height)=>{
    c.scale(width/W,height/D);
    c.translate(W/2,D/2-mid);
    const {side,line}=PITCH;
    c.fillStyle='#7ea46d'; c.fillRect(-w/2,-d/2,w,d+.1);
    for(let i=0;i<10;i++) {
      c.fillStyle=i%2?'#8baf76':'#96ba80';
      c.fillRect(-side+2*side*i/10,line,2*side/10+.008,2.61-line);
    }
    c.strokeStyle='#f8f1dc'; c.lineWidth=.038; c.lineCap='round'; c.lineJoin='round';
    c.strokeRect(-side,line,2*side,2.61-line);
    for (const [half,depth] of [[2.44,2.13],[1.83,.84]]) c.strokeRect(-half,line,2*half,depth);
    const arc=(x,y,r,a,b,fill=false)=>{
      c.beginPath();c.arc(x,y,r,a,b); if(fill)c.fill();else c.stroke();
    };
    c.fillStyle=c.strokeStyle;
    arc(0,line+1.56,.054,0,Math.PI*2,true);
    const angle=Math.asin(.57/.91);
    arc(0,line+1.56,.91,angle,Math.PI-angle);
    arc(0,2.61,.86,Math.PI,2*Math.PI);
    for(const s of [-1,1])arc(s*side,line,.34,s<0?0:Math.PI/2,s<0?Math.PI/2:Math.PI);
    let seed=1686;
    const rand=()=>((seed=seed*16807%2147483647)/2147483647);
    for(let i=0;i<8800;i++){
      c.fillStyle=i%2?'#36522e14':'#fffbe816';
      c.fillRect((rand()-.5)*w,(rand()-.5)*d,.012+rand()*.024,.008);
    }
  });
  batchFittings(group);
  enableClayShadows(group,{cast:true,receive:true});
  const turf=piece(group,new THREE.PlaneGeometry(W,D),surface,0,PITCH.floor,mid);
  turf.rotation.x=-Math.PI/2;
  turf.receiveShadow=true;
  turf.castShadow=false;
}

export function matchGoal(g) {
  const {goal:w,bar:h,depth:d}=PITCH, top=.42;
  for (const x of [-w/2,w/2]) {
    tube(g,white,[x,0,0],[x,h,0],.052);
    tube(g,white,[x,h,0],[x,h,-top],.026);
    tube(g,white,[x,h,-top],[x,.02,-d],.026);
    tube(g,white,[x,.02,0],[x,.02,-d],.025);
    piece(g,new THREE.SphereGeometry(.052,12,8),white,x,h,0);
    box(g,white,x,.043,0,.156,.079,.15,.031);
  }
  tube(g,white,[-w/2,h,0],[w/2,h,0],.055);
  tube(g,white,[-w/2,h,-top],[w/2,h,-top],.025);
  tube(g,white,[-w/2,.02,-d],[w/2,.02,-d],.024);
  batchFittings(g);
  enableClayShadows(g,{cast:true,receive:true});
  const vertices=[];
  const back=y=>-d+(d-top)*(y/h);
  for (let i=0;i<=24;i++) {
    const x=w*(i/24-.5);
    for(let j=0;j<12;j++) {
      const a=h*j/12,b=h*(j+1)/12;
      vertices.push(x,a,back(a),x,b,back(b));
    }
    vertices.push(x,h,0,x,h,-top);
  }
  for(let j=0;j<=12;j++){
    const y=h*j/12,z=back(y);
    for(let i=0;i<24;i++)vertices.push(w*(i/24-.5),y,z,w*((i+1)/24-.5),y,z);
    for(const x of [-w/2,w/2])vertices.push(x,y,0,x,y,z);
  }
  for(let i=1;i<4;i++) {
    vertices.push(-w/2,h,-top*i/4,w/2,h,-top*i/4);
    for (const x of [-w/2,w/2]) vertices.push(x,0,-d*i/4,x,h,-top*i/4);
  }
  const geo=new THREE.BufferGeometry();
  const pos=new THREE.Float32BufferAttribute(vertices,3);
  geo.setAttribute('position',pos);
  const net=new THREE.LineSegments(geo,new THREE.LineBasicMaterial({color:0xfff9ec,transparent:true,opacity:.83}));
  g.add(net);
  let resting=true;
  return (age,hit)=>{
    if(age<0 || age>=1.18){
      if(!resting){pos.array.set(vertices);pos.needsUpdate=true;resting=true;}
      return;
    }
    resting=false;
    const spring=.34*Math.sin(age*19)*Math.exp(-age*4.9);
    for(let i=0;i<vertices.length;i+=3) {
      const x=vertices[i],y=vertices[i+1],z=vertices[i+2];
      const pinned=Math.abs(x)>=w/2-.001 || y<=.01 || y>=h-.01 || z>-.20;
      if (!pinned) pos.array[i+2]=z-spring*Math.exp(-3*((x-hit.x)**2+(y+PITCH.floor-hit.y)**2));
    }
    pos.needsUpdate=true;
  };
}

export function scoreSign(parent) {
  const board=new THREE.Group();parent.add(board);
  const base=2.33;
  for(const x of [-.87,.87]){
    box(parent,pine,x,base/2,0,.092,base,.09);
    box(parent,gold,x,.18,0,.22,.34,.23);
  }
  board.position.y=base;
  box(board,gold,0,0,0,2.33,.80,.17,.08);
  box(board,navy,0,0,.043,2.27,.735,.19,.082);
  batchFittings(board);
  const faces=[3,4].map(goals=>print(768,228,(ctx,w,h)=>{
    ctx.fillStyle='#384c66';ctx.fillRect(0,0,w,h);
    ctx.textAlign='center';ctx.textBaseline='middle';
    // Team colours match the two teams on the grass. No running commentary.
    for(const s of [-1,1]){
      ctx.save();ctx.translate(w/2+s*292,118);ctx.scale(1.17,1.17);
      ctx.fillStyle=s<0?'#d46050':'#e8c166';
      ctx.beginPath();ctx.moveTo(-32,-49);ctx.lineTo(-62,-26);ctx.lineTo(-47,0);
      ctx.lineTo(-35,-8);ctx.lineTo(-35,50);ctx.lineTo(35,50);ctx.lineTo(35,-8);
      ctx.lineTo(47,0);ctx.lineTo(62,-26);ctx.lineTo(32,-49);ctx.closePath();ctx.fill();
      ctx.strokeStyle=s<0?'#f6eedb':'#433634';ctx.lineWidth=8;
      ctx.beginPath();ctx.arc(0,-49,17,0,Math.PI);ctx.stroke();
      if(s===1)ctx.fillRect(-32,-2,64,10);
      ctx.restore();
    }
    ctx.font='900 202px Arial';ctx.fillStyle=goals===4?'#f0c970':'#faf2de';ctx.fillText(goals,252,123);
    ctx.fillStyle='#faf2de';ctx.fillText('1',502,123);
    for(const y of [79,148]){ctx.beginPath();ctx.arc(384,y,14,0,Math.PI*2);ctx.fill();}
  }));
  enableClayShadows(parent,{cast:true,receive:true});
  const sign=piece(board,new THREE.PlaneGeometry(2.14,.634),faces[0],0,0,.143);
  return (scored,pop=0)=>{
    sign.material=faces[scored?1:0];
    board.position.y=base+.046*pop;
    board.scale.setScalar(1+.124*pop);
  };
}

export function silverCup(g) {
  const silver=clay(0xd8e0e6,.22),rim=clay(0xf6eedb,.10),steel=clay(0x7c93a6,.20);
  silver.roughness=.44;
  const stand=clay(0x6b5046), base=clay(0x415263);
  for(const [r,y,h,m] of [[.64,.09,.17,pine],[.62,.185,.034,gold],[.585,.226,.061,wine]])
    piece(g,new THREE.CylinderGeometry(r,r,h,48),m,0,y,0);
  box(g,base,0,.32,0,.62,.14,.54,.026);
  box(g,stand,0,.448,0,.52,.126,.46,.02);
  box(g,gold,0,.442,.234,.30,.08,.015,.004);
  const profile=[[0,.50],[.225,.50],[.23,.555],[.16,.585],[.10,.66],[.084,.78],[.106,.87],[.21,.92],[.29,1.04],[.334,1.23],[.361,1.40],[.33,1.43],[.30,1.46],[.257,1.535],[.081,1.59],[0,1.60]];
  piece(g,new THREE.LatheGeometry(profile.map(([x,y])=>new THREE.Vector2(x,y)),48),silver,0,0,0);
  for(const [y,r,m] of [[.554,.225,rim],[.67,.107,steel],[.805,.095,rim],[.892,.16,steel],[1.258,.34,rim],[1.38,.36,steel],[1.42,.358,rim],[1.47,.297,rim]]) {
    piece(g,new THREE.TorusGeometry(r,.015,8,44),m,0,y,0).rotation.x=Math.PI/2;
  }
  for(let i=0;i<16;i++){
    const a=i*Math.PI/8;
    const flute=piece(g,new THREE.SphereGeometry(1,10,10),i%2?rim:silver,.266*Math.sin(a),1.046,.266*Math.cos(a));
    flute.scale.set(.028,.132,.026);flute.rotation.set(.45,a,0,'YXZ');
  }
  for (const side of [-1,1]){
    const points=[[.32,1.36],[.49,1.4],[.505,1.18],[.39,1.045],[.25,1.02]];
    const loop=new THREE.CatmullRomCurve3(points.map(([x,y])=>new THREE.Vector3(x*side,y,0)));
    piece(g,new THREE.TubeGeometry(loop,22,.029,9,false),silver,0,0,0);
    for (let i=0;i<2;i++)
      box(g,i===0?wine:gold,side*(.438+.092*i),.925,.027*i,.069,.37-.08*i,.019,.008).rotation.z=side*(-.18+.39*i);
  }
  piece(g,new THREE.CylinderGeometry(.118,.118,.044,24),rim,0,1.686,0).rotation.x=Math.PI/2;
  piece(g,starShape(),gold,0,1.684,.025).scale.setScalar(.086);
  batchFittings(g);
  return {silver,rim};
}

export function terraces(parent) {
  const rows=[];
  const home=clay(0xc85c4e);
  for(let j=0;j<2;j++){
    box(parent,pine,0,.26+.19*j,-.54*j,2.48,.47+.38*j,.54,.058);
    box(parent,ivory,0,.50+.38*j,-.54*j,2.52,.074,.54,.036);
  }
  for(const x of [-1.22,1.22])box(parent,gold,x,.56,-.255,.076,.081,1.27).rotation.x=.58;
  for(let i=-3;i<=3;i++)
    box(parent,i%2?home:ivory,i*.342,.32,.276,.336,.21,.019,.009);
  batchFittings(parent);
  enableClayShadows(parent,{cast:true,receive:true});
  for(let j=0;j<2;j++){
    const row=new THREE.Group();parent.add(row);
    row.position.set(0,.54+.38*j,-.54*j);
    makePlushAnimalRow(row,Array.from({length:6},(_,i)=>({
      species:['bear','rabbit','cat','dog'][(i+2*j)%4], x:(i-2.5)*.385,
      raised:(i+j)%3!==0,top:[home,ivory,gold,home][(i+j)%4],
    })));
    rows.push(row);
  }
  enableClayShadows(parent,{cast:true,receive:true});
  return rows;
}

export function rail(parent) {
  for(const s of [-1,1]) {
    const near=s*1.13,far=s*3.98;
    tube(parent,ivory,[far,0,0],[far,2.19,0],.032);
    piece(parent,new THREE.SphereGeometry(.07,12,8),gold,far,2.22,0);
    const path=t=>new THREE.Vector3(near+(far-near)*t,2.24-.30*Math.sin(Math.PI*t)-.07*t,0);
    const curve=new THREE.CatmullRomCurve3(Array.from({length:13},(_,i)=>path(i/12)));
    piece(parent,new THREE.TubeGeometry(curve,24,.014,6,false),gold,0,0,0);
    for(let i=0;i<7;i++){
      const t=(i+.5)/7, geo=new THREE.BufferGeometry();
      geo.setAttribute('position',new THREE.Float32BufferAttribute([-.153,0,0,0,-.254,.022,.153,0,0],3));
      geo.setAttribute('uv',new THREE.Float32BufferAttribute([0,1,.5,0,1,1],2));
      geo.computeVertexNormals();
      const p=path(t);
      piece(parent,geo,[wine,ivory,gold,sky][i%4],p.x,p.y,p.z).rotation.z=s*(-.33*Math.cos(t*Math.PI)-.024);
    }
  }
  batchFittings(parent);
  enableClayShadows(parent,{cast:true,receive:true});
}

export function coach(group) {
  box(group,navy,0,.25,0,2.45,.25,.83,.10);
  box(group,wine,0,.55,0,2.63,.65,.91,.13);
  box(group,ivory,0,.94,0,2.56,.58,.90,.14);
  box(group,ivory,0,1.24,0,2.42,.10,.82,.05);
  box(group,mint,.16,1.32,0,.89,.09,.46,.04);
  for (const x of [-.13,.01,.15,.29,.43]) box(group,pine,x,1.367,0,.037,.012,.33,.005);
  for (const z of [-.64,.64]) {
    const stripe=box(group,gold,z,1.292,0,.08,.012,.71,.005);
    stripe.rotation.y=-.23;
  }
  for(const side of [-1,1]){
    for(let i=0;i<5;i++) box(group,windowBlue,-.98+i*.45,.96,side*.444,.395,.32,.037,.045);
    box(group,gold,0,.72,side*.456,2.41,.031,.028,.01);
    for(const x of [-.83,.85]){
      const wheel=piece(group,new THREE.CylinderGeometry(.233,.233,.115,24),rubber,x,.24,side*.43);
      wheel.rotation.x=Math.PI/2;
      const hub=piece(group,new THREE.CylinderGeometry(.102,.102,.026,18),ivory,x,.24,side*.495);
      hub.rotation.x=Math.PI/2;
    }
  }
  box(group,windowBlue,-1.283,.93,0,.054,.40,.66,.034);
  for(const z of [-.31,.31]) box(group,gold,-1.31,.52,z,.04,.09,.14);
  for(const s of [-1,1]){
    box(group,ivory,0,.486,s*.457,1.13,.016,.012,.004);
    box(group,ivory,-1.268,.398,s*.314,.109,.095,.132);
    tube(group,navy,[-1.105,1.09,s*.40],[-1.26,1.09,s*.557],.021);
    box(group,navy,-1.26,1.03,s*.57,.093,.154,.06);
  }
  // Route stripe and inset door, without a second title painted on the vehicle.
  for(let i=0;i<5;i++) {
    const x=-.973+i*.45;
    box(group,sky,x-.085,1.026,.466,.053,.162,.012,.004).rotation.z=-.54;
    box(group,sky,x-.024,1.069,.466,.023,.060,.012,.004).rotation.z=-.54;
  }
  for (const x of [-1.195,-.77]) box(group,navy,x,.716,.465,.021,.83,.014,.003);
  box(group,ivory,-.864,.599,.471,.086,.029,.017,.006);
  for(let i=-2;i<=2;i++)
    piece(group,starShape(),gold,.171*i,.586,.464).scale.setScalar(.068);
  batchFittings(group);
  enableClayShadows(group,{cast:true,receive:true});
}
export function netGoal(group) {
  const w=2.11,h=1.28,d=.55;
  for(const x of [-w/2,w/2]){
    tube(group,ivory,[x,0,0],[x,h,0],.041);
    tube(group,ivory,[x,h,0],[x,.05,-d],.024);
    tube(group,ivory,[x,.05,-d],[x,.05,0],.022);
  }
  tube(group,ivory,[-w/2,h,0],[w/2,h,0],.044);
  batchFittings(group);
  const lines=[];
  for(let i=0;i<=14;i++){
    const x=w*(i/14-.5); lines.push(x,h,0,x,h,-.19,x,h,-.19,x,.03,-d);
  }
  for(let i=0;i<=8;i++){
    const y=.03+(h-.03)*i/8, z=-d+.36*i/8;
    lines.push(-w/2,y,z,w/2,y,z);
    for(const x of [-w/2,w/2]) lines.push(x,y,z,x,y,0);
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(lines,3));
  const net=new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:0xe6f3df,transparent:true,opacity:.87}));
  group.add(net);
  return net;
}
export function cornerFlag(group, color) {
  tube(group,ivory,[0,0,0],[0,1.03,0],.022);
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute([0,1.01,0,.42,.85,.055,0,.68,0],3));
  g.computeVertexNormals();
  const cloth=color==null?red.clone():clay(color); cloth.side=THREE.DoubleSide;
  piece(group,g,cloth,0,0,0);
}
export function cupSculpture(group, inscription = 'STAR MOVEMENT') {
  box(group,pine,0,.09,0,.84,.16,.69,.06);
  box(group,amber,0,.191,0,.67,.075,.55);
  const surface=gold.clone();
  const outline=[[0,.22],[.24,.22],[.27,.27],[.20,.32],[.078,.38],[.064,.56],[.17,.60],[.27,.74],[.35,1.01],[.36,1.08],[.31,1.10],[.30,1.03],[.24,.83],[.13,.68],[0,.66]];
  piece(group,new THREE.LatheGeometry(outline.map(([x,y])=>new THREE.Vector2(x,y)),48),surface,0,0,0);
  for(const side of [-1,1]){
    const pts=[[.30,1.00],[.52,1.01],[.54,.87],[.43,.73],[.24,.71]];
    const path=new THREE.CatmullRomCurve3(pts.map(([x,y])=>new THREE.Vector3(x*side,y,0)));
    piece(group,new THREE.TubeGeometry(path,18,.035,8,false),gold,0,0,0);
    box(group,side===1?pine:red,side*.43,.66,.01,.066,.37,.033).rotation.z=side*.16;
  }
  piece(group,new THREE.PlaneGeometry(.54,.10),lettering(inscription,'#f8ecd0','#8a6343',95),0,.125,.351);
  batchFittings(group);
  enableClayShadows(group,{cast:true,receive:true});
  return surface;
}
export function starShape() {
  const shape=new THREE.Shape();
  for(let i=0;i<10;i++){
    const a=Math.PI/2+i*Math.PI/5,r=i%2?.46:1;
    if(i) shape.lineTo(r*Math.cos(a),r*Math.sin(a)); else shape.moveTo(0,1);
  }
  shape.closePath();
  return new THREE.ExtrudeGeometry(shape,{depth:.18,bevelEnabled:false});
}

