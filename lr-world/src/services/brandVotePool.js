export const VOTE_KEY = 'brand-vote:2026:v1';
export const CHOICES = ['蓝红雄狮', '烈焰金狮', '醒狮跃射', '雄狮少年'];
export function emptyPool() { return { v: 1, counts: [0, 0, 0, 0], votes: [] }; }
export function readPool(value) {
  if (value == null) return emptyPool();
  if (value.v !== 1 || !Array.isArray(value.votes) || !Array.isArray(value.counts) || value.counts.length !== 4) throw new Error('投票数据暂时无法读取');
  const counts = [0, 0, 0, 0], seen = new Set();
  for (const vote of value.votes) {
    if (!vote || typeof vote.uid !== 'string' || !vote.uid || seen.has(vote.uid) || !Number.isInteger(vote.choice) || vote.choice < 0 || vote.choice > 3) throw new Error('投票数据暂时无法读取');
    counts[vote.choice]++; seen.add(vote.uid);
  }
  if (!counts.every((n, i) => n === value.counts[i])) throw new Error('投票计数正在核对，请稍后再试');
  return value;
}
export function publicVote(pool, uid, mode) {
  return { counts: [...pool.counts], myVote: pool.votes.find(v => v.uid === uid)?.choice ?? null, mode, ready: true };
}
export function addVote(value, uid, choice) {
  const pool = readPool(value);
  if (!uid) throw new Error('请先登录，再投票');
  if (!Number.isInteger(choice) || choice < 0 || choice > 3) throw new Error('请选择一个方案');
  const old = pool.votes.find(v => v.uid === uid);
  if (old) return { pool, added: false };
  const counts = [...pool.counts]; counts[choice]++;
  return { pool: { v: 1, counts, votes: [...pool.votes, { uid, choice }] }, added: true };
}

