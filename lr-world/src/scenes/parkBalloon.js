// 场景和离线预览共用。所有尺寸以球半径为单位，镜头距离只影响投影，不改变字牌布局。
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

const TAU = Math.PI*2;
const cream = '#fff4d9', gold = '#ffcd59';
const clay = () => new T.MeshStandardMaterial({ vertexColors:true, roughness:.87 });
const ink = '#415b79';
const faceFont = '"975Maru SC", "PingFang SC", "Microsoft YaHei", sans-serif';

function part(group, geo, color, x=0, y=0, z=0) {
  const mesh = new T.Mesh(geo, null);
  mesh.userData.tint = color;
  mesh.position.set(x,y,z);
  group.add(mesh);
  return mesh;
}
// Bake the non-moving trim together so each balloon takes just a few draws.
function join(g, name, material=clay()) {
  const pieces = g.children.map(m => {
    m.updateMatrix();
    const geo = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
    geo.applyMatrix4(m.matrix);
    geo.deleteAttribute('uv');
    if (!geo.attributes.color) {
      const c = new T.Color(m.userData.tint), a = new Float32Array(geo.attributes.position.count*3);
      for (let i=0;i<a.length;i+=3) c.toArray(a,i);
      geo.setAttribute('color',new T.BufferAttribute(a,3));
    }
    m.geometry.dispose();
    return geo;
  });
  const result = new T.Mesh(mergeVertices(mergeGeometries(pieces)),material);
  pieces.forEach(g => g.dispose());
  result.name=name;
  return result;
}

function envelope(color) {
  const nx=80, ny=24, xyz=[], indices=[], cols=[];
  const base=new T.Color(color), glow=new T.Color('#fff1c2');
  for(let j=0;j<=ny;j++){
    const t=(j/ny-.5)*Math.PI, s=Math.sin(t);
    for(let i=0;i<nx;i++){
      const a=i*TAU/nx, rib=.5+.5*Math.cos(10*a);
      const r=Math.cos(t)*(1+.115*s)*(1-.041*Math.pow(1-rib,2)*Math.cos(t));
      xyz.push(r*Math.sin(a),1.135*s,r*Math.cos(a));
      const c=base.clone().lerp(glow,.032*(1-Math.cos(5*a))+.038*(s+1)/2);
      c.multiplyScalar((.9+.1*rib)*(.97+.03*s));
      if(Math.abs(s)<.39) c.multiplyScalar(.84);
      cols.push(c.r,c.g,c.b);
      if(j<ny){
        const b=j*nx+i,k=j*nx+(i+1)%nx;
        indices.push(b,k,b+nx,k,k+nx,b+nx);
      }
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(cols,3));
  geo.setIndex(indices); geo.computeVertexNormals();
  return geo;
}
function star() {
  const shape = new T.Shape();
  for (let i=0;i<10;i++) {
    const a=i*TAU/10,r=i%2 ? .089 : .166;
    shape[i?'lineTo':'moveTo'](-r*Math.sin(a),r*Math.cos(a));
  }
  shape.closePath();
  const g = new T.ExtrudeGeometry(shape,{depth:.028,bevelSize:.022,bevelThickness:.024,bevelSegments:3});
  g.center();
  return g;
}
function shell(color) {
  const g = new T.Group();
  part(g,envelope(color),color);
  const p = [[.915,-.245],[.955,-.224],[.993,-.17],[1.024,.025],[1.025,.205],[1.019,.24],[.976,.254],[.948,.23]];
  part(g,new T.LatheGeometry(p.map(([x,y])=>new T.Vector2(x,y)),64),cream);
  for(const [r,y] of [[.984,-.19],[1.02,.217]]) {
    part(g,new T.TorusGeometry(r,.022,6,56),'#ffe3a4',0,y).rotation.x=Math.PI/2;
  }
  // The enamel star sits on the front gore.
  part(g,star(),gold,0,.739,.843).rotation.x=-.52;
  for(const s of [-1,1]) {
    const tick=part(g,new T.CapsuleGeometry(.022,.075,3,8),cream,s*.283,.703,.775);
    tick.rotation.set(-.56,s*.35,-s*1.14);
    tick.scale.z=1.65;
    const dot=part(g,new T.SphereGeometry(.026,10,8),cream,s*.25,.816,.697);
    dot.rotation.set(-.63,s*.35,0);dot.scale.z=1.45;
  }
  part(g,new T.CylinderGeometry(.224,.158,.134,24),'#b97344',0,-1.093);
  part(g,new T.TorusGeometry(.186,.028,8,24),'#ffda88',0,-1.112).rotation.x=Math.PI/2;
  return join(g,'Envelope');
}
function makeBasket(){
  const g=new T.Group();
  for(const x of [-1,1]) for(const z of [-1,1]){
    const a=new T.Vector3(x*.235,-.976,z*.147), b=new T.Vector3(x*.169,-1.394,z*.115);
    const m=part(g,new T.CylinderGeometry(.013,.013,a.distanceTo(b),6),'#98603a');
    m.position.lerpVectors(a,b,.5);
    m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),a.sub(b).normalize());
  }
  const box = (w,h,d,r,c,y)=>part(g,new RoundedBoxGeometry(w,h,d,2,r),c,0,y);
  box(.441,.262,.323,.068,'#d99455',-1.502);
  box(.485,.087,.36,.038,'#ffe1a0',-1.401);
  box(.4,.065,.293,.03,'#b17142',-1.607);
  for(const x of [-.128,.128]) part(g,new RoundedBoxGeometry(.04,.17,.027,1,.013),'#b87843',x,-1.504,.161);
  return join(g,'Basket');
}

// A rounded, slightly convex patch. The outline follows the soft belly while
// the lettering stays almost flat, including at the ends of long titles.
function patch(w,h,d,bulge,back=false) {
  const xy=[],uv=[],ix=[],nx=22,ny=16;
  const radius=Math.min(.168,h*.36);
  for(let j=0;j<=ny;j++){
    const v=(1-Math.cos(Math.PI*j/ny))*.5, y=(v-.5)*h, a=Math.max(0,Math.abs(y)-h/2+radius);
    const hw=w/2-radius+Math.sqrt(Math.max(0,radius*radius-a*a));
    for(let i=0;i<=nx;i++){
      const x=(2*i/nx-1)*hw, u=x/w+.5;
      const z=d-bulge*(.21*x*x+.14*y*y);
      xy.push(x,y,z); uv.push(u,v);
      const k=j*(nx+1)+i;
      if(i<nx&&j<ny) ix.push(k,k+1,k+nx+1,k+1,k+nx+2,k+nx+1);
    }
  }
  if(back) {
    const edge=[];
    for(let i=0;i<nx;i++) edge.push(i);
    for(let j=0;j<ny;j++) edge.push(j*(nx+1)+nx);
    for(let i=nx;i>0;i--) edge.push(ny*(nx+1)+i);
    for(let j=ny;j>0;j--) edge.push(j*(nx+1));
    let prev=edge;
    for(const [inset,dz] of [[.009,-.029],[.034,-.055],[.095,-.149],[.23,-.31]]){
      const next=edge.map(idx=>{
        const k=xy.length/3;
        xy.push(xy[idx*3]*(1-inset),xy[idx*3+1]*(1-inset),xy[idx*3+2]+dz);
        uv.push(0,0);return k;
      });
      prev.forEach((b,i)=>{const q=(i+1)%prev.length;ix.push(b,next[i],prev[q],prev[q],next[i],next[q]);});
      prev=next;
    }
    for(let i=1;i<prev.length-1;i++) ix.push(prev[0],prev[i+1],prev[i]);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(xy,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setIndex(ix);geo.computeVertexNormals();
  return geo;
}

function paint(canvas, title, subtitle, w, h) {
  const ctx=canvas.getContext('2d');
  const k=canvas.width/w;
  canvas.height=Math.round(h*k);
  ctx.scale(k,k);
  const bg=ctx.createLinearGradient(0,0,0,h);
  bg.addColorStop(0,'#fffbed');bg.addColorStop(.77,'#fff5de');bg.addColorStop(1,'#ffedc9');
  ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
  function line(text, y, size, limit, color, tracking) {
    const items=Array.from(text);
    // Use the same rounded typeface for Latin, numbers and Han characters.
    // Measure the whole line by script so each script retains a common baseline.
    function metrics(sample, em) {
      ctx.font='400 '+(em*k)+'px '+faceFont;
      const m=ctx.measureText(sample);
      return {font:ctx.font, dy:(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2};
    }
    const latin=metrics('0TH',size*1.06), han=metrics('星光中心',size);
    const letters=items.map(ch=>{
      const {font,dy}=/[A-Za-z0-9]/.test(ch)?latin:han;
      ctx.font=font;
      return {ch,font,dy,dx:ch===' '?size*.225:ctx.measureText(ch).width/k};
    });
    const width=letters.reduce((n,v)=>n+v.dx+tracking,-tracking);
    const scale=Math.min(1,limit/width);
    ctx.save();
    ctx.translate(w/2,y);
    ctx.scale(scale/k,Math.min(1,scale*1.14)/k);
    ctx.fillStyle=color;
    let x=-width/2;
    for (const v of letters) {
      ctx.font=v.font;
      ctx.fillText(v.ch,x*k,v.dy);
      x+=v.dx+tracking;
    }
    ctx.restore();
    return width*scale;
  }
  if (subtitle) {
    line(title,h*.34,.319,w-.324,ink,.009);
    const sw=line(subtitle,h*.727,.205,w-.405,'#865d41',.015);
    for (const s of [-1,1]) {
      ctx.fillStyle='#d89964';
      ctx.beginPath();
      ctx.roundRect(w/2+s*(sw/2+.098)-.04,h*.726-.012,.08,.024,.012);
      ctx.fill();
    }
  } else {
    line(title,h*.5,.35,w-.29,ink,.015);
  }
}

export function makeBalloon({ title, subtitle='', color }) {
  const group=new T.Group(), head=new T.Group(), badge=new T.Group();
  group.name='ParkBalloon';
  head.name='Facing';
  badge.name='Nameplate';
  let body=shell(color);
  body.castShadow=true;
  const basket=makeBasket();
  head.add(body,badge,basket);
  group.add(head);

  const canvas=document.createElement('canvas');
  canvas.width=768;
  const tex=new T.CanvasTexture(canvas);
  tex.colorSpace=T.SRGBColorSpace;
  tex.minFilter=T.LinearMipmapLinearFilter;
  const paper=new T.MeshBasicMaterial({map:tex,toneMapped:false});
  paper.name='ReplaceableLettering';
  // A small mip bias keeps the strokes crisp in the distance.
  paper.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',
      T.ShaderChunk.map_fragment.replace('texture2D( map, vMapUv )','texture2D( map, vMapUv, -0.55 )'));
  };
  const border=new T.MeshStandardMaterial({color:'#ffdc9b',roughness:.88});
  const rim=new T.Mesh(undefined,border), front=new T.Mesh(undefined,paper);
  rim.name='PipedEdge';
  front.name='Lettering';
  rim.userData.noShadow=front.userData.noShadow=true;
  badge.add(rim,front);
  let twoLines, rev=0;
  function typeset() {
    const two=Boolean(subtitle);
    const w=two?1.668:1.596, h=two ? .768 : .544;
    if (two!==twoLines) {
      twoLines=two;
      rim.geometry.dispose();
      front.geometry.dispose();
      rim.geometry=patch(w+.062,h+.064,1.045,1,true);
      front.geometry=patch(w,h,1.052,1);
      tex.dispose(); // Canvas height changes with the number of lines.
    }
    paint(canvas,title,subtitle,w,h);
    tex.needsUpdate=true;
  }
  function setText(t,s='') {
    title=t.trim()||'10TH';
    subtitle=s.trim();
    group.userData.balloonText=[title,subtitle];
    const n=++rev;
    const glyphs=title+subtitle+'0TH星光中心';
    const font='400 96px "975Maru SC"';
    typeset();
    if (!document.fonts || document.fonts.check(font,glyphs)) return Promise.resolve();
    return document.fonts.load(font,glyphs).then(()=>{
      if(n===rev) typeset();
    }).catch(()=>{}); // Keep the system font fallback on offline devices.
  }
  function setColor(c) {
    if(c===color) return;
    head.remove(body);
    body.geometry.dispose();
    body.material.dispose();
    color=c;
    body=shell(c);
    body.castShadow=true;
    head.add(body);
  }
  const center=new T.Vector3(),eye=new T.Vector3(),up=new T.Vector3();
  const mat=new T.Matrix4(),parentQ=new T.Quaternion(),cq=new T.Quaternion();
  function faceCamera(camera) {
    group.getWorldQuaternion(parentQ).invert();
    camera.getWorldQuaternion(cq);
    if(camera.isPerspectiveCamera) {
      group.getWorldPosition(center);
      camera.getWorldPosition(eye);
      up.set(0,1,0).applyQuaternion(cq);
      cq.setFromRotationMatrix(mat.lookAt(eye,center,up));
    }
    head.quaternion.copy(parentQ).multiply(cq);
  }
  function dispose() {
    rev++;
    group.traverse(m=>{if(m.isMesh){m.geometry.dispose();m.material.dispose();}});
    tex.dispose();
    group.removeFromParent();
  }
  const ready=setText(title,subtitle);
  return {group,head,basket,ready,setText,setColor,faceCamera,dispose};
}

// Shared by the perimeter props and the 10TH piece in the studio warehouse.
// Positions below are relative to the existing F2 anchor, so saved transforms still apply.
export function makeTetheredBalloon(label, baseY=2.85, radius=.66) {
  const group=new T.Group();
  const large=radius>.8, baseHeight=large ? .22 : .16;
  const base=new T.Mesh(
    new T.CylinderGeometry(large ? .22 : .16,large ? .28 : .20,baseHeight,12),
    new T.MeshStandardMaterial({color:0x526a58,roughness:.86})
  );
  base.position.y=baseHeight/2;
  const width=large ? .018 : .015;
  const rope=new T.Mesh(new T.CylinderGeometry(width,width,1,6),
    new T.MeshStandardMaterial({color:0xefe5d0,roughness:.88}));
  rope.name='Tether';
  rope.userData.noShadow=true;
  const balloon=makeBalloon(label);
  const bulb=balloon.group;
  bulb.scale.setScalar(radius);
  bulb.position.y=baseY;
  group.add(base,rope,bulb);
  const anchor=new T.Vector3(0,baseHeight*.85,0);
  const vertical=new T.Vector3(0,1,0),top=new T.Vector3();
  group.faceBalloon=camera=>{
    if(camera) balloon.faceCamera(camera);
    top.set(0,-1.59*radius,0).applyQuaternion(balloon.head.quaternion).add(bulb.position);
    rope.position.lerpVectors(anchor,top,.5);
    rope.scale.y=top.distanceTo(anchor);
    rope.quaternion.setFromUnitVectors(vertical,top.sub(anchor).normalize());
  };
  group.faceBalloon();
  group.setBalloonText=balloon.setText;
  return {group,head:bulb};
}

