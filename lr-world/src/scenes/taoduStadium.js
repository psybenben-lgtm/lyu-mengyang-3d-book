import * as THREE from 'three';
import { ACTIVE_DISPLAY_FONT } from '../config/fontTheme.js';
import { canvasTexture } from '../textures.js';
import { box, piece, tube } from './exhibitProps.js';
import { batchFittings } from './italyAwards.js';
import { makeAnimalRow } from './taoduAnimals.js';

const clay = color => new THREE.MeshStandardMaterial({color, roughness: .78});
const kiln = clay(0xae5542), rim = clay(0xf6ba77), deep = clay(0x234345), green = clay(0x608e6b);
const ivory = clay(0xffeec7), ink = clay(0x303c43), red = clay(0xca4738), gold = clay(0xffca4c);
const light = new THREE.MeshBasicMaterial({color: 0xffefb0, toneMapped: false});
const font = ' ' + ACTIVE_DISPLAY_FONT;

export function group(parent,x=0,y=0,z=0) {
  const g=new THREE.Group(); g.position.set(x,y,z); parent.add(g); return g;
}
function canvas(w,h) {
  const c=document.createElement('canvas'); c.width=w; c.height=h;
  const map=canvasTexture(c); map.anisotropy=4;
  return {ctx:c.getContext('2d'), map, mat:new THREE.MeshBasicMaterial({map,toneMapped:false})};
}
function type(c,text,x,y,size,color,max) {
  c.fillStyle=color; c.font='bold '+size+'px'+font; c.textBaseline='middle';
  c.textAlign='center'; c.fillText(text,x,y,max);
}
export function makePitch(parent) {
  box(parent,kiln,0,.13,0,10.72,.31,6.78,.15);
  box(parent,rim,0,.28,0,10.65,.07,6.72,.05);
  box(parent,green,0,.35,0,10.54,.10,6.61,.10);
  const {ctx:c,mat,map}=canvas(1200,750);
  c.fillStyle='#518e71'; c.fillRect(0,0,1200,750);
  for(let i=0;i<10;i+=2){c.fillStyle='#589776';c.fillRect(i*120,0,120,750);}
  c.fillStyle='#427761';c.fillRect(0,0,202,750);c.fillRect(998,0,202,750);
  c.strokeStyle='#ede8c5';c.lineWidth=5;
  c.strokeRect(209,50,782,640); c.strokeRect(354,51,492,287); c.strokeRect(452,51,296,120);
  c.beginPath();c.arc(600,294,111,.41,Math.PI-.41);c.stroke();
  c.fillStyle='#fff2d3';c.beginPath();c.arc(600,506,9,0,Math.PI*2);c.fill();
  for (const x of [24,1176]) for(let y=30;y<730;y+=45){
    c.fillStyle='#e0c78f';c.fillRect(x,y,4,20);
  }
  map.needsUpdate=true;
  const turf=piece(parent,new THREE.PlaneGeometry(10.44,6.48),mat,0,.406,0);
  turf.rotation.x=-Math.PI/2;
  batchFittings(parent);
}
function matchBanner(parent) {
  const banner=group(parent,0,3.78,.14);
  banner.name='赛事标题旗帜';
  const width=6.25, height=.59;
  const {ctx:c,mat,map}=canvas(1600,160);
  c.fillStyle='#9a352f';c.fillRect(0,0,1600,160);
  c.strokeStyle='#e5ab65';c.lineWidth=3;c.setLineDash([13,8]);
  for(const y of [10,150]){c.beginPath();c.moveTo(14,y);c.lineTo(1586,y);c.stroke();}
  c.font='bold 81px '+font;c.textAlign='left';c.textBaseline='middle';
  const title='陶都体彩杯 点球大战战胜恒大虎队夺冠';
  const split=title.indexOf(' ')+1, start=(1600-c.measureText(title).width)/2;
  c.fillStyle='#ffda83';c.fillText(title.slice(0,split),start,82);
  c.fillStyle='#fff3d7';c.fillText(title.slice(split),start+c.measureText(title.slice(0,split)).width,82);
  mat.side=THREE.DoubleSide;map.needsUpdate=true;
  const cloth=new THREE.PlaneGeometry(width,height,32,2);
  const pts=cloth.getAttribute('position');
  for(let i=0;i<pts.count;i++){
    const u=2*pts.getX(i)/width, sag=1-u*u;
    pts.setY(i,pts.getY(i)-.07*sag);
    pts.setZ(i,.09*sag+.032*Math.sin(2*Math.PI*u));
  }
  cloth.computeVertexNormals();
  piece(banner,cloth,mat,0,0,.04).rotation.x=-.22;
  const ends=[];
  const folded=clay(0xa74436);
  for(const side of [-1,1]){
    tube(banner,rim,[side*2.48,-.54,-.11],[side*2.48,.29,-.11],.035);
    const end=group(banner,side*(width/2-.20),-.15,-.04);
    const shape=new THREE.Shape();
    shape.moveTo(0,.19);shape.lineTo(.68,.14);shape.lineTo(.51,-.10);
    shape.lineTo(.71,-.34);shape.lineTo(.03,-.27);shape.closePath();
    const tail=piece(end,new THREE.ExtrudeGeometry(shape,{depth:.035,bevelEnabled:false}),folded,0,0,0);
    tail.scale.x=side;ends.push(end);
  }
  let wind=0;
  return dt=>{
    wind+=dt;
    ends.forEach((end,i)=>{end.rotation.y=(i?1:-1)*(.22+.09*Math.sin(wind*1.65+i));});
  };
}
export function makeScoreboard(parent) {
  for(const x of [-1.85,1.85]){
    box(parent,deep,x,1,0,.20,2,.20);
    box(parent,rim,x,.26,0,.34,.10,.35);
  }
  box(parent,kiln,0,2.53,0,5.27,1.69,.34,.16);
  box(parent,rim,0,2.54,.145,5.19,1.61,.13,.12);
  box(parent,deep,0,2.54,.19,5.08,1.51,.13,.09);
  for(const x of [-2.46,2.46])for(const y of [1.92,3.17]){
    piece(parent,new THREE.SphereGeometry(.042,10,8),rim,x,y,.260);
  }
  batchFittings(parent);
  const waveBanner=matchBanner(parent);
  // Each score tile has its own pivot so only the scoring side jumps.
  const panels=[0,1].map(team=>{
    const x=team?1.24:-1.24;
    const tile=group(parent,x,2.51,.275);
    box(tile,team?clay(0x394e48):clay(0x633b35),0,0,0,2.31,1.30,.09,.065);
    const {ctx:c,mat,map}=canvas(576,324);
    piece(tile,new THREE.PlaneGeometry(2.22,1.24),mat,0,0,.052);
    const digitInk=canvas(256,216);
    digitInk.mat.transparent=true;digitInk.mat.depthWrite=false;
    const digit=piece(tile,new THREE.PlaneGeometry(1.08,.85),digitInk.mat,0,-.073,.068);
    const rimLight=new THREE.MeshBasicMaterial({color:0xffcf5b,transparent:true,opacity:0,depthWrite:false,toneMapped:false});
    for(const y of [-.635,.635])box(tile,rimLight,0,y,.054,2.20,.037,.024,.009);
    for(const x of [-1.127,1.127])box(tile,rimLight,x,0,.054,.037,1.22,.024,.009);
    const redraw=(score,marks)=>{
      c.fillStyle=team?'#254846':'#583832'; c.fillRect(0,0,576,324);
      c.fillStyle=team?'#e6b94e':'#ff8671';c.fillRect(32,26,13,34);
      type(c,team?'恒大虎队':'足球小将',288,32,52,'#fff1d5',450);
      digitInk.ctx.clearRect(0,0,256,216);
      type(digitInk.ctx,String(score),128,110,204,'#fff2c9',220);
      digitInk.map.needsUpdate=true;
      for(let i=0;i<5;i++){
        const mark=marks[i],px=141+i*74;
        c.beginPath();c.arc(px,285,17,0,Math.PI*2);
        c.fillStyle=mark==null?'#62716a':mark?'#ffd467':'#c37f73';c.fill();
        if(mark!=null)type(c,mark?'✓':'×',px,286,29,'#2a3834',29);
      }
      map.needsUpdate=true;
    };
    return {digit,rimLight,redraw};
  });
  for(const y of [2.40,2.69])piece(parent,new THREE.SphereGeometry(.052,12,8),light,0,y,.28);
  let pulse=-1,elapsed=1;
  return {
    set(score,marks,scored=-1){panels.forEach((p,i)=>p.redraw(score[i],marks[i]));pulse=scored;elapsed=0;},
    update(dt){
      waveBanner(dt);
      elapsed=Math.min(1,elapsed+dt);
      panels.forEach(({digit,rimLight},i)=>{
        const u=i===pulse?elapsed:1;
        const jump=Math.sin(Math.min(1,u/.40)*Math.PI);
        const settle=Math.sin(Math.min(1,Math.max(0,u-.40)/.25)*Math.PI);
        digit.position.y=-.073+.071*jump+.030*settle;
        digit.scale.set(1+.23*jump,1+.28*jump-.07*settle,1);
        digit.rotation.z=(i?-.06:.06)*jump;
        const hot=1-THREE.MathUtils.smoothstep(u,.44,1);
        digit.material.color.setRGB(1,1-.12*hot,1-.55*hot);
        rimLight.opacity=hot;
      });
    }
  };
}
export function makeSupporters(parent,side) {
  const still=group(parent);
  const colors=[red,gold,ivory,kiln,deep];
  const species=['cat','dog','bear','rabbit'];
  const fans=[];
  for(let row=0;row<2;row++){
    const h=.3+row*.33,z=-row*.47;
    box(still,kiln,0,h/2,z,2.75,h,.58,.065);
    box(still,rim,0,h,z,2.73,.07,.60,.04);
    const bodies=group(parent,0,h,z);
    const scarves=group(bodies), rowFans=[];
    for(let i=0;i<6;i++){
      const x=(i-2.5)*.42;
      const top=colors[(i+row*3+(side>0?1:0))%colors.length];
      const raised=(i+row)%2===0;
      rowFans.push({species:species[(i+row*2+(side>0?1:0))%species.length],top,raised,x});
      if(raised) box(scarves,i%3?red:gold,x,.290,.134,.35,.049,.033,.012);
    }
    makeAnimalRow(bodies,rowFans);batchFittings(scarves);fans.push({part:bodies,y:h});
  }
  batchFittings(still);return fans;
}
export function makeTower(parent,side) {
  const fixed=group(parent);
  box(fixed,kiln,0,.08,0,.54,.13,.52);
  for(const x of [-.11,.11])tube(fixed,deep,[x,0,0],[x,3.34,0],.049);
  for(let i=0;i<5;i++)tube(fixed,rim,[-.11,i*.61+.16,0],[.11,i*.61+.62,0],.022);
  box(fixed,deep,0,3.32,0,1.05,.43,.28,.08);
  for(const x of [-.33,0,.33])piece(fixed,new THREE.SphereGeometry(.13,12,8),light,x,3.33,.14);
  batchFittings(fixed);
  const beamPivot=group(parent,0,3.33,.13);
  const beam=piece(beamPivot,new THREE.ConeGeometry(.64,3.72,28,1,true),new THREE.MeshBasicMaterial({
    color:0xffe6aa,transparent:true,opacity:.044,depthWrite:false,side:THREE.DoubleSide,toneMapped:false
  }),0,-1.86,0);
  beamPivot.rotation.set(-.34,0,-side*.56);return beamPivot;
}
export function makeDrum(parent) {
  const cylinder=(r,h,y,mat)=>piece(parent,new THREE.CylinderGeometry(r,r,h,28),mat,0,y,0);
  cylinder(.46,.65,.40,red);cylinder(.48,.06,.75,ivory);cylinder(.48,.055,.10,rim);
  for(let i=0;i<10;i++){
    const a=i*Math.PI/5;
    tube(parent,rim,[.46*Math.cos(a),.12,.46*Math.sin(a)],[.46*Math.cos(a+.28),.71,.46*Math.sin(a+.28)],.021);
  }
  tube(parent,deep,[-.27,.80,.06],[.32,.91,-.14],.034);
  piece(parent,new THREE.SphereGeometry(.083,10,8),red,.32,.91,-.14);
  batchFittings(parent);
}

export function makePennants(parent,side){
  const p=group(parent);
  for(const x of [-1.27,1.27])tube(p,rim,[x,0,0],[x,1.42,0],.028);
  const flags=[];
  function height(u){return 1.42-.25*Math.sin(u*Math.PI);}
  for(let i=0;i<8;i++){
    const u=i/8,v=(i+1)/8,a=-1.27+2.54*u,b=-1.27+2.54*v;
    tube(p,ivory,[a,height(u),0],[b,height(v),0],.014);
    if(i===7)continue;
    const flag=group(parent,b,height(v),0);
    const geom=new THREE.BufferGeometry();
    geom.setAttribute('position',new THREE.Float32BufferAttribute([-.116,0,0,.116,0,0,.018,-.24,.032],3));
    geom.computeVertexNormals();
    const cloth=[red,gold,ivory][(i+(side>0?1:0))%3].clone();cloth.side=THREE.DoubleSide;
    piece(flag,geom,cloth,0,0,0);flags.push(flag);
  }
  batchFittings(p);return flags;
}
export function makeConfettiCannon(parent,side){
  const g=group(parent);
  box(g,deep,0,.08,0,.49,.15,.48);
  const barrel=group(g,0,.18,0);barrel.rotation.z=side*.32;
  for(const [y,r,h,mat] of [[.23,.139,.47,kiln],[.42,.15,.11,rim],[.49,.13,.03,ink]])
    piece(barrel,new THREE.CylinderGeometry(r,r*.94,h,20),mat,0,y,0);
  batchFittings(g);
}
export function makeSpot(parent){
  const {ctx:c,map}=canvas(128,128);
  const gradient=c.createRadialGradient(64,64,3,64,64,64);
  gradient.addColorStop(0,'rgba(255,234,158,.61)');gradient.addColorStop(.65,'rgba(255,222,151,.37)');gradient.addColorStop(1,'rgba(255,222,151,0)');
  c.fillStyle=gradient;c.fillRect(0,0,128,128);map.needsUpdate=true;
  const mesh=piece(parent,new THREE.PlaneGeometry(2.75,2.35),
    new THREE.MeshBasicMaterial({map,transparent:true,depthWrite:false,toneMapped:false}),0,.418,0);
  mesh.rotation.x=-Math.PI/2;return mesh;
}

export function teaPot(parent){
  const body=group(parent);
  box(body,deep,0,.07,0,.99,.14,.70,.07);
  const profile=[[0,.14],[.26,.16],[.35,.23],[.39,.36],[.35,.48],[.24,.54],[.10,.55],[0,.54]];
  piece(body,new THREE.LatheGeometry(profile.map(([x,y])=>new THREE.Vector2(x,y)),28),kiln,0,0,0);
  piece(body,new THREE.SphereGeometry(.085,12,8),rim,0,.59,0);
  const curve=(points,mat,radius)=>{
    const path=new THREE.CatmullRomCurve3(points.map(([x,y])=>new THREE.Vector3(x,y,0)));
    piece(body,new THREE.TubeGeometry(path,16,radius,8,false),mat,0,0,0);
  };
  curve([[-.25,.29],[-.43,.36],[-.55,.55],[-.63,.55]],kiln,.076);
  curve([[.26,.47],[.47,.50],[.52,.31],[.31,.24]],kiln,.053);
  batchFittings(body);return body;
}
