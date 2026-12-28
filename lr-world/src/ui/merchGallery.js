import { MERCH_CATALOG as items } from '../config/merchCatalog.js';
import { buildMerchStall } from './merchStall.js';
import './merchGallery.css';

const icon = path => '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5">' + path + '</svg>';
const zoomIcon=icon('<circle cx="10" cy="10" r="6.8"/><path d="m15.5 15.5 5.2 5.2M7 10h6m-3-3v6"/>');
const reduceIcon=icon('<circle cx="10" cy="10" r="6.8"/><path d="m15.5 15.5 5.2 5.2M7 10h6"/>');
const fmt=i=>String(i).padStart(2,'0');
const wrap=i=>(i+items.length)%items.length;

export function createMerchGallery({onClose}={}) {
  const dialog=document.createElement('dialog');
  dialog.className='merch-gallery';
  dialog.setAttribute('aria-label','小将 × 军工联名图册');
  dialog.innerHTML=`
    <div class="merch-layout" hidden>
      <button type="button" class="merch-back">${icon('<path d="M15 5l-7 7 7 7"/>')}返回展摊</button>
      <div class="merch-stage"><span class="merch-counter"></span>
        <div class="merch-picture">
          <img class="merch-hd" draggable="false" alt="">
          <span class="merch-status" role="status"></span>
        </div>
        <button type="button" class="merch-nav merch-prev" aria-label="上一件">${icon('<path d="M15 5l-7 7 7 7"/>')}</button>
        <button type="button" class="merch-nav merch-next" aria-label="下一件">${icon('<path d="M9 5l7 7-7 7"/>')}</button>
      </div>
      <section class="merch-info">
        <div class="merch-copy" aria-live="polite" aria-atomic="true">
          <h2></h2>
          <div class="merch-pair" role="group" aria-label="切换同款商品" hidden></div>
          <div class="merch-views" role="group" aria-label="切换商品视角"></div>
        </div>
        <button class="merch-zoom" type="button"></button>
      </section>
      <nav class="merch-strip" aria-label="选择联名产品"></nav>
    </div>
    <button type="button" class="merch-close" aria-label="关闭展馆" autofocus>${icon('<path d="m6 6 12 12M6 18 18 6"/>')}</button>`;
  document.body.append(dialog);
  const el=selector=>dialog.querySelector(selector);
  const picture=el('.merch-picture'), status=el('.merch-status'),strip=el('.merch-strip');
  const zoomButton=el('.merch-zoom'),closeButton=el('.merch-close'),viewsBox=el('.merch-views'),pairBox=el('.merch-pair');
  let index=0,renderId=0,zoomed=false,dx=0,dy=0,gesture,returnFocus;
  let img=el('.merch-hd');
  const layout=el('.merch-layout'), back=el('.merch-back');
  const stall=buildMerchStall(items, enterDetail);
  dialog.prepend(stall);
  const aisle=el('.merch-aisle');
  let scrollTop=0, origin=null;
  function enterDetail(i,button){
    scrollTop=aisle.scrollTop;
    origin=button;
    stall.hidden=true;
    layout.hidden=false;
    dialog.setAttribute('aria-label','联名单品详情');
    show(i);
    back.focus({preventScroll:true});
  }
  function showStall(){
    ++renderId;
    gesture=null;
    zoom(false);
    delete dialog.dataset.product;
    dialog.setAttribute('aria-label','小将 × 军工 · 文创先行展摊——合作产品展示');
    layout.hidden=true;
    stall.hidden=false;
    aisle.scrollTop=scrollTop;
    origin?.focus({preventScroll:true});
  }
  back.onclick=showStall;
  const thumbs=items.map((p,i)=>{
    const b=document.createElement('button');
    b.type='button';
    b.setAttribute('aria-label','第'+(i+1)+'件，'+p.name);
    b.title=p.name;
    const t=new Image(); t.alt=''; t.draggable=false; t.src=p.preview;
    b.appendChild(t);
    b.onclick=()=>show(i);
    strip.appendChild(b);
    return b;
  });

  // Reuse the original image inside the expanded viewer; restrict panning to its bounds.
  function place(){
    const w=picture.clientWidth,h=picture.clientHeight;
    if(!w || !h || !img.naturalWidth)return;
    // Keep both navigation arrows clear of wide front/back garment mockups.
    const margin=zoomed?0:el('.merch-prev').offsetWidth+10;
    const fit=Math.min(Math.max(w*.68,w-2*margin)/img.naturalWidth,h/img.naturalHeight);
    const scale=zoomed ? Math.max(fit*1.8,Math.min(1,fit*2.6)) : fit;
    const x=Math.max(0,(img.naturalWidth*scale-w)/2);
    const y=Math.max(0,(img.naturalHeight*scale-h)/2);
    dx=Math.max(-x,Math.min(x,dx));dy=Math.max(-y,Math.min(y,dy));
    img.style.transform='translate(-50%,-50%) translate('+dx+'px,'+dy+'px) scale('+scale+')';
  }
  const resize=new ResizeObserver(place);
  resize.observe(picture);

  function zoom(on){
    zoomed=on;dx=dy=0;
    dialog.classList.toggle('is-zoomed',on);
    zoomButton.innerHTML=on?reduceIcon+'还原大小':zoomIcon+'放大看细节';
    zoomButton.setAttribute('aria-pressed',String(on));
    place();
  }

  let photoRequest=0;
  function loadPhoto(src,ticket,altName){
    const request=++photoRequest;
    zoomButton.disabled=true;
    status.textContent='正在加载原图…';
    img.hidden=true;
    const photo=new Image();
    photo.className='merch-hd';photo.alt=altName;photo.draggable=false;photo.decoding='async';
    photo.src=src;
    photo.decode().then(()=>{
      if(request!==photoRequest || ticket!==renderId || !dialog.open)return;
      img.replaceWith(photo);img=photo;
      status.textContent='';
      zoomButton.disabled=false;place();
    }).catch(()=>{
      if(request!==photoRequest || ticket!==renderId || !dialog.open) return;
      status.textContent='原图暂时无法打开，请点下方缩略图重试';
    });
  }

  // 同一件商品的多角度原图切换（正面/背面、抽出前后、温变前后）。
  function renderViews(item,ticket){
    viewsBox.innerHTML='';
    viewsBox.hidden=item.views.length<2;
    if(item.views.length<2)return;
    item.views.forEach((v,k)=>{
      const b=document.createElement('button');
      b.type='button';b.className='merch-view';b.textContent=v.label;
      b.setAttribute('aria-current',String(k===0));
      b.onclick=()=>{
        if(ticket!==renderId||!dialog.open)return;
        viewsBox.querySelectorAll('button').forEach(x=>x.setAttribute('aria-current','false'));
        b.setAttribute('aria-current','true');
        zoom(false);
        loadPhoto(v.src,ticket,item.name+'（'+v.label+'）');
      };
      viewsBox.appendChild(b);
    });
  }

  // 哥哥款/弟弟款毛绒玩具与毛绒挂件共用同一组展示，详情内可直接切换另一件。
  function renderPair(item){
    pairBox.innerHTML='';
    const ids=item.pair?.ids;
    pairBox.hidden=!ids||ids.length<2;
    if(pairBox.hidden)return;
    const tabs=document.createElement('div');
    tabs.className='merch-pair-tabs';
    ids.forEach(id=>{
      const targetIndex=items.findIndex(x=>x.id===id);
      if(targetIndex<0)return;
      const target=items[targetIndex];
      const b=document.createElement('button');
      b.type='button';
      b.className='merch-pair-tab';
      b.title=target.name;
      b.setAttribute('aria-current',String(target.id===item.id));
      const t=new Image();
      t.src=target.preview;t.alt='';t.draggable=false;
      const txt=document.createElement('span');
      txt.textContent=target.pair?.role||target.shortTitle;
      b.append(t,txt);
      b.onclick=()=>{if(target.id!==item.id)show(targetIndex);};
      tabs.append(b);
    });
    pairBox.append(tabs);
  }

  function show(i){
    index=wrap(i);
    const item=items[index], ticket=++renderId;
    gesture=null;
    zoom(false);
    dialog.dataset.product=item.id;
    el('.merch-counter').textContent=fmt(index+1)+' / '+items.length;
    const h2=el('.merch-info h2');
    h2.innerHTML='';
    const seriesSpan=document.createElement('span');
    seriesSpan.className='merch-h2-series';
    seriesSpan.textContent=item.series;
    const titleSpan=document.createElement('span');
    titleSpan.className='merch-h2-main';
    titleSpan.textContent=item.shortTitle;
    h2.append(seriesSpan,titleSpan);
    el('.merch-info').scrollTop=0;
    thumbs.forEach((b,k)=>b.setAttribute('aria-current',String(k===index)));
    const thumb=thumbs[index];
    strip.scrollLeft=thumb.offsetLeft+thumb.offsetWidth/2-strip.clientWidth/2;
    renderPair(item);
    renderViews(item,ticket);
    loadPhoto(item.views[0].src,ticket,item.name);
  }

  el('.merch-prev').onclick=()=>show(index-1);
  el('.merch-next').onclick=()=>show(index+1);
  zoomButton.onclick=()=>zoom(!zoomed);
  closeButton.onclick=()=>dialog.close();
  dialog.addEventListener('cancel',e=>{
    if(zoomed){e.preventDefault();zoom(false);}
    else if(!layout.hidden){e.preventDefault();showStall();}
  });
  dialog.addEventListener('close',()=>{
    renderId++;
    gesture=null;
    zoom(false);
    returnFocus?.focus?.({preventScroll:true});
    onClose?.(index);
  });
  dialog.addEventListener('click',e=>{
    if(e.target!==dialog)return;
    const r=dialog.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();
  });
  dialog.addEventListener('keydown',e=>{
    if(layout.hidden)return;
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
      e.preventDefault();
      show(index+(e.key==='ArrowRight'?1:-1));
      if(strip.contains(document.activeElement))thumbs[index].focus({preventScroll:true});
    }
  });
  for(const type of ['pointerdown','pointermove','pointerup','wheel','keydown','touchstart','touchmove','touchend'])
    dialog.addEventListener(type,e=>e.stopPropagation());
  strip.addEventListener('wheel',e=>{
    if(Math.abs(e.deltaY)>Math.abs(e.deltaX)){e.preventDefault();strip.scrollLeft+=e.deltaY;}
  },{passive:false});

  picture.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0)return;
    picture.setPointerCapture(e.pointerId);
    gesture={x:e.clientX,y:e.clientY,dx,dy,id:e.pointerId};
  });
  picture.addEventListener('pointermove',e=>{
    if(!gesture||gesture.id!==e.pointerId||!zoomed)return;
    dx=gesture.dx+e.clientX-gesture.x;
    dy=gesture.dy+e.clientY-gesture.y;
    place();
  });
  picture.addEventListener('pointerup',e=>{
    if(gesture?.id!==e.pointerId)return;
    const x=e.clientX-gesture.x,y=e.clientY-gesture.y;
    gesture=null;
    if(!zoomed && Math.abs(x)>38 && Math.abs(x)>1.3*Math.abs(y))show(index+(x<0?1:-1));
    else if(Math.hypot(x,y)<7 && !zoomButton.disabled)zoom(!zoomed);
  });
  picture.addEventListener('lostpointercapture',()=>{gesture=null;});
  return {
    open(i){
      if(!dialog.open){
        returnFocus=document.activeElement;
        origin=null;scrollTop=0;
        showStall();
        dialog.showModal();
        aisle.scrollTop=0;
      }
      if(Number.isInteger(i))enterDetail(i,null);
    },
    isOpen:()=>dialog.open,
    dispose(){renderId++;resize.disconnect();dialog.remove();}
  };
}
