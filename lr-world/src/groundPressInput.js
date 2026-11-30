const HOLD_MS = 190;
const DRAG_START_PX = 12;

// 一次地面按压只能落到点走、拖拽或蓄力。蓄力中拖动会转入拖拽。
export function createGroundPressInput({ onTap, onDrag, onChargeStart, onChargeRelease, onChargeCancel }) {
  let press = null;
  let mode = 'pending';
  let timer = null;

  function clearHoldTimer() {
    clearTimeout(timer);
    timer = null;
  }

  function move(event) {
    if (press?.pointerId !== event.pointerId) return false;
    if (Math.hypot(event.clientX - press.clientX, event.clientY - press.clientY) >= DRAG_START_PX && mode !== 'drag') {
      clearHoldTimer();
      if (mode === 'charge') onChargeCancel();
      mode = 'drag';
    }
    if (mode === 'drag') onDrag(event);
    return true;
  }

  return {
    down(event) {
      if (press) return false;
      press = event;
      mode = 'pending';
      timer = setTimeout(() => {
        timer = null;
        if (onChargeStart()) mode = 'charge';
        else {
          mode = 'drag';
          onDrag(press);
        }
      }, HOLD_MS);
      return true;
    },
    move,
    up(event) {
      if (!move(event)) return false;
      clearHoldTimer();
      press = null;
      if (mode === 'charge') onChargeRelease();
      else if (mode === 'pending') onTap(event);
      return true;
    },
    cancel() {
      if (!press) return;
      clearHoldTimer();
      press = null;
      if (mode === 'charge') onChargeCancel();
    },
  };
}
