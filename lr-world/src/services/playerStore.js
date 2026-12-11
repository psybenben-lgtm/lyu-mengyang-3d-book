// ============================================================================
// 玩家历史档案、唯一专属数字编号与收集背包适配层（PlayerStore）
// 设计原则：渲染与交互代码只依赖此统一接口；底层支持 LocalAdapter（离线/静态托管立即可用）
// 与 CloudAdapter（未来确定服务器后无缝切换至 Supabase / CloudBase / Node+SQLite）。
// ============================================================================

import { STARTER_UNLOCKED_HOME_PROPS, STARTER_HOME_ITEMS, HOME_PROPS_CATALOG } from '../home/homeCatalog.js';

const PROFILE_KEY = 'lyu_player_profile_v1';
export const INITIAL_GACHA_TICKETS = 3;
export const STARDUST_PER_TICKET = 3;

class LocalPlayerAdapter {
  async loadProfile() {
    try {
      const raw = localStorage.getItem(PROFILE_KEY);
      if (raw) return JSON.parse(raw);
    } catch (_) {}
    return null;
  }

  async saveProfile(profile) {
    try {
      localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
    } catch (_) {}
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
  async saveProfile(profile) {
    const r = await fetch(`${this.endpoint}/profile`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(profile),
    });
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
        rewardGrants: ['welcome_ticket'], // 已发放过的抽卡券里程碑键，防止重复刷券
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
      if (!Array.isArray(p.rewardGrants)) p.rewardGrants = ['welcome_ticket'];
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
    if (!this.profile.visitedStages.includes(stageId)) {
      this.profile.visitedStages.push(stageId);
      // 首次打卡新展区节点：自动赠予 +1 星光值（满 3 点兑换 1 次抽卡机会）
      if (stageId && stageId !== 'entrance' && stageId !== 'gacha') {
        this.profile.stats = this.profile.stats || {};
        this.profile.stats.stardust = (this.profile.stats.stardust || 0) + 1;
        while (this.profile.stats.stardust >= STARDUST_PER_TICKET) {
          this.profile.stats.stardust -= STARDUST_PER_TICKET;
          this.profile.stats.gachaTickets = (this.profile.stats.gachaTickets || 0) + 1;
        }
      }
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
  async grantGachaTicket(count = 1, reasonKey = null) {
    if (!this.profile) await this.init();
    if (reasonKey) {
      this.profile.rewardGrants = this.profile.rewardGrants || [];
      if (this.profile.rewardGrants.includes(reasonKey)) return false;
      this.profile.rewardGrants.push(reasonKey);
    }
    this.profile.stats.gachaTickets = (this.profile.stats.gachaTickets || 0) + count;
    await this.adapter.saveProfile(this.profile);
    this.emit();
    return true;
  }

  // 消耗 1 张抽卡券（若券已用完则返回 false，前端仍可降级为体验抽卡不卡流程）
  async consumeGachaTicket() {
    if (!this.profile) await this.init();
    const cur = this.profile.stats.gachaTickets || 0;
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
