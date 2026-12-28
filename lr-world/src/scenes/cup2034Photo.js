// The viewer and the printed thumbnail share the same framing. The original
// files remain intact for the source archive and the local download.
export function framePhoto(image,page){
  image.style.aspectRatio=String(page.frame.ratio);
  image.style.objectPosition='center '+page.frame.align;
}

export class CupPhoto {
  constructor(){
    const viewer=document.createElement('dialog');
    this.dialog=viewer;
    viewer.className='cup-photo';
    viewer.innerHTML=`<div class="cup-photo-area">
      <div class="cup-frame"><img draggable="false"></div>
      <button type="button" class="cup-west" aria-label="向左看">‹</button>
      <button type="button" class="cup-east" aria-label="向右看">›</button>
    </div>
    <div class="cup-film-info"><strong></strong><p></p></div>
    <nav>
      <button type="button" class="cup-scale">放大</button>
      <a class="cup-save" download="首届2034杯-苏州开幕式-董路频道.jpg">保存原图</a>
      <button type="button" class="cup-close" autofocus>返回</button>
    </nav>`;
    document.body.append(viewer);
    const find=s=>viewer.querySelector(s);
    this.image=find('img');
    this.scaleButton=find('.cup-scale');
    this.save=find('.cup-save');
    this.scaleButton.onclick=()=>this.zoom(!this.large);
    find('.cup-close').onclick=()=>viewer.close();
    find('.cup-west').onclick=()=>this.zoom(true,this.focus-.25);
    find('.cup-east').onclick=()=>this.zoom(true,this.focus+.25);
    this.image.onclick=e=>{
      const box=this.image.getBoundingClientRect();
      this.zoom(!this.large,(e.clientX-box.left)/box.width);
    };
    viewer.onclick=e=>{
      if(e.target===viewer||e.target===find('.cup-photo-area'))viewer.close();
    };
    viewer.onkeydown=e=>e.stopPropagation();
  }
  zoom(large,focus=.5){
    this.large=large;this.focus=Math.max(0,Math.min(1,focus));
    this.dialog.style.setProperty('--centre',this.focus*100+'%');
    this.dialog.classList.toggle('enlarged',large);
    this.dialog.querySelector('.cup-west').disabled=this.focus===0;
    this.dialog.querySelector('.cup-east').disabled=this.focus===1;
    this.scaleButton.textContent=large?'全景':'放大';
    this.scaleButton.setAttribute('aria-pressed',String(large));
  }
  show(page){
    this.zoom(false);
    const v=this.dialog;
    v.setAttribute('aria-label',page.caption);
    v.style.setProperty('--ratio',String(page.frame.ratio));
    framePhoto(this.image,page);
    this.image.alt=page.alt;
    this.image.src=page.img;
    v.querySelector('strong').textContent=(page.photoDate??(page.tab+'.'+page.date))+'　'+page.caption;
    v.querySelector('p').textContent='图片来源　'+page.credit;
    if(v.classList.contains('keepsake'))this.save.href=page.img;
    else this.save.removeAttribute('href');
  }
  open(page,keepsake=false){
    if(this.dialog.open)return;
    this.dialog.classList.toggle('keepsake',keepsake);
    this.dialog.querySelector('.cup-close').textContent=keepsake?'返回球场':'返回相册';
    this.show(page);
    this.dialog.showModal();
  }
}
