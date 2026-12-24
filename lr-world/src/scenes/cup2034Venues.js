import * as THREE from 'three';
import { box, piece, tube } from './exhibitProps.js';
import { batchFittings } from './italyAwards.js';
import { group } from './cup2034Art.js';
import { banks, start, at, createCrowd } from './cup2034Crowd.js';
import { canvasTexture } from '../textures.js';
import { makeTurf } from './cup2034Markings.js';
import { enableClayShadows } from './chibiFigures.js';

const clay=(color)=>new THREE.MeshStandardMaterial({color,side:THREE.DoubleSide,roughness:.88,metalness:0});
const porcelain=clay(0xf4ecdc), edge=clay(0xc6d3de), sea=clay(0x536c94), spruce=clay(0x455c7f);
const gold=clay(0xe4b868), red=clay(0xc95e4e), green=clay(0x87aa74), darkLeaf=clay(0x628c63);
const walnut=clay(0xa87654), aqua=clay(0x699ab0), lilac=clay(0x85749b);
const steel=[spruce,sea,red,sea,aqua,lilac];
const starLight=new THREE.MeshBasicMaterial({color:0xffefbc});
const ball=new THREE.SphereGeometry(1,10,7);
function bead(group,m,x,y,z,w,h=w,d=w){
  const o=piece(group,ball,m,x,y,z);o.scale.set(w,h,d);return o;
}
function surface(g,color,a,b,fn,steps=34){
  const pos=[],uv=[],tri=[];
  for(let j=0;j<=steps;j++){
    const u=j/steps;
    for(let r=0;r<2;r++){
      pos.push(...fn(a+(b-a)*u,r));uv.push(u,r);
    }
    const k=j*2;
    if(j<steps)tri.push(k,k+1,k+2,k+1,k+3,k+2);
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geo.setIndex(tri);geo.computeVertexNormals();
  piece(g,geo,color,0,0,0);
}
function terrace(g,index,side){
  const {end,rows}=banks[index];
  const a=side*start,b=side*end;
  rows.forEach((_,i)=>{
    const y=.59+.321*i,r=.409*i;
    surface(g,porcelain,a,b,(u,v)=>at(u,r-.21+.42*v,y));
    surface(g,steel[index],a,b,(u,v)=>at(u,r-.21,y-.33*v));
    surface(g,porcelain,a,b,(u,v)=>at(u,r-.214,y-.105-.047*v));
    for(const u of [a,b]){
      surface(g,steel[index],0,1,(k,v)=>at(u,r-.21+.42*k,y-(y-.34)*v),1);
    }
  });
  const height=.59+.321*(rows.length-1);
  const r=(rows.length-1)*.409+.209;
  surface(g,steel[index],a,b,(u,v)=>at(u,r,.36+v*(height-.36)));
  const railing=index>=3?porcelain:gold;
  for(let j=0;j<=7;j++){
    const u=a+(b-a)*j/7;
    tube(g,railing,at(u,r,height),at(u,r,height+.36),.018);
    if(j>0)tube(g,railing,at(u,r,height+.36),at(u-(b-a)/7,r,height+.36),.024);
  }
}

// Suzhou's curved white membrane, radial seams, glazed ribbon and pairs of V struts.
// The two retractable front halves share the fixed roof's profile and end seams.
function canopy(g,index,frontSide=0){
  const {end,rows}=banks[index],span=end+.055;
  const from=frontSide?frontSide*span:-span,to=frontSide?frontSide*Math.PI:span;
  const ribs=frontSide?12:44;
  const outer=Math.max(1.19,.409*(rows.length-1)+.44);
  const y=(a,r)=>2.17+.74*Math.sin(a)**2+(index===5?.26:index===4?.16:0)+.18*r;
  const p=(a,r,h=0)=>at(a,outer-1.12+1.12*r,y(a,r)+h);
  surface(g,porcelain,from,to,(a,v)=>p(a,v),88);
  surface(g,edge,from,to,(a,v)=>p(a,0,-.112*v),88);
  surface(g,porcelain,from,to,(a,v)=>p(a,1,-.19*v),88);
  surface(g,steel[index],from,to,(a,v)=>p(a,1,-.19-.10*v),88);
  surface(g,steel[index],from,to,(a,v)=>p(a,0,-.092-.064*v),88);
  surface(g,sea,from,to,(a,v)=>at(a,outer-.08,.36+v*(y(a,1)-.64)),88);
  for(const h of [.61,1.17]){
    surface(g,edge,from,to,(a,v)=>at(a,outer-.072,h+.066*v),88);
  }
  for(let j=0;j<=ribs;j++){
    const a=from+(to-from)*j/ribs;
    tube(g,j%2?edge:porcelain,p(a,0),p(a,1),j%2?.014:.026);
    if(j%2||j===ribs)continue;
    const b=a+(to-from)*2/ribs;
    const foot=at((a+b)/2,outer+(frontSide?.035:-.18),.40);
    for(const u of [a,b])tube(g,porcelain,foot,p(u,frontSide?1.015:.98,-.11),.054);
    tube(g,starLight,p(a,.01,-.124),p(b-Math.sign(to-from)*.018,.01,-.124),.028);
  }
  if(frontSide)return;
  for(const side of [-1,1]){
    const a=span*side;
    tube(g,porcelain,at(a,outer-.1,.38),p(a,1),.073);
    tube(g,porcelain,at(a,outer-.1,.38),p(a,0),.053);
    tube(g,porcelain,p(a,0),p(a,1),.079);
  }
}
// Roll the near rim back along its own ellipse. No front geometry is drawn
// while playing. Precompute polar coordinates once, only deform during arrival.
function entrance(parent,index){
  const shell=group(parent),span=banks[index].end+.055;
  const baked=[];
  for(const side of [-1,1]){
    const wing=group(shell);
    canopy(wing,index,side);
    batchFittings(wing);
    for(const mesh of wing.children){
      mesh.frustumCulled=false;
      const pos=mesh.geometry.attributes.position,base=pos.array.slice(),points=[];
      for(let k=0;k<pos.count;k++){
        const x=pos.getX(k),z=.19-pos.getZ(k);
        const a=Math.atan2(Math.abs(x)/5.2,z/4.19);
        points.push([a,Math.abs(x)/Math.sin(a),z/Math.cos(a)]);
      }
      baked.push({pos,base,points,side});
    }
  }
  let previous=-1;
  return (lift,open)=>{
    shell.visible=lift>0&&open<1;
    if(!shell.visible)return;
    shell.scale.y=lift;
    shell.position.y=.4*(1-lift);
    if(previous===open)return;
    previous=open;
    for(const {pos,base,points,side} of baked){
      if(!open)pos.array.set(base);
      else for(let k=0;k<pos.count;k++){
        const [a,xr,zr]=points[k],b=a+(span-a)*open;
        const y=base[k*3+1];
        pos.setXYZ(k,side*xr*Math.sin(b),y+.74*(Math.sin(b)**2-Math.sin(a)**2)*y/2.8,.19-zr*Math.cos(b));
      }
      pos.needsUpdate=true;
    }
  };
}

function venueName(parent){
  const holder=group(parent,-2.76,.36,3.29);
  holder.rotation.x=-.45;
  const c=document.createElement('canvas');c.width=840;c.height=136;
  const ctx=c.getContext('2d');
  const map=canvasTexture(c);
  const paint=()=>{
    ctx.fillStyle='#415677';ctx.fillRect(0,0,840,136);
    ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.font='bold 98px "ZCOOL KuaiLe", "Microsoft YaHei", sans-serif';
    ctx.fillStyle='#faf1dc';
    Array.from('苏州奥体中心').forEach((ch,j)=>ctx.fillText(ch,135+j*114,71));
    for(const x of [43,797]){
      ctx.fillStyle='#eac26e';ctx.beginPath();ctx.arc(x,68,11,0,Math.PI*2);ctx.fill();
    }
    map.needsUpdate=true;
  };
  paint();document.fonts.ready.then(paint);
  box(holder,porcelain,0,0,0,3.12,.56,.14,.065);
  box(holder,spruce,0,0,.036,3.03,.5,.11,.053);
  piece(holder,new THREE.PlaneGeometry(2.94,.469),new THREE.MeshBasicMaterial({map,toneMapped:false}),0,0,.096);
  return holder;
}

function pennants(g,x1,x2,z,y,color){
  const height=u=>y-.21*Math.sin(Math.PI*u);
  for(let j=0;j<8;j++){
    const u=j/8,v=(j+1)/8, a=x1+(x2-x1)*u,b=x1+(x2-x1)*v;
    tube(g,gold,[a,height(u),z],[b,height(v),z],.018);
    surface(g,[color,porcelain,gold][j%3],.11,.88,(k,r)=>[
      a+(b-a)*(r?.54:k),height(u)*(1-k)+height(v)*k-.205*r,z+.037*r],1);
  }
  for(const x of [x1,x2]){
    tube(g,walnut,[x,.40,z],[x,y,z],.035);bead(g,gold,x,y,z,.071);
  }
}
function tree(g,x,z,h){
  tube(g,walnut,[x,.38,z],[x,h,z],.085);
  bead(g,darkLeaf,x,h,z,.54,.58,.5);
  bead(g,green,x-.18,h+.16,z+.09,.42,.49,.41);
  bead(g,green,x+.29,h-.03,z+.11,.36,.40,.34);
}
function lamp(g,x,z){
  tube(g,sea,[x,.38,z],[x,2.23,z],.044);
  box(g,sea,x,2.23,z,.92,.49,.14,.069);
  for(let k=0;k<8;k++)bead(g,starLight,x+(k%4-1.5)*.20,2.23+(k<4?-.11:.11),z+.08,.084,.082,.047);
}
function sideline(g,side,i){
  const x=side*4.38, z=1.67;
  if(i===0){
    tree(g,side*4.95,-.16,1.61);tree(g,side*5.13,.53,1.13);
    pennants(g,side*1.57,side*3.76,-2.94,1.94,red);
    if(side<0){
      for(const s of [-1,1])tube(g,spruce,[x+s*.59,.37,z],[x+s*.59,1.42,z],.042);
      box(g,spruce,x,.65,z,1.42,.17,.53);
      for(let j=-3;j<=3;j++){
        box(g,j%2?red:porcelain,x+.213*j,1.45,z,.213,.115,.78,.025).rotation.x=.28;
        box(g,j%2?red:porcelain,x+.213*j,1.26,z+.35,.213,.24,.055,.025);
      }
    }
  }
  if(i===1){
    lamp(g,side*3.93,-1.99);
    for(let k=0;k<10;k++){
      const a=k*Math.PI/5;
      surface(g,k%2?porcelain:aqua,a,a+Math.PI/5,(u,v)=>[x+.56*v*Math.sin(u),1.65-.32*v,z+.56*v*Math.cos(u)],3);
    }
    tube(g,porcelain,[x,.4,z],[x,1.65,z],.034);
    box(g,sea,x,.62,z,1.05,.28,.47);
  }
  if(i===2){
    lamp(g,side*4.75,-.16);
    pennants(g,side*1.58,side*3.67,-3.1,2.17,red);
    for(let k=0;k<3;k++){
      const xx=side*(4.34+.14*k),zz=z-.45+.41*k,yy=1.87-.26*k;
      tube(g,porcelain,[xx,.38,zz],[xx,yy,zz],.031);
      surface(g,k%2?gold:red,0,1,(u,v)=>[xx+side*.54*u,yy-.37*v+.052*Math.sin(6*u),zz+.05*Math.sin(4*u)],9);
    }
  }
  if(i===0&&side>0||i===2){
    for(let k=0;k<3;k++){
      const xx=side*(3.95+.22*k),zz=2.40-k*.29;
      piece(g,new THREE.ConeGeometry(.125,.32,12),red,xx,.55,zz);
      piece(g,new THREE.CylinderGeometry(.043,.07,.065,12),porcelain,xx,.59,zz);
    }
  }
}
function pageScenery(parent,index){
  const wings=[-1,1].map(side=>{
    const g=group(parent);
    terrace(g,index,side);
    if(index<3)sideline(g,side,index);
    batchFittings(g);
    return g;
  });
  const roof=group(parent);
  if(index>=3){canopy(roof,index);batchFittings(roof);}
  wings.forEach(w=>enableClayShadows(w,{cast:true,receive:true}));
  // 薄双面曲面顶棚只投射阴影不接收阴影，杜绝 PCF 斜向条纹阴影伪影
  enableClayShadows(roof,{cast:true,receive:false});
  return {wings,roof,entrance:index>=3?entrance(parent,index):null};
}
export function buildCupVenue(parent){
  const turf=makeTurf(parent),bowl=group(parent),fans=createCrowd(bowl);
  const plaque=venueName(parent);
  enableClayShadows(plaque,{cast:true,receive:true});
  let active,index=-1;
  const scenery=[];
  const ease=THREE.MathUtils.smoothstep;
  function select(i){
    if(active){active.entrance?.(0,1);active.roof.visible=false;active.wings.forEach(g=>g.visible=false);}
    if(!scenery[i])scenery[i]=pageScenery(parent,i);
    index=i;active=scenery[i];
    turf.select(i);fans.select(i);
  }
  function update(t,reveal,direction,wave,beat,sweep=1,opening=1){
    turf.sweep(sweep,direction);
    const lift=ease(reveal,0,.42);
    const bounce=Math.sin(lift*Math.PI);
    for(const [k,g] of active.wings.entries()){
      g.visible=lift>0;g.position.y=.4*(1-lift);
      g.scale.y=lift+.07*bounce;
      g.rotation.z=(k===0?-1:1)*.018*bounce;
    }
    bowl.visible=lift>0;bowl.scale.y=lift+.07*bounce;bowl.position.y=.4*(1-lift);
    fans.update(t,reveal,direction,wave,beat);
    const canopy=lift;
    active.roof.visible=index>=3&&canopy>0;
    active.roof.scale.y=canopy+.08*bounce+.07*Math.sin(Math.PI*ease(reveal,.23,.65));
    active.roof.position.y=.4*(1-canopy);
    active.entrance?.(active.roof.scale.y,opening);
    plaque.visible=index>=3&&reveal>.15&&opening>.5;
    if(plaque.visible){
      const show=ease(reveal,.15,.55)*ease(opening,.5,1);
      plaque.position.y=.36-.58*(1-show);
      plaque.scale.setScalar(.86+.14*show);
    }
  }
  return {
    select,update,fans,turf,plaque,
    getActive(){return {index,wings:active?.wings||[],roof:active?.roof||null};},
  };
}