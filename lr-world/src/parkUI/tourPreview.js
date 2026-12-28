// Scene-only guide layer. Never calls the gameplay jump, story or reward entry points.
// At most two districts are expanded during a pan: its source and its destination.
export function createTourPreview(stages, grounds, picker) {
  let current = null;
  let previous = null;
  function expand(id, show) {
    if (!id || id === 'recruit') return;
    const value = show ? 1 : 0;
    if (id === 'stadium_2034') {
      stages.stadium_2034.setDetailLevel(value);
      stages.cup2034.setDetailLevel(value);
      grounds?.setDetailLevel?.(value);
    } else {
      stages[id]?.setDetailLevel?.(value);
    }
    if (id === 'entrance') picker.setTourLineup(show);
  }
  function releasePrevious() {
    expand(previous,false);
    previous = null;
  }
  return {
    get active() { return current !== null; },
    get cupVisible() { return current === 'stadium_2034' || previous === 'stadium_2034'; },
    visit(id) {
      if (id === current) return false;
      // A fast back press can reuse the still-visible outgoing district.
      if (previous !== id) {
        releasePrevious();
        expand(id,true);
      }
      previous = current;
      current = id;
      return true;
    },
    update(dt, travel) {
      const changed = previous !== null && travel > .55;
      if (changed) releasePrevious();
      if (current === 'entrance' || previous === 'entrance') picker.updateTourLineup(dt);
      return changed;
    },
    end() {
      releasePrevious();
      expand(current,false);
      current = null;
    },
  };
}
