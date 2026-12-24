// Offline reviewer, separate from the park entry and its build.
import {build} from 'vite';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const dir=path.dirname(fileURLToPath(import.meta.url)), root=path.resolve(dir,'../..');
const out=path.resolve(root,'../气球路标定稿');
const read=f=>fs.readFileSync(path.join(dir,f),'utf8');
const pkg=(s)=>path.join(root,'node_modules',s);
const fontDir=pkg('cn-fontsource-975-maru-sc-bold');
const glyphs=Array.from('0123456789TH广场星光中心同行者奖杯长廊成长看台造梦营地军工共创足球小将乐园纪念馆入站海码头').map(x=>x.codePointAt(0));
const fonts=fs.readFileSync(path.join(fontDir,'font.css'),'utf8').split('\n').filter(x=>
  Array.from(x.matchAll(/U\+([0-9a-f]+)(?:-([0-9a-f]+))?/ig)).some(([,a,b])=>
    glyphs.some(c=>parseInt(a,16)<=c&&c<=parseInt(b||a,16)))).map(x=>x.replace(/url\('(.+?woff2)'\)/,(_,f)=>
      'url(data:font/woff2;base64,'+fs.readFileSync(path.join(fontDir,f)).toString('base64')+')')).join('\n');
const license='975Maru SC Bold, (c) 2014-2019 Adobe (http://www.adobe.com/). https://github.com/lxgw/975maru\n'+fs.readFileSync(pkg('@fontsource/zcool-kuaile/LICENSE'),'utf8').split('\n').slice(1).join('\n')+'\n'+fs.readFileSync(pkg('three/LICENSE'),'utf8');
const config={root,configFile:false,logLevel:'error',publicDir:false,build:{target:'es2021',write:false,minify:true,lib:{entry:path.join(dir,'viewer.js'),name:'BalloonReview',formats:['iife']}}};
const result=await build(config);
const js=(Array.isArray(result)?result[0]:result).output.find(x=>x.type==='chunk').code;
const html=read('viewer.html').replace('/*fonts*/',()=>fonts).replace('/*module*/',()=>js.replace(/<\/script/gi,'<\\/script'))+'\n<!--\n'+license+'\n-->';
fs.mkdirSync(out,{recursive:true});
fs.writeFileSync(path.join(out,'气球模板.html'),html);
console.log('Offline review built',Buffer.byteLength(html),'bytes');

