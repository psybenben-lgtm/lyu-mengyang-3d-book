import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { group } from './cup2034Art.js';
import { makeSeamlessLathe } from './chibiFigures.js';

// Baked vertex colours keep the entire sculpt down to one mesh per moving joint.
const clay=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.90,metalness:0});
const oval=new THREE.SphereGeometry(1,20,14), bead=new THREE.SphereGeometry(1,10,8);
const ink=0x3b2d2f, white=0xf6eedb, gold=0xe5b864, coral=0xd46a5a;
function mould(parent){
  const parts=[], transform=new THREE.Object3D(),paint=new THREE.Color();
  function stamp(template,color,x,y,z,sx=1,sy=1,sz=1,rz=0,rx=0,ry=0){
    const g=template.clone();
    transform.position.set(x,y,z);transform.scale.set(sx,sy,sz);
    transform.rotation.set(rx,ry,rz);transform.updateMatrix();
    g.applyMatrix4(transform.matrix);
    paint.setHex(color);
    const rgb=new Float32Array(g.attributes.position.count*3);
    for(let i=0;i<rgb.length;i+=3)paint.toArray(rgb,i);
    g.setAttribute('color',new THREE.BufferAttribute(rgb,3));
    parts.push(g);
  }
  function ball(col,x,y,z,sx,sy,sz,...angles){
    stamp(Math.max(sx,sy,sz)>.10?oval:bead,col,x,y,z,sx,sy,sz,...angles);
  }
  function curl(color,r,points){
    const path=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
    stamp(new THREE.TubeGeometry(path,12,r,7),color,0,0,0);
    for(const p of [points[0],points.at(-1)])ball(color,...p,r,r,r);
  }
  function finish(){
    const mesh=new THREE.Mesh(mergeGeometries(parts),clay);
    mesh.castShadow=true;mesh.receiveShadow=true;
    parent.add(mesh);
    parts.forEach(g=>g.dispose());
  }
  return {ball,stamp,curl,finish};
}

// Three different skulls. Place features on each ellipsoid instead of floating
// them in front of a single standard face (especially visible during the dive).
function sculptHead(head,skin,role){
  const keeper=role==='keeper',captain=role==='captain';
  const [width,height,depth]=keeper?[.376,.306,.318]:captain?[.319,.337,.297]:[.348,.313,.305];
  const hair=keeper?0x472b2b:captain?0x23202d:0x30242d;
  const face=(x,y)=>.01+depth*Math.sqrt(Math.max(0,1-(x/width)**2-(y/height)**2));
  const {ball,curl,stamp,finish}=mould(head);
  ball(skin,0,0,.01,width,height,depth);
  ball(hair,0,.052,-.095,width+.019,height+.014,depth-.012);
  stamp(new THREE.SphereGeometry(1,32,20,0,Math.PI*2,0,1.58),hair,0,.045,-.024,width+.022,height+.026,depth+.04,0,-.35);
  const tie=group(head),swing=mould(tie);
  const eyes=keeper?[group(head),group(head)]:[];
  const happy=keeper?mould(eyes[0]):null,alert=keeper?mould(eyes[1]):null;
  for(const s of [-1,1]){
    ball(skin,s*(width-.015),-.025,.01,.069,.085,.065);
    ball(0xed9e7e,s*(width+.008),-.029,.058,.036,.041,.017);
    const line=(coords)=>coords.map(([x,y])=>[s*x,y,face(x,y)+.003]);
    if(keeper){
      // Round cheeks, scalloped bangs, double buns. Open her eyes for the save.
      happy.curl(ink,.018,line([[.082,-.018],[.116,.012],[.149,.018],[.183,-.008]]));
      alert.ball(ink,s*.128,0,face(.128,0),.044,.053,.026,0,0,s*.38);
      alert.ball(white,s*.128-.009,.016,face(.128,0)+.023,.012,.014,.007);
      curl(hair,.011,line([[.092,.068],[.135,.084],[.165,.076]]));
      ball(0xf18476,s*.217,-.06,face(.217,-.06),.066,.036,.014,0,0,s*.55);
      ball(hair,s*.332,.101,.08,.063,.125,.105,-s*.29);
      for(let j=0;j<3;j++){
        const x=.05+j*.10;
        ball(hair,s*x,.202,.226-j*j*.02,.084,.104,.055,-s*.19,-.42,s*j*.36);
      }
      ball(0xf8afc6,s*.257,.248,-.09,.116,.105,.106);
      swing.ball(hair,s*.357,.32,-.119,.148,.148,.144);
      swing.ball(hair,s*.377,.369,-.053,.108,.099,.092);
      swing.ball(0x75453b,s*.392,.417,.018,.047,.019,.014,-s*.58);
      for(const k of [-1,1])ball(0xffbfcc,s*.294+k*.036,.252,.049,.05,.038,.036,k*.59);
      ball(white,s*.294,.247,.079,.026,.026,.024);
    }else if(captain){
      // Longer, leaner face with short, tucked hair and a pair of gold slides.
      ball(ink,s*.116,.016,face(.116,.016),.039,.052,.024,-s*.14,0,s*.40);
      ball(white,s*.116-.008,.031,face(.116,.016)+.022,.011,.013,.006);
      curl(ink,.010,line([[.104,.055],[.139,.057],[.162,.072]]));
      curl(hair,.014,line([[.066,.108],[.121,.135],[.16,.128]]));
      for(const [x,y] of [[.164,-.046],[.19,-.062],[.209,-.025]]){
        ball(0xad5943,s*x,y,face(x,y),.011,.011,.009);
      }
      ball(hair,s*.296,.049,.084,.063,.162,.11,-s*.24);
      swing.ball(hair,s*.281,-.105,-.069,.092,.169,.146,s*.19);
      swing.curl(hair,.024,[[s*.282,-.1,.016],[s*.347,-.203,-.032],[s*.399,-.172,-.053]]);
    }else{
      ball(hair,s*.298,.074,.08,.058,.126,.105,-s*.29);
      ball(ink,s*.133,.004,face(.133,.004),.053,.067,.029,0,0,s*.36);
      ball(white,s*.133-.013,.026,.315,.015,.017,.008);
      ball(0xf18476,s*.208,-.061,face(.208,-.061),.052,.023,.013,0,0,s*.60);
      curl(ink,.014,line([[.056,.083],[.135,.11],[.188,.088]]));
      curl(hair,.013,[[s*.31,.082,.10],[s*.38,.05,.024],[s*.424,.09,-.044]]);
    }
  }
  ball(skin,0,-.04,face(0,-.04),.026,.021,.022);
  if(keeper){
    happy.finish();alert.finish();eyes[1].visible=false;
    ball(0x802f38,0,-.109,.307,.067,.046,.014,0,.37);
    ball(0xff9582,0,-.128,.311,.043,.019,.008,0,.37);
    ball(white,0,-.087,.324,.047,.012,.006,0,.32);
    curl(0xf4a4ba,.021,[[-.373,.09,.06],[-.26,.284,.128],[0,.362,.135],[.26,.284,.128],[.373,.09,.06]]);
  }else if(captain){
    curl(0x914239,.012,[[-.064,-.084,.294],[-.017,-.101,.297],[.042,-.089,.295],[.069,-.062,.296]]);
    swing.ball(hair,0,-.111,-.197,.31,.177,.168);
    ball(hair,-.11,.246,.19,.216,.103,.076,.50,-.46,-.25);
    ball(hair,.191,.22,.166,.089,.157,.071,.62,-.34,.55);
    curl(hair,.023,[[.084,.29,.203],[-.023,.188,.272],[-.173,.137,.238],[-.264,.152,.148]]);
    curl(0x4e4351,.012,[[.023,.306,.237],[-.076,.27,.264],[-.126,.238,.271]]);
    for(const i of [0,1]){
      curl(gold,.016,[[.209+i*.024,.192-i*.048,.233],[.27+i*.017,.174-i*.048,.200],[.315+i*.012,.154-i*.047,.139]]);
    }
  }else{
    curl(0x994d40,.011,[[-.05,-.087,.299],[-.01,-.099,.302],[.037,-.089,.298],[.06,-.07,.299]]);
    curl(hair,.028,[[.065,.262,.193],[.025,.179,.249],[-.056,.143,.272],[-.14,.17,.232]]);
    curl(hair,.016,[[.103,.225,.213],[.108,.185,.244],[.068,.151,.268]]);
    ball(0x51424a,.105,.316,.143,.077,.026,.023,-.36);
    ball(0x5a4850,.019,.336,.145,.023,.017,.015);
    tie.position.set(-.14,.288,-.196);
    swing.ball(coral,0,0,0,.099,.093,.099);
    swing.ball(hair,-.065,.091,-.072,.124,.141,.121,.47);
    swing.ball(hair,-.197,.123,-.149,.16,.108,.12,-.13);
    swing.ball(hair,-.323,.063,-.216,.085,.168,.085,-.44);
    swing.curl(hair,.024,[[-.02,.067,-.06],[-.21,.27,-.096],[-.361,.17,-.187],[-.427,.04,-.16]]);
    swing.curl(hair,.019,[[-.26,.08,-.17],[-.373,-.08,-.23],[-.457,-.032,-.173]]);
  }
  finish();swing.finish();
  return {tie,eyes};
}

  const bodyProfile=[
    [0.002,-0.045],[0.125,-0.042],[0.200,-0.015],[0.232,0.036],[0.236,0.066],[0.236,0.070],
    [0.234,0.115],[0.218,0.180],[0.194,0.238],[0.168,0.266],[0.164,0.270],[0.140,0.288],[0.092,0.302],[0.002,0.305],
  ];
  const armProfile=[
    [0.002,0.046],[0.072,0.036],[0.096,0.000],[0.090,-0.068],[0.088,-0.072],[0.086,-0.092],[0.084,-0.096],
    [0.080,-0.152],[0.082,-0.156],[0.082,-0.190],[0.068,-0.220],[0.038,-0.236],[0.002,-0.240],
  ];
  const legProfile=[
    [0.002,0.052],[0.090,0.044],[0.104,0.000],[0.098,-0.088],[0.096,-0.092],[0.086,-0.138],[0.085,-0.142],
    [0.084,-0.174],[0.084,-0.178],[0.086,-0.192],[0.088,-0.196],[0.096,-0.222],[0.094,-0.242],[0.090,-0.246],[0.064,-0.254],[0.002,-0.255],
  ];
  export function makeGirl(parent,role){
    const keeper=role==='keeper',captain=role==='captain';
    const skin=keeper?0xf2c19d:captain?0xeab78c:0xf8cca6;
    const top=keeper?0x936288:0x466b9f, shorts=keeper?0x5e4268:0x374f78;
    const trim=keeper?0xebc0cf:0xa2cbe0;
    const root=group(parent),torso=group(root,0,.28,0);
    const bodyGeo=makeSeamlessLathe(bodyProfile,(x,y)=>{
      if(y<0.068)return shorts;
      if(y>0.268)return trim;
      return top;
    },26,(x,y,z)=>[x*1.03,y,z*0.89]);
    const bodyMesh=new THREE.Mesh(bodyGeo,clay);
    bodyMesh.castShadow=true;bodyMesh.receiveShadow=true;
    torso.add(bodyMesh);
    const kit=mould(torso);
    kit.ball(white,.090,.192,.172,.034,.038,.014,0,.30,-.18);
    kit.ball(gold,.093,.193,.184,.018,.019,.008,0,.30,-.18);
    kit.finish();
    const head=group(torso,0,.482,.010);
    head.scale.set(1.04,.96,1.0);
    const {tie,eyes}=sculptHead(head,skin,role),limbs=[];
    for(const side of [-1,1]){
      const shoulder=group(torso,side*.224,.214,.014);
      const armGeo=makeSeamlessLathe(armProfile,(x,y)=>{
        if(y>-0.070)return top;
        if(y>-0.094)return captain && side===1?gold:trim;
        if(keeper && y<=-0.145)return white;
        if(y>-0.154)return keeper?top:skin;
        return keeper?white:skin;
      },18,(x,y,z)=>{
        const tip=THREE.MathUtils.clamp((-y-0.14)/0.09,0,1);
        return [x*0.98,y,z*0.98+tip*0.020];
      });
      const armMesh=new THREE.Mesh(armGeo,clay);
      armMesh.castShadow=true;armMesh.receiveShadow=true;
      shoulder.add(armMesh);
      const forearm=group(shoulder,side*.012,-.105,0);
      const hip=group(root,side*.114,.255,.006);
      const legGeo=makeSeamlessLathe(legProfile,(x,y)=>{
        if(y>-0.090)return shorts;
        if(y>-0.140)return skin;
        if(y>-0.176)return white;
        if(y>-0.194)return top;
        if(y>-0.244)return captain?coral:shorts;
        return ink;
      },20,(x,y,z)=>{
        const foot=THREE.MathUtils.clamp((-y-0.175)/0.075,0,1);
        const flat=y<-0.248?-0.255:y;
        return [x*0.98,flat,z*(1+foot*0.28)+foot*0.040];
      });
      const legMesh=new THREE.Mesh(legGeo,clay);
      legMesh.castShadow=true;legMesh.receiveShadow=true;
      hip.add(legMesh);
      const knee=group(hip,0,-.125,0);
      limbs.push({side,hip,knee,shoulder,forearm});
    }
    return {root,torso,head,tie,eyes,role,limbs,foot:role==='shi'?-1:1};
  }

// Positive stride swings the right boot forward. Knee flexion trails the thigh.
export function poseGirl(g,x,z,yaw,time,{run=0,kick=0,arm=0,lean=0,jump=0,roll=0,look=0}={}){
  const {root,torso,head,tie,limbs}=g;
  root.position.set(x,.403+jump,z);
  root.rotation.set(0,yaw,roll,'YXZ');
  const crouch=.008*Math.sin(time*3.8)-.025*Math.max(0,-kick);
  torso.position.y=.280+crouch;
  torso.rotation.set(lean+.025,run*.16-.22*kick,-.082*kick);
  head.rotation.set(-.26-.50*lean,look-.15*run,.037*Math.sin(time*2.9)+.12*kick);
  if(g.eyes.length){
    const diving=lean>.10||Math.abs(roll)>.05;
    g.eyes[0].visible=!diving;g.eyes[1].visible=diving;
  }
  tie.rotation.set(.19*Math.sin(4.7*time)-.40*kick-.38*jump,.3*run,.14*Math.sin(5*time)+.32*kick);
  if(g.role!=='shi')tie.rotation.set(tie.rotation.x*.16,tie.rotation.y*.17,tie.rotation.z*.15);
  for(const {side,hip,knee,shoulder,forearm} of limbs){
    const stroke=side===g.foot?kick:0, swing=side*run;
    hip.position.y=.255+crouch*.5;
    hip.rotation.set(-.08-swing*.76-stroke*1.20,0,side*(.08+.12*Math.abs(kick)+.14*Math.abs(roll)));
    knee.rotation.x=0;
    shoulder.rotation.set(swing*.75-.16+side*.44*kick,0,side*(.30+arm*2.12+Math.abs(kick)*.70));
    forearm.rotation.x=0;
  }
}
