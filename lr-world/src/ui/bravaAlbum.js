import './bravaAlbum.css';

const prints=[
  ['brava-shoulders.jpg','叠肩挥起蓝色球衣'],
  ['brava-cup.jpg','全队举起 Brava 杯'],
  ['brava-mvp.jpg','金靴与 MVP'],
];

export function bravaAlbum(onClose) {
  const dialog=document.createElement('dialog');
  dialog.className='brava-album';
  dialog.setAttribute('aria-label','Brava 杯赛事相册');
  dialog.innerHTML='<button type="button" class="brava-close" aria-label="关闭相册" autofocus>×</button><figure></figure><nav aria-label="切换赛事照片"></nav>';
  const frame=dialog.querySelector('figure'),nav=dialog.querySelector('nav');
  const images=prints.map(([file,alt])=>{const img=new Image();img.alt=alt;img.dataset.src='./stickers/'+file;img.draggable=false;return img;});
  let index=0;
  function select(i) {
    index=(i+prints.length)%prints.length;
    frame.replaceChildren(images[index]);
    dots.forEach((button,j)=>button.setAttribute('aria-current',String(j===index)));
  }
  const dots=prints.map(([,alt],i)=>{
    const button=document.createElement('button');button.type='button';
    button.setAttribute('aria-label','第 '+(i+1)+' 张，'+alt);
    button.addEventListener('click',()=>select(i));nav.append(button);return button;
  });
  dialog.querySelector('.brava-close').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('close',onClose);
  dialog.addEventListener('keydown',e=>{
    e.stopPropagation();
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();select(index+(e.key==='ArrowLeft'?-1:1));}
  });
  let startX=0;
  frame.addEventListener('touchstart',e=>{startX=e.changedTouches[0].clientX;},{passive:true});
  frame.addEventListener('touchend',e=>{const dx=e.changedTouches[0].clientX-startX;if(Math.abs(dx)>48)select(index+(dx<0?1:-1));},{passive:true});
  document.body.append(dialog);
  return {
    isOpen(){return dialog.open;},
    preload(){for(const img of images)if(!img.hasAttribute('src'))img.src=img.dataset.src;},
    open(){if(dialog.open)return;select(0);dialog.showModal();},
  };
}
