import {districts,icon} from '../parkUI/guide.js';
import {ZONE04_ORDER} from './exhibitNav.js';
// ============================================================================
// 右侧手账贴纸风展区讲解卡片（zoneInfoCard.js · 对齐参考图3 羊皮纸+胶带+语音+下一站引导）
// ============================================================================
import { FONT } from '../textures.js';
import { sfx } from '../audio.js';

const ZONE_CARDS = {
  entrance: {
    id: 'entrance',
    badge: '01 · 入园起点',
    title: '十周年入园欢迎站',
    subtitle: '2017–2026 追光启程地',
    icon: 'arch',
    meta: [
      ['🎫', '纪念签到', '领取十周年专属票'],
      ['📍', '位置', '园区正南门主广场'],
      ['⭐', '交互亮点', '全息 5 模型轮播换装'],
    ],
    desc: '穿过蓝金十周年拱门，在南门红白签到亭盖章领票，还可以在全息圆台一键切换 5 位小将形象！',
    nextId: 'gacha',
    nextLabel: '星光抽卡广场',
    step: 1,
    total: 7,
  },
  gacha: {
    id: 'gacha',
    badge: '02 · 核心地标',
    title: '星光抽卡与卡册塔',
    subtitle: '中央广场 · 球星卡收集站',
    icon: 'gacha',
    meta: [
      ['🎴', '互动玩法', '射门拿券抽取球星卡'],
      ['📍', '位置', '园区中央四向庭院'],
      ['⭐', '收藏目标', '集齐 16 枚十周年纪念藏品'],
    ],
    desc: '在中央扭蛋塔前射门踢球即可赢取抽卡券，抽取真实球星卡与精美道具并收入手账小背包。',
    nextId: 'stadium_2034',
    nextLabel: '2034杯成长看台',
    step: 2,
    total: 7,
  },
  stadium_2034: {
    id: 'stadium_2034',
    badge: '2021 · 重要里程碑',
    title: '2034杯 · 成长看台',
    subtitle: '苏州奥体中心 · 少年杯赛时代',
    icon: 'trophy',
    meta: [
      ['⚽', '赛事规模', '六届跨越 128 支参赛队'],
      ['📍', '举办地点', '苏州奥体主场看台'],
      ['⭐', '历史意义', '从首届登顶到三万目光同频'],
    ],
    desc: '双层弧形看台见证了 2034 杯六年成长历程：走进看台内可展开历届立体手账，翻看珍贵夺冠瞬间。',
    nextId: 'star_cup',
    nextLabel: '2018 星空杯',
    step: 3,
    total: 7,
  },
  star_cup: {
    id: 'star_cup',
    badge: '2018.08.26 · 远征第 1 站',
    title: '德国广域星空杯夺冠',
    subtitle: '2009 级小将 · 五战全胜登顶',
    icon: 'trophy',
    meta: [
      ['⚽', '经典瞬间', '邝兆镭最后时刻头球破门'],
      ['🏆', '战绩', '4:1 击败多特蒙德梯队夺冠'],
      ['🌟', '纪念藏品', '解锁广域星空杯冠军星章'],
    ],
    desc: '2018 年 8 月在德国，2009 级小将连胜五场捧起冠军奖杯；点击场上小将触发头球庆祝，打开翻页故事册并收入星章！',
    nextId: 'italy_flip',
    nextLabel: '2026 意大利Sigismondi Cup杯',
    step: 4,
    total: 7,
  },
  italy_flip: {
    id: 'italy_flip',
    badge: '2026.06 · 远征第 2 站',
    title: '意大利Sigismondi Cup杯夺冠空翻',
    subtitle: '2014 级小将 · Sigismondi Cup 夺冠',
    icon: 'trophy',
    meta: [
      ['🤸', '经典瞬间', '金志轩终场哨后空翻庆祝'],
      ['🧣', '纪念藏品', '解锁冠军围巾与冠军奖杯'],
      ['📍', '位置', '北弧远征铁路西二站'],
    ],
    desc: '2026 年 6 月意大利Sigismondi Cup杯夺冠夜，小将完成空翻庆祝；靠近点击可观看绕场庆祝并领取围巾与奖杯纪念。',
    nextId: 'lamasia_2026',
    nextLabel: '2026 拉玛西亚',
    step: 4,
    total: 7,
  },
  lamasia_2026: {
    id: 'lamasia_2026',
    badge: '2026.06 · 远征第 3 站',
    title: '巴萨拉玛西亚试训留影',
    subtitle: '红蓝球衣台 · 走上世界级青训赛场',
    icon: 'arch',
    meta: [
      ['👕', '换装体验', '一键换上红蓝条纹球衣'],
      ['📸', '成长故事', '记录李昊炎入选梯队时刻'],
      ['📍', '位置', '北弧远征铁路中段'],
    ],
    desc: '2026 年 6 月，小将踏入巴塞罗那拉玛西亚青训营，在红蓝拱门与试训展台定格高光记忆。',
    nextId: 'pitch',
    nextLabel: '2026 Brava 点球',
    step: 4,
    total: 7,
  },
  pitch: {
    id: 'pitch',
    badge: '2026.09.13 · 远征第 4 站',
    title: '西班牙 Brava 杯九战全胜夺冠',
    subtitle: '2018 级小将 · 2:1 逆转巴西国际',
    icon: 'trophy',
    meta: [
      ['⚽', '互动玩法', '点击门前小将起脚攻门'],
      ['📸', '冠军写真', '解锁 Brava 现场相册故事'],
      ['📍', '位置', '北弧远征铁路东中段'],
    ],
    desc: '2026 年 9 月西班牙 Brava 杯决赛，2018 级小将九战全胜捧杯；点击可亲历攻门破网并翻阅现场画册。',
    nextId: 'espanyol_2026',
    nextLabel: '2026 西班牙人',
    step: 4,
    total: 7,
  },
  espanyol_2026: {
    id: 'espanyol_2026',
    badge: '2026.09 · 远征第 5 站',
    title: '皇家西班牙人青训梯度',
    subtitle: '蓝白剑条衫展架 · 加泰追梦',
    icon: 'arch',
    meta: [
      ['👕', '换装体验', '换上蓝白剑条衫上场训练'],
      ['📖', '故事画册', '点击翻看留洋成长纪录'],
      ['📍', '位置', '北弧远征铁路东段'],
    ],
    desc: '2026 年 9 月，吕孟洋加盟皇家西班牙人青训梯队；在蓝白球衣展台可换装留影并阅读成长笔记。',
    nextId: 'surf_cup',
    nextLabel: '2026 萨洛冲浪杯',
    step: 4,
    total: 7,
  },
  surf_cup: {
    id: 'surf_cup',
    badge: '2026.11.29 · 远征第 6 站',
    title: '女足小将西班牙冲浪杯夺冠',
    subtitle: 'U12 女足 · 点球 5:3 险胜登顶',
    icon: 'trophy',
    meta: [
      ['🌊', '高光时刻', '石梦琪终场扳平 + 点球五中五'],
      ['🏅', '纪念藏品', '解锁西班牙冲浪杯冠军奖章'],
      ['📍', '位置', '北弧远征铁路最东端'],
    ],
    desc: '2026 年 11 月西班牙萨洛，成军三个月的女足小将勇夺 U12 冠军；点击观看决赛高光并将冠军奖章收入背包！',
    nextId: 'brand_reserved',
    nextLabel: '同行者荣誉墙',
    step: 4,
    total: 7,
  },
  ev2026_04_italy: {
    id: 'ev2026_04_italy',
    badge: '2026·04 · 远征第 1 站',
    title: '意大利Sigismondi Cup杯夺冠空翻',
    subtitle: 'Sigismondi Cup 蓝白充气拱门秀场',
    icon: 'trophy',
    meta: [
      ['🏆', '赛事高光', '国际邀请赛夺冠'],
      ['🤸', '经典瞬间', '金志轩赛后经典空翻'],
      ['📍', '位置', '北弧远征铁路西段'],
    ],
    desc: '2026 年 4 月，足球小将夺得意大利Sigismondi Cup杯冠军，点击场景可触发小将空翻庆祝动画并领取纪念藏品。',
    nextId: 'ev2026_05_lamasia',
    nextLabel: '2026·05 拉玛西亚',
    step: 4,
    total: 7,
  },
  ev2026_05_lamasia: {
    id: 'ev2026_05_lamasia',
    badge: '2026·05 · 远征第 2 站',
    title: '巴萨拉玛西亚交流',
    subtitle: '红蓝条纹拱门 · 留洋高光',
    icon: 'arch',
    meta: [
      ['🤝', '重磅签约', '李昊炎签约拉玛西亚'],
      ['⚽', '意义', '登上欧洲顶级青训殿堂'],
      ['📍', '位置', '北弧远征铁路西中段'],
    ],
    desc: '2026 年 5 月，小将成员正式签约巴塞罗那拉玛西亚青训体系，红蓝拱门记录这段跨越山海的成长。',
    nextId: 'ev2026_06_hangzhou',
    nextLabel: '2026·06 杭州女足',
    step: 4,
    total: 7,
  },
  ev2026_06_hangzhou: {
    id: 'ev2026_06_hangzhou',
    badge: '2026·06 · 远征列车',
    title: '远征列车 · 2026 荣耀站台',
    subtitle: '杭州女足选拔 · 6 大 2026 事件',
    icon: 'train',
    meta: [
      ['🚂', '铁路动线', '6 个 2026 年度真实事件'],
      ['👧', '杭州站亮点', '首批小将女足选拔启幕'],
      ['⭐', '交互', '可上车巡游全园或打卡立牌'],
    ],
    desc: '沿着北弧小火车轨道，自西向东串联 2026 年意大利夺冠、拉玛西亚、杭州女足、Brava 点球、西班牙人及日本 PORTA 双冠。',
    nextId: 'brand_reserved',
    nextLabel: '同行者荣誉墙',
    step: 4,
    total: 7,
  },
  ev2026_07_brava: {
    id: 'ev2026_07_brava',
    badge: '2026·07 · 远征第 4 站',
    title: '西班牙 Brava 点球舞台',
    subtitle: '地中海畔一脚定音夺冠',
    icon: 'trophy',
    meta: [
      ['⚽', '核心交互', '点击门前足球亲罚点球'],
      ['📸', '纪念相册', '解锁 Brava 现场夺冠写真'],
      ['📍', '位置', '北弧远征铁路中段'],
    ],
    desc: '2026 年 7 月，小将在西班牙 Brava 国际杯决赛通过点球大战夺冠！点击足球射门即可体验撞网瞬间。',
    nextId: 'ev2026_08_espanyol',
    nextLabel: '2026·08 西班牙人',
    step: 4,
    total: 7,
  },
  ev2026_08_espanyol: {
    id: 'ev2026_08_espanyol',
    badge: '2026·08 · 远征第 5 站',
    title: '皇家西班牙人青训梯队',
    subtitle: '蓝白剑条衫展架 · 加泰追梦',
    icon: 'arch',
    meta: [
      ['👕', '留洋突破', '吕孟洋加盟西班牙人青训'],
      ['⚽', '展区装置', '蓝白球衣展架与绿茵小球门'],
      ['📍', '位置', '北弧远征铁路东中段'],
    ],
    desc: '2026 年 8 月，吕孟洋加盟皇家西班牙人俱乐部青训梯队，蓝白球衣迎风陈列在远征列车东段。',
    nextId: 'ev2026_10_porta',
    nextLabel: '2026·10 PORTA',
    step: 4,
    total: 7,
  },
  ev2026_10_porta: {
    id: 'ev2026_10_porta',
    badge: '2026·10 · 远征终点',
    title: '日本 PORTA FESTA 双冠',
    subtitle: '两天连夺两冠 · 完美收官',
    icon: 'trophy',
    meta: [
      ['🥇', '战绩亮点', '2016 级两日连夺双冠'],
      ['⚽', '交互玩法', '射门 · 切换两日战报 · 敲亮奖杯'],
      ['📍', '位置', '北弧远征铁路东端'],
    ],
    desc: '2026 年 10 月，小将梯队在日本 PORTA FESTA ELITE 赛场两天连夺两冠，为 2026 远征之旅画下圆满句号。',
    nextId: 'brand_reserved',
    nextLabel: '同行者荣誉墙',
    step: 4,
    total: 7,
  },
  trophy_gallery: {
    id: 'trophy_gallery',
    badge: '08 · 荣耀纪念台',
    title: '荣耀纪念台',
    subtitle: '2034 世界杯荣耀殿堂 · 喷泉花坛庭院',
    icon: 'trophy',
    meta: [
      ['🏆', '主奖杯', '点击荣耀主杯触发庆祝动画'],
      ['⛲', '前场庭院', '圆润粘土喷泉 · 对称花坛与灌木花团'],
      ['📍', '位置', '园区东北侧'],
    ],
    desc: '汇聚历届荣耀奖杯与主题陈列，前场配以喷泉、花坛与休憩长椅，走近即可点击荣耀主杯触发庆祝动画。',
    nextId: 'brand_reserved',
    nextLabel: '小将品牌馆',
    step: 5,
    total: 7,
  },
  brand_reserved: {
    id: 'brand_reserved',
    badge: '05 · 小将品牌馆',
    title: '小将品牌馆',
    subtitle: '新 Logo 候选展台 · 同行伙伴长廊',
    icon: 'trophy',
    meta: [
      ['🦁', '主雕塑', '点击唤醒吉祥物跳跃欢呼'],
      ['🗳️', '4大候选', '点击徽章看原图，红色按钮投票，一人一次机会'],
      ['📍', '位置', '园区东南岸侧'],
    ],
    desc: '原版醒狮与弧形品牌长廊围合共创广场。点击候选徽章查看原图，在红色按钮前投出一票，计数牌显示大家累计的选择。',
    nextId: 'dream_space',
    nextLabel: '军工造梦营',
    step: 5,
    total: 7,
  },
  dream_space: {
    id: 'dream_space',
    badge: '06 · 共创营地',
    title: '军工造梦大营地',
    subtitle: '小将 × 军工 · 联名好物',
    icon: 'camp',
    meta: [
      ['⛺', '营地装置', '穹顶帐篷、潜艇与导弹车'],
      ['👕', '联名好物', '服饰、温变杯等 19 件周边'],
      ['📍', '位置', '园区西南林间草坪'],
    ],
    desc: '点击帐篷，逛逛小将与军工的联名先行展。点衣服、帆布包或包上的士气章看大图，点「返回展摊」继续逛。',
    nextId: 'sea_bay',
    nextLabel: '出海码头',
    step: 6,
    total: 7,
  },
  sea_bay: {
    id: 'sea_bay',
    badge: '07 · 扬帆远航',
    title: '远征出海码头与灯塔',
    subtitle: '跨海栈桥 · 驶向更大世界',
    icon: 'ship',
    meta: [
      ['⛵', '核心体验', '登船第一视角航行海湾'],
      ['🗼', '海湾地标', '双海岛与旋转指引灯塔'],
      ['📍', '位置', '园区东侧碧海银滩'],
    ],
    desc: '沿着木质长栈桥走上码头，登上红色帆船扬帆出海，在灯塔光束照耀下望向更广阔的绿茵世界！',
    nextId: 'entrance',
    nextLabel: '返回入园欢迎站',
    step: 7,
    total: 7,
  },
  locker: {
    id: 'locker',
    badge: '隐藏打卡 · 更衣室',
    title: '球队温馨更衣室',
    subtitle: '换上专属 9 号战袍',
    icon: 'arch',
    meta: [
      ['👕', '必领藏品', '打开衣柜领取 9 号球衣'],
      ['💡', '小彩蛋', '台灯与茶几可点击交互'],
      ['📍', '位置', '2034 看台北侧'],
    ],
    desc: '推开温润木质衣柜即可获得专属 9 号纪念球衣并自动穿戴，收录进手账小背包。',
    nextId: 'stadium_2034',
    nextLabel: '2034杯成长看台',
    step: 3,
    total: 7,
  },
};

function getArtSvg(kind) {
  if (kind === 'trophy') {
    return `<svg viewBox="0 0 88 88" width="74" height="74" fill="none">
      <path d="M18 58c-5-8-6-18-3-26M70 58c5-8 6-18 3-26" stroke="#9D7D38" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M26 20h36v16c0 11-8 19-18 19s-18-8-18-19V20Z" fill="#F6C84C" stroke="#5A4223" stroke-width="2.4"/>
      <path d="M26 24h-7c0 10 4 16 9 18M62 24h7c0 10-4 16-9 18" stroke="#5A4223" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M44 55v11M33 66h22v7H33z" fill="#8D6141" stroke="#5A4223" stroke-width="2.2"/>
      <path d="M44 28l2.7 5.5 6 .9-4.3 4.2 1 6-5.4-2.8-5.4 2.8 1-6-4.3-4.2 6-.9L44 28Z" fill="#FFF2B8" stroke="#5A4223" stroke-width="1.6"/>
      <circle cx="64" cy="64" r="10.5" fill="#FFFDF8" stroke="#3A312A" stroke-width="2"/>
      <polygon points="64,58 69,62 67,68 61,68 59,62" fill="#3A312A"/>
    </svg>`;
  }
  if (kind === 'train') {
    return `<svg viewBox="0 0 88 88" width="74" height="74" fill="none">
      <rect x="16" y="34" width="52" height="24" rx="6" fill="#E0675A" stroke="#4D3428" stroke-width="2.4"/>
      <rect x="44" y="22" width="24" height="16" rx="4" fill="#F2C866" stroke="#4D3428" stroke-width="2.4"/>
      <rect x="22" y="20" width="8" height="14" rx="2" fill="#4D3428"/>
      <circle cx="28" cy="62" r="7" fill="#3A312A" stroke="#FFF8EB" stroke-width="2"/>
      <circle cx="46" cy="62" r="7" fill="#3A312A" stroke="#FFF8EB" stroke-width="2"/>
      <circle cx="62" cy="62" r="7" fill="#3A312A" stroke="#FFF8EB" stroke-width="2"/>
    </svg>`;
  }
  if (kind === 'ship') {
    return `<svg viewBox="0 0 88 88" width="74" height="74" fill="none">
      <path d="M44 16v38M44 20l22 24H44z" fill="#FFF8EB" stroke="#4D3428" stroke-width="2.4" stroke-linejoin="round"/>
      <path d="M16 54h56l-8 14H24l-8-14Z" fill="#DF6348" stroke="#4D3428" stroke-width="2.4" stroke-linejoin="round"/>
      <path d="M12 72c8-3 16 3 24 0s16 3 24 0 12 2 16 0" stroke="#4D90B8" stroke-width="3" stroke-linecap="round"/>
    </svg>`;
  }
  if (kind === 'camp') {
    return `<svg viewBox="0 0 88 88" width="74" height="74" fill="none">
      <path d="M16 64L44 22l28 42H16Z" fill="#708D5B" stroke="#4D3428" stroke-width="2.4" stroke-linejoin="round"/>
      <path d="M36 64l8-16 8 16H36Z" fill="#FAF0DC" stroke="#4D3428" stroke-width="2.2"/>
      <circle cx="65" cy="26" r="7" fill="#F2C866" stroke="#4D3428" stroke-width="2"/>
    </svg>`;
  }
  if (kind === 'gacha') {
    return `<svg viewBox="0 0 88 88" width="74" height="74" fill="none">
      <circle cx="44" cy="34" r="18" fill="#E8F3FB" stroke="#4D3428" stroke-width="2.4"/>
      <circle cx="38" cy="36" r="5" fill="#F2C866" stroke="#4D3428" stroke-width="1.6"/>
      <circle cx="50" cy="34" r="5" fill="#DF6348" stroke="#4D3428" stroke-width="1.6"/>
      <rect x="26" y="48" width="36" height="22" rx="6" fill="#3554A8" stroke="#4D3428" stroke-width="2.4"/>
      <rect x="37" y="55" width="14" height="10" rx="2" fill="#FFF8EB"/>
    </svg>`;
  }
  return `<svg viewBox="0 0 88 88" width="74" height="74" fill="none">
    <path d="M22 66V38a22 22 0 0 1 44 0v28" stroke="#3554A8" stroke-width="9" stroke-linecap="round"/>
    <path d="M22 66V38a22 22 0 0 1 44 0v28" stroke="#F2C866" stroke-width="2" stroke-dasharray="4 5"/>
    <rect x="28" y="34" width="32" height="14" rx="4" fill="#FFF8EB" stroke="#DF6348" stroke-width="2.2"/>
  </svg>`;
}

export function createZoneInfoCardUI({ onNextZone, onClose, hasPier } = {}) {
  const styleId = 'zone-info-card-style';
  if (!document.getElementById(styleId)) {
    const st = document.createElement('style');
    st.id = styleId;
    st.textContent = `
      .zone-info-card {
        position: fixed;
        right: max(18px, env(safe-area-inset-right, 18px));
        top: 74px;
        z-index: 26;
        width: min(322px, calc(100vw - 36px));
        max-height: calc(100vh - 172px);
        overflow-y: auto;
        scrollbar-width: none;
        background: linear-gradient(180deg, #FFFDF7 0%, #FBF3E2 100%);
        border: 2px solid #DFC99B;
        border-radius: 16px;
        box-shadow: 0 0 0 3px #FFFDF8 inset, 0 12px 32px rgba(42, 32, 18, 0.22);
        padding: 18px 18px 14px;
        color: #3A2A1C;
        font-family: ${FONT};
        text-align: center;
        opacity: 0;
        pointer-events: none;
        transform: translateX(18px) scale(0.97);
        transition: opacity 0.24s ease, transform 0.26s cubic-bezier(0.22, 1, 0.36, 1);
      }
      .zone-info-card::-webkit-scrollbar { display: none; }
      .zone-info-card.open {
        opacity: 1;
        pointer-events: auto;
        transform: none;
      }
      .zic-close {
        position: absolute;
        top: 10px;
        right: 10px;
        width: 26px;
        height: 26px;
        border-radius: 999px;
        border: 1px solid #E2D1AC;
        background: rgba(255, 252, 244, 0.9);
        color: #6B553E;
        font-size: 14px;
        font-weight: 800;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
      }
      .zic-close:hover { background: #F6E6C6; }
      .zic-badge {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        padding: 3px 13px;
        border-radius: 999px;
        background: #E48B6E;
        color: #FFFDF8;
        font-size: 11.5px;
        font-weight: 800;
        margin-bottom: 8px;
        box-shadow: 0 2px 6px rgba(196, 94, 62, 0.25);
      }
      .zic-title {
        margin: 0;
        font-size: 21px;
        font-weight: 900;
        line-height: 1.25;
        color: #382515;
      }
      .zic-sub {
        margin: 4px 0 12px;
        font-size: 12px;
        font-weight: 700;
        color: #6D5842;
      }
      .zic-sub::before, .zic-sub::after {
        content: ' ~ ';
        color: #BFA87E;
      }
      .zic-box {
        position: relative;
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 11px 10px;
        border-radius: 10px;
        border: 1.5px solid #E3D6BC;
        background: rgba(255, 253, 248, 0.85);
        box-shadow: 0 3px 10px rgba(60, 44, 22, 0.06);
        text-align: left;
      }
      .zic-tape {
        position: absolute;
        width: 38px;
        height: 11px;
        background: rgba(240, 220, 178, 0.72);
        border: 1px solid rgba(206, 182, 134, 0.45);
        pointer-events: none;
      }
      .zic-tape.tl { top: -4px; left: -10px; transform: rotate(-28deg); }
      .zic-tape.br { bottom: -4px; right: -10px; transform: rotate(-24deg); background: rgba(242, 204, 186, 0.72); }
      .zic-art { flex-shrink: 0; display: flex; align-items: center; justify-content: center; }
      .zic-meta { flex: 1; display: flex; flex-direction: column; gap: 5px; min-width: 0; }
      .zic-meta-pill {
        display: flex;
        align-items: center;
        gap: 5px;
        padding: 4px 8px;
        border-radius: 999px;
        border: 1px solid #E6D8BC;
        background: #FBF4E4;
        font-size: 11px;
        line-height: 1.25;
        color: #5C4731;
      }
      .zic-meta-pill span { white-space: nowrap; flex-shrink: 0; }
      .zic-meta-pill b { color: #362415; font-weight: 800; margin-left: 2px; }
      .zic-desc {
        margin: 12px 2px 13px;
        font-size: 12.5px;
        line-height: 1.62;
        color: #4D3B2A;
      }
      .zic-actions {
        display: flex;
        align-items: center;
        gap: 8px;
        margin-bottom: 12px;
      }
      .zic-btn-voice {
        flex: 0 0 auto;
        padding: 8px 12px;
        border-radius: 999px;
        border: 1.5px solid #D5BA82;
        background: linear-gradient(180deg, #FBF3DF 0%, #EADAB4 100%);
        color: #42301E;
        font-family: ${FONT};
        font-size: 12px;
        font-weight: 800;
        cursor: pointer;
        box-shadow: 0 2px 0 #C3A364;
      }
      .zic-btn-voice.speaking {
        background: linear-gradient(180deg, #FBE7C6 0%, #F1C97A 100%);
        border-color: #C7922E;
      }
      .zic-btn-next {
        flex: 1;
        padding: 8px 12px;
        border-radius: 999px;
        border: 1.5px solid #96331F;
        background: linear-gradient(180deg, #D9573B 0%, #B4381E 100%);
        color: #FFFDF8;
        font-family: ${FONT};
        font-size: 12px;
        font-weight: 800;
        cursor: pointer;
        box-shadow: 0 2px 0 #7E2412;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .zic-btn-next:hover { filter: brightness(1.06); }
      .zic-progress {
        padding-top: 9px;
        border-top: 1px solid #E8DAC0;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        font-size: 11px;
        font-weight: 700;
        color: #7D6953;
      }
      .zic-dots { display: inline-flex; align-items: center; gap: 5px; }
      .zic-dot {
        width: 8px;
        height: 8px;
        border-radius: 50%;
        background: #E8D9C1;
      }
      .zic-dot.done { background: #DC6A50; }
      @media (max-width: 680px) {
        .zone-info-card {
          right: 12px;
          top: 66px;
          width: min(300px, calc(100vw - 24px));
          padding: 14px 13px 12px;
        }
        .zic-title { font-size: 18px; }
      }
    `;
    document.head.appendChild(st);
  }

  const card = document.createElement('aside');
  card.className = 'zone-info-card';
  card.id = 'zone-info-card';
  card.setAttribute('aria-label', '展区介绍卡片');
  card.addEventListener('pointerdown', (e) => e.stopPropagation());
  document.body.appendChild(card);

  let currentId = null;
  let open = false;
  let speaking = false;

  function stopVoice() {
    speaking = false;
    try { window.speechSynthesis?.cancel?.(); } catch (_) {}
    const btn = card.querySelector('#zic-voice-btn');
    if (btn) {
      btn.classList.remove('speaking');
      btn.textContent = '🔊 语音讲解';
    }
  }

  function render(data) {
    const dotsHtml = Array.from({ length: data.total }, (_, i) => (
      `<span class="zic-dot ${i < data.step ? 'done' : ''}"></span>`
    )).join('');

    card.innerHTML = `
      <button type="button" class="zic-close" id="zic-close-btn" title="收起说明">✕</button>
      <div class="zic-badge">★ ${data.badge}</div>
      <h3 class="zic-title">${data.title}</h3>
      <div class="zic-sub">${data.subtitle}</div>
      <div class="zic-box">
        <span class="zic-tape tl"></span>
        <span class="zic-tape br"></span>
        <div class="zic-art">${data.art?`<img src="${icon(data.art)}" width="64" alt="">`:getArtSvg(data.icon)}</div>
        <div class="zic-meta">
          ${(data.art==="train" ? [] : data.meta).map(([ico, k, v]) => `
            <div class="zic-meta-pill"><span>${ico}</span><span>${k}</span><b>${v}</b></div>
          `).join('')}
        </div>
      </div>
      <p class="zic-desc">${data.desc}</p>
      <div class="zic-actions">
        <button type="button" class="zic-btn-voice" id="zic-voice-btn">🔊 语音讲解</button>
        <button type="button" class="zic-btn-next" id="zic-next-btn">下一站: ${data.nextLabel} →</button>
      </div>
      <div class="zic-progress">
        <span>历程进度 ${data.step} / ${data.total}</span>
        <span class="zic-dots">${dotsHtml}</span>
      </div>
    `;

    card.querySelector('#zic-close-btn')?.addEventListener('click', (e) => {
      e.stopPropagation();
      sfx.pop?.(1);
      hide();
      onClose?.();
    });
    card.querySelector('#zic-voice-btn')?.addEventListener('click', (e) => {
      e.stopPropagation();
      sfx.pop?.(1);
      const voiceBtn = card.querySelector('#zic-voice-btn');
      if (speaking) {
        stopVoice();
        return;
      }
      const synth = window.speechSynthesis;
      if (synth && typeof SpeechSynthesisUtterance === 'function') {
        try {
          synth.cancel();
          const u = new SpeechSynthesisUtterance(`${data.title}。${data.subtitle}。${data.desc}`);
          u.lang = 'zh-CN';
          u.rate = 1.02;
          u.onend = () => stopVoice();
          u.onerror = () => stopVoice();
          speaking = true;
          if (voiceBtn) {
            voiceBtn.classList.add('speaking');
            voiceBtn.textContent = '⏹ 停止讲解';
          }
          synth.speak(u);
          return;
        } catch (_) {}
      }
      sfx.chime?.(2);
    });
    card.querySelector('#zic-next-btn')?.addEventListener('click', (e) => {
      e.stopPropagation();
      sfx.pop?.(2);
      stopVoice();
      onNextZone?.(data.nextId);
    });
  }

  function show(zoneId) {
    const list=districts.filter(d=>hasPier||d.id!=='sea_bay');
    const isTrip=ZONE04_ORDER.some(d=>d.id===zoneId);
    const key=isTrip?'recruit':zoneId==='cup2034'?'stadium_2034':zoneId;
    const idx=list.findIndex(d=>d.id===key);
    const d=list[idx], next=list[(idx+1)%list.length];
    const original=ZONE_CARDS[zoneId]||ZONE_CARDS[key];
    if(!d&&!original)return;
    currentId=zoneId;
    stopVoice();
    const base=original||ZONE_CARDS.star_cup;
    render(d?{...base,badge:d.num+' · 展区说明',title:isTrip?(original?.title||ZONE04_ORDER.find(x=>x.id===zoneId).short):base.title,
      desc:original?.desc||d.tip,subtitle:original?.subtitle||d.name,art:d.art,step:idx+1,total:list.length,nextId:next.id,nextLabel:next.short}:base);
    open = true;
    card.classList.add('open');
  }

  function hide() {
    open = false;
    stopVoice();
    card.classList.remove('open');
  }

  return {
    show,
    hide,
    isOpen: () => open,
    getCurrentId: () => currentId,
  };
}
