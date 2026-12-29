import { MathUtils, Vector3 } from 'three';
import './exhibitTitles.css';

const search = new URLSearchParams(location.search);
const choice = search.has('qa') ? search.get('title') : null;
const editions = ['paws', 'postcard', 'sportsday'];
export let titleLayout = [...editions, 'calendar', 'notebook', 'slate', 'patch'].includes(choice) ? choice : 'paws';

const threadBall = `<svg viewBox="0 0 68 68" fill="none" stroke="currentColor" stroke-width="2.1" aria-hidden="true">
  <circle cx="34" cy="34" r="31" fill="#f8f2dd" stroke-width="3"/>
  <circle cx="34" cy="34" r="27.5" stroke-width="1.6" stroke-dasharray="3 2.8"/>
  <g transform="rotate(-15 34 34)" stroke-linejoin="round">
    <path d="M34 21 46 30 41 44 27 44 22 30Z" fill="currentColor"/>
    <path d="M34 24V11M44 30l13-6M40 43l9 10M28 43l-8 10M24 30l-13-6"/>
    <path fill="currentColor" d="m25 11 9-3 9 3-9 4Zm32 14 2 10-5-2-3-7 3-5ZM49 53l-9 5 4-8 8-2Zm-30 0 9 5-4-8-8-2Zm-8-28-2 10 5-2 3-7-3-5Z"/>
  </g></svg>`;

// A line break is an editorial choice: keep names, age groups and cups intact.
// Plain titles still use the width of the available space to balance their lines.
function appendTitle(parent, text, accent) {
  const offset = accent ? text.indexOf(accent) : -1;
  if (offset < 0) {
    parent.textContent = text;
    return;
  }
  const mark = document.createElement('em');
  mark.textContent = accent;
  parent.append(text.slice(0, offset), mark, text.slice(offset + accent.length));
}

// The map pin, the opened plaque and the reader repeat the very same title.
export function makeEventHeading(data) {
  const heading = document.createElement('header');
  heading.className = 'event-heading';
  heading.dataset.layout = titleLayout;
  heading.innerHTML = `
    <i class="event-binding" aria-hidden="true"></i>
    <i class="event-trim" aria-hidden="true"></i>
    <h2><time><b></b><span></span></time><span class="exhibit-event"></span></h2>
    <p></p>`;
  const binding = heading.querySelector('.event-binding');
  if (titleLayout === 'patch') binding.innerHTML = threadBall;
  const date = heading.querySelector('time');
  date.dateTime = data.date.replaceAll('.', '-');
  const [year, ...rest] = data.date.split('.');
  date.querySelector('b').textContent = year;
  date.querySelector('span').textContent = data.endYear || rest.join('.');
  date.classList.toggle('year-only', !rest.length && !data.endYear);
  if (data.endYear) {
    date.classList.add('year-range');
    date.setAttribute('aria-label', year + ' 年至 ' + data.endYear + ' 年');
  }
  const title = heading.querySelector('.exhibit-event');
  const lines = data.title.trim().split(/\s*\n\s*/, 2);
  if (lines.length === 2) {
    heading.classList.add('has-subject');
    const subject = document.createElement('span');
    subject.className = 'event-subject';
    appendTitle(subject, lines[0], data.accent);
    title.before(subject);
  }
  const result = lines.at(-1);
  appendTitle(title, result, data.accent);
  const n = Array.from(result.replace(/\s/g, '')).length;
  heading.classList.toggle('lengthy', n > 11);
  heading.classList.toggle('two-lines', n > 15);
  heading.querySelector('p').textContent = data.subtitle;
  return heading;
}

const clamp = MathUtils.clamp;
const intersects = (a,b) => a.left < b.right + 7 && a.right + 7 > b.left &&
  a.top < b.bottom + 22 && a.bottom + 22 > b.top;

// Coordinates are screen pixels, projected every frame. Only the compact
// form accepts clicks. During assembly the same object moves to the safe
// reading area, then unwraps the caption when the scene becomes ready.
export class EventLabels {
  constructor(stages, entries, visit) {
    this.point = new Vector3();
    this.reduced = matchMedia('(prefers-reduced-motion: reduce)');
    this.layer = document.createElement('div');
    this.layer.className = 'event-label-layer';
    this.layer.hidden = true;
    this.pins = [];
    for (const {cfg, inst} of stages) {
      const data = entries[cfg.id] ?? inst.story?.data;
      if (!data) continue;
      const pin = document.createElement('div');
      pin.className = 'event-pin';
      pin.dataset.stage = cfg.id;
      pin.dataset.phase = 'map';
      pin.hidden = true;
      const heading = makeEventHeading(data);
      heading.classList.add('exhibit-ticket');
      const hit = document.createElement('button');
      hit.type = 'button';
      hit.className = 'event-visit';
      hit.setAttribute('aria-label', '前往' + data.date + (data.endYear ? ' 至 ' + data.endYear : '') + ' ' + data.title.replaceAll('\n', ' '));
      hit.onclick = () => visit(cfg.id, inst);
      pin.append(heading, hit);
      this.layer.append(pin);
      const landing = document.createElement('i');
      landing.className = 'event-landing';
      landing.hidden = true;
      landing.setAttribute('aria-hidden','true');
      this.layer.append(landing);
      this.pins.push({cfg, inst, pin, hit, landing, caption:heading.querySelector('p')});
    }
    document.body.append(this.layer);
    // The three review URLs allow comparisons in place, including while reading.
    // In the normal game there are no keyboard overrides or extra controls.
    if (editions.includes(choice)) {
      // Capture here since the reader blocks game keyboard events while open.
      window.addEventListener('keydown', event => {
        if (event.ctrlKey || event.metaKey || event.altKey || event.repeat ||
            event.target.closest?.('input, textarea, select, [contenteditable]')) return;
        const layout = editions[Number(event.key) - 1];
        if (!layout || titleLayout === layout) return;
        event.preventDefault();
        titleLayout = layout;
        for (const node of document.querySelectorAll('.event-heading, .exhibit-labels, .exhibit-letter')) {
          node.dataset.layout = layout;
        }
        this.width = 0;
        const url = new URL(location.href);
        url.searchParams.set('title', layout);
        history.replaceState(history.state, '', url);
      }, true);
    }
  }

  draw(camera, active, overview, visible, dt, focusAnchor = null) {
    if (this.layer.hidden === visible) {
      this.layer.hidden = !visible;
      if (!visible) {
        for (const {inst} of this.pins) if (inst.portalArrow) inst.portalArrow.material.visible = true;
      }
    }
    if (!visible) return;
    const w = innerWidth, h = innerHeight;
    const portrait = w < h && w <= 780;
    const small = w <= 680;
    const reserved = [];
    const resized = w !== this.width || h !== this.height || this.overview !== overview;
    this.width = w;
    this.height = h;
    this.overview = overview;
    const fx = focusAnchor?.x || 0, fz = focusAnchor?.z || 0;
    const camDist = Math.hypot(camera.position.x - fx, camera.position.y, camera.position.z - fz);
    const span = (camera.top != null && camera.bottom != null && camera.top !== camera.bottom)
      ? Math.abs(camera.top - camera.bottom)
      : Math.max(8, camDist * 0.48);
    let nearestItem = null;
    if (focusAnchor) {
      let bestDist = Infinity;
      for (const item of this.pins) {
        const d = Math.hypot(item.inst.cx - (focusAnchor.x || 0), item.inst.cz - (focusAnchor.z || 0));
        if (d < bestDist) {
          bestDist = d;
          nearestItem = item;
        }
      }
      if (focusAnchor.maxDist != null && bestDist > focusAnchor.maxDist) nearestItem = null;
    }
    const ease = this.reduced.matches ? 1 : 1 - Math.exp(-10 * dt);
    for (const item of this.pins) {
      const {inst, pin, hit, caption, landing} = item;
      const dormant = inst.state === 'dormant' || inst.state === 'collapsing';
      let showLanding = false;
      const dock = !overview && inst === active && !dormant;
      const phase = !dock ? 'map' : inst.state === 'building' ? 'arriving' : 'open';
      const tiny = overview || w < 520 || h < 500;
      const ground = this.point.set(inst.cx, 0, inst.cz).project(camera);
      const anchorX = (1 + ground.x) * .5 * w;
      const anchorY = (1 - ground.y) * .5 * h;
      const crowdedOut = !dock && focusAnchor && (
        !nearestItem ||
        (item !== nearestItem && (focusAnchor.onlyNearest || Math.hypot(inst.cx - nearestItem.inst.cx, inst.cz - nearestItem.inst.cz) < 20))
      );
      // No off-screen wayfinding tags, and no other label over an active exhibit.
      if (crowdedOut || (!dock && ((!overview && active) || Math.abs(ground.z)>1 ||
          anchorX < -16 || anchorX > w+16 || anchorY < -35 || anchorY > h+20))) {
        if (inst.portalArrow) inst.portalArrow.material.visible = true;
        if (!pin.hidden) pin.hidden = true;
        if (!landing.hidden) landing.hidden = true;
        continue;
      }
      const entering = pin.hidden;
      if (entering) pin.hidden = false;
      pin.classList.toggle('is-focus', Boolean(nearestItem && item === nearestItem));
      if (pin.dataset.phase !== phase || entering || resized) {
        pin.dataset.phase = phase;
        pin.classList.toggle('is-overview', overview);
        hit.hidden = dock;
        caption.setAttribute('aria-hidden', String(phase !== 'open'));
        if (!dock) {
          item.pinWidth = pin.offsetWidth;
          item.pinHeight = pin.offsetHeight;
        }
      }
      let x, y;
      if (dock) {
        x = w / 2;
        y = portrait ? Math.max(141, h*.17) : h <= 500 ? 10 : 18;
      } else {
        const width = item.pinWidth, height = item.pinHeight;
        const edge = width / 2 + 12;
        const minY = overview ? (w <= 680 ? 154 : 74) : portrait ? 143 : 16;
        const bottom = overview ? 64 : portrait ? 127 : 87;
        const lift = dormant || overview ? 0 : 2.9 * h / span * Math.cos(camera.rotation.x);
        x = clamp(anchorX, edge, w - edge);
        y = anchorY - height - Math.max(overview ? 24 : tiny ? 38 : 46, lift + 12);
        if (!overview && !portrait && y < 158) {
          const left = small ? 164 : 202;
          if (x-edge < left && w > 2*edge + left + 16) x = left + edge;
          if (x+edge > w-164 && w > 2*edge+182) x = w - 164 - edge;
        }
        // On a return visit the models can still be standing. If the upper
        // margin is occupied, put the compact title just below the display.
        if (y < minY && (overview || !dormant)) {
          const room = overview ? 24 : Math.min(.22*h, 2.72*h/span);
          y = anchorY + room;
          // Leave the centre clear for the visitor on the way out of a tall display.
          if (portrait && !overview && !active && anchorY < h * .5) {
            y = Math.min(y, h * .5 - 1.35 * h / span - height);
          }
        }
        y = clamp(y, minY, h-height-bottom);
        const bounds = {left:x-width/2,right:x+width/2,top:y,bottom:y+height};
        for (const other of reserved) {
          if (!intersects(bounds,other)) continue;
          bounds.top = other.bottom + 24;
          bounds.bottom = bounds.top + height;
        }
        if (bounds.bottom > h-bottom) {
          pin.hidden = true;
          landing.hidden = true;
          if (inst.portalArrow) inst.portalArrow.material.visible = true;
          continue;
        }
        y = bounds.top;
        reserved.push(bounds);
        const dx = clamp(anchorX-x, -width*.39, width*.39);
        pin.classList.toggle('below-point', anchorY < y + height*.5);
        if (dormant && !overview && anchorY > y+height+20) {
          showLanding = true;
          landing.style.transform = 'translate3d('+Math.round(anchorX)+'px,'+Math.round(anchorY)+'px,0) translate(-50%,-50%)';
        }
        pin.style.setProperty('--tip-x', Math.round(dx) + 'px');
      }
      if (inst.portalArrow) inst.portalArrow.material.visible = false;
      if (landing.hidden === showLanding) landing.hidden = !showLanding;
      const changing = item.dock !== dock;
      if (entering || resized) {
        item.x = x;
        item.y = y;
      } else {
        const alpha = changing || dock || item.travelling ? ease : 1;
        item.x += (x-item.x)*alpha;
        item.y += (y-item.y)*alpha;
      }
      item.dock = dock;
      item.travelling = Math.abs(item.x-x)+Math.abs(item.y-y) > .5;
      const transform = 'translate3d('+item.x.toFixed(1)+'px,'+item.y.toFixed(1)+'px,0) translateX(-50%)';
      if (transform !== item.transform) pin.style.transform = item.transform = transform;
    }
  }
}