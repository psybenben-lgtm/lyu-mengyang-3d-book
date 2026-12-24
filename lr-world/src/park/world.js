import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

const cream='#fff3cf', red='#d74b32', deep='#933d2f', blue='#306285', teal='#217372', navy='#234350', gold='#f4ae35', wood='#ad6239', oak='#e8ab62', glass='#50838b', white='#fff9eb'
const pi=Math.PI, both=[-1,1]
export const sites=[
 ['cup','2034 杯赛场',0,-5.6,0,-16,0,15.6,6.4],
 ['album','十年故事馆',-13.9,-5,-6.45,-3.4,.24,10,4.4],
 ['honor','品牌奖杯馆',13.9,-5,6.45,-3.4,-.24,10,4.4],
 ['cards','球星抽卡台',-12.6,6.15,-6.45,8.2,.23,9,3.6],
 ['camp','军工文创营',12.8,6.15,6.45,8.2,-.24,10,3.8],
 ['gate','入园处',0,10.7,0,19.5,0,10,2.6]
]
function surface(w,h,draw){
 const c=document.createElement('canvas');c.width=w;c.height=h
 draw(c.getContext('2d'),w,h)
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4
 return t
}
const plane=new T.PlaneGeometry(),block=new T.BoxGeometry(),sphere=new T.SphereGeometry(.5,16,12)
const shapes=new Map()
function shape(k,f){if(!shapes.has(k))shapes.set(k,f());return shapes.get(k)}
function group(p,x=0,y=0,z=0,a=0){
 const g=new T.Group();g.position.set(x,y,z);g.rotation.y=a;p.add(g);return g
}
function mesh(p,geo,color,x,y,z,w,h,d){
 const m=new T.Mesh(geo,typeof color==='string'?shape(color,()=>new T.MeshStandardMaterial({color,roughness:.94})):color)
 m.position.set(x,y,z);m.scale.set(w,h,d);m.castShadow=m.receiveShadow=true;p.add(m);return m
}
function box(p,c,x,y,z,w,h,d,r=0){
 if(!r)return mesh(p,block,c,x,y,z,w,h,d)
 r=Math.min(w/2,h/2,d/2,r)
 const geo=shape([w,h,d,r].join(),()=>new RoundedBoxGeometry(w,h,d,2,r))
 return mesh(p,geo,c,x,y,z,1,1,1)
}
const ball=(p,c,x,y,z,w,h=w,d=w)=>mesh(p,sphere,c,x,y,z,w,h,d)
function cyl(p,c,x,y,z,r,h,t=1,n=24){
 return mesh(p,shape('c'+t+'-'+n,()=>new T.CylinderGeometry(t,1,1,n)),c,x,y,z,r,h,r)
}
function hoop(p,c,x,y,z,r,b,flat=false){
 const m=mesh(p,shape('t'+b/r,()=>new T.TorusGeometry(1,b/r,8,40)),c,x,y,z,r,r,r)
 if(flat)m.rotation.x=-pi/2;return m
}
function rod(p,c,a,b,r=.04){
 const v=new T.Vector3(...b).sub(new T.Vector3(...a)),center=v.clone().multiplyScalar(.5).add(new T.Vector3(...a))
 const m=cyl(p,c,...center.toArray(),r,v.length(),1,10)
 m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return m
}
function sign(p,text,x,y,z,w,h,ink=cream,bg=null,size=.8){
 const texture=surface(Math.round(160*w/h),160,(a,W,H)=>{
 if(bg){a.fillStyle=bg;a.fillRect(0,0,W,H)}
 a.fillStyle=ink;a.textAlign='center';a.textBaseline='middle';a.font='900 '+(H*size)+'px "Arial Black","Microsoft YaHei",sans-serif';a.fillText(text,W/2,H*.53,W*.96)
 })
 const m=mesh(p,plane,new T.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false}),x,y,z,w,h,1);m.castShadow=false;return m
}
function flag(p,x,y,z,c=red,h=1.45){
 cyl(p,cream,x,y+h/2,z,.043,h);ball(p,gold,x,y+h,z,.13)
 const g=group(p,x,y+h-.29,z,-.25)
 box(g,c,.435,0,0,.86,.48,.06,.03).rotation.z=.07
}
function star(p,c,x,y,z,r){
 const a=new T.Shape()
 for(let i=0;i<=10;i++){let t=i*pi/5,d=i%2?.47:1;a[i?'lineTo':'moveTo'](Math.sin(t)*d,Math.cos(t)*d)}
 return mesh(p,shape('star',()=>new T.ExtrudeGeometry(a,{depth:.06,bevelThickness:.03,bevelSize:.03,bevelSegments:2})),c,x,y,z,r,r,r)
}
function trophy(p,x,y,z,s=1){
 const g=group(p,x,y,z);g.scale.setScalar(s)
 const brass=shape('bronze',()=>new T.MeshStandardMaterial({color:'#f3a122',metalness:.23,roughness:.38}))
 cyl(g,navy,0,.14,0,.88,.28,.88);cyl(g,brass,0,.36,0,.72,.19,.68);cyl(g,brass,0,.73,0,.29,.77,.8)
 ball(g,brass,0,1.54,0,2.15,1.65,2.15);cyl(g,brass,0,1.95,0,1.07,.9,1.05)
 cyl(g,'#b06123',0,2.409,0,1.04,.02);hoop(g,'#ffcf54',0,2.4,0,1.1,.105,true)
 for(const i of both)hoop(g,brass,i*1.03,1.82,0,.56,.12)
 star(g,cream,0,1.79,1.12,.44)
 return g
}
function soccer(p,x,y,z,r){
 const g=group(p,x,y,z);g.scale.setScalar(r)
 ball(g,white,0,0,0,2)
 const geo=shape('pent',()=>new T.CircleGeometry(.325,5))
 for(const v of [[0,1,0],[0,-1,0],...Array.from({length:10},(_,i)=>[.894*Math.sin(i*pi/5),i%2?.447:-.447,.894*Math.cos(i*pi/5)])]){
 const u=new T.Vector3(...v);const m=mesh(g,geo,navy,...u.clone().multiplyScalar(.984).toArray(),1,1,1)
 m.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),u.normalize())
 }
 g.rotation.x=-.28;return g
}
// Collect identical geometry into GPU instances per venue. Moving exhibits stay separate.
function batch(root){
 root.updateWorldMatrix(true,true)
 const inv=root.matrixWorld.clone().invert(),sets=new Map()
 root.traverse(o=>{
 if(!o.isMesh||o.material.transparent||o.material.map)return
 const key=o.geometry.uuid+o.material.uuid
 if(!sets.has(key))sets.set(key,[])
 sets.get(key).push(o)
 })
 for(const rows of sets.values()){
 if(rows.length<2)continue
 const o=rows[0],m=new T.InstancedMesh(o.geometry,o.material,rows.length)
 rows.forEach((a,i)=>{m.setMatrixAt(i,new T.Matrix4().multiplyMatrices(inv,a.matrixWorld));a.removeFromParent()})
 m.castShadow=m.receiveShadow=true;root.add(m)
 }
}
function roof(p,x,y,z,w,h,d,c){
 const ang=Math.atan2(h,w/2),span=Math.hypot(w/2,h)
 const s=new T.Shape();s.moveTo(-w/2,0);s.lineTo(w/2,0);s.lineTo(0,h);s.closePath()
 mesh(p,new T.ExtrudeGeometry(s,{depth:d-.18,bevelEnabled:false}),cream,x,y,z-d/2+.09,1,1,1)
 for(const i of both){
 const g=group(p,x+i*w/4,y+h/2,z);g.rotation.z=-i*ang
 box(g,c,0,0,0,span+.24,.24,d+.35,.08)
 box(g,white,0,-.07,d/2+.18,span+.26,.19,.1,.04)
 for(let j=-3;j<=3;j++)box(g,c,0,.13,j*d/7,span+.18,.075,.09,.03)
 }
}
function windowPane(p,x,y,z,w,h,c=glass){
 box(p,cream,x,y,z,w+.21,h+.2,.16,.05)
 box(p,c,x,y,z+.1,w,h,.08,.04)
 box(p,white,x,y,z+.15,.07,h,.05)
 box(p,white,x,y+.12,z+.15,w,.065,.05)
 box(p,oak,x,y-h/2-.07,z+.16,w+.32,.13,.32,.04)
}
function awning(p,x,y,z,w,d,n,c){
 const g=group(p,x,y,z);g.rotation.x=.27
 for(let i=0;i<n;i++){
 let a=-w/2+(i+.5)*w/n,b=i%2?white:c
 box(g,b,a,0,0,w/n+.013,.16,d,.05)
 box(g,b,a,-.12,d/2,w/n,.43,.14,.07)
 ball(g,b,a,-.285,d/2,w/n,.3,.145)
 }
}
function bunting(p,x,y,z,width,sag){
 const pt=t=>[x+width*(t-.5),y-sag*Math.sin(t*pi),z]
 for(let i=0;i<11;i++){
 rod(p,wood,pt(i/11),pt((i+1)/11),.019)
 let [a,b]=pt((i+.5)/11)
 const m=cyl(p,[red,cream,blue,gold,teal][i%5],a,b-.18,z,.23,.39,0,4);m.rotation.z=pi;m.scale.z=.035
 }
}

function pitch(g){
 const map=surface(1536,896,(a,w,h)=>{
 for(let i=0;i<12;i++){a.fillStyle=i%2?'#61aa65':'#71b56a';a.fillRect(w*i/12,0,w/12,h)}
 a.strokeStyle='#fffee3';a.lineWidth=8
 a.strokeRect(60,60,w-120,h-120);a.beginPath();a.moveTo(w/2,60);a.lineTo(w/2,h-60);a.stroke()
 const circle=(x,y,r)=>{a.beginPath();a.arc(x,y,r,0,2*pi);a.stroke()}
 circle(w/2,h/2,133);circle(w/2,h/2,7)
 for(const i of both){
 const x=i===1?60:w-60
 a.strokeRect(x,203,i*226,h-406);a.strokeRect(x,334,i*88,h-668)
 circle(x+i*156,h/2,6)
 a.beginPath();let t=i>0?0:pi;a.arc(x+i*156,h/2,134,t-1,t+1);a.stroke()
 }
 })
 const grass=mesh(g,plane,new T.MeshStandardMaterial({map}),0,.335,0,12,7,1);grass.rotation.x=-pi/2
}
function stadium(g){
 box(g,'#bc6544',0,.11,0,15.7,.25,10.5,.125)
 box(g,cream,0,.24,0,14.9,.15,9.8,.07)
 box(g,teal,0,.28,0,12.4,.1,7.4)
 pitch(g)
 for(let i of both){
 const x=5.55*i
 for(let j of both){
 rod(g,white,[x,.34,j*.92],[x,1.16,j*.92],.055)
 rod(g,white,[x,1.16,j*.92],[x+.53*i,.34,j*.92],.033)
 }
 rod(g,white,[x,1.16,-.92],[x,1.16,.92],.055)
 for(let j=-5;j<=5;j++)rod(g,cream,[x,1.16,j*.17],[x+.53*i,.34,j*.17],.012)
 for(let j=1;j<=5;j++)rod(g,cream,[x+.1*j*i,1.16-.155*j,-.92],[x+.1*j*i,1.16-.155*j,.92],.012)
 for(const j of both){
 let u=group(g,i*6.42,0,j*4.16,-i*j*.75)
 for(let k=0;k<4;k++)box(u,[red,cream,blue,cream][k],0,.56+k*.32,j*k*.38,2.38,.55,.52,.09)
 }
 const side=group(g,i*6.43,0,0,i*pi/2)
 stand(side,6,1,4)
 const light=group(g,i*7.05,0,-4.34,-i*.35)
 cyl(light,navy,0,2.18,0,.12,4.36,.7);box(light,navy,0,4.43,0,1.69,.99,.26,.11)
 for(let j=-1;j<=1;j++)for(let k of both)ball(light,'#fff5be',j*.49,4.43+k*.213,.145,.34,.34,.12)
 for(let k=0;k<2;k++)flag(g,i*(3.4+1.48*k),3.02,-5.48,k?red:blue,1.15)
 }
 function stand(p,w,i,count){
 for(let k=0;k<count;k++){
 let z=i*k*.436,y=.55+k*.32
 box(p,k%2?blue:'#467da1',0,y,z,w,.49,.56,.06)
 for(let j=0;j<Math.floor(w/.41);j++){
 const u=-w/2+.24+j*.41;if(Math.abs(u)<.21)continue
 box(p,Math.floor(Math.abs(u)/1.65)%2?(k===2?gold:red):k===1?blue:cream,u,y+.246,z,.34,.25,.33,.055)
 }
 }
 box(p,cream,0,.49+.32*count,i*count*.436,w+.13,.51,.19,.065)
 }
 stand(group(g,0,0,-3.81),11.8,-1,5)
 for(let i of both){
 stand(group(g,i*3.7,0,3.95),4.65,1,3)
 for(let k of [1.58,5.76])cyl(g,cream,k*i,1.88,-5.8,.095,3.38)
 let canopy=group(g,3.7*i,3.03,-5.17);canopy.rotation.x=.14
 box(canopy,white,0,0,0,4.55,.23,2.12,.11)
 for(let k=-3;k<=3;k++)box(canopy,k%2?red:'#eb6343',k*.62,.11,0,.625,.12,2,.055)
 box(g,red,i*3.74,.85,5.33,4.75,1.14,.26,.08)
 sign(g,'F O O T B A L L',i*3.74,.93,5.47,3.85,.54,white)
 }
 box(g,navy,0,2.94,-5.42,4.84,2.29,.4,.17);box(g,oak,0,2.94,-5.18,4.55,2.03,.15,.06)
 box(g,navy,0,2.94,-5.06,4.35,1.86,.12,.06)
 box(g,red,0,1.02,5.13,3.14,1.43,.8,.14)
 box(g,navy,0,.84,5.55,2.21,1.11,.05)
 sign(g,'2034  CUP',0,1.63,5.57,2.8,.5)
}
function hall(g){
 box(g,oak,0,.13,0,8.4,.28,5.9,.13)
 box(g,'#cf6340',0,1.55,0,7.72,2.76,4.65,.1)
 box(g,cream,0,.56,0,7.89,.41,4.85,.075)
 for(const i of both){
 const a=group(g,i*2.51,0,0,pi/2)
 roof(a,0,2.92,0,5.21,1.13,3.43,blue)
 for(let j of both)windowPane(g,2.56*i+.605*j,1.72,2.36,.73,1.43,navy)
 box(g,cream,i*3.78,1.71,2.32,.26,2.43,.24)
 box(g,oak,i*2.55,2.74,2.39,2.55,.16,.21)
 }
 box(g,cream,0,2.12,.18,2.95,3.87,5.27,.09)
 roof(g,0,4.02,.17,3.48,1.47,5.66,blue)
 box(g,wood,0,1.36,2.87,1.84,2.17,.17,.085)
 for(let i of both)box(g,glass,.408*i,1.56,2.98,.675,1.47,.08,.038)
 awning(g,0,2.59,3.15,2.6,.94,7,red)
 cyl(g,navy,0,3.88,2.97,.79,.18).rotation.x=pi/2
 cyl(g,white,0,3.88,3.08,.65,.07).rotation.x=pi/2
 for(let j=0;j<12;j++)ball(g,navy,.55*Math.sin(j*pi/6),3.88+.55*Math.cos(j*pi/6),3.13,.066)
 rod(g,navy,[0,3.88,3.14],[-.32,4.08,3.14],.049);rod(g,red,[0,3.88,3.15],[.235,4.26,3.15],.045)
 for(let j=0;j<3;j++)box(g,cream,0,.07+.09*j,3.7-.3*j,3.58-j*.18,.18,.42,.05)
 flag(g,0,5.4,0,red,1.28)
 for(let i of both){
 let p=group(g,i*2.8,0,3.1,-i*.13)
 for(let j=-1;j<=1;j++){
 const b=group(p,j*.49,0,0);b.rotation.z=j*-.1
 const h=[1.41,1.82,1.55][j+1]
 box(b,[teal,red,gold][j+1],0,h/2,0,.46,h,.85,.065)
 for(const k of both)box(b,cream,0,h/2+k*h*.32,.43,.45,.075,.022)
 }
 }
}
function gallery(g){
 for(let i=0;i<3;i++)box(g,i==1?oak:cream,0,.115+i*.21,0,9.32-i*.46,.23,6.36-i*.53,.09)
 box(g,teal,0,2.13,-1.92,8.06,3.27,.5,.16)
 for(let i of both){
 const p=group(g,3.11*i,0,0)
 box(p,cream,0,1.97,-.25,2.21,2.89,4.36,.16)
 box(p,blue,0,1.87,1.96,1.51,2.52,.09)
 for(let j of both){
 cyl(p,white,j*.96,1.97,2.07,.205,2.9,.83)
 for(let y of [.87,3.11])cyl(p,oak,j*.96,y,2.07,.29,.23)
 }
 box(p,teal,0,3.55,-.22,2.76,.43,5,.17)
 box(p,'#45958b',0,3.86,-.22,2.24,.31,4.64,.15)
 sign(p,i===1?'2026':'2017',0,2.17,2.025,1.43,.59)
 star(p,gold,0,1.49,2.1,.32)
 flag(p,0,4,-.9,red,1.37)
 }
 box(g,cream,0,3.81,-1.99,5.23,.51,.7,.12)
 cyl(g,red,0,.87,.65,1.87,.49);cyl(g,cream,0,1.16,.65,1.72,.16)
 trophy(g,0,1.24,.65,1.43)
}
function shop(g){
 box(g,oak,0,.16,0,7.23,.34,4.9,.15)
 box(g,teal,0,1.51,0,6.65,2.59,4.5,.25)
 box(g,navy,0,1.86,2.22,5.79,1.54,.13)
 box(g,cream,0,1.18,2.44,6.25,.21,.78,.1)
 for(let j=-3;j<=3;j++){
 const card=group(g,j*.717,1.68,2.39);card.rotation.x=-.22
 box(card,white,0,0,0,.62,.83,.08,.04)
 box(card,[red,blue,gold][(j+3)%3],0,.02,.045,.53,.68,.035)
 star(card,cream,0,.02,.074,.2)
 }
 box(g,cream,0,2.87,0,7.16,.49,4.97,.22)
 box(g,red,0,3.15,0,6.92,.43,4.74,.2)
 awning(g,0,2.9,2.45,7.13,1.6,13,red)
 for(let i of both){
 const p=group(g,i*1.26,4.16,0);p.rotation.z=-i*.34
 box(p,cream,0,0,0,2.02,2.73,.23,.11)
 box(p,i<0?blue:gold,0,0,.126,1.76,2.43,.07,.035)
 star(p,white,0,.44,.2,.57)
 }
 soccer(g,0,4.25,.88,1.37)
 sign(g,'S T A R   C A R D S',0,.758,2.27,4,.5)
 for(let i of both){
 const p=group(g,i*3.45,0,2.34)
 cyl(p,wood,0,.49,0,.42,.98,1.15)
 ball(p,'#7eaa4b',0,1.25,0,1.31,1.23,1.31)
 }
}
function shirt(g,x,y,z,c,n){
 const p=group(g,x,y,z)
 box(p,c,0,0,0,1.24,1.6,.24,.11)
 for(const i of both){
 box(p,c,i*.74,.42,0,.67,.62,.23,.09).rotation.z=-i*.49
 box(p,cream,i*.95,.29,0,.105,.62,.24,.045).rotation.z=-i*.49
 }
 ball(p,cream,0,.76,0,.6,.21,.29)
 sign(p,n,0,0,.134,.9,.75)
}
function tent(g){
 const sage='#638451',tan='#dfac64'
 box(g,wood,0,.13,0,8.5,.31,5.98,.13)
 box(g,sage,0,1.42,-.48,7.52,2.46,4.42,.13)
 roof(g,0,2.6,-.04,8.76,2.53,6.22,sage)
 box(g,navy,0,1.43,1.79,6.66,2.32,.12)
 for(let i of both){
 box(g,tan,i*3.38,1.55,2.33,.77,2.78,1.26,.16).rotation.z=-i*.14
 cyl(g,wood,i*3.97,1.56,2.88,.093,3)
 rod(g,cream,[i*4.16,2.69,2.71],[i*5,.09,3.51])
 shirt(g,i*1.19,1.52,2.22,i>0?red:sage,i>0?'10':'07')
 }
 box(g,teal,0,3.53,3.08,2.65,.96,.19,.09)
 star(g,gold,0,3.51,3.22,.37)
 for(const i of both)box(g,cream,i*.79,3.51,3.19,.57,.086,.045)
 bunting(g,0,2.99,3.22,8,.56)
 flag(g,0,5.04,-.5,gold,1.14)
 for(let j=0;j<2;j++){
 let p=group(g,3.29+j*.33,.46+j*.75,3.31,j*.24)
 box(p,oak,0,0,0,1.34,.83,1.04,.06)
 for(let i of both)box(p,wood,i*.43,0,0,.115,.84,1.08)
 }
}
function entrance(g){
 for(let i of both){
 let p=group(g,i*3.55,0,0)
 box(p,red,0,1.16,0,2.19,2.31,2.16,.16)
 box(p,cream,0,.32,0,2.34,.54,2.26,.09)
 windowPane(p,0,1.53,1.1,1.48,1.17,navy)
 box(p,blue,0,2.38,0,2.6,.37,2.55,.16)
 box(p,blue,0,2.63,0,2.06,.29,2.05,.12)
 awning(p,0,2.28,1.22,2.49,.88,7,red)
 flag(p,0,2.73,0,red,1.44)
 box(g,cream,i*2.22,1.67,0,.63,3.34,1.42,.08)
 box(g,oak,i*2.22,.45,0,.87,.89,1.64,.07)
 }
 const arc=(r,h,z,c)=>{
 let s=new T.Shape();s.moveTo(-2.51,2.51);s.quadraticCurveTo(0,2.51+r,2.51,2.51);s.lineTo(2.51,2.51+h);s.quadraticCurveTo(0,2.51+h+r,-2.51,2.51+h);s.closePath()
 mesh(g,new T.ExtrudeGeometry(s,{depth:z,bevelThickness:.08,bevelSize:.08,bevelSegments:3}),c,0,0,-z/2,1,1,1)
 }
 arc(1.63,1.21,1.31,cream)
 box(g,red,0,3.79,.72,5.43,1.11,.24,.12)
 sign(g,'足 球 小 将',0,3.78,.862,4.82,.96,cream)
 soccer(g,0,4.68,0,.71)
}

function landscape(parent,portrait,points){
 let seed=433
 const random=()=>((seed=seed*16807%2147483647)/2147483647)
 const trees=group(parent)
 const map=surface(3072,3072,(a,w,h)=>{
 a.translate(w/2,h/2);a.scale(w/88,h/88)
 function oval(x,z,u,v,c){
 a.fillStyle=c;a.beginPath();a.ellipse(x,z,u,v,0,0,pi*2);a.fill()
 }
 function shade(x,z,r,v){
 a.save();a.translate(x,z);a.scale(r,v)
 const d=a.createRadialGradient(0,0,.09,0,0,1)
 d.addColorStop(0,'#41341877');d.addColorStop(.64,'#49391940');d.addColorStop(1,'#40391c00')
 oval(0,0,1,1,d);a.restore()
 }
 a.fillStyle='#a3c971';a.fillRect(-45,-45,90,90)
 for(let i=0;i<200;i++)oval(random()*80-40,random()*80-40,random()*6+2,random()*5+2,i%3?'#f8de7215':'#26875416')
 for(let j=-16;j<=16;j++){
 a.save();a.translate(0,3*j);a.rotate(-.29)
 a.fillStyle='#fff9c510';a.fillRect(-55,0,110,1.54);a.restore()
 }
 const z=portrait?1.9:4.85
 const path=new Path2D()
 path.moveTo(0,36);path.lineTo(0,points.cup.z)
 for(const i of both){
 const x=points[i>0?'camp':'cards'].x,b=points.cards.z,d=points.honor.z
 path.moveTo(0,z);path.bezierCurveTo(x*.59,z,x*.57,b+1.2,x,b+1.2)
 path.moveTo(0,z);path.bezierCurveTo(x*.58,z,x*.5,d+2,x,d+2)
 if(!portrait){path.moveTo(x,b);path.quadraticCurveTo(x*1.23,z,x,d);path.lineTo(0,d)}
 }
 for(const [size,c] of [[2.96,'#86b361'],[2.73,'#fff2c3'],[2.46,'#eec888']]){
 a.lineWidth=size;a.strokeStyle=c;a.lineJoin='round';a.stroke(path)
 }
 for(const [id,p] of Object.entries(points)){
 const [x,b]=[p.x,p.z],r=id==='cup'?9.3:id==='gate'?6:5.74,v=id==='cup'?6.43:id==='gate'?3.58:4.6
 a.save();a.translate(x,b);a.rotate(-p.angle)
 for(const [k,c] of [[.31,'#fff0c3'],[.14,'#dbac74'],[0,id==='camp'?'#e7bb79':'#f7d697']]){
 a.fillStyle=c;a.beginPath();a.roundRect(-r-k,-v-k,r*2+2*k,v*2+2*k,id==='cup'?3.8:v);a.fill()
 }
 shade(.2,.25,r*1.09,v*1.09);shade(0,0,r,v)
 a.restore()
 }
 oval(0,z,3,3,'#ffedbd');oval(0,z,2.75,2.75,'#db9769')
 oval(0,z,2.46,2.46,'#f4d89c');oval(0,z,1.95,1.95,'#fff0c5')
 a.save();a.translate(0,z);a.rotate(.23)
 for(let j=0;j<10;j++){const u=j*pi/5,r=j%2?.74:1.59;if(!j)a.beginPath();a.lineTo(Math.sin(u)*r,-Math.cos(u)*r)}
 a.fillStyle='#d7915b';a.fill();a.restore()
 function tree(x,b,s,c=0){
 const g=group(trees,x,0,b);g.scale.setScalar(s)
 shade(x+.33*s,b,2*s,1.27*s)
 const color=['#569458','#78ac4a','#427f59','#99b942','#ebaa39'][c]
 cyl(g,wood,0,.86,0,.22,1.72,.72,9)
 if(c===2){
 for(let i=0;i<3;i++)cyl(g,color,0,1.55+i*.69,0,1.06-.16*i,1.74,.09,12)
 }else{
 ball(g,color,0,2,0,2.16,2.51,2.18)
 ball(g,color,-.62,1.73,.19,1.56,1.69,1.69);ball(g,color,.58,1.91,.15,1.6,1.95,1.62)
 }
 }
 const xEdge=portrait?12.9:21.2,zEdge=portrait?26:15.2
 for(const i of both){
 for(let j=-zEdge;j<zEdge+3;j+=1.98){
 tree(i*(xEdge+random()*2.5),j,.85+random()*.69,Math.floor(random()*4))
 if(random()>.45)tree(i*(xEdge+4.3),j,1.43,2)
 }
 for(let j=-xEdge-1;j<=xEdge;j+=1.86){
 if(i>0&&Math.abs(j)<3.7)continue
 tree(j,i*(zEdge+random()*3),.73+random()*.76,Math.floor(random()*4))
 }
 if(!portrait){
 for(let j=0;j<7;j++)tree(i*(10+j*1.68),-10-random()*3,.64+random()*.7,[2,1,0,1,4,0,2][j])
 for(const [x,b,s,c] of [[17.7,1.59,.97,1],[19.2,2.75,1.2,2],[10.1,1.22,.69,3],[8.56,2,.54,1],[6.2,9.67,.88,0],[8.24,10.47,.62,3],[16.82,10.78,.8,4],[18.1,9.27,1.24,0],[7.66,-.81,.5,1]])tree(i*x,b,s,c)
 }else for(const [x,b,s,c] of [[10,-12,.78,0],[10.5,-16,.93,1],[9.8,-9.1,.8,2],[8,15,1.18,0],[6.1,15.52,.67,3],[10.4,16.5,1.39,1],[11.4,2.4,.85,0]])tree(i*x,b,s,c)
 const hedge=group(trees,6.18*i,0,points.gate.z+.61,-i*.25)
 for(let j=0;j<7;j++)box(hedge,cream,(j-3)*.4,.43,0,.29,.86,.13,.045)
 box(hedge,oak,0,.6,.01,2.9,.13,.12)
 }
 for(let k=0;k<105;k++){
 let x=(random()-.5)*(xEdge*2+6),b=(random()-.5)*(zEdge*2+4)
 if(Math.abs(x)<4||Object.values(points).some(p=>Math.abs(x-p.x)<(p===points.cup?9.6:5.53)&&Math.abs(b-p.z)<(p===points.cup?7:4.97)))continue
 for(let i=0;i<3;i++){
 const s=.49+random()*.48
 ball(trees,['#6da14b','#80ac48','#acc34b'][i],x+i*.46,.24,b+.21*i,s,s*.95,s)
 for(let j=0;j<3;j++)ball(trees,i===1?cream:gold,x+i*.46+random()*.41-.21,.46+s*.13,b+.21*i+random()*.35,.13)
 }
 shade(x+.51,b+.15,1.79,.85)
 }
 for(let i=0;i<12500;i++)oval(random()*68-34,random()*66-33,random()*.093+.026,random()*.04+.022,i%2?'#fffaaf35':'#75613016')
 const data=a.getImageData(0,0,w,h)
 for(let i=0;i<data.data.length;i+=4){
 let j=(random()-.5)*11;data.data[i]+=j;data.data[i+1]+=j;data.data[i+2]+=j
 }
 a.putImageData(data,0,0)
 })
 const m=mesh(parent,plane,new T.MeshStandardMaterial({map}),0,-.035,0,88,88,1)
 m.castShadow=false;m.rotation.x=-pi/2
 batch(trees)
}
function player(p,x,y,z,c,s=1){
 const g=group(p,x,y,z);g.scale.setScalar(s)
 for(let i of both){
 box(g,navy,i*.135,.14,0,.17,.28,.26,.07)
 ball(g,'#f1b783',i*.27,.48,0,.15,.31,.17)
 }
 box(g,c,0,.45,0,.49,.49,.34,.1)
 ball(g,'#f4b37a',0,.91,.02,.67,.67,.62)
 ball(g,'#503a2d',0,1.03,-.07,.715,.578,.668)
 for(let i of both)ball(g,navy,i*.126,.914,.31,.062,.078,.045)
 return g
}
export function buildWorld(scene,portrait){
 const root=group(scene),points={},objects=[]
 let score,football,cup,scorer
 for(const [key,name,x,z,u,v,angle,width,offset] of sites){
 const px=portrait?u:x,pz=portrait?v:z
 const g=group(root,px,0,pz,angle);g.userData.id=key
 ;({album:hall,cup:stadium,gate:entrance,cards:shop,honor:gallery,camp:tent})[key](g)
 batch(g);objects.push(g)
 points[key]={x:px,z:pz,angle,width,name,offset}
 if(key==='cup'){
 football=soccer(g,-1.31,.571,.71,.24)
 scorer=player(g,-1.99,.34,.76,red,.89);scorer.rotation.y=1
 for(const [x,z,c] of [[-4.96,-.1,gold],[4.96,.1,gold],[-2.7,-1.62,red],[1.4,-1.6,blue],[2.58,.99,blue],[.33,2.17,red]]){
 player(g,x,.34,z,c,.85).rotation.y=x<0?.64:-.64
 }
 score=sign(g,'2034',0,2.98,-4.97,4.02,1.59,cream)
 cup=trophy(g,0,.4,0,.95);cup.visible=false
 }
 }
 landscape(root,portrait,points)
 const people=group(root)
 for(const i of both){
 const p=points[i<0?'cards':'camp']
 player(people,p.x-i*4.27,0,p.z+1.58,i===1?blue:red,.94).rotation.y=i*1.5
 player(people,i*1.46,0,points.gate.z+1.24,i===1?teal:gold).rotation.y=i*-.67
 const bench=group(people,i*(portrait?3.49:5.79),0,portrait?14:7.48,i*-.4)
 for(let j=-1;j<=1;j++)box(bench,wood,0,.48,j*.226,2.35,.12,.2,.04)
 for(let k of both){box(bench,navy,k*.85,.49,-.24,.12,.98,.16);box(bench,navy,k*.85,.21,.21,.12,.42,.14)}
 box(bench,oak,0,.89,-.24,2.36,.33,.13,.04)
 }
 batch(people)
 return {root,points,objects,football,cup,scorer,
 setScore(t){
 const a=score.material.map,c=a.image.getContext('2d'),{width:w,height:h}=a.image
 c.clearRect(0,0,w,h);c.fillText(t,w/2,h*.53,w*.96);a.needsUpdate=true
 },
 dispose(){
 root.removeFromParent();root.traverse(o=>{if(o.isInstancedMesh)o.dispose()
 if(o.isMesh){o.geometry.dispose();o.material.map?.dispose();o.material.dispose()}})
 }}
}
