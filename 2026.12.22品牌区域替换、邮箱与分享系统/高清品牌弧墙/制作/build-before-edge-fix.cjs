const fs=require('node:fs'),path=require('node:path');
const T=require('../../../lr-world/node_modules/three');
const src=path.resolve(__dirname,'../../../2026-12-21新增修改/新logo与品牌区.glb');
const dest=path.resolve(__dirname,'../brand_vi_voting.glb');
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
const addNode=(name,opts={})=>j.nodes.push({name,...opts})-1;
function acc(data,type,componentType,target,extent=false){
 const block=Buffer.from(data.buffer,data.byteOffset,data.byteLength);
 const bv=j.bufferViews.push({byteLength:block.length,buffer:0,target})-1;
 bytes.push(block);
 const stride=type==='VEC3'?3:type==='VEC2'?2:1;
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
const decode=require('./png.cjs');
const scene=j.scenes[0];scene.name='Brand_Arcade_HD';j.asset.generator='LR World | VI Gallery';
scene.nodes=scene.nodes.filter(n=>n<=10||[21,22,29,30,31,32].includes(n));
function group(name){let k=addNode(name,{children:[]});scene.nodes.push(k);return j.nodes[k].children}
function put(k,name,mesh,x,y,z,rx=0,ry=0,sx=1,sy=sx,sz=sx){
 const rot=new T.Quaternion().setFromEuler(new T.Euler(rx,ry,0,'YXZ'));
 k.push(addNode(name,{mesh,translation:[x,y,z],rotation:rot.toArray(),scale:[sx,sy,sz]}));
}
function lathe(p,n=56){return new T.LatheGeometry(p.map(([r,y])=>new V(r,y)),n)}
function rounded(w,h,r) {
 const x=-w/2,y=-h/2,X=w/2,Y=h/2;
 return new T.Shape().moveTo(x+r,y).lineTo(X-r,y).quadraticCurveTo(X,y,X,y+r).lineTo(X,Y-r).quadraticCurveTo(X,Y,X-r,Y).lineTo(x+r,Y).quadraticCurveTo(x,Y,x,Y-r).lineTo(x,y+r).quadraticCurveTo(x,y,x+r,y);
}
function tile(w,h,r,d,round,z,cut=0){
 const shape=rounded(w-2*round,h-2*round,r-round);
 if(cut)shape.holes=[rounded(w-2*cut+2*round,h-2*cut+2*round,r-cut+round)];
 const g=new T.ExtrudeGeometry(shape,{depth:d-2*round,bevelEnabled:true,bevelSegments:3,bevelSize:round,bevelThickness:round,curveSegments:6});
 g.translate(0,0,z+round);return g;
}
function texture(name,raw,transparent){
 const i=j.bufferViews.push({byteLength:raw.length,buffer:0})-1;bytes.push(raw);
 const image=j.images.push({name,mimeType:'image/png',bufferView:i})-1;
 const ti=j.textures.push({source:image,sampler:1})-1;
 const id=mat(name,0xffffff,.83,0),m=j.materials[id];
 m.pbrMetallicRoughness.baseColorTexture={index:ti};if(transparent)m.alphaMode='BLEND';
 return id;
}
j.samplers.push({magFilter:9729,minFilter:9987,wrapS:33071,wrapT:33071});
function art(name,material,points,uvs,tri){
 const ids=Uint16Array.from(tri),normal=Array.from({length:points.length},(_,i)=>i%3===2?1:0);
 return j.meshes.push({name,primitives:[{material,attributes:{POSITION:acc(Float32Array.from(points),'VEC3',5126,34962,true),TEXCOORD_0:acc(Float32Array.from(uvs),'VEC2',5126,34962),NORMAL:acc(Float32Array.from(normal),'VEC3',5126,34962)},indices:acc(ids,'SCALAR',5123,34963)}]})-1;
}
function plane(name,material,w,h,u,v,U,V){
 return art(name,material,[-w/2,-h/2,0,w/2,-h/2,0,w/2,h/2,0,-w/2,h/2,0],[u,V,U,V,U,v,u,v],[0,1,2,0,2,3]);
}
const wall=mat('Limestone',0xf1dab9,.89,0),cream=mat('Vanilla',0xffefd6,.83,0),body=mat('Sandstone',0xffe6bc,.85,0),white=mat('Enamel',0xfff9ee,.72,0),rim=mat('Rim',0xfff6de,.7,0),seal=mat('Inset',0xcab695,.86,0);
const navy=mat('Deck',0x2a3755,.8,0),dark=mat('Gasket',0x121b31,.8,0),blue=mat('Numbers',0x19264b,.7,0);
// Preserve the entire original character, ball, animation and podium. The two outlying flag assemblies are the only pieces detached from its group.
j.meshes[1].primitives.splice(9,12);
for(const i of [0,1]){
 const tree=j.nodes[21+i];tree.translation=[i?11.71:-11.71,.28,-2.71];tree.scale=[.86,1.03,.86];
 const lamp=j.nodes[31+i];lamp.translation=[i?7.56:-7.56,.44,3.65];lamp.scale=[.86,.86,.86];
 j.nodes[29+i].translation=[i?9.15:-9.15,.44,2.0];
}
// Replace the old arch and detached booths by one continuous concave stone gallery.
const backdrop=group('GrandStadiumArch_CurvedGallery'),tablets=group('BrandTerrace_HighResolution');
const W=10.61,curve=x=>-7.84+5.76*(x/W)**2.28;
function at(x){const z=curve(Math.abs(x)),a=-Math.atan(Math.sign(x)*2.28*5.76/W*(Math.abs(x)/W)**1.28);return {x,z,a}}
function sweep(profile,segments,path,start,end,reverse=false,closed=true){
 const pos=[],indices=[],m=profile.length;
 for(let i=0;i<=segments;i++){
  const {x,z,a}=path(start+(end-start)*i/segments);
  profile.forEach(([r,y])=>pos.push(x+r*sin(a),y,z+r*cos(a)));
  if(i>0)for(let k=0;k<m-(closed?0:1);k++){
    const l=(k+1)%m,I=(i-1)*m+k,J=(i-1)*m+l;
    indices.push(I,I+m,J,J,I+m,J+m);
  }
 }
 if(closed){
  const faces=T.ShapeUtils.triangulateShape(profile.map(([r,y])=>new V(r,y)),[]);
  faces.forEach(([a,b,c])=>{indices.push(a,b,c,segments*m+c,segments*m+b,segments*m+a)});
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 g.setIndex(reverse?indices.reverse():indices);g.computeVertexNormals();return g;
}
function ledge(lo,hi,front,back,r=.045){
 return [[front-r,lo],[front-r*.3,lo+r*.25],[front,lo+r],[front,hi-r],[front-r*.27,hi-r*.25],[front-r,hi],[back+r,hi],[back,hi-r],[back,lo+r],[back+r,lo]];
}
const course=(lo,hi,f,b,r=.05,w=W)=>sweep(ledge(lo,hi,f,b,r),68,at,-w,w);
const arcade=mesh('CurvedWall',[
 [wall,course(.274,5.61,0,-.48,.05)],
 [body,course(.31,.83,.19,-.56,.058)],
 [cream,course(.75,.95,.237,-.61,.045)],
 [cream,course(1.0,1.10,.060,-.51,.024)],
 [cream,course(4.30,4.45,.119,-.56,.038)],
 [body,course(5.23,5.51,.117,-.55,.035)],
 [cream,course(5.48,5.63,.205,-.63,.037,W+.065)],
 [cream,course(5.62,5.87,.315,-.74,.053,W+.15)]
]);
put(backdrop,'Arcade_Mouldings',arcade,0,-.018,0,0,0,1,1.105,1);
// Two fluted pilasters, capitals and square stepped plinths at the gallery ends.
const post=lathe([[0,1.05],[.401,1.05],[.414,1.115],[.39,1.19],[.388,1.32],[.375,1.45],[.373,3.79],[.389,3.9],[.391,4.02],[.43,4.11],[0,4.11]],96);
const pa=post.attributes.position;
for(let i=0;i<pa.count;i++){const x=pa.getX(i),z=pa.getZ(i),y=pa.getY(i);if(y<1.31||y>3.91)continue;
 const depth=(y>1.42&&y<3.81)?.083:.034;const scale=1-depth*(.5+.5*cos(Math.atan2(x,z)*12))**2;pa.setXYZ(i,x*scale,y,z*scale)}
post.computeVertexNormals();
function stone(w,d,h,y,r){return tile(w,d,.102,h,r,-h/2).rotateX(-PI/2).translate(0,y,0)}
const col=mesh('End_Pilaster',[
 [body,post],[cream,stone(1.05,1.07,.232,.498,.044)],[body,stone(.924,.92,.375,.77,.036)],[cream,stone(1,1,.15,.98,.035)],
 [cream,lathe([[0,1.04],[.455,1.04],[.47,1.10],[.475,1.14],[.443,1.19],[.404,1.21],[0,1.21]])],
 [cream,lathe([[0,3.96],[.413,3.96],[.455,3.99],[.465,4.055],[.44,4.116],[0,4.116]])],
 [body,stone(.96,.96,.19,4.163,.04)],[cream,stone(1.08,1.10,.16,4.328,.033)],[body,stone(.947,.94,.95,4.91,.044)],[cream,stone(1.076,1.10,.18,5.414,.034)],[cream,stone(1.121,1.163,.214,5.613,.042)],[cream,stone(1.253,1.25,.23,5.754,.045)]
]);
for(const sign of [-1,1]){const p=at(sign*10.42);put(backdrop,'Pilaster_'+sign,col,p.x,-.017,p.z,0,p.a*.56,1,1.105,1)}
// The nine supplied masters stay bit identical. Compute UV coordinates, never crop or resample a master.
j.materials[white].emissiveFactor=[.075,.072,.062];
j.materials[wall].emissiveFactor=[.035,.029,.018];
const plan=[['比亚迪',-9.24],['农夫山泉',-7.85],['白象',-6.37],['伊利',-4.75],['诺特兰德',-3.01],['袋鼠妈妈',3.15],['阿什利塔',5.34],['南孚电池',7.21],['荣耀',9.09]];
const frame=mesh('Porcelain_Frame',[
 [seal,tile(1.75,1.87,.235,.165,.065,-.097)],
 [white,tile(1.812,1.932,.241,.20,.071,-.002)],
 [rim,tile(1.78,1.90,.234,.088,.024,.151,.076)]
]);
for(const [n,x] of plan){
 const source=fs.readFileSync(path.resolve(__dirname,'../../品牌无底高清Logo',n+'.png'));
 const {w,h,x0,y0,x1,y1}=decode(source);
 const factor=Math.min(1.472/(x1-x0),1.532/(y1-y0));
 const surface=plane('Original_'+n,texture(n,source,true),(x1-x0+4)*factor,(y1-y0+4)*factor,(x0-2)/w,(y0-2)/h,(x1+2)/w,(y1+2)/h);
 const {a,z}=at(x),width=x<0?.916:1.063,heading=a*.94;
 const container=addNode('Brand_'+n,{translation:[x+.091*sin(a),2.87,z+.091*cos(a)],rotation:new T.Quaternion().setFromEuler(new T.Euler(-.049,heading,0,'YXZ')).toArray(),children:[]});
 tablets.push(container);
 const ch=j.nodes[container].children;
 put(ch,'Tablet_'+n,frame,0,0,0,0,0,width,x<0?.977:1.033,1);
 put(ch,'Artwork_'+n,surface,0,0,.216,0,0,width,width,1);
}
// The new console is a continuous band. Its rolled edge, porcelain lip and deck follow the same centre.
const cz=-.58,limit=1.90;
const band=(p,l=limit)=>{
 const g=sweep(p,106,a=>({x:0,z:cz,a}),-l,l);
 const pa=g.attributes.position;
 for(let i=0;i<pa.count;i++){
  const x=pa.getX(i),z=pa.getZ(i)-cz,r=Math.hypot(x,z),a=Math.atan2(x,z);
  const e=Math.min(1,Math.max(0,(Math.abs(a)-.79)/(l-.79)));
  const factor=1-.92*(1-Math.sqrt(1-e**4.7));
  const R=3.59+(r-3.59)*factor+.38*e**3;
  pa.setXYZ(i,R*sin(a),pa.getY(i)-.098*Math.max(0,(6.405-r)/2.55),cz+R*cos(a));
 }
 g.computeVertexNormals();return g;
};
const deck=[
 [body,band([[6.66,.432],[6.74,.447],[6.793,.512],[6.8,.585],[6.726,1.013],[6.691,1.09],[6.629,1.141],[6.55,1.164],[6.29,1.164],[6.20,1.104],[3.27,1.105],[3.20,.98],[3.20,.448]])],
 [navy,band([[6.411,1.088],[6.383,1.16],[6.27,1.271],[3.84,2.235],[3.73,2.33],[3.595,2.22],[3.57,.494],[6.376,.486]])],
 [cream,band([[3.879,.549],[3.876,2.31],[3.834,2.387],[3.77,2.426],[3.48,2.428],[3.398,2.39],[3.359,2.301],[3.358,.549]])]
];
for(const p of j.meshes[0].primitives.slice(5)){
 const ai=j.accessors[p.attributes.POSITION],array=read(p.attributes.POSITION);
 for(let k=2;k<array.length;k+=3)array[k]+=1.065;
 ai.min[2]=Math.fround(ai.min[2]+1.065);ai.max[2]=Math.fround(ai.max[2]+1.065);
}
const geo=mesh('Crescent_ToyConsole',deck);
j.nodes[2].mesh=geo;
// Bold condensed front numerals are actual raised meshes.
const oval=(x,y,r,h)=>{const s=new T.Shape();s.absellipse(x,y,r,h,0,2*PI);return s};
function digit(n){
 let p=new T.Shape();
 if(n===0){p=oval(0,0,.144,.203);p.holes.push(oval(0,0,.057,.125))}
 if(n===1)p.moveTo(-.119,.115).lineTo(-.034,.195).lineTo(.056,.195).lineTo(.056,-.196).lineTo(-.036,-.196).lineTo(-.036,.084).lineTo(-.103,.03).lineTo(-.144,.089);
 if(n===2)p.moveTo(-.14,.087).bezierCurveTo(-.139,.246,.141,.244,.141,.092).bezierCurveTo(.143,.018,.085,-.023,-.014,-.112).lineTo(.135,-.112).lineTo(.135,-.196).lineTo(-.141,-.196).lineTo(-.141,-.129).lineTo(.014,.022).bezierCurveTo(.116,.125,-.047,.172,-.058,.077).lineTo(-.14,.087);
 if(n===3)p.moveTo(-.133,.101).bezierCurveTo(-.092,.28,.241,.197,.099,.028).lineTo(.083,.014).bezierCurveTo(.24,-.087,.066,-.27,-.086,-.18).lineTo(-.147,-.112).lineTo(-.077,-.073).bezierCurveTo(-.014,-.181,.109,-.06,.008,-.037).lineTo(-.046,-.035).lineTo(-.046,.032).bezierCurveTo(.121,.019,.013,.195,-.055,.075);
 if(n===4){p.moveTo(.108,-.195).lineTo(.018,-.195).lineTo(.018,-.113).lineTo(-.16,-.113).lineTo(-.16,-.035).lineTo(.004,.197).lineTo(.108,.197).lineTo(.108,-.038).lineTo(.155,-.038).lineTo(.155,-.113).lineTo(.108,-.113);p.holes.push(new T.Path().moveTo(.02,.08).lineTo(-.059,-.04).lineTo(.02,-.04).lineTo(.02,.08))}
 const g=new T.ExtrudeGeometry(p,{depth:.017,bevelEnabled:true,bevelSegments:2,bevelThickness:.004,bevelSize:.004,curveSegments:12});
 g.applyMatrix4(new T.Matrix4().makeShear(0,0,.105,0,0,0));return g;
}
// Use the four existing, unwashed club emblems as supplied in the historic source model.
// Trace the exterior into a UV mesh; the original PNG pixels (including internal dark ink) are never recolored.
const fb=fs.readFileSync(path.resolve(__dirname,'../../../lr-world/public/models/honor_plaza_v2.glb'));
const base=fb.readUInt32LE(12)+28;
const stock=JSON.parse(fb.toString('utf8',20,base-8));
function teamBadge(index){
 const v=stock.bufferViews[stock.images[1+3*index].bufferView],offset=base+v.byteOffset;
 const raw=fb.subarray(offset,offset+v.byteLength);
 const {w,h,n,pixels}=decode(raw);
 const outer=new Uint8Array(w*h),q=[0];
 function isBG(k){let off=k*n;return Math.abs(pixels[off]-56)+Math.abs(pixels[off+1]-61)+Math.abs(pixels[off+2]-71)<8;}
 for(let t=0;t<q.length;t++){
  const k=q[t];for(let p of [k-1,k+1,k-w,k+w])if(p>=0&&p<w*h&&!outer[p]&&isBG(p)){outer[p]=1;q.push(p)}
 }
 // March between the grid points to avoid ambiguous pixel corners. Every edge
 // of the level set has two neighbours, so the outlines are closed even at diagonals.
 const links=new Map(),m=2*w+2;
 function marked(k){
    if(index<2)return !outer[k];
    const p=n*k;return pixels[p]!==56||pixels[p+1]!==61||pixels[p+2]!==71
 }
 function connect(a,b){for(const [i,k] of [[a,b],[b,a]]){
    if(!links.has(i))links.set(i,[]);links.get(i).push(k)
 }}
 // Bridge sub-pixel pinholes in the cut mesh, not the texture.
 const boundary=new Uint8Array(w*h);
 for(let k=0;k<w*h;k++)boundary[k]=marked(k)?1:0;
 let mask=boundary;
 if(index>1){
  const brush=index===2?[0,1,-1,w,-w]:[0,1,-1,w,-w,w+1,w-1,-w+1,-w-1,2,-2,2*w,-2*w];
  for(const op of [true,false]){
   const m2=new Uint8Array(w*h);
   for(let k=2*w;k<w*h-2*w;k++){
    let value=op?0:1;
    for(const d of brush){if(mask[k+d]===+op){value=+op;break}}
    m2[k]=value;
   }
   mask=m2;
  }
 }
 if(index===2) for(let k=w*337;k<w*h;k++)mask[k]=boundary[k];
 for(let y=0;y<h-1;y++)for(let x=0;x<w-1;x++){
    const k=y*w+x,tl=mask[k],tr=mask[k+1],bl=mask[k+w],br=mask[k+w+1];
    if(tl===tr&&tr===bl&&bl===br)continue;
    let origin=(y*2+1)*m+2*x+1;
    const top=origin+1,r=origin+2+m,bot=origin+1+m*2,l=origin+m;
    if(tl===br&&tr===bl){connect(top,tl?l:r);connect(bot,tl?r:l);continue}
    const pair=[];if(tl!==tr)pair.push(top);if(tr!==br)pair.push(r);if(bl!==br)pair.push(bot);if(tl!==bl)pair.push(l);connect(...pair);
 }
 const rings=[];
 function simplify(p){
   if(p.length<=2)return p;
   const a=p[0],b=p.at(-1),ab=b.clone().sub(a);let d=.84,k=-1;
   for(let i=1;i<p.length-1;i++){const v=p[i].clone().sub(a),dist=v.sub(ab.clone().multiplyScalar(Math.max(0,Math.min(1,v.dot(ab)/(ab.lengthSq()||1))))).length();
    if(dist>d){k=i;d=dist}}
   return k<0?[a,b]:[...simplify(p.slice(0,k+1)).slice(0,-1),...simplify(p.slice(k))];
 }
 while(links.size){
   let k=links.keys().next().value;const ring=[];
   while(links.has(k)){const next=links.get(k).find(v=>links.has(v));links.delete(k);ring.push(new V((k%m)*.5,Math.floor(k/m)*.5));k=next}
   if(ring.length<20)continue;
   let outline=simplify(ring),area=Math.abs(T.ShapeUtils.area(outline));
   if(area>(index===3?360:index===2?18:36))rings.push({outline,area,depth:0,holes:[]});
 }
 function contains(r,p){let hit=false;for(let i=0,s=r.length-1;i<r.length;s=i++){
  const a=r[i],b=r[s];if((a.y>p.y)!==(b.y>p.y)&&p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x)hit=!hit
 }return hit}
 rings.sort((a,b)=>b.area-a.area);
 for(let i=0;i<rings.length;i++){
   const r=rings[i];for(let k=i-1;k>=0;k--){const outer=rings[k];if(contains(outer.outline,r.outline[0])){r.depth=outer.depth+1;if(r.depth%2)outer.holes.push(r.outline);break}}
 }
 const all=rings.flatMap(r=>r.outline),box=new T.Box2().setFromPoints(all),center=box.getCenter(new V());
 let scale=1.012/Math.max(...all.map(p=>p.distanceTo(center)));
 const xyz=[],uv=[],tri=[];
 for(const {outline,depth,holes} of rings){
  if(depth%2)continue;
  const off=xyz.length/3,faces=T.ShapeUtils.triangulateShape(outline,holes);
  for(const p of outline.concat(holes.flat())){const X=(p.x-center.x)*scale,Y=(center.y-p.y)*scale,theta=[.226,.085,-.089,-.238][index];xyz.push(X*cos(theta)-Y*sin(theta),Y*cos(theta)+X*sin(theta),0);uv.push(p.x/w,p.y/h)}
  for(const [a,b,c] of faces)tri.push(off+a,off+c,off+b);
 }
 console.log('Badge',index+1,rings.length,xyz.length/3,tri.length/3);
 return art('Ballot_Crest_'+index,texture('Vote_Print_'+(index+1),raw,false),xyz,uv,tri);
}
const disk=mesh('Keycap',[
 [dark,lathe([[0,-.78],[1.137,-.78],[1.193,-.35],[1.206,-.055],[1.196,.004],[1.154,.035],[0,.035]],72)],
 [body,lathe([[0,.016],[1.085,.016],[1.127,.046],[1.14,.124],[1.129,.170],[1.084,.218],[0,.218]],72)],
 [cream,lathe([[0,.165],[1.12,.165],[1.115,.19],[1.084,.239],[1.028,.265],[.975,.268],[0,.268]],72)]
]);
for(let i=0;i<4;i++){
 const a=(i-1.5)*.549,r=5.19,n=j.nodes[3+2*i],idx=4+2*i;
 const dg=mesh('Rim_Number_'+(i+1),[[blue,digit(0).translate(-.168,0,0)],[blue,digit(i+1).translate(.168,0,0)]]);
 const theta=(i-1.5)*.405;
 // A small slope seats the numerals flush against the slanted cream front edge.
 put(j.nodes[2].children??=[], 'Number_0'+(i+1),dg,6.782*sin(theta),.818,cz+6.782*cos(theta),-.17,theta,1.05);
 const baseNode=j.nodes[idx];
 n.translation=[r*sin(a),1.993-(Math.abs(a)>.5?.052:0),cz+r*cos(a)];
 baseNode.name='ButtonBody_0'+(i+1);delete baseNode.mesh;
 baseNode.rotation=new T.Quaternion().setFromEuler(new T.Euler(.687,a*.69,0,'YXZ')).toArray();
 baseNode.children=[];baseNode.scale=[1.056,1,1.055];
 put(baseNode.children,'Vote_Disc_0'+(i+1),disk,0,0,0);
 put(baseNode.children,'Vote_Crest_0'+(i+1),teamBadge(i),0,.288,0,-PI/2);
}
// Lossless index packing for the supplied statue. Reindex triangles in order in <65k-vertex chunks;
// each position, normal, and UV is copied from the source accessor without quantization.
function read(a){
 const v=j.accessors[a],buf=bytes[v.bufferView],t={5126:Float32Array,5125:Uint32Array,5123:Uint16Array}[v.componentType];
 return new t(buf.buffer,buf.byteOffset+(v.byteOffset||0),v.count*(v.type==='VEC3'?3:v.type==='VEC2'?2:1));
}
const hero=j.meshes[1],orig=hero.primitives[8],ix=read(orig.indices);
const chunksA=[];
for(let t=0;t<ix.length;){
 const index=new Map(),ids=[],newIx=[];
 while(t<ix.length&&ids.length<65530){
  for(let k=0;k<3;k++){const id=ix[t++]; if(!index.has(id)){index.set(id,ids.length);ids.push(id)} newIx.push(index.get(id))}
 }
 const attrs={};
 for(const [name,key] of Object.entries(orig.attributes)){
   const type=j.accessors[key].type,dim=type==='VEC2'?2:3,raw=read(key),a=new Float32Array(ids.length*dim);
   ids.forEach((p,k)=>{for(let c=0;c<dim;c++)a[k*dim+c]=raw[p*dim+c]});
   attrs[name]=acc(a,type,5126,34962,name==='POSITION');
 }
 chunksA.push({attributes:attrs,material:orig.material,indices:acc(Uint16Array.from(newIx),'SCALAR',5123,34963)});
}
hero.primitives.splice(8,1,...chunksA);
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



