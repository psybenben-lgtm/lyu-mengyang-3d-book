import { makeEventHeading, titleLayout } from './eventLabels.js';
import { buildAlbum } from '../scenes/exhibitAlbum.js';
import './exhibitStory.css';
import './exhibitEditions.css';
import './pawStandard.css';

// Shared by the album, the projected buttons and the end of each performance.
export class ExhibitStory {
  constructor(data) {
    this.data = data;
    this.primaryAction = data.primaryAction ?? 'primary';
    this.performing = false;
    this.readDelay = null;
    this.time = 0;
    this.root = document.createElement('section');
    this.root.className = 'exhibit-labels';
    this.root.dataset.layout = titleLayout;
    const labelText = data.title.replaceAll('\n', ' ');
    this.root.setAttribute('aria-label', labelText);
    this.root.hidden = true;
    if (!data.cues?.[this.primaryAction] || !data.pages?.length ||
        data.pages.some(p => p.kind !== 'photo' || !p.img || !p.alt || !p.caption || !p.heading || !p.body?.length)) {
      throw new Error('展品需要一条主提示，每页需有真实照片、替代文字、图注、标题与正文。');
    }
    mountExhibitCue(this);
    this.dialog = document.createElement('dialog');
    this.dialog.className = 'exhibit-letter';
    this.dialog.dataset.layout = titleLayout;
    this.dialog.setAttribute('aria-label', labelText + ' · 赛事图文');
    this.dialog.innerHTML = `
      <article>
        <button type="button" class="letter-close" aria-label="关闭详情" autofocus>×</button>
        <div class="letter-layout">
          <div class="letter-album">
            <figure><img draggable="false"><figcaption></figcaption></figure>
            <nav aria-label="翻阅图文">
              <button type="button" aria-label="上一页">‹</button>
              <div class="letter-thumbs"></div>
              <button type="button" aria-label="下一页">›</button>
            </nav>
          </div>
          <section aria-live="polite" aria-atomic="true">
            <div class="letter-chapter">
              <div class="letter-index"><span></span><strong></strong></div>
              <h3></h3>
            </div>
            <div class="letter-copy"></div>
            <footer></footer>
          </section>
        </div>
      </article>`;
    const find = selector => this.dialog.querySelector(selector);
    const heading = makeEventHeading(data);
    heading.append(find('.letter-close'));
    find('article').prepend(heading);
    this.credit = document.createElement('span');
    const source = document.createElement(data.sourceUrl ? 'a' : 'span');
    if (data.sourceUrl) {
      source.href = data.sourceUrl;
      source.target = '_blank';
      source.rel = 'noopener noreferrer';
    }
    source.textContent = data.source || '';
    find('footer').append(this.credit, source);
    find('footer').hidden = !data.source && !data.pages.some(p => p.credit);
    this.footer = find('footer');
    if (data.yearTabs) this.dialog.classList.add('year-album');
    this.thumbs = data.pages.map((page, i) => {
      const thumb = document.createElement('button');
      thumb.type = 'button';
      thumb.setAttribute('aria-label', '第' + (i + 1) + '页，' + page.heading);
      const label = document.createElement('span');
      const number = document.createElement('small');
      number.textContent = String(i+1).padStart(2, '0') + ' ';
      if (data.yearTabs) {
        label.textContent = page.tab;
        thumb.setAttribute('aria-label', page.tab + ' 年，' + page.heading);
      } else label.append(number, page.tab);
      thumb.append(label);
      thumb.onclick = () => this.show(i);
      find('.letter-thumbs').append(thumb);
      return thumb;
    });
    find('.letter-close').onclick = () => this.dialog.close();
    find('nav > button:first-child').onclick = () => this.show(this.index - 1);
    find('nav > button:last-child').onclick = () => this.show(this.index + 1);
    this.dialog.onclick = e => { if (e.target === this.dialog) this.dialog.close(); };
    // A swipe can leave focus on the document body. Capture arrows while
    // the modal is open so they never steer the player under the album.
    this.onKey = e => {
      if (!this.isOpen) return;
      e.stopPropagation();
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        this.show(this.index + (e.key === 'ArrowLeft' ? -1 : 1));
      }
    };
    this.dialog.onclose = () => {
      if (!this.isOpen) window.removeEventListener('keydown', this.onKey, true);
    };
    let start;
    const figure = find('figure');
    figure.onpointerdown = e => {
      figure.setPointerCapture(e.pointerId);
      start = [e.clientX, e.clientY];
    };
    figure.onpointerup = e => {
      if (!start) return;
      const dx = e.clientX - start[0], dy = e.clientY - start[1];
      if (Math.abs(dx) > Math.max(32, Math.abs(dy))) this.show(this.index - Math.sign(dx));
      start = null;
    };
    figure.onpointercancel = () => { start = null; };
    document.body.append(this.root, this.dialog);
  }

  get isOpen() { return this.dialog.open; }
  get busy() { return this.performing || this.readDelay !== null || this.isOpen; }

  mountAlbum(parent, pages = this.data.pages) {
    if (!this.album) this.album = buildAlbum(parent, pages);
    return this.album;
  }

  // Only a player-initiated show can queue a reading. A looping preview cannot.
  beginPerformance() {
    if (this.busy) return false;
    this.performing = true;
    return true;
  }

  completePerformance(delay = 0) {
    if (!this.performing) return;
    this.performing = false;
    this.readDelay = Math.max(0, delay);
  }

  reset() {
    this.performing = false;
    this.readDelay = null;
    if (this.isOpen) this.dialog.close();
    this.root.hidden = true;
  }

  update(dt, near) {
    this.time += dt;
    this.album?.update(this.time, near && !this.busy);
    if (!near) {
      this.readDelay = null;
      this.performing = false;
    } else if (this.readDelay !== null) {
      this.readDelay -= dt;
      if (this.readDelay <= 0) {
        this.readDelay = null;
        this.open();
      }
    }
  }

  open(index = 0) {
    if (this.busy) return;
    if (!this.data.yearTabs) this.thumbs.forEach((thumb, i) => {
      if (thumb.querySelector('img')) return;
      const photo = new Image();
      photo.alt = '';
      photo.src = this.data.pages[i].img;
      thumb.append(photo);
    });
    this.show(index);
    this.dialog.showModal();
    window.addEventListener('keydown', this.onKey, true);
    this.dialog.scrollTop = 0;
  }

  show(index) {
    const pages = this.data.pages;
    this.index = (index + pages.length) % pages.length;
    const page = pages[this.index];
    const find = selector => this.dialog.querySelector(selector);
    const photo = find('figure img');
    photo.src = page.img;
    photo.alt = page.alt;
    find('figcaption').textContent = page.caption;
    this.credit.textContent = page.credit || '';
    if (this.data.yearTabs) {
      this.footer.replaceChildren();
      const link = (title, url) => {
        const a = document.createElement('a');
        a.textContent = title;
        a.href = url;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        this.footer.append(a);
      };
      if (page.photoUrl) link('图片 · ' + page.credit, page.photoUrl);
      if (page.sourceUrl && page.sourceUrl !== page.photoUrl) link('赛况 · ' + page.source, page.sourceUrl);
      this.footer.hidden = !this.footer.childElementCount;
    }
    find('.letter-index span').textContent = page.chapter || [this.data.place, this.data.event].filter(Boolean).join(' · ');
    find('.letter-index strong').textContent = (this.index + 1) + ' / ' + pages.length;
    find('h3').textContent = page.heading;
    find('.letter-copy').replaceChildren(...page.body.map(line => {
      const p = document.createElement('p');
      p.textContent = line;
      return p;
    }));
    this.thumbs.forEach((thumb, i) => thumb.setAttribute('aria-current', String(i === this.index)));
  }

  draw(...args) { drawExhibitCue.call(this,...args); }
}

// The yearbook shares the same cue without creating a photo dialog per page.
export function mountExhibitCue(view) {
  // One action, one bubble. The ring is also a generous pointer target.
  view.cue = document.createElement('button');
  view.cue.type = 'button';
  view.cue.className = 'exhibit-cue';
  view.cue.dataset.action = view.primaryAction;
  view.cue.dataset.role = 'primary';
  view.cue.textContent = view.data.cues[view.primaryAction];
  view.ring = document.createElement('button');
  view.ring.type = 'button';
  view.ring.tabIndex = -1;
  view.ring.setAttribute('aria-hidden', 'true');
  view.ring.className = 'exhibit-hotspot';
  view.ring.innerHTML = '<i></i><i></i><i></i>';
  view.ring.onclick = view.cue.onclick = () => view.onAction?.(view.primaryAction);
  view.root.append(view.ring, view.cue);
}

export function drawExhibitCue(camera, visible, center, worldRadius = 1, replay = false) {
  const p = visible && !this.busy && center?.clone?.().project(camera);
  const show = !!p && Math.abs(p.x) < 1 && Math.abs(p.y) < 1 && Math.abs(p.z) <= 1;
  if (this.root.hidden === show) this.root.hidden = !show;
  if (!show) return;
  const w = innerWidth, h = innerHeight;
  const x = (1 + p.x) * .5 * w, y = (1 - p.y) * .5 * h;
  const span = (camera.top != null && camera.bottom != null) ? (camera.top - camera.bottom) : 12;
  const r = Math.max(this.data.minCueRadius ?? 29, worldRadius * camera.zoom * h / span);
  const text = replay && this.data.replay || this.data.cues[this.primaryAction];
  if (this.cue.textContent !== text) this.cue.textContent = text;
  this.ring.style.cssText = 'left:'+x+'px;top:'+y+'px;width:'+r*2+'px;height:'+r*2+'px';
  const half = this.cue.offsetWidth / 2;
  const side = !this.data.cueAbove && !replay && Math.max(w-x,x) >= r + half*2 + 27;
  const left = w - x < r + half*2 + 27;
  const below = !side && (this.data.cueBelow ?? (y - r < this.cue.offsetHeight + (h > w ? 246 : h < 520 ? 93 : 160)));
  this.cue.classList.toggle('cue-side',side);
  this.cue.classList.toggle('cue-left',side && left);
  this.cue.classList.toggle('cue-below',below);
  const dx = Math.max(half+8-x,Math.min(this.data.cueOffsetX ?? 0,w-half-8-x));
  this.cue.style.setProperty('--push', (side ? 0 : dx)+'px');
  this.cue.style.left = (side ? x+(left?-1:1)*(r+4) : x)+'px';
  this.cue.style.top = (side ? y : y+(below?1:-1)*(r+4))+'px';
}
