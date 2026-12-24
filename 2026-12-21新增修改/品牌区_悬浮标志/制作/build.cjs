// Rebuild the two rear wings only. All dimensions use the supplied GLB's Y-up units.
const fs=require('node:fs'),path=require('node:path');
const T=require('../../../lr-world/node_modules/three');
const src=path.resolve(__dirname,'../../新logo与品牌区.glb');
const dest=path.resolve(__dirname,'../新logo与品牌区_悬浮立柱版.glb');
const b=fs.readFileSync(src);
const start=b.readUInt32LE(12)+28;
const j=JSON.parse(b.subarray(20,start-8).toString('utf8'));
const bytes=j.bufferViews.map(v=>b.subarray(start+(v.byteOffset||0),start+(v.byteOffset||0)+v.byteLength));
const initialNodes=j.nodes.length;
const {PI,sin,cos,sqrt}=Math;
const V=T.Vector2;
const identify=n=>j.nodes.find(x=>x.name===n);
function mat(name,hex,rough=.68,metal=.02){
 const c=new T.Color(hex);
 return j.materials.push({name,pbrMetallicRoughness:{baseColorFactor:[...c.toArray(),1],roughnessFactor:rough,metallicFactor:metal}})-1;
}
const milk=mat('Porcelain_Biscuit',0xffe5b4,.80), ivory=mat('Porcelain_Vanilla',0xffefcf,.76), brass=mat('Trim_Honey',0xdea654,.55,.19);
const ink=mat('Badge_Enamel_Indigo',0x2c528a,.44,.105);
const inset=mat('Socket_Cerulean',0x546e91,.76);
const shade=mat('Plinth_Underside',0xc99058,.78);
const addNode=(name,opts={})=>j.nodes.push({name,...opts})-1;
function acc(data,type,componentType,target,extent=false){
 const block=Buffer.from(data.buffer,data.byteOffset,data.byteLength);
 const bv=j.bufferViews.push({byteLength:block.length,buffer:0,target})-1;
 bytes.push(block);
 const stride=type==='VEC3'?3:1;
 const a={componentType,type,count:data.length/stride,bufferView:bv};
 if(extent){a.min=Array(stride).fill(Infinity);a.max=a.min.map(v=>-v);
 for(let i=0;i<data.length;i++){let k=i%stride;a.min[k]=Math.min(a.min[k],data[i]);a.max[k]=Math.max(a.max[k],data[i])}}
 return j.accessors.push(a)-1;
}
// Weld only equal normals to retain the rounded highlights and the hard edges of the symbols.
function primitive(material,parts) {
 const pos=[],nor=[],idx=[],ids=new Map();
 for (const p of parts) {
   const g=p.index?p.toNonIndexed():p;
   if(!g.attributes.normal)g.computeVertexNormals();
   const vs=g.attributes.position.array, ns=g.attributes.normal.array;
   for(let i=0;i<vs.length;i+=9){
     const tri=[];
     const e=new T.Vector3().fromArray(vs,i),h=new T.Vector3().fromArray(vs,i+3).sub(e),w=new T.Vector3().fromArray(vs,i+6).sub(e);
     if(h.cross(w).lengthSq()<1e-17) continue;
     for(let t=i;t<i+9;t+=3){
       const p0=Array.from(vs.subarray(t,t+3)), nn=new T.Vector3().fromArray(ns,t);
       if(nn.lengthSq()<.1) nn.copy(h);
       let n0=nn.normalize().toArray();
       const key=p0.concat(n0).map(y=>Math.round(y*1e6)).join('.');
       let id=ids.get(key);
       if(id===undefined){ id=pos.length/3; ids.set(key,id); pos.push(...p0); nor.push(...n0) }
       tri.push(id);
     }
     if(new Set(tri).size===3)idx.push(...tri);
   }
 }
 if(!pos.length || !pos.concat(nor).every(Number.isFinite))throw Error('empty geometry');
 const small=pos.length/3<=65535;
 return {attributes:{POSITION:acc(Float32Array.from(pos),'VEC3',5126,34962,true),NORMAL:acc(Float32Array.from(nor),'VEC3',5126,34962)},indices:acc(small?Uint16Array.from(idx):Uint32Array.from(idx),'SCALAR',small?5123:5125,34963),material};
}
function mesh(name,parts){
 const byMat=new Map();
 for(const [material,g] of parts){if(!byMat.has(material))byMat.set(material,[]);byMat.get(material).push(g);}
 return j.meshes.push({name,primitives:Array.from(byMat,([m,gs])=>primitive(m,gs))})-1;
}
function lathe(profile,n=64,flute=0){
 const g=new T.LatheGeometry(profile.map(([r,y])=>new V(r,y)),n);
 if(flute){
   const a=g.attributes.position;
   for(let i=0;i<a.count;i++){
     let x=a.getX(i),z=a.getZ(i),y=a.getY(i);
     const f=1-flute*Math.pow(.5+.5*cos(16*Math.atan2(x,z)),1.75)*Math.min(1,Math.max(0,(y-.19)*9),Math.max(0,(1.18-y)*9));
     a.setXYZ(i,x*f,y,z*f);
   }
   g.computeVertexNormals();
   const ns=g.attributes.normal;
   for(let i=0;i<profile.length;i++){const m=ns.count-profile.length+i;
     const vec=new T.Vector3().fromBufferAttribute(ns,i).add(new T.Vector3().fromBufferAttribute(ns,m)).normalize();
     ns.setXYZ(i,...vec.toArray());ns.setXYZ(m,...vec.toArray());}
 }
 return g;
}
// A single turned profile and continuous recessed socket are instanced across all ten locations.
const shaft=mesh('Biscuit_TurnedBase',[
 [shade,lathe([[0,0],[.53,0],[.559,.01],[.571,.032],[.57,.06],[0,.06]])],
 [milk,lathe([[0,.033],[.544,.033],[.582,.042],[.607,.067],[.616,.095],[.616,.15],[.609,.174],[.593,.194],[.56,.21],[.5,.214],[0,.214]])],
 [brass,lathe([[0,.193],[.526,.193],[.547,.208],[.546,.231],[.531,.243],[0,.243]])],
 [ivory,lathe([[0,.22],[.498,.22],[.514,.24],[.508,.27],[.49,.295],[.474,.333],[.465,.407],[.46,.57],[.468,.83],[.482,1.04],[.495,1.10],[.52,1.142],[.527,1.17],[.517,1.2],[0,1.2]],96,.028)],
 [brass,lathe([[0,1.15],[.508,1.15],[.543,1.168],[.548,1.205],[.526,1.221],[0,1.221]])],
 [milk,lathe([[0,1.2],[.53,1.2],[.57,1.212],[.598,1.236],[.61,1.27],[.61,1.313],[.598,1.352],[.573,1.379],[.532,1.393],[.477,1.393],[.45,1.381],[.437,1.36],[.42,1.352],[0,1.352]])],
 [brass,lathe([[.41,1.352],[.42,1.37],[.437,1.38],[.445,1.38],[.456,1.37],[.46,1.355]].reverse())],
 [inset,lathe([[0,1.352],[.4,1.352],[.433,1.36],[.422,1.368],[.398,1.364],[0,1.364]])]
]);
// Draw the individual cut silhouettes directly in 3D. XY is the face, +Z looks towards the entrance.
const shape=()=>new T.Shape();
function poly(...pts){const s=shape();pts.forEach(([x,y],i)=>i?s.lineTo(x,y):s.moveTo(x,y));s.closePath();return s;}
function oval(x,y,rx,ry=rx){const s=shape();s.absellipse(x,y,rx,ry,0,PI*2,false,0);return s}
const cut=(s,...holes)=>{s.holes.push(...holes);return s;}
function rounded(x,y,X,Y,r){
 return shape().moveTo(x+r,y).lineTo(X-r,y).quadraticCurveTo(X,y,X,y+r).lineTo(X,Y-r).quadraticCurveTo(X,Y,X-r,Y).lineTo(x+r,Y).quadraticCurveTo(x,Y,x,Y-r).lineTo(x,y+r).quadraticCurveTo(x,y,x+r,y);
}
let pieces=[];
function push(s,d=.15,z=0,r=.023){
 let g=new T.ExtrudeGeometry(s,{curveSegments:18,bevelSegments:4,bevelEnabled:true,bevelThickness:r,bevelSize:r,depth:d,steps:1});
 g.translate(0,0,z-d/2);
 // Average the normals over the curved bevels only. Caps stay flat.
 const a=g.attributes.position.array,ns=g.attributes.normal.array,map=new Map(),keys=[];
 for(let i=0;i<a.length;i+=3){
    const k=[a[i],a[i+1],a[i+2]].map(v=>Math.round(v*1e5)).join(',');
    let n=map.get(k);if(!n){n=new T.Vector3();map.set(k,n)}n.add(new T.Vector3().fromArray(ns,i));keys.push(k)
 }
 for(const v of map.values())v.normalize();
 keys.forEach((k,i)=>map.get(k).toArray(ns,i*3));
 pieces.push(g);return g;
}
function finish(name,width,height,thick=1.28){
 const box=new T.Box3();pieces.forEach(g=>{g.computeBoundingBox();box.union(g.boundingBox)});
 const center=box.getCenter(new T.Vector3()),size=box.getSize(new T.Vector3());
 const s=Math.min(width/size.x,height/size.y);
 pieces.forEach(g=>{g.translate(-center.x,-center.y,-center.z);g.scale(s,s,thick)});
 const key=mesh('Enamel_'+name,pieces.map(g=>[ink,g]));
 pieces=[];return {name,mesh:key,w:size.x*s,h:size.y*s};
}
const icons=[];
// 1. Elliptical badge with its integral geometric wordmark. No caption plates.
push(cut(oval(0,0,.756,.422),oval(0,0,.698,.364)),.122,0,.014);
const B=shape().moveTo(-.56,.17).lineTo(-.39,.17).bezierCurveTo(-.235,.17,-.24,.044,-.314,.008).bezierCurveTo(-.21,-.038,-.256,-.17,-.381,-.17).lineTo(-.56,-.17).lineTo(-.56,-.103).lineTo(-.39,-.103).bezierCurveTo(-.319,-.103,-.32,-.03,-.39,-.03).lineTo(-.56,-.03).lineTo(-.56,.039).lineTo(-.396,.039).bezierCurveTo(-.329,.039,-.33,.105,-.397,.105).lineTo(-.56,.105);
push(B,.14,.008,.009);
push(poly([-.207,.17],[-.108,.17],[.001,.036],[.113,.17],[.209,.17],[.043,-.035],[.043,-.17],[-.04,-.17],[-.04,-.035]),.14,.008,.009);
push(shape().moveTo(.258,.17).lineTo(.407,.17).bezierCurveTo(.642,.17,.642,-.17,.407,-.17).lineTo(.258,-.17).lineTo(.258,-.101).lineTo(.402,-.101).bezierCurveTo(.546,-.101,.546,.101,.402,.101).lineTo(.258,.101),.14,.008,.009);
icons.push(finish('01_Oval',1.41,1.05));
// 2. Two peaks separated by a carved valley, sun and a spring.
push(poly([-.665,-.264],[-.224,.36],[.028,.015],[-.166,-.264]),.138,0,.02);
push(poly([-.065,-.264],[.292,.207],[.69,-.264]),.14,.02,.021);
push(oval(.298,.434,.129),.134,.01,.019);
push(rounded(-.589,-.462,.589,-.399,.031),.132,0,.014);
icons.push(finish('02_Spring',1.31,1.04));
// 3. Elephant cutout, rounded trunk and a second depth for the ear.
let elephant=shape().moveTo(-.48,-.021)
 .bezierCurveTo(-.654,.12,-.432,.386,-.105,.319)
 .bezierCurveTo(.017,.525,.345,.482,.398,.236)
 .bezierCurveTo(.566,.199,.615,-.206,.392,-.237)
 .quadraticCurveTo(.303,-.248,.319,-.169)
 .bezierCurveTo(.408,-.124,.45,-.078,.362,.055)
 .quadraticCurveTo(.315,-.026,.199,-.067)
 .lineTo(.193,-.292).quadraticCurveTo(.19,-.35,.135,-.35)
 .lineTo(.069,-.35).quadraticCurveTo(.012,-.35,.012,-.292)
 .lineTo(.012,-.171).quadraticCurveTo(-.135,-.226,-.30,-.174)
 .lineTo(-.30,-.292).quadraticCurveTo(-.3,-.35,-.353,-.35)
 .lineTo(-.422,-.35).quadraticCurveTo(-.48,-.35,-.48,-.293);
push(cut(elephant,oval(.25,.228,.063),oval(-.042,.187,.172,.199)),.142,0,.018);
push(oval(-.042,.187,.067,.092),.164,.043,.022);
icons.push(finish('03_Elephant',1.30,1.04));
// 4. Original open elliptical arcs and leaf, with a milk drop in place of lettering.
const arch=shape().moveTo(-.608,.136).bezierCurveTo(-.447,.525,.34,.557,.565,.21)
 .bezierCurveTo(.294,.428,-.292,.399,-.54,.088).quadraticCurveTo(-.595,.065,-.608,.136);
push(arch,.125,0,.021);
push(shape().moveTo(.612,-.094).bezierCurveTo(.466,-.536,-.334,-.53,-.584,-.167)
 .bezierCurveTo(-.26,-.392,.277,-.372,.531,-.056).quadraticCurveTo(.59,-.027,.612,-.094),.125,0,.021);
push(shape().moveTo(-.023,.21).bezierCurveTo(-.096,.115,-.18,.019,-.163,-.075).bezierCurveTo(-.133,-.237,.146,-.243,.146,-.046).quadraticCurveTo(.146,.035,-.023,.21),.16,.018,.022);
push(shape().moveTo(.168,.063).quadraticCurveTo(.158,.238,.4,.198).quadraticCurveTo(.329,.042,.168,.063),.13,.02,.014);
icons.push(finish('04_Milk',1.34,1.06));
// 5. The two blades of the N.
push(poly([-.56,-.411],[-.316,.411],[-.107,.411],[.177,-.045],[.034,-.411],[-.224,.008],[-.354,-.411]),.146,0,.019);
push(poly([.177,-.411],[.445,.411],[.649,.411],[.386,-.411]),.146,0,.019);
icons.push(finish('05_Ribbon',1.17,1));
// 6. Open heart.
function heart(s,y){
 const p=(x,h)=>[x*s,h*s+y];
 return shape().moveTo(...p(0,-.552)).bezierCurveTo(...p(-.195,-.29),...p(-.562,-.042),...p(-.551,.201))
 .bezierCurveTo(...p(-.541,.492),...p(-.202,.636),...p(0,.4))
 .bezierCurveTo(...p(.202,.636),...p(.541,.492),...p(.551,.201))
 .bezierCurveTo(...p(.562,-.042),...p(.195,-.29),...p(0,-.552));
}
push(cut(heart(1,0),heart(.58,.034)),.146,0,.034);
icons.push(finish('06_Heart',1.07,1.04));
// 7. Athletics peak with a raised ball.
push(poly([-.629,-.458],[-.019,.511],[.019,.511],[.629,-.458],[.409,-.458],[0,.207],[-.409,-.458]),.142,0,.017);
push(poly([-.266,-.458],[0,-.009],[.266,-.458]),.146,.008,.018);
push(oval(0,.49,.09),.146,.065,.017);
icons.push(finish('07_Peak',1.17,1.04));
// 8. Pierced battery with a raised positive terminal.
push(cut(rounded(-.489,-.516,.489,.434,.108),poly([.139,.358],[-.302,-.092],[-.055,-.092],[-.138,-.434],[.307,.05],[.063,.05])),.171,0,.03);
push(rounded(-.169,.425,.169,.539,.041),.147,0,.019);
icons.push(finish('08_Energy',.97,1.07));
// 9. Double diamond.
const diamond=r=>poly([0,r],[r,0],[0,-r],[-r,0]);
push(cut(diamond(.635),diamond(.457)),.142,0,.025);
push(diamond(.311),.184,.026,.026);
icons.push(finish('09_Diamond',1.10,1.09));
// 10. Star in a circle, the supplied guest slot.
push(cut(oval(0,0,.608),oval(0,0,.493)),.142,0,.019);
push(poly(...Array.from({length:10},(_,i)=>[(i%2?.176:.392)*sin(i*PI/5),(i%2?.176:.392)*cos(i*PI/5)])),.174,.013,.018);
icons.push(finish('10_Star',1.096,1.096));
// A pair of very low continuous crescent footings anchors the columns on the field.
const track=t=>[4.23+1.505*t,-4.44+.20*t+.115*t*t];
function wingPlinth(sign){
 const curve=shape();
 const p=(t,turn,first=false)=>{
   const [x,z]=track(t);
   const angle=Math.atan2(.20+.23*t,1.505)+turn;
   const tx=sign*(x+.745*cos(angle)),ty=-(z+.745*sin(angle));
   if(first)curve.moveTo(tx,ty);else curve.lineTo(tx,ty);
 };
 p(0,-PI/2,true);
 for(let i=1;i<=32;i++)p(4*i/32,-PI/2);
 for(let i=1;i<=24;i++)p(4,-PI/2+i*PI/24);
 for(let i=1;i<=32;i++)p(4-4*i/32,PI/2);
 for(let i=1;i<24;i++)p(0,PI/2+i*PI/24);
 curve.closePath();
 const g=new T.ExtrudeGeometry(curve,{depth:.135,steps:1,bevelEnabled:true,bevelSize:.075,bevelThickness:.074,bevelSegments:5});
 g.rotateX(-PI/2);g.translate(0,.374,0);
 return mesh('CrescentFooting_'+(sign<0?'Left':'Right'),[[milk,g]]);
}
// Keep the game-facing names of the two wing roots. No old textures or hidden wall geometry.
const scene=j.scenes[0];
scene.nodes=scene.nodes.filter(i=>i<11||i>=21&&![25,26,27,28].includes(i));
scene.name='BrandVoting_FloatingCrests';
j.asset.generator='BrandVoting | Floating Crests';
const targets=[];
for(const sign of [-1,1]){
 const wing=addNode('BrandTerrace_'+(sign<0?'Left':'Right'),{children:[]});
 scene.nodes.push(wing);
 const children=j.nodes[wing].children;
 children.push(addNode('WingBase_'+(sign<0?'L':'R'),{mesh:wingPlinth(sign)}));
 for(let t=0;t<5;t++){
   const i=sign<0?4-t:5+t, badge=icons[i];
   const [tx,z]=track(t),x=sign*tx;
   const sy=1.12-.041*t, y=.44+1.393*sy+.442+badge.h/2;
   const yaw=-sign*(.018+.047*t);
   const group=addNode('Station_'+badge.name,{translation:[x,.583,z],children:[]});
   children.push(group);
   j.nodes[group].children.push(addNode('Column_'+badge.name,{mesh:shaft,scale:[1,sy,1]}));
   const rot=new T.Quaternion().setFromEuler(new T.Euler(-.23,yaw,0,'YXZ'));
   const icon=addNode('Float_'+badge.name,{mesh:badge.mesh,rotation:rot.toArray(),translation:[0,y-.44,0]});
   targets.push({icon,i,y:y-.44});
   j.nodes[group].children.push(icon);
 }
}
// Clear the silhouettes of the emblems. Original planters, lamps, centre and front are unaltered.
for(const sign of [-1,1]){
 const k=sign<0?0:1;
 identify('OliveTree_'+k).rotation=[0,sin(.82*sign),0,cos(.82*sign)];
 identify('OliveTree_'+k).translation=[sign*12.12,.28,-1.98];
 identify('OliveTree_'+k).scale=[.78,1.05,.78];
 identify('OliveTree_'+(k+2)).translation=[sign*11.47,.28,-3.19];
 identify('OliveTree_'+(k+2)).scale=[.58,.45,.58];
}
// Add a shallow, looped vertical hover to the existing idle clip, retaining the original lion channel.
const idle=j.animations.find(a=>a.name==='idle');
const period=j.accessors[idle.samplers[0].input].max[0],samples=32;
const times=Array.from({length:samples+1},(_,k)=>period*k/samples);
const tm=acc(Float32Array.from(times),'SCALAR',5126,34962,true);delete j.bufferViews[j.accessors[tm].bufferView].target;
for(const {icon,i,y} of targets) {
 const values=times.flatMap((_,k)=>[0,y+.047*sin(2*PI*k/samples-i*.44),0]);
 const output=acc(Float32Array.from(values),'VEC3',5126,34962);delete j.bufferViews[j.accessors[output].bufferView].target;
 idle.channels.push({sampler:idle.samplers.push({input:tm,output,interpolation:'LINEAR'})-1,target:{node:icon,path:'translation'}});
}
// Compact the glTF's dependency graph and keep every retained buffer view byte-identical.
function prune(key,refs){
 const ids=[...new Set(refs.map(([o,k])=>o[k]))].sort((a,b)=>a-b);
 const next=ids.map(i=>j[key][i]);
 const map=new Map(ids.map((x,i)=>[x,i]));
 for(const [o,k] of refs)o[k]=map.get(o[k]);
 j[key]=next;return ids;
}
const entries=o=>Object.keys(o).map(k=>[o,k]);
const field=(a,k)=>a.filter(o=>o[k]!==undefined).map(o=>[o,k]);
const refs=entries(scene.nodes),visited=new Set();
for(let i=0;i<refs.length;i++){
 const [o,k]=refs[i],id=o[k];if(visited.has(id))continue;
 visited.add(id);if(j.nodes[id].children)refs.push(...entries(j.nodes[id].children));
}
prune('nodes',[...refs,...j.animations.flatMap(a=>a.channels.map(c=>[c.target,'node']))]);
prune('meshes',field(j.nodes,'mesh'));
const prims=j.meshes.flatMap(m=>m.primitives);
prune('materials',field(prims,'material'));
prune('textures',j.materials.flatMap(m=>m.pbrMetallicRoughness.baseColorTexture?[[m.pbrMetallicRoughness.baseColorTexture,'index']]:[]));
prune('images',field(j.textures,'source'));
prune('accessors',[...prims.flatMap(p=>entries(p.attributes)),...field(prims,'indices'),...j.animations.flatMap(a=>a.samplers.flatMap(s=>[[s,'input'],[s,'output']]))]);
const views=prune('bufferViews',[...field(j.images,'bufferView'),...field(j.accessors,'bufferView')]);
const chunks=[];let length=0;
for(let i=0;i<views.length;i++){
 const buf=bytes[views[i]],v=j.bufferViews[i];
 v.byteOffset=length;
 const pad=(4-buf.length%4)%4;
 chunks.push(buf,Buffer.alloc(pad));length+=buf.length+pad;
}
j.buffers=[{byteLength:length}];
function uint(...n){const r=Buffer.alloc(n.length*4);n.forEach((k,i)=>r.writeUInt32LE(k,4*i));return r}
const json=Buffer.from(JSON.stringify(j)),jl=(json.length+3)&~3;
const file=Buffer.concat([uint(0x46546c67,2,28+jl+length,jl,0x4e4f534a),json,Buffer.alloc(jl-json.length,32),uint(length,0x004e4942),...chunks]);
fs.writeFileSync(dest,file);
console.log('GLB',file.length,'nodes',j.nodes.length,'meshes',j.meshes.length,'clips',j.animations.map(a=>a.name),'textures',j.images.length,'draws',j.nodes.reduce((n,x)=>n+(j.meshes[x.mesh]?.primitives.length||0),0));

