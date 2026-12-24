const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const root=path.resolve(__dirname,'../..'), dir=path.resolve(root,'public/assets/merch');
const inputs=path.resolve(root,'../2026.12.23军工区域修改/小将×军工 产品图库/小将×军工 产品图库');
const files=fs.readdirSync(dir).filter(f=>fs.readdirSync(inputs).some(x=>fs.statSync(path.join(inputs,x)).size===fs.statSync(path.join(dir,f)).size));
(async()=>{
const browser=await require('playwright-core').chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
try{
 const page=await browser.newPage({viewport:{width:1100,height:840},offline:true});
 await page.goto(pathToFileURL(path.join(root,'index.html')).href);
 await page.setContent('<style>body{margin:0;display:grid;grid-template-columns:repeat(5,1fr);background:#d5dfce}div{height:210px;display:flex;flex-direction:column;align-items:center}img{width:214px;height:181px;object-fit:contain}</style>'+files.map(f=>'<div><img src="'+('data:image/'+(f.endsWith('jpg')?'jpeg':'png')+';base64,'+fs.readFileSync(path.join(dir,f)).toString('base64'))+'">'+f+'</div>').join(''));
 console.log(await page.evaluate(async()=>{await Promise.all(Array.from(document.images,i=>i.decode()));const c=document.createElement('canvas'); c.width=c.height=128;const ctx=c.getContext('2d',{willReadFrequently:true});return Array.from(document.images,(i,ix)=>{ctx.clearRect(0,0,128,128);ctx.drawImage(i,0,0,128,128);const d=ctx.getImageData(0,0,128,128).data;return [ix,d.slice(0,4).join(','),Math.round(d.filter((a,n)=>n%4===3&&a<64).length/163.84)]})}));
 await page.screenshot({path:path.join(root,'.runtime/merch-sheet.png')});
}finally{await browser.close()}
})()
