// ============================================================================
// 玩家历史档案、唯一专属数字编号与收集背包适配层（PlayerStore）
// 设计原则：渲染与交互代码只依赖此统一接口；底层支持 LocalAdapter（离线/静态托管立即可用）
// 与 CloudAdapter（未来确定服务器后无缝切换至 Supabase / CloudBase / Node+SQLite）。
// ============================================================================

import { STARTER_UNLOCKED_HOME_PROPS, STARTER_HOME_ITEMS, HOME_PROPS_CATALOG } from '../home/homeCatalog.js';
import { ONBOARDING_TASK, FIRST_TOUR_TASK, CREST_VOTE_TASK, CUP2034_YEAR_TASKS, ZONE04_EVENT_TASKS, PARK_SPOT_TASKS } from './rewardTasks.js';

const PROFILE_KEY = 'lyu_player_profile_v1';
export const INITIAL_GACHA_TICKETS = 0;
export const STARDUST_PER_TICKET = 3;

export function getLocalDateKey(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function createEmptyDailyClaims() {
  return {
    date: getLocalDateKey(),
    login: false,
    share: false,
    news: false,
    submissionsCount: 0,
  };
}

class LocalPlayerAdapter {
  async loadProfile() {
    try {
      const raw = localStorage.getItem(PROFILE_KEY);
      if (raw) return JSON.parse(raw);
    } catch (_) {}
    return null;
  }

  async saveProfile(profile, strict = false) {
    try {
      localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
    } catch (err) { if (strict) throw err; }
    return profile;
  }

  async claimSerialNumber() {
    // 本地阶段生成带校验感的 6 位纪念编号（上线后由后端原子自增序列 INCR 下发真实全球唯一号）
    const base = 1000 + Math.floor(Math.random() * 8999);
    return `NO.00${base}`;
  }
}

class CloudPlayerAdapter {
  constructor(endpoint) {
    this.endpoint = endpoint;
  }
  async loadProfile(uid) {
    const r = await fetch(`${this.endpoint}/profile?uid=${encodeURIComponent(uid)}`);
    return r.ok ? r.json() : null;
  }
  async saveProfile(profile, strict = false) {
    const r = await fetch(`${this.endpoint}/profile`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(profile),
    });
    if(strict && !r.ok) throw new Error('Profile write failed');
    return r.ok ? r.json() : profile;
  }
  async claimSerialNumber(uid) {
    const r = await fetch(`${this.endpoint}/claim-serial`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ uid }),
    });
    const data = await r.json();
    return data.serialNo;
  }
}

export class PlayerStore {
  constructor({ apiEndpoint = null } = {}) {
    this.adapter = apiEndpoint ? new CloudPlayerAdapter(apiEndpoint) : new LocalPlayerAdapter();
    this.profile = null;
    this.listeners = new Set();
  }

  async init() {
    let p = await this.adapter.loadProfile();
    if (!p) {
      p = {
        uid: crypto.randomUUID ? crypto.randomUUID() : 'u_' + Date.now().toString(36),
        serialNo: null,          // 玩家领取专属纪念卡/编号后写入，如 "NO.008924"
        createdAt: new Date().toISOString(),
        visitedStages: [],       // 已唤醒探索过的场景 ID
        inventory: [],           // 收集到的物品背包 [{ id, name, icon, acquiredAt, meta }]
        stats: { goalsScored: 0, stepsWalked: 0, gachaTickets: INITIAL_GACHA_TICKETS, gachaDraws: 0, stardust: 0 },
        rewardGrants: [],        // 已发放过的抽卡券里程碑键，防止重复刷券
        dailyClaims: createEmptyDailyClaims(),
        adoptedSubmissions: [],
        home: {
          unlockedProps: [...STARTER_UNLOCKED_HOME_PROPS],
          items: STARTER_HOME_ITEMS.map((it) => ({ ...it })),
        },
      };
      await this.adapter.saveProfile(p);
    } else {
      p.stats = p.stats || { goalsScored: 0, stepsWalked: 0 };
      if (typeof p.stats.gachaTickets !== 'number') p.stats.gachaTickets = INITIAL_GACHA_TICKETS;
      if (typeof p.stats.gachaDraws !== 'number') p.stats.gachaDraws = 0;
      if (typeof p.stats.stardust !== 'number') p.stats.stardust = 0;
      if (!Array.isArray(p.rewardGrants)) p.rewardGrants = [];
      if (!p.dailyClaims || p.dailyClaims.date !== getLocalDateKey()) {
        p.dailyClaims = createEmptyDailyClaims();
      }
      if (!Array.isArray(p.adoptedSubmissions)) p.adoptedSubmissions = [];
      if (!p.home || !Array.isArray(p.home.items)) {
        p.home = {
          unlockedProps: [...STARTER_UNLOCKED_HOME_PROPS],
          items: STARTER_HOME_ITEMS.map((it) => ({ ...it })),
        };
      } else {
        const set = new Set([...(p.home.unlockedProps || []), ...STARTER_UNLOCKED_HOME_PROPS]);
        p.home.unlockedProps = [...set];
      }
    }
    this.profile = p;
    return p;
  }

  onChange(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  emit() {
    this.listeners.forEach(fn => fn(this.profile));
  }

  // 领取玩家专属唯一数字编号（幂等：领过则直接返回已有编号）
  async ensureSerialNumber() {
    if (!this.profile) await this.init();
    if (!this.profile.serialNo) {
      this.profile.serialNo = await this.adapter.claimSerialNumber(this.profile.uid);
      await this.adapter.saveProfile(this.profile);
      this.emit();
    }
    return this.profile.serialNo;
  }

  // 收集物品进入背包（防重复收集可配置 unique）
  async collectItem(item, { unique = true } = {}) {
    if (!this.profile) await this.init();
    if (unique && this.profile.inventory.some(x => x.id === item.id)) {
      return false;
    }
    this.profile.inventory.push({
      id: item.id,
      name: item.name,
      category: item.category || 'souvenir',
      acquiredAt: new Date().toISOString(),
      meta: item.meta || {},
    });
    await this.adapter.saveProfile(this.profile);
    this.emit();
    return true;
  }

  async markStageVisited(stageId) {
    if (!this.profile) await this.init();
    let changed = false;
    if (stageId && !this.profile.visitedStages.includes(stageId)) {
      this.profile.visitedStages.push(stageId);
      changed = true;
    }
    const unlocked = this._unlockHomePropsForStageSync(stageId);
    if (unlocked.length > 0) changed = true;
    if (changed) {
      await this.adapter.saveProfile(this.profile);
      this.emit();
    }
    return unlocked;
  }

  _unlockHomePropsForStageSync(stageId) {
    if (!this.profile?.home) return [];
    const list = this.profile.home.unlockedProps || [];
    const newly = [];
    for (const def of HOME_PROPS_CATALOG) {
      if (def.unlockStage === stageId && !list.includes(def.id)) {
        list.push(def.id);
        newly.push(def);
      }
    }
    return newly;
  }

  getHomeData() {
    if (!this.profile?.home) {
      return {
        unlockedProps: [...STARTER_UNLOCKED_HOME_PROPS],
        items: STARTER_HOME_ITEMS.map((it) => ({ ...it })),
      };
    }
    return this.profile.home;
  }

  async saveHomeItems(items) {
    if (!this.profile) await this.init();
    this.profile.home = this.profile.home || {
      unlockedProps: [...STARTER_UNLOCKED_HOME_PROPS],
      items: [],
    };
    this.profile.home.items = items.map((it) => ({ ...it }));
    await this.adapter.saveProfile(this.profile);
    this.emit();
  }

  getStarterCharacter() {
    return this.profile?.starterCharId || null;
  }

  async setStarterCharacter(charId) {
    if (!this.profile) await this.init();
    this.profile.starterCharId = charId || 'lyu';
    await this.adapter.saveProfile(this.profile);
    this.emit();
    return this.profile.starterCharId;
  }

  async incrementStat(key, delta = 1) {
    if (!this.profile) await this.init();
    this.profile.stats[key] = (this.profile.stats[key] || 0) + delta;
    await this.adapter.saveProfile(this.profile);
    this.emit();
  }

  getGachaTickets() {
    return this.profile?.stats?.gachaTickets ?? INITIAL_GACHA_TICKETS;
  }

  getStardust() {
    return this.profile?.stats?.stardust ?? 0;
  }

  async addStardust(amount = 1) {
    if (!this.profile) await this.init();
    this.profile.stats.stardust = (this.profile.stats.stardust || 0) + amount;
    let ticketsGranted = 0;
    while (this.profile.stats.stardust >= STARDUST_PER_TICKET) {
      this.profile.stats.stardust -= STARDUST_PER_TICKET;
      this.profile.stats.gachaTickets = (this.profile.stats.gachaTickets || 0) + 1;
      ticketsGranted++;
    }
    await this.adapter.saveProfile(this.profile);
    this.emit();
    return { ticketsGranted, stardust: this.profile.stats.stardust };
  }

  async grantMilestoneTicket(reasonKey, count = 1) {
    return this.grantGachaTicket(count, reasonKey);
  }

  getUnlockedCardCounts(total = 37) {
    const owned = this.getCollectedCardIds();
    return { owned: owned.size, total };
  }

  getChronicleStampsCount() {
    const inv = this.profile?.inventory || [];
    return inv.filter(x => x.category === 'chronicle_stamp').length;
  }

  getCollectedCardIds() {
    const inv = this.profile?.inventory || [];
    return new Set(inv.filter(x => x.category === 'gacha_card').map(x => x.id.replace(/^card_/, '')));
  }

  getCardFinish(cardId) {
    const inv = this.profile?.inventory || [];
    const found = inv.find((x) => x.category === 'gacha_card' && (x.id === `card_${cardId}` || x.meta?.cardId === cardId));
    return found?.meta?.finish || 'normal';
  }

  async recordCardFinish(cardId, finishKey, rank = 0) {
    if (!this.profile) await this.init();
    const inv = this.profile.inventory || [];
    const found = inv.find((x) => x.category === 'gacha_card' && (x.id === `card_${cardId}` || x.meta?.cardId === cardId));
    if (!found) return false;
    found.meta = found.meta || {};
    const curRank = found.meta.finishRank ?? 0;
    if (rank > curRank || !found.meta.finish) {
      found.meta.finish = finishKey;
      found.meta.finishRank = rank;
      await this.adapter.saveProfile(this.profile);
      this.emit();
      return true;
    }
    return false;
  }

  // 发放抽卡兑换券（带幂等里程碑键 reasonKey）
  async grantGachaTicket(count = 1, reasonKey = null, extra = {}) {
    if (!this.profile) await this.init();
    if (this.hasGranted(reasonKey)) return false;
    const p = this.profile;
    const previous = { ...p };
    if (reasonKey) p.rewardGrants = [...p.rewardGrants, reasonKey];
    p.stats = { ...p.stats, gachaTickets: this.getGachaTickets() + count };
    Object.assign(p, extra);
    try {
      await this.adapter.saveProfile(p, true);
    } catch (err) {
      for (const k of Object.keys(extra)) if (!(k in previous)) delete p[k];
      Object.assign(p, previous);
      throw err;
    }
    this.emit();
    return true;
  }

  async saveTourStep(stop, eventId = null) {
    if (this.hasGranted(FIRST_TOUR_TASK.id)) return;
    const tour = { ...this.profile.firstTour, stop, eventId };
    if (stop === 'stadium_2034' && tour.draw) tour.received = true;
    this.profile.firstTour = tour;
    await this.adapter.saveProfile(this.profile);
  }

  async claimTourGift() {
    const { id, reward } = FIRST_TOUR_TASK;
    const tour = this.profile.firstTour;
    if (tour?.stop !== 'gift' || !tour.received || !tour.draw || !this.getStarterCharacter()) return false;
    return this.grantGachaTicket(reward, id, { firstTour: null });
  }

  async voteForCrest(index) {
    if (!Number.isInteger(index) || index < 0 || index >= 5) return false;
    return this.grantGachaTicket(CREST_VOTE_TASK.reward, CREST_VOTE_TASK.id, { crestVote2027: index });
  }

  hasGranted(reasonKey) {
    if (!reasonKey) return false;
    return Boolean(this.profile?.rewardGrants?.includes(reasonKey));
  }

  getDailyState() {
    const today = getLocalDateKey();
    if (!this.profile) return { date: today, login: false, share: false, news: false, submissionsCount: 0 };
    if (!this.profile.dailyClaims || this.profile.dailyClaims.date !== today) {
      this.profile.dailyClaims = createEmptyDailyClaims();
    }
    return { ...this.profile.dailyClaims };
  }

  async grantExplorationTask(taskId, count = 1) {
    if (!this.profile) await this.init();
    const extra = taskId === ONBOARDING_TASK.id ? { firstTour: { stop: 'entrance' } } : {};
    const granted = await this.grantGachaTicket(count, taskId, extra);
    return {
      granted,
      count: granted ? count : 0,
      taskId,
      tickets: this.getGachaTickets(),
    };
  }

  async claimDailyTask(taskKey = 'login') {
    if (!this.profile) await this.init();
    const normKey = taskKey.replace(/^daily_/, '');
    if (!['login', 'share', 'news'].includes(normKey)) {
      return { granted: false, count: 0, key: normKey, tickets: this.getGachaTickets() };
    }
    const today = getLocalDateKey();
    if (!this.profile.dailyClaims || this.profile.dailyClaims.date !== today) {
      this.profile.dailyClaims = createEmptyDailyClaims();
    }
    if (this.profile.dailyClaims[normKey]) {
      return { granted: false, count: 0, key: normKey, tickets: this.getGachaTickets() };
    }
    this.profile.dailyClaims[normKey] = true;
    this.profile.stats.gachaTickets = (this.profile.stats.gachaTickets || 0) + 1;
    await this.adapter.saveProfile(this.profile);
    this.emit();
    return { granted: true, count: 1, key: normKey, tickets: this.getGachaTickets() };
  }

  async claimSubmission() {
    if (!this.profile) await this.init();
    const today = getLocalDateKey();
    if (!this.profile.dailyClaims || this.profile.dailyClaims.date !== today) {
      this.profile.dailyClaims = createEmptyDailyClaims();
    }
    const used = this.profile.dailyClaims.submissionsCount || 0;
    const limit = 3;
    if (used >= limit) {
      return { granted: false, count: 0, used, limit, tickets: this.getGachaTickets() };
    }
    this.profile.dailyClaims.submissionsCount = used + 1;
    this.profile.stats.gachaTickets = (this.profile.stats.gachaTickets || 0) + 1;
    await this.adapter.saveProfile(this.profile);
    this.emit();
    return { granted: true, count: 1, used: used + 1, limit, tickets: this.getGachaTickets() };
  }

  async claimSubmissionAdopted(submissionId) {
    if (!this.profile) await this.init();
    const sid = submissionId || `adopt_${Date.now()}`;
    const key = `adopted_${sid}`;
    const granted = await this.grantGachaTicket(10, key);
    if (granted) {
      this.profile.adoptedSubmissions = this.profile.adoptedSubmissions || [];
      if (!this.profile.adoptedSubmissions.includes(sid)) {
        this.profile.adoptedSubmissions.push(sid);
        await this.adapter.saveProfile(this.profile);
      }
    }
    return { granted, count: granted ? 10 : 0, submissionId: sid, tickets: this.getGachaTickets() };
  }

  async claimVersionReward(versionId = 'version_museum_update', count = 5) {
    if (!this.profile) await this.init();
    const key = versionId.startsWith('ver_') ? versionId : `ver_${versionId}`;
    const granted = await this.grantGachaTicket(count, key);
    return { granted, count: granted ? count : 0, versionId, tickets: this.getGachaTickets() };
  }

  getClaimableCount() {
    let n = 0;
    if (!this.hasGranted(ONBOARDING_TASK.id)) n += 1;
    if (!this.getDailyState().login) n += 1;
    return n;
  }

  getRewardSummary() {
    const cupDone = CUP2034_YEAR_TASKS.filter((t) => this.hasGranted(t.id)).length;
    const z04Done = ZONE04_EVENT_TASKS.filter((t) => this.hasGranted(t.id)).length;
    const parkDone = PARK_SPOT_TASKS.filter((t) => this.hasGranted(t.id)).length;
    return {
      tickets: this.getGachaTickets(),
      onboardingDone: this.hasGranted(ONBOARDING_TASK.id),
      cupDone,
      cupTotal: CUP2034_YEAR_TASKS.length,
      z04Done,
      z04Total: ZONE04_EVENT_TASKS.length,
      parkDone,
      parkTotal: PARK_SPOT_TASKS.length,
      totalDone: cupDone + z04Done + parkDone + (this.hasGranted(ONBOARDING_TASK.id) ? 1 : 0),
      totalBuilt: CUP2034_YEAR_TASKS.length + ZONE04_EVENT_TASKS.length + PARK_SPOT_TASKS.length + 1,
      daily: this.getDailyState(),
      claimableCount: this.getClaimableCount(),
    };
  }

  // 一次抽卡只提交一次存档。体验拆包不计入抽数或收藏。
  async drawPack(card, finish, { guided = false } = {}) {
    if (!this.profile) await this.init();
    if (this.drawing) throw new Error('Draw in progress');
    if (guided && (this.profile.firstTour?.stop !== 'gacha' || this.profile.firstTour.draw)) {
      throw new Error('Invalid tutorial draw');
    }
    if (this.getGachaTickets() < 1) {
      // A returning player can elect to try the tour after using all their tickets.
      if (guided) {
        const draw = { cardId: card.id, finish: finish.key, outcome: 'preview' };
        const firstTour = { ...this.profile.firstTour, draw };
        await this.adapter.saveProfile({ ...this.profile, firstTour }, true);
        this.profile.firstTour = firstTour;
      }
      return 'preview';
    }
    this.drawing=true;
    try {
      const p=this.profile;
      const stats={...p.stats,gachaTickets:p.stats.gachaTickets-1,gachaDraws:(p.stats.gachaDraws||0)+1};
      const inventory=p.inventory.slice();
      const id='card_'+card.id;
      const idx=inventory.findIndex(x=>x.category==='gacha_card'&&(x.id===id||x.meta?.cardId===card.id));
      const foil={finish:finish.key,finishRank:finish.rank};
      if(idx<0){
        inventory.push({id,name:card.name,category:'gacha_card',acquiredAt:new Date().toISOString(),
          meta:{cardId:card.id,image:card.cardImg,grade:card.grade,packId:card.packId||'animal_series',...foil}});
      }else{
        const prev=inventory[idx];
        if(!prev.meta?.finish||finish.rank>(prev.meta.finishRank??0))
          inventory[idx]={...prev,meta:{...prev.meta,...foil}};
        stats.stardust=(stats.stardust||0)+1;
        if(stats.stardust>=STARDUST_PER_TICKET){
          stats.stardust-=STARDUST_PER_TICKET;
          stats.gachaTickets++;
        }
      }
      const outcome = idx < 0 ? 'new' : 'repeat';
      const changes = { stats, inventory };
      // 结果与扣券一起落盘。撕包动画中刷新也能重新展示同一张卡。
      if (guided) changes.firstTour = { ...p.firstTour, draw: { cardId: card.id, finish: finish.key, outcome } };
      await this.adapter.saveProfile({...p,...changes},true);
      Object.assign(p,changes);
      this.emit();
      return outcome;
    }finally{ this.drawing=false; }
  }

  // 消耗 1 张抽卡券（若券已用完则返回 false，前端仍可降级为体验抽卡不卡流程）
  async consumeGachaTicket() {
    if (!this.profile) await this.init();
    const cur = this.profile.stats.gachaTickets || 0;
    if (cur <= 0) return false;
    this.profile.stats.gachaDraws = (this.profile.stats.gachaDraws || 0) + 1;
    if (cur > 0) {
      this.profile.stats.gachaTickets = cur - 1;
      await this.adapter.saveProfile(this.profile);
      this.emit();
      return true;
    }
    await this.adapter.saveProfile(this.profile);
    this.emit();
    return false;
  }
}

export const playerStore = new PlayerStore();
