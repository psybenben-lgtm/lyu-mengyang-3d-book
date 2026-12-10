import * as THREE from 'three';
import { box, tube, piece, batchFittings } from './exhibitProps.js';
import { canvasTexture } from '../textures.js';
import { group } from './cup2034Art.js';
import { popPart, foldPitch } from './cup2034Transition.js';

const TAU=Math.PI*2, finishes=new Map();
function mat(color) {
  if(!finishes.has(color))finishes.set(color,new THREE.MeshStandardMaterial({color,roughness:.83,side:THREE.DoubleSide}));
  return finishes.get(color);
}
const wood='#ac7851',ivory='#fff0c7', spruce='#1b544a', gold='#edb655', red='#c54e45';
const soft=(g,c,x,y,z,w,h,d)=>box(g,mat(c),x,y,z,w,h,d,.06);
function ell(g,c,x,y,z,sx,sy,sz){
  const o=piece(g,new THREE.SphereGeometry(1,14,10),mat(c),x,y,z);o.scale.set(sx,sy,sz);return o;
}
function beam(g,c,a,b,r=.04){return tube(g,mat(c),a,b,r);}
function pennant(g,x,y,z,c,scale=1) {
  const s=new THREE.Shape();s.moveTo(0,0);s.quadraticCurveTo(.28,.07,.58,-.08);
  s.lineTo(.55,-.35);s.quadraticCurveTo(.22,-.23,0,-.29);s.closePath();
  const flag=piece(g,new THREE.ExtrudeGeometry(s,{depth:.014,bevelEnabled:false}),mat(c),x,y,z);
  flag.scale.setScalar(scale);return flag;
}
function canvasMat(w,h,draw){
  const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);
  return new THREE.MeshBasicMaterial({map:canvasTexture(c),side:THREE.DoubleSide,transparent:true,alphaTest:.03,toneMapped:false});
}
function label(g,x,y,z,w,h,text,bg,fg=ivory){
  const m=canvasMat(640,128,(c,W,H)=>{c.fillStyle=bg;c.fillRect(0,0,W,H);c.fillStyle=fg;
    c.font='bold 78px "Microsoft YaHei",sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(text,W/2,H*.51,W*.93);});
  return piece(g,new THREE.PlaneGeometry(w,h),m,x,y,z);
}
function tree(g,x,z,h,willow=false){
  const bark=willow?'#796443':'#936a4f';beam(g,bark,[x,0,z],[x+.08,h*.73,z],h*.068);
  for(const side of [-1,1])beam(g,bark,[x,h*.35,z],[x+side*.32,h*.70,z+.06],h*.039);
  const colors=willow?['#548f76','#89b77c','#b6c883']:['#98b957','#c9c366','#a8be70'];
  for(let i=0;i<6;i++){
    const a=i*2.4,dx=Math.cos(a)*h*.22,dz=Math.sin(a)*h*.17;
    ell(g,colors[i%3],x+dx,h*(.77+.09*Math.sin(a)),z+dz,h*.31,h*.30,h*.28);
    if(willow)for(let j=0;j<3;j++){
      const ex=x+dx+j*.083;beam(g,colors[(i+1)%3],[ex,h*.78,z+dz],[ex+.07,h*(.27+.12*Math.sin(i+j)),z+dz+.15],.026);
    }
  }
}
function roof(g,x,y,z,w,d,colors) {
  const n=8;
  for(let i=0;i<n;i++){
    const left=-w/2+w*i/n,right=left+w/n;
    const points=[left,0,-d*.52,right,0,-d*.52,right,.38,0,left,.38,0,left,-.04,d*.55,right,-.04,d*.55];
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
    geo.setIndex([0,3,2,0,2,1,3,4,5,3,5,2]);geo.computeVertexNormals();
    geo.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(12),2));piece(g,geo,mat(colors[i%colors.length]),x,y,z);
  }
}
function tent(g,x,z,w,d,colors,title){
  for(const side of [-1,1])for(const depth of [-1,1])beam(g,ivory,[x+side*w*.44,0,z+depth*d*.43],[x+side*w*.44,1.56,z+depth*d*.43],.046);
  roof(g,x,1.56,z,w,d,colors);
  soft(g,colors[0],x,1.48,z+d*.54,w,.20,.075);
  label(g,x,1.48,z+d*.54+.042,w*.75,.17,title,colors[0]);
  soft(g,wood,x,.44,z,w*.74,.10,d*.29);
  for(const s of [-1,1])soft(g,spruce,x+s*w*.27,.22,z,.12,.44,d*.24);
}
function cone(g,x,z,c){
  soft(g,c,x,.06,z,.26,.08,.26);
  piece(g,new THREE.ConeGeometry(.115,.34,12),mat(c),x,.25,z);
  piece(g,new THREE.CylinderGeometry(.05,.076,.065,12),mat(ivory),x,.25,z);
}
function flood(g,x,z,h,c){
  soft(g,c,x,.14,z,.50,.26,.42);
  beam(g,c,[x-.15,.2,z],[x-.05,h,z],.052);beam(g,c,[x+.15,.2,z],[x+.05,h,z],.052);
  for(let j=0;j<4;j++)beam(g,c,[x-.13,h*j/4,z],[x+.13,h*(j+1)/4,z],.023);
  soft(g,'#2b4157',x,h,z,.97,.39,.20);
  for(let i=0;i<4;i++)ell(g,'#fff0bf',x-.33+i*.22,h,z+.13,.083,.104,.037);
}
function rail(g,x1,x2,z,c){
  for(let x=x1;x<x2+.01;x+=.70)beam(g,c,[x,0,z],[x,.54,z],.035);
  beam(g,c,[x1,.51,z],[x2,.51,z],.047);beam(g,c,[x1,.25,z],[x2,.25,z],.026);
}
function arcGate(g,x,z,w,h,color,trim) {
  for(const s of [-1,1]){
    soft(g,trim,x+s*w*.5,.13,z,.58,.26,.69);
    soft(g,color,x+s*w*.5,h*.44,z,.35,h*.80,.42);
  }
  const path=new THREE.CatmullRomCurve3([[-.5,.78],[-.40,.96],[0,1.06],[.40,.96],[.5,.78]].map(([a,b])=>new THREE.Vector3(x+a*w,b*h,z)));
  piece(g,new THREE.TubeGeometry(path,24,.19,9,false),mat(color),0,0,0);
}
function drum(g,x,z,scale){
  const o=group(g,x,0,z);o.scale.setScalar(scale);
  piece(o,new THREE.CylinderGeometry(.44,.38,.60,20),mat(red),0,.40,0);
  piece(o,new THREE.CylinderGeometry(.47,.47,.07,24),mat(ivory),0,.74,0);
  for(let k=0;k<8;k++){const a=k*TAU/8,b=a+.39;beam(o,gold,[.43*Math.cos(a),.69,.43*Math.sin(a)],[.39*Math.cos(b),.13,.39*Math.sin(b)],.021);}
  beam(o,wood,[-.34,.81,.09],[.37,.82,-.11],.028);
}
function terrace(g,x,z,w,rows,c,trim){
  for(let i=0;i<rows;i++){
    soft(g,c,x,.12+i*.17,z-.27*i,w,.24+i*.01,.47);
    soft(g,trim,x,.22+i*.17,z+.19-.27*i,w,.035,.041);
  }
}
function bridge(g,x,z){
  const path=y=>Array.from({length:15},(_,i)=>{const u=i/14;return [x+(u-.5)*2.25,y+Math.sin(u*Math.PI)*.34,z];});
  for(const [dx,yy,zz] of path(.22))soft(g,'#bc8c61',dx,yy,zz,.19,.12,.85);
  for(const s of [-1,1]){
    const a=path(.66);a.forEach((p,i)=>{p[2]+=s*.41;if(i%3===0)beam(g,red,[p[0],p[1]-.48,p[2]],p,.045);if(i)beam(g,red,a[i-1],p,.045);});
  }
}
function city(g,x,z,scale){
  const skyline=group(g,x,0,z);skyline.scale.setScalar(scale);
  for(let i=0;i<7;i++){
    const h=[.72,1.14,.88,1.51,1.68,1.04,.65][i],cx=(i-3)*.42;
    soft(skyline,i%2?'#789e9d':'#8eb5ac',cx,h/2,0,.35,h,.35);
    for(let j=.22;j<h-.1;j+=.22)soft(skyline,'#c5d7bc',cx,j,.18,.24,.05,.015);
  }
}
const schemes=[
  ['#92b38a','#bf7355','#f5d998'],['#295065','#192f47','#86d4cf'],['#619181','#a84947','#f8d187'],
  ['#d9cbb0','#76a89b','#649890'],['#cea06e','#b46d51','#ffe09e'],['#83aa8a','#d1b899','#ebe2ad'],['#555078','#353050','#e7bf85'],
];
function groundSheet(g,index){
  const [field,rim,line]=schemes[index],W=13.6,D=7.8;
  const material=canvasMat(1280,736,(c,w,h)=>{
    c.scale(w/W,h/D);c.translate(W/2,D/2);
    c.beginPath();
    if([0,4,6].includes(index))c.roundRect(-6.70,-3.82,13.40,7.64,index===6?2.25:2.75);
    else if(index===3){c.moveTo(-6.6,-2.45);c.quadraticCurveTo(-5.7,-4.2,-3.5,-3.58);c.lineTo(4.87,-3.58);c.quadraticCurveTo(6.91,-3.57,6.68,-1.27);c.lineTo(6.42,2.91);c.quadraticCurveTo(4.91,4.10,2.49,3.46);c.lineTo(-4.55,3.74);c.quadraticCurveTo(-6.91,3.60,-6.57,1.04);c.closePath();}
    else{c.moveTo(-6.63,-2.69);c.lineTo(-5.64,-3.68);c.lineTo(5.62,-3.68);c.lineTo(6.63,-2.63);c.lineTo(6.63,2.78);c.lineTo(5.59,3.67);c.lineTo(-5.96,3.67);c.lineTo(-6.63,2.94);c.closePath();}
    c.fillStyle=rim;c.fill();c.clip();
    function stroke(path,color,width){c.strokeStyle=color;c.lineWidth=width;c.beginPath();path();c.stroke();}
    function rect(x,z,ww,hh,color){c.fillStyle=color;c.fillRect(x,z,ww,hh);}
    if(index===3){
      rect(-7,-4,14,8,field);
      for(let j=-4;j<4;j+=.32)for(let i=-7;i<7;i+=.76)stroke(()=>c.rect(i+(Math.round(j*3)%2)*.37,j,.72,.30),'#c0b59c',.014);
      stroke(()=>{c.moveTo(-4.85,-4.4);c.bezierCurveTo(-6.50,-.94,-2.33,.65,-4.6,4.1);},'#afaa8c',1.74);
      stroke(()=>{c.moveTo(-4.85,-4.4);c.bezierCurveTo(-6.50,-.94,-2.33,.65,-4.6,4.1);},'#78ada6',1.55);
      for(let i=0;i<25;i++){const z=-3.8+i*.31,x=-4.65+.74*Math.sin((z+.9)*.84);stroke(()=>{c.moveTo(x,z);c.quadraticCurveTo(x+.14,z+.04,x+.31,z);},'#b3d4bd',.021);}
      rect(-.68,-2.80,1.28,6.24,'#b96c56');
    }else if(index===6){
      rect(-7,-4,14,8,field);
      for(const r of [1.6,2.7,3.50])stroke(()=>c.ellipse(.25,.52,r*1.50,r*.73,0,0,TAU),'#b99b78',.045);
      rect(-.54,.18,1.10,3.70,'#ac795d');
      for(let i=0;i<45;i++){const x=Math.sin(i*7.3)*6,z=Math.sin(i*5.17)*3.7;rect(x,z,.047,.053,'#dfbf8e');}
    }else{
      c.fillStyle=field;c.beginPath();c.roundRect(-5.78,-2.61,11.55,5.42,index===4?1.4:.62);c.fill();
      for(let k=0;k<7;k++){c.fillStyle='rgba(255,255,226,.056)';c.fillRect(-5.25+k*1.57,-2.43,.74,4.98);}
      stroke(()=>c.rect(-5.23,-2.30,10.46,4.68),line,.034);
      stroke(()=>{c.moveTo(0,-2.30);c.lineTo(0,2.38);},line,.03);
      stroke(()=>c.arc(0,.04,.72,0,TAU),line,.032);
      stroke(()=>c.rect(1.69,-2.30,2.87,1.28),line,.04);
      if(index===0||index===4)for(let l=0;l<3;l++)stroke(()=>c.roundRect(-6.41+l*.20,-3.59+l*.18,12.82-l*.40,7.12-l*.36,2.5-l*.13),line,.027);
      if(index===1){for(let i=0;i<22;i++){const x=Math.cos(i*5.13)*5.82,z=Math.sin(i*2.13)*2.91;c.fillStyle='rgba(151,211,218,.19)';c.beginPath();c.ellipse(x,z,.13+(i%5)*.06,.035,0,0,TAU);c.fill();}}
      if(index===2)for(const side of [-1,1])for(let i=0;i<5;i++){const x=side*(1.5+i*.75);stroke(()=>{c.moveTo(x-.21,3.03);c.lineTo(x,3.32);c.lineTo(x+.21,3.03);},line,.07);}
      if(index===5){for(let j=0;j<4;j++)stroke(()=>{c.moveTo(-6+j*.34,-2.4);c.lineTo(-6+j*.34,2.65);},'#fbecb8',.027);}
    }
    let seed=42+index;for(let i=0;i<9500;i++){seed=(1664525*seed+1013904223)>>>0;const x=-7+14*seed/4294967296;seed=(1664525*seed+1013904223)>>>0;rect(x,-4+8*seed/4294967296,.014,.012,'rgba(251,242,199,.12)');}
  });
  const mesh=piece(g,new THREE.PlaneGeometry(W,D,64,4),material,0,.036,0);
  mesh.rotation.x=-Math.PI/2;return mesh;
}
function lantern(g,x,y,z,c){
  beam(g,gold,[x,y+.19,z],[x,y+.32,z],.015);
  ell(g,c,x,y,z,.139,.18,.13);beam(g,gold,[x,y-.16,z],[x,y-.27,z],.02);
}
function banner(g,x,z,w,h,ink,words){
  for(const side of [-1,1])beam(g,wood,[x+side*w*.5,0,z],[x+side*w*.5,h+.12,z],.043);
  soft(g,ink,x,h-.17,z,w,.43,.09);label(g,x,h-.17,z+.048,w*.94,.34,words,ink);
}
export function buildCupVenue(parent,index){
  const root=group(parent),moving=[],parts=[],batches=[];
  const ground=groundSheet(root,index);
  const sweep=foldPitch(ground.material);
  let fixed,loose;
  function section(kind,x,z,stagger=0){
    const part=popPart(root,kind,x,z,stagger);
    parts.push(part);loose=part.contents;fixed=group(loose);batches.push(fixed);
  }
  function flags(x,z,count,color,height,spacing=.48){
    for(let i=0;i<count;i++){
      const xx=x+i*spacing;beam(fixed,wood,[xx,0,z],[xx,height,z],.021);
      moving.push({mesh:pennant(loose,xx,height,z,i%2?ivory:color,.69),phase:i*1.2});
    }
  }
  switch(index){
    case 0:
      section('backdrop',-3.1,-2.37);
      tent(fixed,-3.1,-2.37,2.85,1.24,[red,ivory],'红队训练营');
      section('wing',-5.05,-1.70);
      tree(fixed,-5.27,-1.1,1.81);tree(fixed,-4.70,-2.42,1.39);
      section('wing',5.12,-1.68,.10);
      tree(fixed,5.12,-1.68,1.73);
      section('backdrop',1.54,-2.90,.13);
      rail(fixed,1.0,4.7,-3.05,spruce);flags(.26,-2.90,3,red,1.44);
      section('prop',-4.03,1.72,.03);
      for(let i=0;i<5;i++)cone(fixed,-4.94+i*.49,1.98,i%2?ivory:red);
      for(let i=0;i<3;i++) {soft(fixed,wood,-4.31+i*.51,.22,1.15,.44,.41,.36);soft(fixed,ivory,-4.31+i*.51,.43,1.15,.45,.05,.37);}
      break;
    case 1:
      for(const s of [-1,1]){
        section('backdrop',s*5.45,-2.40,s<0?0:.12);flood(fixed,s*5.45,-2.40,2.87,'#6c8e9a');
        section('wing',s*5.80,1.92,s<0?.06:.15);flood(fixed,s*5.80,1.92,1.40,'#668695');
      }
      section('wing',-4.4,-.55,.02);
      const shelter=group(fixed,-4.4,0,-.55);
      roof(shelter,0,1.21,0,2.00,1.14,['#526a83','#7892a4']);
      for(const s of [-1,1])soft(shelter,'#486679',s*.89,.56,0,.085,1.11,1.01);
      for(let i=0;i<4;i++)soft(shelter,'#91b1b5',-.65+.42*i,.39,.02,.35,.17,.38);
      section('prop',0,2.9);
      for(let i=0;i<8;i++){const x=-2.65+i*.73;soft(fixed,i%2?'#8fc3c7':'#546e89',x,.09,2.9,.48,.11,.09);}
      section('backdrop',-.12,-3.13,.07);
      banner(fixed,-.12,-3.13,3.05,1.12,'#31495f','点 球 决 胜');break;
    case 2:
      section('wing',-4.15,-1.48);
      arcGate(fixed,-4.15,-1.48,2.32,1.75,red,gold);
      label(fixed,-4.15,1.63,-1.27,1.75,.27,'逆 风 出 场','#a8453f');
      section('backdrop',.10,-2.57);
      terrace(fixed,.10,-2.57,4.65,3,'#9c5149',ivory);
      section('backdrop',.12,-3.09,.13);
      flags(-1.68,-3.09,6,red,1.66,.61);
      section('prop',4.67,.93,.04);
      drum(fixed,4.67,.93,1);drum(fixed,5.25,.45,.75);
      section('wing',-4.85,1.87,.12);
      rail(fixed,-5.52,-4.18,1.87,'#a25143');break;
    case 3:
      section('feature',-4.17,1.06);
      bridge(fixed,-4.17,1.06);
      section('wing',-5.48,-1.67);
      tree(fixed,-5.48,-1.67,1.88,true);tree(fixed,-5.41,2.08,1.32,true);
      section('backdrop',3.92,-2.20,.12);
      tent(fixed,3.92,-2.20,2.70,1.55,['#3e6264','#517576'],'园 区 会 客 厅');
      for(const s of [-1,1])lantern(fixed,3.92+s*.96,1.31,-1.32,red);
      section('backdrop',-.54,-2.88);
      city(fixed,-.54,-2.88,.95);
      section('prop',-2.02,2.33);
      rail(fixed,-3.07,-1.0,2.33,wood);break;
    case 4:
      for(const s of [-1,1]){
        section('backdrop',s*5.25,-2.15,s<0?0:.12);
        flood(fixed,s*5.25,-2.15,2.55,'#9d634d');
      }
      section('wing',-4.35,-1.15,.04);
      banner(fixed,-3.95,-1.25,2.65,1.12,'#a84b40','万人决赛 · 苏州主场');
      section('wing',-4.59,1.41,.04);
      arcGate(fixed,-4.59,1.41,1.70,1.26,'#a85b42',ivory);
      section('prop',4.80,.75,.06);
      drum(fixed,4.80,.75,1.08);drum(fixed,5.49,.28,.78);
      section('backdrop',0,-2.99,.06);
      flags(-1.8,-2.99,7,red,2.05,.59);
      section('prop',3.65,-1.25,.10);
      for(let i=0;i<4;i++)cone(fixed,2.95+i*.52,-1.10,i%2?ivory:gold);
      section('wing',4.08,2.16,.13);
      banner(fixed,4.08,2.16,2.18,.74,'#9a553f','苏 州 球 迷');break;
    case 5:
      section('wing',-4.34,-1.48);
      tent(fixed,-4.34,-1.48,3.08,1.45,['#326f70','#89baa6'],'小 将 战 术 室');
      section('feature',-4.50,1.10);
      const rack=group(fixed,-4.50,0,1.10);
      for(const s of [-1,1])beam(rack,wood,[s*.62,0,0],[s*.62,1.0,0],.05);
      beam(rack,wood,[-.65,.99,0],[.65,.99,0],.04);
      for(let i=0;i<4;i++)soft(rack,i%2?ivory:red,-.48+i*.31,.71,0,.23,.45,.06);
      section('prop',-2.60,2.51);
      for(let i=0;i<6;i++)cone(fixed,-3.95+i*.54,2.51,i%2?gold:red);
      section('prop',4.2,2.07,.11);
      for(let i=0;i<3;i++){const x=3.57+i*.63;beam(fixed,red,[x-.17,0,2.07],[x-.17,.29,2.07],.033);beam(fixed,ivory,[x-.17,.29,2.07],[x+.17,.29,2.07],.033);beam(fixed,red,[x+.17,.29,2.07],[x+.17,0,2.07],.033);}
      section('backdrop',2.60,-3.14);
      banner(fixed,2.60,-3.14,3.05,1.18,'#236665','新建元 2034 杯');break;
    case 6: {
      // 领奖台（3 阶冠军台 + 冠亚季数字牌）代替原内圈小看台
      section('wing',-4.35,-.25,0);
      const podium=group(fixed,-4.35,0,-.25);podium.rotation.y=.38;
      [[0,.34,1.05,.68,'#e8bd82','1'],[-.95,.23,.90,.46,'#7c6c94','2'],[.95,.17,.90,.34,'#937f9e','3']].forEach(([px,py,pw,ph,col,num])=>{
        soft(podium,col,px,py,0,pw,ph,.96);
        soft(podium,ivory,px,ph+.02,0,pw+.06,.05,1.00);
        label(podium,px,py,.495,.46,.28,num,col);
      });
      // 右侧新闻采访背板 + 四组舞台聚光灯
      section('wing',4.45,-.35,.13);
      const press=group(fixed,4.45,0,-.35);press.rotation.y=-.42;
      soft(press,'#3c3357',0,.95,0,2.85,1.78,.18);
      soft(press,gold,0,1.88,0,2.95,.10,.24);
      label(press,0,1.18,.11,2.55,.42,'2026 第六届 2034杯','#3c3357',ivory);
      label(press,0,.64,.11,2.30,.32,'三万目光 · 梦想同频','#574b76',gold);
      // 聚光灯柱 + 地面暖光投射灯
      for(const s of [-1,1]){
        section('prop',s*5.25,-2.05,s<0?0:.10);
        flood(fixed,s*5.25,-2.05,2.50,'#5d4e73');
        section('prop',s*3.96,1.46,s<0?.04:.14);
        for(let i=0;i<3;i++){
          const x=s*(2.95+i*.82),z=1.95-i*.32;
          beam(fixed,'#463b5e',[x,0,z],[x,.42,z],.05);
          const can=soft(fixed,'#353050',x,.48,z,.24,.22,.32);can.rotation.y=-s*.45;can.rotation.x=-.35;
          ell(fixed,'#ffea9f',x-s*.06,.54,z-.10,.09,.09,.04);
        }
      }
      // 场边体育广告挡板（左前/右前对称）
      section('prop',-2.4,2.85,.08);
      [[-3.6,2.82,'#574b76','2034 CUP · SUZHOU'],[-1.2,2.92,'#7a5d84','十年追光 · 三万同行'],[3.2,2.65,'#574b76','SUZHOU · 2026']].forEach(([bx,bz,col,txt])=>{
        soft(fixed,col,bx,.24,bz,2.10,.46,.14);
        soft(fixed,gold,bx,.49,bz,2.14,.05,.16);
        label(fixed,bx,.24,bz+.08,1.92,.28,txt,col,ivory);
      });
      section('backdrop',.16,-2.20);
      const halo=piece(fixed,new THREE.TorusGeometry(1.25,.065,10,56),mat(gold),.16,1.58,-2.20);
      halo.scale.y=.91;
      arcGate(fixed,.15,-2.45,3.42,2.46,'#7b6487',gold);
      label(fixed,.15,2.45,-2.18,2.02,.30,'三 万 目 光','#635477');
      section('backdrop',-4.12,-2.34,.16);
      flags(-4.84,-2.34,3,ivory,2.0,.75);break;
    }
  }
  batches.forEach(batchFittings);
  return {root,ground,parts,sweep,update(t){for(const f of moving){f.mesh.rotation.y=.19*Math.sin(t*2.7+f.phase);f.mesh.rotation.z=.05*Math.sin(t*3.2+f.phase);}}};
}