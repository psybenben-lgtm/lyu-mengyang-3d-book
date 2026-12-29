import { ACTIVE_DISPLAY_FONT } from '../config/fontTheme.js';
// Shared printed artwork for the noticeboard, the running lanes and the keepsake.
const sans = ACTIVE_DISPLAY_FONT;
const ink = '#184a46', coral = '#cc6045', paper = '#fff1d0';

export const TRYOUT_PASS = { id: 'hangzhou_tryout_pass', name: '杭州女足选拔纪念证', category: 'souvenir' };

function canvas(w,h,draw) {
  const sheet=document.createElement('canvas');
  sheet.width=w; sheet.height=h;
  draw(sheet.getContext('2d'),w,h);
  return sheet;
}
function type(c, value, x,y, size, color, weight=700) {
  c.fillStyle=color; c.font=weight+' '+size+'px '+sans;
  c.fillText(value,x,y);
}
function lake(c) {
  // Silkscreen-style West Lake vignette: sun, hill silhouettes, stone bridge and pagoda.
  c.fillStyle='#f3b26d'; c.beginPath(); c.arc(827,102,65,0,Math.PI*2); c.fill();
  c.fillStyle='#b7ceae'; c.beginPath(); c.moveTo(434,291);
  c.bezierCurveTo(550,225,594,245,642,215); c.bezierCurveTo(714,164,754,236,804,190);
  c.bezierCurveTo(904,121,961,179,1024,161); c.lineTo(1024,353); c.lineTo(435,353); c.fill();
  c.fillStyle='#72aa96'; c.beginPath(); c.moveTo(560,307);
  c.bezierCurveTo(640,258,700,262,752,227); c.bezierCurveTo(852,177,873,268,1024,197);
  c.lineTo(1024,355); c.lineTo(560,355); c.fill();
  c.fillStyle='#427f70';c.fillRect(646,305,378,53);
  for(let i=0;i<4;i++){
    const y=245-i*23, width=77-i*12;
    c.fillStyle='#38645b';c.fillRect(810-width*.28,y,width*.56,22);
    c.beginPath();c.moveTo(810-width*.58,y+1);c.quadraticCurveTo(800,y-2,810,y-14);c.quadraticCurveTo(825,y,810+width*.58,y+1);c.fill();
  }
  c.fillRect(808,148,4,14);
  c.strokeStyle='#faf0d4'; c.lineWidth=8; c.beginPath();
  c.moveTo(622,311);c.bezierCurveTo(673,313,687,268,727,281);c.bezierCurveTo(755,290,771,311,790,311);c.stroke();
  c.lineWidth=3;
  for(let i=0;i<8;i++){const x=645+(i*47)%326,y=324+(i%3)*10;c.beginPath();c.moveTo(x,y);c.lineTo(x+28,y);c.stroke();}
}
export function noticeArt(revealed=false) {
  return canvas(1024,416,(c,w,h)=>{
    c.fillStyle=paper;c.fillRect(0,0,w,h);
    lake(c);
    c.fillStyle='#2e7567';c.fillRect(0,356,w,60);
    c.fillStyle=coral;c.fillRect(44,37,12,34);
    type(c,'杭州  /  HANGZHOU',72,65,32,ink);
    if(revealed){
      type(c,'绿茵新力量，',42,170,74,ink,900);
      type(c,'女足小将正式启程',44,276,69,ink,900);
    }else{
      type(c,'女足首批选拔',41,193,83,ink,900);
      type(c,'2015 / 2016 级',46,283,51,coral,800);
    }
    type(c,'中国足球小将',46,397,30,'#fff1cb');
    c.textAlign='right'; type(c,'08.24 — 08.25',975,395,30,'#fff1cb');
  });
}
export function tryoutPassArt() {
  return canvas(360,360,c=>{
    c.translate(180,180);c.rotate(-.085);
    c.strokeStyle='#254d49';c.lineWidth=9;c.fillStyle='#fff1cd';
    c.beginPath();c.roundRect(-150,-106,300,208,19);c.fill();c.stroke();
    c.save();c.clip();c.fillStyle='#327b68';c.fillRect(-150,-106,300,50);c.restore();
    type(c,'杭州  /  女足小将',-129,-73,23,'#fff1cf');
    type(c,'选拔纪念证',-132,-2,46,ink,900);
    type(c,'2015 / 2016 级',-127,39,25,coral);
    c.strokeStyle='#91a992';c.lineWidth=3;c.setLineDash([6,5]);c.beginPath();c.moveTo(-130,59);c.lineTo(127,59);c.stroke();c.setLineDash([]);
    type(c,'HANGZHOU',-127,84,17,ink);
    c.translate(101,25);c.rotate(.24);c.strokeStyle=coral;c.lineWidth=4;
    c.beginPath();c.arc(0,0,27,0,Math.PI*2);c.stroke();c.fillStyle=coral;c.textAlign='center';type(c,'杭',0,10,26,coral);
  });
}
export function trackArt() {
  return canvas(1080,608,(c,w,h)=>{
    c.fillStyle='#86b699'; c.beginPath();c.roundRect(4,4,w-8,h-8,107);c.fill();c.clip();
    for(let i=0;i<8;i+=2){c.fillStyle='#8fbd9e';c.fillRect(i*135,0,135,h);}
    // The terracotta lanes curl around the muster area.
    c.strokeStyle='#d58b69';c.lineWidth=119;c.beginPath();c.moveTo(405,-90);
    c.bezierCurveTo(470,82,480,240,588,348);c.bezierCurveTo(719,478,955,450,1140,578);c.stroke();
    for(const offset of [-46,0,46]){
      c.save();c.translate(offset*.8,-offset*.65);c.strokeStyle='#f7ddba';c.lineWidth=3;
      c.beginPath();c.moveTo(405,-90);c.bezierCurveTo(470,82,480,240,588,348);c.bezierCurveTo(719,478,955,450,1140,578);c.stroke();c.restore();
    }
    c.strokeStyle='#f8eacc';c.lineWidth=5;c.beginPath();c.moveTo(436,396);c.lineTo(1010,260);c.stroke();
    for(let i=0;i<4;i++){
      const x=493+i*150,y=403-i*35;
      c.fillStyle='#fcf0ce';c.font='bold 32px '+sans;c.fillText('0'+(i+1),x,y);
    }
    let seed=19;
    for(let i=0;i<7500;i++){
      seed=(seed*1664525+1013904223)>>>0;const x=seed%w;
      seed=(seed*1664525+1013904223)>>>0;const y=seed%h;
      c.fillStyle=i%2?'#fff7ca23':'#326c4c17';c.fillRect(x,y,2,1.6);
    }
  });
}