import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { buildPlushCrowdGeo, HARMONIZED_CROWD_TOPS, makePlushCrowdMaterial } from './chibiFigures.js';

// Each side grows from an open training ground (2021) to three full ranks wrapping the pitch (2026).
// These are miniatures, not reported attendance.
export const banks=[
  {end:1.06, rows:[], filled:0},
  {end:1.35, rows:[9], filled:8},
  {end:1.53, rows:[10,11], filled:16},
  {end:1.76, rows:[13,14], filled:24},
  {end:1.87, rows:[14,15,16], filled:38},
  {end:2.08, rows:[17,19,20], filled:56},
];
export const start=.34;
export function at(a,r=0,y=0){
  // Widen the two back corners so the arc clears both flags and the touchline.
  r+=.29*Math.sin(2*a)**2*Math.max(0,1-r/1.24);
  return [(4.41+r)*Math.sin(a),y,.19-(3.40+r)*Math.cos(a)];
}
const seatGeometry=mergeGeometries([
  new THREE.BoxGeometry(.346,.09,.284).translate(0,.022,0),
  new THREE.BoxGeometry(.344,.218,.070).rotateX(-.18).translate(0,.127,-.129),
]);
const top=HARMONIZED_CROWD_TOPS;
export function createCrowd(parent){
  function instances(geometry,material,n){
    const m=new THREE.InstancedMesh(geometry,material,n);
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    m.castShadow=true;m.receiveShadow=true;
    m.frustumCulled=false;m.count=0;parent.add(m);return m;
  }
  const seats=instances(seatGeometry,new THREE.MeshStandardMaterial({roughness:.88,metalness:0}),112);
  const crowdMat=makePlushCrowdMaterial();
  const casts=top.map((color,i)=>{
    const geo=buildPlushCrowdGeo(['cat','rabbit','dog','bear'][i%4],color,i%3!==1);
    return instances(geo,crowdMat,40);
  });
  const channels=[0xe8cfa0,0x7e9bb5,0xdca08c,0x7891b3,0x6e90a1,0x7a8ca8];
  const tmp=new THREE.Object3D(),color=new THREE.Color();
  const people=[];
  const seatTint=new THREE.Color(),ivory=new THREE.Color(0xf0e6d2);
  const ease=THREE.MathUtils.smoothstep;
  function select(index){
    const {end,rows,filled}=banks[index];
    seats.count=0;people.length=0;seatTint.setHex(channels[index]);
    const total=rows.reduce((sum,n)=>sum+n,0);
    for(const s of [-1,1]){
      let k=0;
      rows.forEach((count,row)=>{
        for(let j=0;j<count;j++,k++){
          const u=(j+.5)/count,a=s*(start+(end-start)*u);
          const [x,y,z]=at(a,row*.409,.59+row*.321);
          const seed=53*k+73*row+(s>0?11:1);
          tmp.position.set(x,y,z);tmp.rotation.set(0,-a,0);
          tmp.scale.set(1,1,1);tmp.updateMatrix();
          seats.setMatrixAt(seats.count,tmp.matrix);
          seats.setColorAt(seats.count++,color.copy(seatTint).lerp(ivory,seed%5===1?.5:.03));
          // A uniformly spaced choice of occupied seats leaves a few visible gaps.
          if(Math.floor((k+1)*filled/total)===Math.floor(k*filled/total))continue;
          const shape=(seed+Math.floor(j/4)+row*3)%casts.length;
          people.push({rank:(37*people.length+15)%112,x,y:y+.06,z,a,mesh:casts[shape],u:(a/end+1)*.5,row,phase:seed*.593,scale:.92+.035*(seed%5)});
        }
      });
    }
    if(seats.count)seats.instanceMatrix.needsUpdate=seats.instanceColor.needsUpdate=true;
  }
  function update(t,reveal,dir,house){
    for(const bin of casts)bin.count=0;
    for(const p of people){
      const across=dir>0?p.u:1-p.u;
      const delay=.09+across*.29+p.row*.067;
      const occupied=house?house.seats:1;
      const admitted=ease(occupied*112-p.rank,0,1);
      const rise=admitted*(reveal===1?1:ease(reveal,delay,delay+.36));
      if(rise<=.001)continue;
      const hop=Math.sin(Math.PI*rise);
      const wave=house?.crest(p.u,p.row)||0;
      const y=.016*Math.sin(t*2.4+p.phase)+wave*(.35+.043*Math.sin(t*9+p.phase));
      tmp.position.set(p.x,p.y+y+.20*hop,p.z);
      tmp.rotation.set(-.10,-p.a*.52+.12*Math.sin(p.phase),.036*Math.sin(t*2+p.phase)+.17*wave);
      tmp.scale.setScalar(p.scale*(rise+.16*hop));tmp.scale.y*=1+hop*.18+.12*wave;
      tmp.updateMatrix();p.mesh.setMatrixAt(p.mesh.count++,tmp.matrix);
    }
    for(const bin of casts)if(bin.count)bin.instanceMatrix.needsUpdate=true;
  }
  return {seats,people,select,update,casts,channels,top};
}
