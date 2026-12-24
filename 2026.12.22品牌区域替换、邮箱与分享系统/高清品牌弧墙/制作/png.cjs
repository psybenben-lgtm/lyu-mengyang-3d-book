// Read source pixels for UV bounds and to trace geometry. Original PNG streams are embedded verbatim.
const {inflateSync}=require('node:zlib');
function decode(b){
 const w=b.readUInt32BE(16),h=b.readUInt32BE(20),n=b[25]===6?4:3;
 if(b[24]!==8||b[28]||![2,6].includes(b[25])) throw Error('Not non-interlaced RGB(A)8');
 const blocks=[];for(let p=8;p+12<=b.length;){const size=b.readUInt32BE(p);if(b.toString('ascii',p+4,p+8)==='IDAT')blocks.push(b.subarray(p+8,p+8+size));p+=size+12}
 const data=inflateSync(Buffer.concat(blocks)),pixels=new Uint8Array(w*h*n),stride=w*n;
 function paeth(a,b,c){const p=a+b-c,da=Math.abs(p-a),db=Math.abs(p-b),dc=Math.abs(p-c);return da<=db&&da<=dc?a:db<=dc?b:c}
 let x0=w,y0=h,x1=-1,y1=-1;
 for(let y=0,k=0,p=0;y<h;y++){
  const type=data[p++];
  for(let i=0;i<stride;i++,k++){
   const a=i>=n?pixels[k-n]:0, u=y?pixels[k-stride]:0,c=(i>=n&&y)?pixels[k-stride-n]:0;
   pixels[k]=data[p++]+(type===1?a:type===2?u:type===3?(a+u)>>1:type===4?paeth(a,u,c):0);
   if(i%n===n-1&&(n===3||pixels[k]>0)){ const x=(i/n)|0;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y; }
  }
 }
 return {w,h,n,pixels,x0,y0,x1:x1+1,y1:y1+1};
}
module.exports=decode;

