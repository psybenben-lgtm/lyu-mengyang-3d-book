// ============================================================================
// 十周年探索乐园 · 统一抽卡券任务与奖励配置表（rewardTasks.js）
// 设计目标：
//   - 简化直观：所有已上线活跃任务直接奖励 抽卡券（+1 / +5 / +10）
//   - 数据驱动：后续新增博物馆点位、版本更新卡池、分享/新闻/投稿接入仅需扩展配置或调用统一 API
// ============================================================================

export const EXPLORATION_SLOT_TARGET = 30;

// 与原入园见面礼分开结算，不占用展区互动的 30 个点位。
export const FIRST_TOUR_TASK = { id: 'first_tour_complete', reward: 5, shortLabel: '游园完成礼' };
export const CREST_VOTE_TASK = { id: 'crest_vote_2027', reward: 1, shortLabel: '队徽投票礼' };

export const ONBOARDING_TASK = {
  id: 'onboarding_guide',
  title: '首次入园 · 阅读园区指引',
  shortLabel: '入园指引礼',
  desc: '了解七大主题板块与抽卡券收集玩法，阅读完成即赠 5 张抽卡券',
  reward: 5,
  category: 'exploration',
  status: 'active',
};

export const CUP2034_YEARS = [2021, 2022, 2023, 2024, 2025, 2026];

export const CUP2034_YEAR_TASKS = CUP2034_YEARS.map((year) => ({
  id: `cup2034_${year}`,
  stageId: 'cup2034',
  year,
  title: `2034杯 · ${year} 年赛历互动`,
  shortLabel: `2034杯 · ${year}年`,
  reward: 1,
  category: 'exploration',
  status: 'active',
}));

export const ZONE04_EVENT_TASKS = [
  {
    id: 'exp_recruit',
    stageId: 'recruit',
    year: '2017·08',
    title: '04-1 一纸招募创队起点',
    shortLabel: '2017 招募',
    reward: 1,
    category: 'exploration',
    status: 'active',
  },
  {
    id: 'exp_star_cup',
    stageId: 'star_cup',
    year: '2018·08',
    title: '04-2 广域星空杯首冠',
    shortLabel: '2018 星空杯',
    reward: 1,
    category: 'exploration',
    status: 'active',
  },
  {
    id: 'exp_italy_flip',
    stageId: 'italy_flip',
    year: '2026·06',
    title: '04-3 意大利Sigismondi Cup杯',
    shortLabel: 'Sigismondi Cup',
    reward: 1,
    category: 'exploration',
    status: 'active',
  },
  {
    id: 'exp_lamasia_2026',
    stageId: 'lamasia_2026',
    year: '2026·06',
    title: '04-4 拉玛西亚签约',
    shortLabel: '拉玛西亚站',
    reward: 1,
    category: 'exploration',
    status: 'active',
  },
  {
    id: 'exp_pitch',
    stageId: 'pitch',
    year: '2026·09',
    title: '04-5 西班牙 Brava 杯夺冠',
    shortLabel: 'Brava 球场站',
    reward: 1,
    category: 'exploration',
    status: 'active',
  },
  {
    id: 'exp_espanyol_2026',
    stageId: 'espanyol_2026',
    year: '2026·09',
    title: '04-6 加盟西班牙人',
    shortLabel: '西班牙人站',
    reward: 1,
    category: 'exploration',
    status: 'active',
  },
  {
    id: 'exp_porta_festa',
    stageId: 'porta_festa',
    year: '2026·10',
    title: '04-7 日本两天两冠',
    shortLabel: '日本双冠',
    reward: 1,
    category: 'exploration',
    status: 'active',
  },
  {
    id: 'exp_surf_cup',
    stageId: 'surf_cup',
    year: '2026·11',
    title: '04-8 西班牙萨洛冲浪杯',
    shortLabel: '萨洛冲浪杯',
    reward: 1,
    category: 'exploration',
    status: 'active',
  },
];

export const PARK_SPOT_TASKS = [
  {
    id: 'exp_entrance_checkin',
    stageId: 'entrance',
    title: '01 入园欢迎站 · 盖章领取纪念编号',
    shortLabel: '入园签到礼',
    reward: 1,
    category: 'exploration',
    status: 'active',
  },
  {
    id: 'exp_entrance_starter',
    stageId: 'entrance',
    title: '01 入园欢迎站 · 选择小将伙伴形象',
    shortLabel: '选择小将伙伴',
    reward: 1,
    category: 'exploration',
    status: 'active',
  },
  {
    id: 'exp_gacha_origin',
    stageId: 'gacha',
    title: '02 星光广场 · 聆听长椅初心故事',
    shortLabel: '星光广场故事',
    reward: 1,
    category: 'exploration',
    status: 'active',
  },
  {
    id: 'ticket_booth_claim',
    stageId: 'gacha',
    title: '02 星光广场 · 纪念票亭打卡领券',
    shortLabel: '纪念票亭打卡',
    reward: 1,
    category: 'exploration',
    status: 'active',
  },
  {
    id: 'exp_locker_jersey',
    stageId: 'locker',
    title: '03 更衣室 · 领取9号战袍或互动换装',
    shortLabel: '更衣室互动',
    reward: 1,
    category: 'exploration',
    status: 'active',
  },
  {
    id: 'exp_honor_mascot',
    stageId: 'brand_reserved',
    title: '05 同行者荣誉 · 唤醒中央醒狮雕塑',
    shortLabel: '醒狮雕塑互动',
    reward: 1,
    category: 'exploration',
    status: 'active',
  },
  {
    id: 'exp_dream_space',
    stageId: 'dream_space',
    title: '06 军工造梦营 · 沙盘拼搭/线索投稿互动',
    shortLabel: '造梦营互动',
    reward: 1,
    category: 'exploration',
    status: 'active',
  },
  {
    id: 'exp_sea_bay',
    stageId: 'sea_bay',
    title: '07 出海码头 · 登船扬帆远航',
    shortLabel: '出海码头启航',
    reward: 1,
    category: 'exploration',
    status: 'active',
  },
];

export const VERSION_REWARDS = [
  {
    id: 'version_museum_update',
    title: '版本更新礼（新增博物馆点位 / 卡池）',
    shortLabel: '版本更新礼',
    desc: '博物馆新展区与全新卡池上线后，登录即可一键领取',
    reward: 5,
    category: 'version',
    status: 'upcoming',
  },
];

export const DAILY_TASKS = [
  {
    id: 'daily_login',
    key: 'login',
    title: '每日登录乐园',
    shortLabel: '每日登录',
    desc: '每日进入足球小将十周年探索乐园即可领取',
    reward: 1,
    category: 'daily',
    status: 'active',
  },
  {
    id: 'daily_share',
    key: 'share',
    title: '每日分享给好友',
    shortLabel: '每日分享',
    desc: '分享功能接入中，届时完成一次分享即可领券',
    reward: 1,
    category: 'daily',
    status: 'upcoming',
  },
  {
    id: 'daily_news',
    key: 'news',
    title: '阅读每日小将新闻',
    shortLabel: '每日新闻',
    desc: '每日新闻专栏接入中，阅读后即可领券',
    reward: 1,
    category: 'daily',
    status: 'upcoming',
  },
];

export const CONTRIBUTION_TASKS = [
  {
    id: 'contrib_submit',
    title: '每次投稿线索/内容',
    shortLabel: '社区投稿',
    desc: '每日最多可获 3 次投稿奖励，投稿入口接入后开放',
    reward: 1,
    dailyLimit: 3,
    category: 'contribution',
    status: 'upcoming',
  },
  {
    id: 'contrib_adopt',
    title: '投稿内容被官方采纳',
    shortLabel: '投稿被采纳',
    desc: '经审核入选队史记忆库后，一次性发放 10 张抽卡券',
    reward: 10,
    category: 'contribution',
    status: 'upcoming',
  },
];

const EXPLORATION_BY_ID = new Map();
[ONBOARDING_TASK, ...CUP2034_YEAR_TASKS, ...ZONE04_EVENT_TASKS, ...PARK_SPOT_TASKS].forEach((t) => {
  EXPLORATION_BY_ID.set(t.id, t);
});

const STAGE_TO_PRIMARY_TASK = new Map([
  ['recruit', 'exp_recruit'],
  ['star_cup', 'exp_star_cup'],
  ['italy_flip', 'exp_italy_flip'],
  ['lamasia_2026', 'exp_lamasia_2026'],
  ['pitch', 'exp_pitch'],
  ['espanyol_2026', 'exp_espanyol_2026'],
  ['porta_festa', 'exp_porta_festa'],
  ['surf_cup', 'exp_surf_cup'],
  ['brand_reserved', 'exp_honor_mascot'],
  ['dream_space', 'exp_dream_space'],
  ['sea_bay', 'exp_sea_bay'],
  ['locker', 'exp_locker_jersey'],
  ['gacha', 'exp_gacha_origin'],
  ['entrance', 'exp_entrance_checkin'],
]);

export function getExplorationTask(taskId) {
  return EXPLORATION_BY_ID.get(taskId) || null;
}

export function getStageTaskId(stageId) {
  return STAGE_TO_PRIMARY_TASK.get(stageId) || null;
}

export function getCup2034TaskId(year) {
  return `cup2034_${year}`;
}

export function getAllExplorationTasks() {
  return [...CUP2034_YEAR_TASKS, ...ZONE04_EVENT_TASKS, ...PARK_SPOT_TASKS];
}
