// 挂牌和底座只负责装饰。角色档案、选中状态及操作仍由选将控制器管理。
import { icon } from '../parkUI/guide.js';

export const hangingSign = `
  <svg class="sp-plaque" viewBox="0 0 600 140" aria-hidden="true">
    <defs>
      <linearGradient id="sp-ivory" x2="0" y2="1">
        <stop stop-color="#fffdf4"/><stop offset=".68" stop-color="#ffedca"/>
        <stop offset=".93" stop-color="#ffe4af"/><stop offset="1" stop-color="#ecbd7a"/>
      </linearGradient>
      <path id="sp-arch" d="M32 86 Q19 40 67 28 Q300 -10 533 28 Q581 40 568 86 L560 107 Q551 137 516 128 Q300 72 84 128 Q49 137 40 107 Z"/>
      <path id="sp-baseline" d="M70 94 Q300 45 530 94"/>
    </defs>
    <use href="#sp-arch" fill="#c48842" y="6"/>
    <use href="#sp-arch" fill="url(#sp-ivory)" stroke="#ffe6b5" stroke-width="3"/>
    <path d="M48 57 Q58 39 88 36 Q300 3 513 36 Q543 40 551 57" fill="none" stroke="#fffdf1" stroke-width="5" stroke-linecap="round"/>
    <text fill="#663815" font-size="42" font-weight="800" letter-spacing="2" text-anchor="middle"><textPath href="#sp-baseline" startOffset="50%">选一位小将出发吧！</textPath></text>
  </svg>
  <i class="sp-cord"></i><i class="sp-cord"></i>
  <img class="sp-ticket" alt="" src="${icon('ticket')}">
  <img class="sp-ball" alt="" src="${icon('football')}">
  <img class="sp-star" alt="" src="${icon('star')}"><img class="sp-star" alt="" src="${icon('star')}">`;

export const cushion = `
  <svg class="sp-cloud" viewBox="0 0 1100 200" preserveAspectRatio="none" aria-hidden="true">
    <defs>
      <linearGradient id="sp-sand" x2=".02" y2="1">
        <stop stop-color="#fffdf2"/><stop offset=".22" stop-color="#fff5dd"/>
        <stop offset=".8" stop-color="#ffedcd"/><stop offset=".95" stop-color="#ffe7b8"/>
        <stop offset="1" stop-color="#e5b97a"/>
      </linearGradient>
      <path id="sp-puff" d="M44 55 C48 17 99 -7 147 23 Q188 4 243 17 Q309 -2 384 12 Q471 21 550 9 Q624 4 706 15 Q822 0 866 18 Q918 1 965 23 C1018 -2 1055 22 1060 53 C1123 87 1099 176 1028 182 Q963 200 919 182 Q864 202 795 184 C694 203 683 174 611 187 Q551 198 487 188 C411 176 376 203 300 183 Q222 204 180 183 Q108 201 66 181 C-1 172 -21 93 44 55 Z"/>
    </defs>
    <use href="#sp-puff" y="5" fill="#c08d50"/>
    <use href="#sp-puff" fill="url(#sp-sand)" stroke="#fff2d8" stroke-width="3"/>
  </svg>
  <i class="sp-buds" aria-hidden="true"><b></b></i><i class="sp-buds" aria-hidden="true"><b></b></i>`;

export const boot = `
  <svg viewBox="0 0 84 66" class="sp-boot" aria-hidden="true">
    <defs>
      <linearGradient id="sp-leather" x2="0" y2="1">
        <stop stop-color="#ffffff"/><stop offset="1" stop-color="#ffe3b0"/>
      </linearGradient>
    </defs>
    <g transform="rotate(-12 40 36)" stroke-linecap="round" stroke-linejoin="round">
      <path d="M14 51v5m13-4v6m27-6v6m12-7v5" stroke="#ffcd44" stroke-width="6"/>
      <path d="M9 38 Q10 34 22 32 Q34 30 45 17 Q48 13 52 18 Q62 29 68 20 Q73 17 74 24 L75 43 Q76 51 67 52 L19 52 Q1 52 9 38Z" fill="url(#sp-leather)" stroke="#fff9d7" stroke-width="2"/>
      <path d="M35 28l9 10m0-15 10 10" stroke="#70c59d" stroke-width="5"/>
      <path d="M9 46 Q18 51 37 48 H74" fill="none" stroke="#fdbb37" stroke-width="5"/>
    </g>
    <path d="M14 21l-6-5m16 0-1-8m10 9 4-6" stroke="#ffe45d" stroke-width="6" stroke-linecap="round"/>
  </svg>`;
