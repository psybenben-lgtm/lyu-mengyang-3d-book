// 2027 新队徽投票广场 · 仅展示本机选择，独立于 2026 四选项票池。

export function createBrandVotePool5(playerStore) {
  const saved = playerStore?.profile?.crestVote2027;
  let voted = Number.isInteger(saved) && saved >= 0 && saved < 5 ? saved : -1;
  const counts = [0, 0, 0, 0, 0];
  if (voted >= 0) counts[voted] = 1;
  let locking = false;
  const listeners = new Set();

  function snapshot() {
    return {
      voted,
      unlocked: voted,
      counts: [...counts],
      total: counts.reduce((a, b) => a + b, 0),
    };
  }

  function notify() {
    const snap = snapshot();
    for (const fn of listeners) fn(snap);
    return snap;
  }

  async function confirmVote(index) {
    if (locking) return { changed: false, mode: 'busy', ...snapshot() };
    if (!Number.isInteger(index) || index < 0 || index >= 5) {
      throw new Error('请选择 01～05 号候选队徽');
    }
    locking = true;
    try {
      const prev = voted;
      if (prev >= 0) {
        return { changed: false, mode: 'same', prev, ...snapshot() };
      }
      if (playerStore && !await playerStore.voteForCrest(index)) {
        return { changed: false, mode: 'same', prev, ...snapshot() };
      }
      voted = index;
      counts[index] = 1;
      const snap = notify();
      return {
        changed: true,
        mode: 'first',
        prev,
        ...snap,
      };
    } finally {
      locking = false;
    }
  }

  return {
    getState: snapshot,
    confirmVote,
    subscribe(fn) {
      listeners.add(fn);
      fn(snapshot());
      return () => listeners.delete(fn);
    },
  };
}
