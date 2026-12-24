// Rebuild the four existing ballot marks from their source pixels using smooth level-set contours.
module.exports=function makeCleanBadge({T,j,bytes,fs,path,decode,art,texture,mat,root},index) {
 const fb=fs.readFileSync(path.resolve(root,'../../../lr-world/public/models/honor_plaza_v2.glb'));
 const start=fb.readUInt32LE(12)+28,stock=JSON.parse(fb.toString('utf8',20,start-8));
 const view=stock.bufferViews[stock.images[1+index*3].bufferView],off=start+view.byteOffset;
 const raw=fb.subarray(off,off+view.byteLength),{w,h,n,pixels}=decode(raw),N=w*h;
 const V=T.Vector2;
 let mask=new Float32Array(N);
 const mismatch=k=>{let p=k*n;return pixels[p]!==56||pixels[p+1]!==61||pixels[p+2]!==71};
 for(let k=0;k<N;k++)mask[k]=mismatch(k)&& (index<2||pixels[k*n]<145)?1:0;
 function morphology(src,r,expand){
   const dest=new Float32Array(N),brush=[];
   for(let y=-r;y<=r;y++)for(let x=-r;x<=r;x++)if(x*x+y*y<=r*r+.01)brush.push(y*w+x);
   for(let y=r;y<h-r;y++)for(let x=r;x<w-r;x++){
     const k=y*w+x;let v=expand?0:1;
     for(const b of brush)if(src[k+b]===(expand?1:0)){v=expand?1:0;break}
     dest[k]=v;
   }
   return dest;
 }
 // Close isolated missing pixels inside the ink. The flood fill used for the coloured marks
 // only removes the exterior backdrop and retains all of the original printed detail.
 if(index<2) {
   const outside=new Uint8Array(N),queue=new Int32Array(N);let end=1;queue[0]=0;outside[0]=1;
   for(let c=0;c<end;c++){
     const k=queue[c],x=k%w;
     for(const a of [x?k-1:-1,x<w-1?k+1:-1,k-w,k+w]){
       if(a<0||a>=N||outside[a]||mask[a])continue;
       outside[a]=1;queue[end++]=a;
     }
   }
   for(let k=0;k<N;k++)mask[k]=outside[k]?0:1;
 } else if(index===2) {
   for(let k=0;k<N;k++)mask[k]=pixels[k*n]<54.6?1:0;
   mask=morphology(morphology(mask,1,true),1,false);
   for(let k=w*337;k<N;k++)mask[k]=mismatch(k)&&pixels[k*n]<145?1:0;
 } else {
   const union=new Float32Array(N);for(let k=0;k<N;k++)union[k]=mismatch(k)?1:0;
   const shell=morphology(morphology(union,3,true),3,false);
   const outside=new Uint8Array(N),queue=new Int32Array(N);let end=1;queue[0]=0;outside[0]=1;
   for(let c=0;c<end;c++){
    const k=queue[c],x=k%w;
    for(const a of [x?k-1:-1,x<w-1?k+1:-1,k-w,k+w]){
      if(a<0||a>=N||outside[a]||shell[a])continue;
      outside[a]=1;queue[end++]=a;
    }
   }
   for(let k=0;k<N;k++)mask[k]=!outside[k]&&pixels[k*n]<145?1:0;
   mask=morphology(morphology(mask,1,true),1,false);
 }
 const kernel=[.0146,.0831,.2356,.3334,.2356,.0831,.0146];
 function blur(src){
   let tmp=new Float32Array(N),out=new Float32Array(N);
   for(let y=3;y<h-3;y++)for(let x=3;x<w-3;x++){
     let k=y*w+x;
     for(let z=-3;z<=3;z++)tmp[k]+=src[k+z]*kernel[z+3];
   }
   for(let y=3;y<h-3;y++)for(let x=3;x<w-3;x++){
     let k=y*w+x;
     for(let z=-3;z<=3;z++)out[k]+=tmp[k+z*w]*kernel[z+3];
   }
   return out;
 }
 const once=blur(mask);
 mask=blur(blur(once));
 if(index===2)for(let k=w*337;k<N;k++)mask[k]=once[k];
 const rows=2*w+2,links=new Map(),points=new Map(),level=.5;
 function connect(a,b){if(!links.has(a))links.set(a,[]);if(!links.has(b))links.set(b,[]);links.get(a).push(b);links.get(b).push(a)}
 function point(key,x,y,a,b,dx,dy){if(!points.has(key)){let t=(level-a)/(b-a);points.set(key,new V(x+t*dx,y+t*dy))}return key}
 for(let y=0;y<h-1;y++)for(let x=0;x<w-1;x++){
   const k=y*w+x,A=mask[k],B=mask[k+1],C=mask[k+w+1],D=mask[k+w],a=A>=level,b=B>=level,c=C>=level,d=D>=level;
   if(a===b&&b===c&&c===d)continue;
   const origin=(2*y)*rows+2*x,edges=[];
   if(a!==b)edges.push(point(origin+1,x,y,A,B,1,0));
   if(b!==c)edges.push(point(origin+2+rows,x+1,y,B,C,0,1));
   if(c!==d)edges.push(point(origin+1+2*rows,x,y+1,D,C,1,0));
   if(d!==a)edges.push(point(origin+rows,x,y,A,D,0,1));
   if(edges.length===2)connect(...edges);else {connect(edges[0],edges[1]);connect(edges[2],edges[3])}
 }
 const rings=[];
 function simplify(p,tol=.23){
   if(p.length<=2)return p;
   const a=p[0],b=p.at(-1),ab=b.clone().sub(a),len=ab.lengthSq()||1;
   let dist=tol,k=-1;
   for(let i=1;i<p.length-1;i++){
    const v=p[i].clone().sub(a),d=v.sub(ab.clone().multiplyScalar(Math.max(0,Math.min(1,v.dot(ab)/len)))).length();
    if(d>dist){k=i;dist=d}
   }
   return k<0?[a,b]:[...simplify(p.slice(0,k+1),tol).slice(0,-1),...simplify(p.slice(k),tol)];
 }
 while(links.size){
   let key=links.keys().next().value,ring=[];
   while(links.has(key)){const next=links.get(key).find(v=>links.has(v));links.delete(key);ring.push(points.get(key));key=next}
   if(ring.length<12)continue;
   let outline=simplify(ring),area=Math.abs(T.ShapeUtils.area(outline));
   if(area<(index<2?12:24))continue;
   // Subdivision rounds the small raster stairs while preserving the source's emblem features.
   const smooth=[];for(let k=0;k<outline.length;k++){
     const p=outline[k],q=outline[(k+1)%outline.length];
     smooth.push(p.clone().multiplyScalar(.8).addScaledVector(q,.2),p.clone().multiplyScalar(.2).addScaledVector(q,.8));
   }
   rings.push({outline:smooth,area,depth:0,holes:[]});
 }
 function contains(r,p){let hit=false;for(let i=0,k=r.length-1;i<r.length;k=i++){const a=r[i],b=r[k];if((a.y>p.y)!==(b.y>p.y)&&p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x)hit=!hit}return hit}
 rings.sort((a,b)=>b.area-a.area);
 for(let i=0;i<rings.length;i++){let r=rings[i];for(let k=i-1;k>=0;k--){let p=rings[k];if(contains(p.outline,r.outline[0])){r.depth=p.depth+1;if(r.depth%2)p.holes.push(r.outline);break}}}
 const all=rings.flatMap(r=>r.outline),box=new T.Box2().setFromPoints(all),center=box.getCenter(new V());
 const scale=1.012/Math.max(...all.map(p=>p.distanceTo(center))),theta=[.226,.085,-.089,-.238][index],xyz=[],uv=[],tri=[];
 for(const {outline,depth,holes} of rings){
   if(depth%2)continue;
   const off=xyz.length/3,faces=T.ShapeUtils.triangulateShape(outline,holes);
   for(const p of outline.concat(holes.flat())){const X=(p.x-center.x)*scale,Y=(center.y-p.y)*scale;xyz.push(X*Math.cos(theta)-Y*Math.sin(theta),Y*Math.cos(theta)+X*Math.sin(theta),0);uv.push(p.x/w,p.y/h)}
   for(const [a,b,c]of faces)tri.push(off+a,off+c,off+b);
 }
 console.log('Clean badge',index+1,rings.length,xyz.length/3,'vertices');
 const material=index<2?texture('Vote_Print_'+(index+1),raw,false):mat('Vote_Ink_'+(index+1),0x383d47,.76,0);
 const crest=art('Ballot_Crest_'+index,material,xyz,uv,tri);
 if(index<2){
  const edgeXYZ=[],edgeUV=[],edgeTri=[];
  function vertex(p){
    const X=(p.x-center.x)*scale,Y=(center.y-p.y)*scale;
    edgeXYZ.push(X*Math.cos(theta)-Y*Math.sin(theta),Y*Math.cos(theta)+X*Math.sin(theta),.0008);
    edgeUV.push(0,0);
  }
  for(const {outline:r,depth}of rings){
    if(depth)continue;const ccw=T.ShapeUtils.area(r)>0?1:-1;
    for(let k=0;k<r.length;k++){
      const p=r[k],next=r[(k+1)%r.length],prev=r[(k+r.length-1)%r.length],t=next.clone().sub(prev).normalize();
      const normal=new V(-t.y*ccw,t.x*ccw);
      vertex(p.clone().addScaledVector(normal,-.12));vertex(p.clone().addScaledVector(normal,2.25));
      const a=edgeXYZ.length/3-2,b=(k===r.length-1?a-2*k:a+2);
      edgeTri.push(a,b,a+1,a+1,b,b+1);
    }
  }
  const ink=mat('Vote_Edge_'+(index+1),index?0x2a2d34:0x19222e,.76,0);
  j.materials[ink].doubleSided=true;
  const edge=art('Contour_'+index,ink,edgeXYZ,edgeUV,edgeTri);
  j.meshes[crest].primitives.push(...j.meshes[edge].primitives);j.meshes.pop();
 }
 return crest;
};

