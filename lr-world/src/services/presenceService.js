// ============================================================================
// 轻社交“千人进场、周围 4~5 人漫游”幽灵在线服务骨架（PresenceService）
// 核心策略：绝不做全量 N² 实时广播，恒定维持视野内 maxVisiblePeers (4~5) 个同伴分身：
//   - mode = 'off'         : 单人纯净模式（当前默认）
//   - mode = 'ai-ambient'  : 纯客户端路点 AI 小伙伴（0 服务器成本，万人同时打开零压力）
//   - mode = 'async-ghost' : 异步真实玩家微轨迹回放（拉取最近真玩家的真实编号与路线重放）
// ============================================================================

export class PresenceService {
  constructor({ mode = 'off', maxVisiblePeers = 4, endpoint = null } = {}) {
    this.mode = mode;
    this.maxVisiblePeers = maxVisiblePeers;
    this.endpoint = endpoint;
    this.peers = [];          // 当前视野活跃的 4~5 个虚拟/异步玩家状态
    this.recordedFrames = []; // 本地玩家微轨迹采样缓存（用于后续异步上传）
    this.sampleAccum = 0;
  }

  // 采样本地玩家的探索轨迹（每 0.5s 记录 1 点，30s 仅约 600 字节）
  recordLocalStep(dt, x, z, action = 'walk') {
    this.sampleAccum += dt;
    if (this.sampleAccum < 0.5) return;
    this.sampleAccum = 0;
    this.recordedFrames.push({
      x: Math.round(x * 100) / 100,
      z: Math.round(z * 100) / 100,
      a: action,
    });
    if (this.recordedFrames.length > 120) {
      this.recordedFrames.shift();
    }
  }

  // 导出本地轨迹包（上线后每 30s 静默 POST 一次后端轨迹池）
  flushGhostClip(serialNo) {
    if (!this.recordedFrames.length) return null;
    const payload = {
      serialNo: serialNo || 'NO.000000',
      ts: Date.now(),
      path: this.recordedFrames.slice(),
    };
    this.recordedFrames.length = 0;
    return payload;
  }

  setMode(mode) {
    this.mode = mode;
    if (mode === 'off') {
      this.peers = [];
    } else if (mode === 'ai-ambient' && this.peers.length === 0) {
      this.spawnAmbientPeers();
    }
  }

  spawnAmbientPeers() {
    const waypoints = [
      { x: 3.5, z: -1.2 }, { x: 8.2, z: -4.2 }, { x: 11.2, z: -4.0 },
      { x: -5.5, z: 2.2 }, { x: -9.5, z: 5.5 }, { x: 1.5, z: 3.2 },
    ];
    this.peers = Array.from({ length: this.maxVisiblePeers }, (_, i) => {
      const wp = waypoints[i % waypoints.length];
      return {
        id: `ghost_${i}`,
        serialNo: `NO.00${1208 + i * 317}`,
        x: wp.x + (i - 1.5) * 0.8,
        z: wp.z,
        heading: 0,
        targetIdx: (i + 1) % waypoints.length,
        waitTimer: i * 0.7,
        waypoints,
      };
    });
  }

  update(dt) {
    if (this.mode === 'off') return this.peers;
    for (const p of this.peers) {
      if (p.waitTimer > 0) {
        p.waitTimer -= dt;
        continue;
      }
      const target = p.waypoints[p.targetIdx];
      const dx = target.x - p.x, dz = target.z - p.z;
      const d = Math.hypot(dx, dz);
      if (d < 0.2) {
        p.waitTimer = 1.5 + Math.random() * 2.5;
        p.targetIdx = (p.targetIdx + 1 + Math.floor(Math.random() * 2)) % p.waypoints.length;
      } else {
        const spd = 2.4;
        p.x += (dx / d) * spd * dt;
        p.z += (dz / d) * spd * dt;
        p.heading = Math.atan2(dx, dz);
      }
    }
    return this.peers;
  }
}

export const presenceService = new PresenceService({ mode: 'off', maxVisiblePeers: 4 });
