import './bravaAlbum.css';

// The on-field camera opens the original photographs without replaying the story.
export function bravaAlbum(pages) {
  const dialog = document.createElement('dialog');
  dialog.className = 'brava-album';
  dialog.setAttribute('aria-label', 'Brava 杯赛事相册');
  dialog.innerHTML = `
    <button type="button" class="brava-close" aria-label="关闭相册" autofocus>×</button>
    <figure><img draggable="false"><figcaption aria-live="polite"></figcaption></figure>
    <nav aria-label="翻阅赛事照片">
      <button type="button" aria-label="上一张">‹</button>
      <div></div>
      <button type="button" aria-label="下一张">›</button>
    </nav>`;
  const frame = dialog.querySelector('figure');
  const photo = frame.querySelector('img');
  const nav = dialog.querySelector('nav');
  let index = 0;
  function select(i) {
    index = (i + pages.length) % pages.length;
    photo.src = pages[index].img;
    photo.alt = pages[index].alt;
    frame.querySelector('figcaption').textContent = pages[index].caption;
    thumbs.forEach((button, j) => button.setAttribute('aria-current', String(j === index)));
  }
  const thumbs = pages.map(({ caption }, i) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('aria-label', '第 ' + (i + 1) + ' 张，' + caption);
    button.onclick = () => select(i);
    nav.querySelector('div').append(button);
    return button;
  });
  function preload() {
    thumbs.forEach((button, i) => {
      if (button.firstChild) return;
      const thumb = new Image();
      thumb.alt = '';
      thumb.src = pages[i].img;
      button.append(thumb);
    });
  }
  nav.firstElementChild.onclick = () => select(index - 1);
  nav.lastElementChild.onclick = () => select(index + 1);
  dialog.querySelector('.brava-close').onclick = () => dialog.close();
  dialog.onclick = e => { if (e.target === dialog) dialog.close(); };
  dialog.onkeydown = e => {
    e.stopPropagation();
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      select(index + (e.key === 'ArrowLeft' ? -1 : 1));
    }
  };
  let start;
  frame.onpointerdown = e => {
    frame.setPointerCapture(e.pointerId);
    start = [e.clientX, e.clientY];
  };
  frame.onpointerup = e => {
    if (!start) return;
    const dx = e.clientX - start[0], dy = e.clientY - start[1];
    if (Math.abs(dx) > Math.max(32, Math.abs(dy))) select(index - Math.sign(dx));
    start = null;
  };
  frame.onpointercancel = () => { start = null; };
  document.body.append(dialog);
  return {
    isOpen: () => dialog.open,
    preload,
    close: () => dialog.close(),
    open() {
      if (dialog.open) return;
      preload();
      select(0);
      dialog.showModal();
    },
  };
}
