const assert=require('node:assert/strict'),fs=require('node:fs')
function read(p){
 const b=fs.readFileSync(p),size=b.readUInt32LE(12),j=JSON.parse(b.toString('utf8',20,20+size))
 assert.equal(b.length,b.readUInt32LE(8));assert.equal(b.length,size+28+j.buffers[0].byteLength)
 assert(!j.buffers[0].uri&&j.images.every(i=>!i.uri))
 const view=id=>{const v=j.bufferViews[id],s=(v.byteOffset||0)+28+size;assert.ok(s+v.byteLength<=b.length);return b.subarray(s,s+v.byteLength)}
 const acc=id=>view(j.accessors[id].bufferView)
 for(const a of j.accessors){
  const n={VEC2:2,VEC3:3,VEC4:4,SCALAR:1}[a.type],v=view(a.bufferView);
  for(let k of ['min','max'])if(a[k])assert(a[k].length===n&&a[k].every(Number.isFinite))
  assert(v.length>=a.count*n*({5121:1,5123:2,5125:4,5126:4}[a.componentType]))
 }
 for(const m of j.meshes)for(const p of m.primitives){const ix=j.accessors[p.indices],n=j.accessors[p.attributes.POSITION].count;
  const v=acc(p.indices),step=({5121:1,5123:2,5125:4})[ix.componentType];
  assert.equal(ix.count%3,0)
  for(let i=0;i<ix.count;i++)assert(v.readUIntLE(i*step+(ix.byteOffset||0),step)<n)
 }
 return {j,view,acc}
}
const src=read('../../新logo与品牌区.glb'),out=read('../新logo与品牌区_悬浮立柱版.glb')
assert.deepEqual(out.j.nodes.slice(0,11),src.j.nodes.slice(0,11))
for(let k=0;k<7;k++){
 const a=src.j.meshes[k],b=out.j.meshes[k];assert.equal(a.primitives.length,b.primitives.length);
 a.primitives.forEach((prim,i)=>{const p=b.primitives[i];for(const k in p.attributes)assert.equal(src.acc(prim.attributes[k]).compare(out.acc(p.attributes[k])),0)
 assert.equal(src.acc(prim.indices).compare(out.acc(p.indices)),0);assert.deepEqual(src.j.materials[prim.material],out.j.materials[p.material])})
}
assert.equal(out.j.images.length,9)
for(let k=0;k<9;k++)assert.equal(src.view(src.j.images[k].bufferView).compare(out.view(out.j.images[k].bufferView)),0)
src.j.animations.forEach((a,i)=>{const b=out.j.animations[i];assert.equal(a.name,b.name);assert.deepEqual(a.channels,b.channels.slice(0,a.channels.length))
 for(const key of ['input','output'])a.samplers.forEach((s,k)=>assert.equal(src.acc(s[key]).compare(out.acc(b.samplers[k][key])),0))})
console.log('PASS: self-contained GLB, all indices valid, matching front nodes, geometry, original materials, 9 image buffers and original 6 clips.');
