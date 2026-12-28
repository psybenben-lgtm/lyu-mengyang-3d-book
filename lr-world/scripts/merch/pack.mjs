// Offline texture packing for the 3D display. Keep source files and the HD gallery byte-for-byte intact.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { MERCH_CATALOG as catalog } from '../../src/config/merchCatalog.js';
const root=fileURLToPath(new URL('../../',import.meta.url));
const dir=path.resolve(root,'../2026.12.23军工区域修改/小将×军工 产品图库/小将×军工 产品图库');
const files=fs.readdirSync(dir).filter(f=>/\.(jpg|png)$/i.test(f));
const publicPath=s=>path.resolve(root,'public',s);
const items=catalog.map(p=>{
  const data=fs.readFileSync(publicPath(p.src));
  const file=files.find(f=>fs.statSync(path.join(dir,f)).size===data.length&&fs.readFileSync(path.join(dir,f)).equals(data));
 if(!file||path.parse(file).name!==p.name) throw Error('Unmatched product '+p.id);
  return {...p,file};
});
if(new Set(items.map(p=>p.file)).size!==files.length||files.length!==19)throw Error('Catalog must match all 19 source files');
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
try{
 const page=await browser.newPage({offline:true,viewport:{width:1100,height:800}});
 await page.setContent('<style>body{margin:0;display:grid;grid-template-columns:repeat(5,1fr);background:#99a991}div{height:200px;display:grid;place-items:center}img{height:170px;width:205px;object-fit:contain}</style>');
 fs.mkdirSync(path.dirname(publicPath(items[0].preview)),{recursive:true});
 let bytes=0;
 for(const p of items){
   const data=fs.readFileSync(path.join(dir,p.file));
   const thumb=await page.evaluate(async({src,id,title})=>{
     const img=new Image();img.src=src;await img.decode();
     const canvas=document.createElement('canvas');
     const w=canvas.width=img.width,h=canvas.height=img.height,ctx=canvas.getContext('2d');
     // The two sleeve mockups overlap. UVs follow the visible edge of the front garment.
     if(id.startsWith('hoodie-')){
       const t=id.endsWith('younger')?3:0;
       const path=new Path2D('M0 100H555L'+(656+t)+' 378L'+(788+t)+' 594L'+(740+t)+' 630L'+(580+t)+' 456L'+(580+t)+' 615L598 711H0Z');
       ctx.clip(path);
     }
     if(id.startsWith('tee-')){
       // Put the seam between the two sleeve tips rather than through the front cuff.
       ctx.drawImage(img,0,0);
       const band=ctx.getImageData(600,0,120,h).data;let min=Infinity,cut=0;
       for(let x=0;x<120;x++){
         let weight=0;
         for(let y=0;y<h;y++)weight+=band[(y*120+x)*4+3];
         if(weight<min){cut=600+x;min=weight;}
       }
       ctx.clearRect(0,0,w,h);
       ctx.beginPath();ctx.rect(0,0,cut,h);ctx.clip();
     }
     ctx.drawImage(img,0,0);
     const pixels=ctx.getImageData(0,0,w,h), d=pixels.data;
     if(d[3]===255){
       // Only empty white background connected to the outside; retain white fabric and print.
       const q=new Int32Array(w*h);let end=0;
       const threshold=id==='generic-canvas'?227:249;
       function flood(i){
        const a=i*4;
        if(d[a+3]===0||d[a]<threshold||d[a+1]<threshold||d[a+2]<threshold)return;
        d[a+3]=0;q[end++]=i;
       }
       for(let i=0;i<w;i++){flood(i);flood((h-1)*w+i)}
       for(let i=0;i<h;i++){flood(i*w);flood(i*w+w-1)}
       for(let j=0;j<end;j++){
         const i=q[j],x=i%w;
         if(x>0)flood(i-1);if(x<w-1)flood(i+1);if(i>=w)flood(i-w);if(i+w<w*h)flood(i+w);
       }
     }
     let x0=w,x1=0,y0=h,y1=0;
     for(let y=0;y<h;y++)for(let x=0;x<w;x++){
       const a=(y*w+x)*4+3;
       if(d[a]<85){d[a]=0;continue}
       x0=Math.min(x,x0);x1=Math.max(x,x1);y0=Math.min(y,y0);y1=Math.max(y,y1);
     }
     // Seed only the empty loops, in coordinates relative to the trimmed artwork.
     // Do not threshold the white fabric, printing or the clear acrylic backing.
     const loops={
       'canvas-bag':[[.235,.18],[.765,.18]],
       'generic-canvas':[[.25,.17],[.76,.17]],
       'patch-elder':[[.326,.082],[.438,.325]],
       'patch-younger':[[.386,.083],[.492,.38]],
     }[id];
     if(loops || id==='cap' || id==='tear-photo'){
       const q=new Int32Array(w*h);
       let tail=0;
       const push=i=>{
         const a=4*i;
         if(!d[a+3])return;
         const min=Math.min(d[a],d[a+1],d[a+2]);
         if(min< (id==='generic-canvas'?227:243))return;
         d[a+3]=0;q[tail++]=i;
       };
       for(const [x,y] of loops||[]){
         const i=Math.round(y0+y*(y1-y0))*w+Math.round(x0+x*(x1-x0));
         push(i);
         if(d[4*i+3])throw Error('Check loop position '+id+' '+x);
       }
       for(let j=0;j<tail;j++){
         const i=q[j];push(i-1);push(i+1);push(i-w);push(i+w);
       }
       // Unmatte mixed JPEG edge pixels against white using nearby opaque colour.
       const old=d.slice();
       for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
         const a=4*(y*w+x);
         if(!d[a+3])continue;
         const high=Math.max(d[a],d[a+1],d[a+2]);
         if(id==='generic-canvas'&&y<y0+.3*(y1-y0)){
           // JPEG speckles over the beige handle have almost neutral highlights.
           const white=Math.min(d[a],d[a+1],d[a+2]);
           if(white>206 && high-white<20)d[a+3]*=Math.max(0,(228-white)/22);
         }
         if((id==='cap'&&y>y0+.72*(y1-y0)||id==='tear-photo'&&y>y0+.92*(y1-y0))&&high-Math.min(d[a],d[a+1],d[a+2])<14){
           d[a+3]*=Math.min(1,Math.max(0,(145-high)/85));
         }
         if(high<100)continue;
         let edge=false,b=a;
         for(const offset of [-4,4,-4*w,4*w]){
           if(!old[a+offset+3]||!old[a+offset*2+3])edge=true;
           const j=a+offset*2;
           if(old[j+3]>230&&old[j+1]<old[b+1])b=j;
         }
         if(!edge||b===a||old[b+1]>222)continue;
         const coverage=(255-old[a+1])/(255-old[b+1]);
         d[a+3]*=coverage;
         for(let c=0;c<3;c++)d[a+c]=old[b+c];
       }
     }
     ctx.putImageData(pixels,0,0);
     const dst=document.createElement('canvas');
     const rw=x1-x0+1,rh=y1-y0+1,k=Math.min(1,544/Math.max(rw,rh));
     dst.width=Math.round(rw*k)+8;dst.height=Math.round(rh*k)+8;
     const g=dst.getContext('2d');g.imageSmoothingQuality='high';
     g.drawImage(canvas,x0,y0,rw,rh,4,4,dst.width-8,dst.height-8);
     const encoded=dst.toDataURL('image/webp',.9);
     const tile=document.createElement('div'),pic=new Image();pic.src=encoded;await pic.decode();
     tile.append(pic,title);document.body.append(tile);
     return encoded.split(',')[1];
   },{id:p.id,title:p.name,src:'data:image/'+(p.file.endsWith('jpg')?'jpeg':'png')+';base64,'+data.toString('base64')});
   const result=Buffer.from(thumb,'base64');
   if(result.toString('ascii',8,12)!=='WEBP')throw Error(p.id);
   fs.writeFileSync(publicPath(p.preview),result);bytes+=result.length;
 }
 await page.screenshot({path:path.join(root,'.runtime/merch-display.png')});
 console.log('Matched',items.length,'originals, packed',bytes,'bytes');
}finally{await browser.close();}

