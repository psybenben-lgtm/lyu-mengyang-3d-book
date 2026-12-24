import * as T from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { makeBalloon,samples } from './balloon.js';
const $=s=>document.querySelector('#'+s);
const stage=$('stage'),small=$('comparison');
const renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
stage.prepend(renderer.domElement);
const check=new T.WebGLRenderer({canvas:small,alpha:true,antialias:true,preserveDrawingBuffer:true});
check.autoClear=false;
const scene=new T.Scene(), pair=new T.Scene();
function light(s){
  s.add(new T.HemisphereLight(0xFFFDF9,0xE6D7BE,1.24));
  for(const [hex,i,x,y,z] of [[0xfff6e5,1.66,-16,32,22],[0xeef5ff,.42,16,16,-12],[0xffead0,.34,8,14,-22]]){
    const l=new T.DirectionalLight(hex,i);l.position.set(x,y,z);s.add(l);
  }
}
light(scene);light(pair);
const view=new T.OrthographicCamera(-2,2,2,-2,.1,64);
const tinyCam=view.clone();tinyCam.position.z=7;tinyCam.updateMatrixWorld();
const subject=makeBalloon(samples[0]),close=makeBalloon(samples[0]),far=makeBalloon(samples[0]);
const all=[subject,close,far];
scene.add(subject.group);pair.add(close.group,far.group);
const sky=new T.Group();scene.add(sky);
const geo=new T.SphereGeometry(1,30,20);
function puff(x,y,z,w,h,c) {
  const obj=new T.Mesh(geo,new T.MeshStandardMaterial({color:c,roughness:.96}));
  obj.position.set(x,y,z);obj.scale.set(w,h,Math.min(h,.52));sky.add(obj);
}
function cloud(x,y,size){
  for(const [a,b,w,h] of [[0,0,.83,.18],[-.42,.095,.31,.24],[-.08,.18,.38,.34],[.34,.10,.32,.23]]){
    puff(x+a*size,y+b*size,-2,w*size,h*size,0xfff9eb);
  }
}
cloud(-1.97,.61,.79);cloud(2.07,.96,.68);
puff(-2.4,-2.65,-2.8,3.9,1.45,0xc0d59d);
puff(2.3,-2.44,-2.4,3.1,1.16,0xb0c992);
puff(0,-2.96,-2,5.7,1.53,0xd4de97);
for(const [x,y,s] of [[-1.69,-1.37,.61],[1.36,-1.47,.45],[1.61,-1.49,.31]]){
  const trunk=new T.Mesh(new T.CylinderGeometry(.059*s,.08*s,.61*s,10),new T.MeshStandardMaterial({color:'#af8059'}));
  trunk.position.set(x,y+s*.18,-1.65);sky.add(trunk);
  for (const [u,v,r] of [[-.17,.58,.218],[.19,.53,.2],[0,.665,.29]]){
    puff(x+s*u,y+s*v,-1.65,s*r,s*r*1.05,'#91b87b');
  }
}
const rope=new T.Mesh(new T.CylinderGeometry(.009,.009,1,7),new T.MeshStandardMaterial({color:'#c19767'}));
scene.add(rope);
let facing=true,yaw=0,pitch=0,turn=null,idx=0,task=Promise.all(all.map(x=>x.ready));
let y0=-.23;
function draw(){
  view.position.set(0,0,8);
  view.quaternion.setFromEuler(new T.Euler(-pitch,yaw,0,'YXZ'));
  view.position.applyQuaternion(view.quaternion);
  view.position.add(new T.Vector3(0,y0,0).applyQuaternion(view.quaternion));
  view.updateMatrixWorld();
  sky.quaternion.copy(view.quaternion);
  if(facing)subject.faceCamera(view);
  else {subject.head.quaternion.identity();}
  const pt=new T.Vector3(0,-1.6,0).applyQuaternion(subject.head.quaternion);
  const end=new T.Vector3(0,-5,0);
  rope.position.lerpVectors(pt,end,.5);
  rope.scale.y=pt.distanceTo(end);
  rope.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),pt.sub(end).normalize());
  renderer.render(scene,view);
}
function compare(){
  const w=small.clientWidth,h=small.clientHeight;
  tinyCam.left=-w/2;tinyCam.right=w/2;tinyCam.top=h/2;tinyCam.bottom=-h/2;
  tinyCam.updateProjectionMatrix();
  close.group.position.set(-w*.20,16,0);far.group.position.set(w*.295,9,0);
  close.group.scale.setScalar(66);far.group.scale.setScalar(38);
  tinyCam.position.z=320;tinyCam.far=640;tinyCam.updateProjectionMatrix();tinyCam.updateMatrixWorld();
  close.faceCamera(tinyCam);far.faceCamera(tinyCam);
  check.clear();check.render(pair,tinyCam);
}
function size(){
  const w=stage.clientWidth,h=stage.clientHeight,aspect=w/h;

  renderer.setPixelRatio(Math.min(2,devicePixelRatio)); renderer.setSize(w,h,false);
  check.setPixelRatio(Math.min(2,devicePixelRatio));check.setSize(small.clientWidth,small.clientHeight,false);
  const half=Math.max(1.91,1.42/aspect,1.42*h/Math.max(220,h-122));
  view.left=-half*aspect;view.right=half*aspect;view.top=half;view.bottom=-half;view.updateProjectionMatrix();
  sky.scale.setScalar(half/1.91);
  draw();compare();
}
function replace(){
  const t=$('title').value,s=$('subtitle').value;
  task=Promise.all(all.map(m=>m.setText(t,s)));
  draw();compare();
  task.then(()=>{draw();compare()});
}
function preset(k){
  idx=k;
  const item=samples[k];
  $('title').value=item.title;$('subtitle').value=item.subtitle;
  [...$('presets').children].forEach((el,j)=>el.setAttribute('aria-pressed',String(j===k)));
  all.forEach(m=>m.setColor(item.color));replace();
}
samples.forEach((v,i)=>{
  const button=document.createElement('button');
  button.setAttribute('aria-label',v.title);button.title=v.title;button.style.setProperty('--swatch',v.color);
  button.setAttribute('aria-pressed',String(!i));button.onclick=()=>preset(i);
  $('presets').appendChild(button);
});
for(const key of ['title','subtitle']) $(key).addEventListener('input',e=>{if(!e.isComposing)replace()});
for(const key of ['title','subtitle']) $(key).addEventListener('compositionend',replace);
function setMode(next){
  facing=next;
  $('face').setAttribute('aria-pressed',String(next));
  $('orbit').setAttribute('aria-pressed',String(!next));
  $('hint').textContent=next?'拖动转动视角，字牌始终朝向你':'拖动查看侧面和背面';
  draw();
}
$('face').onclick=()=>setMode(true);
$('orbit').onclick=()=>{if(!yaw)yaw=.7;setMode(false)};
$('reset').onclick=()=>{pitch=yaw=0;draw()};
const surface=renderer.domElement;
surface.onpointerdown=e=>{
  turn={x:e.clientX,y:e.clientY,yaw,pitch};
  surface.setPointerCapture(e.pointerId);
};
surface.onpointermove=e=>{
  if(!turn)return;
  yaw=turn.yaw+(turn.x-e.clientX)*.012;
  pitch=T.MathUtils.clamp(turn.pitch+(e.clientY-turn.y)*.009,-.39,.75);
  draw();
};
surface.onlostpointercapture=surface.onpointerup=()=>turn=null;
$('save').onclick=async()=>{
  $('save').disabled=true;
  let exportBall;
  try{
    await task;
    exportBall=makeBalloon({title:$('title').value,subtitle:$('subtitle').value,color:samples[idx].color});
    await exportBall.ready;
    const glb=await new GLTFExporter().parseAsync(exportBall.group,{binary:true});
    const link=document.createElement('a');
    link.href=URL.createObjectURL(new Blob([glb],{type:'model/gltf-binary'}));
    link.download='气球路标_'+($('title').value.trim()||'10TH')+'.glb';link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),1e4);
  }finally{exportBall?.dispose();$('save').disabled=false;}
};
const ro=new ResizeObserver(size);ro.observe(stage);ro.observe(small);
size();task.then(()=>{draw();compare();document.body.dataset.ready='yes'});

