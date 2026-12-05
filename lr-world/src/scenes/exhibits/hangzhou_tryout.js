import { HangzhouTryout } from '../hangzhouTryout.js';
import { TRYOUT_PASS, tryoutPassArt } from '../hangzhouArt.js';

export default {
  id: 'hangzhou_tryout',
  Stage: HangzhouTryout,
  lockWhilePlaying: true,
  reward: {
    ...TRYOUT_PASS,
    makeCanvas: tryoutPassArt,
    placeholder: '杭州选拔纪念证待领',
    icon: '◇',
    subtitle: '绿茵新力量，女足小将正式启程',
  },
};