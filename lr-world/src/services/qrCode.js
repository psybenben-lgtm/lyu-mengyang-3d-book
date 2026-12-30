// ============================================================================
// 零依赖纯前端 QR Code 生成器（ISO/IEC 18004 · Byte 模式 · EC Level M · V1~V8）
// 兼容 UTF-8 URL（最长 152 字节），Canvas 直绘无跨域污染、可离线运行
// ============================================================================

const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) GF_EXP[i] = GF_EXP[i - 255];
})();

function gfMul(a, b) {
  return a === 0 || b === 0 ? 0 : GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function rsGeneratorPoly(degree) {
  let poly = new Uint8Array([1]);
  for (let i = 0; i < degree; i++) {
    const next = new Uint8Array(poly.length + 1);
    const root = GF_EXP[i];
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], root);
    }
    poly = next;
  }
  return poly;
}

function rsEncode(data, ecCount) {
  const gen = rsGeneratorPoly(ecCount);
  const msg = new Uint8Array(data.length + ecCount);
  msg.set(data, 0);
  for (let i = 0; i < data.length; i++) {
    const coef = msg[i];
    if (coef !== 0) {
      for (let j = 0; j < gen.length; j++) {
        msg[i + j] ^= gfMul(gen[j], coef);
      }
    }
  }
  return msg.slice(data.length);
}

// ISO/IEC 18004 Table 9 — EC Level M (00)
const VERSION_SPECS = [
  null,
  { ver: 1, size: 21, ec: 10, g1: 1, d1: 16, g2: 0, d2: 0, cap: 14, align: [] },
  { ver: 2, size: 25, ec: 16, g1: 1, d1: 28, g2: 0, d2: 0, cap: 26, align: [6, 18] },
  { ver: 3, size: 29, ec: 26, g1: 1, d1: 44, g2: 0, d2: 0, cap: 42, align: [6, 22] },
  { ver: 4, size: 33, ec: 18, g1: 2, d1: 32, g2: 0, d2: 0, cap: 62, align: [6, 26] },
  { ver: 5, size: 37, ec: 24, g1: 2, d1: 43, g2: 0, d2: 0, cap: 84, align: [6, 30] },
  { ver: 6, size: 41, ec: 16, g1: 4, d1: 27, g2: 0, d2: 0, cap: 106, align: [6, 34] },
  { ver: 7, size: 45, ec: 18, g1: 4, d1: 31, g2: 0, d2: 0, cap: 122, align: [6, 22, 38] },
  { ver: 8, size: 49, ec: 22, g1: 2, d1: 38, g2: 2, d2: 39, cap: 152, align: [6, 24, 42] },
];

export const QR_MAX_BYTES = VERSION_SPECS[VERSION_SPECS.length - 1].cap;

function bchFormatBits(mask) {
  // EC Level M = 0b00
  const data = mask & 0b111;
  let bits = data << 10;
  for (let i = 14; i >= 10; i--) {
    if ((bits >>> i) & 1) bits ^= 0b10100110111 << (i - 10);
  }
  return ((data << 10) | bits) ^ 0b101010000010010;
}

function bchVersionBits(ver) {
  let bits = ver << 12;
  for (let i = 17; i >= 12; i--) {
    if ((bits >>> i) & 1) bits ^= 0b1111100100101 << (i - 12);
  }
  return (ver << 12) | bits;
}

function encodeBytes(text) {
  const bytes = new TextEncoder().encode(String(text || ''));
  const spec = VERSION_SPECS.find((s) => s && bytes.length <= s.cap);
  if (!spec) {
    throw new Error('二维码内容超出长度限制');
  }
  const totalData = spec.g1 * spec.d1 + spec.g2 * spec.d2;
  const bits = [];
  const push = (val, len) => {
    for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1);
  };
  // Mode 0100 (Byte), count = 8 bits for V1~V9
  push(0b0100, 4);
  push(bytes.length, 8);
  for (let i = 0; i < bytes.length; i++) push(bytes[i], 8);
  // Terminator up to 4 bits
  const term = Math.min(4, totalData * 8 - bits.length);
  push(0, term);
  while (bits.length % 8 !== 0) bits.push(0);

  const data = new Uint8Array(totalData);
  for (let i = 0; i < bits.length / 8; i++) {
    let b = 0;
    for (let j = 0; j < 8; j++) b = (b << 1) | bits[i * 8 + j];
    data[i] = b;
  }
  const pads = [0xec, 0x11];
  for (let i = bits.length / 8, p = 0; i < totalData; i++, p ^= 1) {
    data[i] = pads[p];
  }

  const dataBlocks = [];
  const ecBlocks = [];
  let off = 0;
  for (let i = 0; i < spec.g1; i++) {
    const blk = data.slice(off, off + spec.d1);
    off += spec.d1;
    dataBlocks.push(blk);
    ecBlocks.push(rsEncode(blk, spec.ec));
  }
  for (let i = 0; i < spec.g2; i++) {
    const blk = data.slice(off, off + spec.d2);
    off += spec.d2;
    dataBlocks.push(blk);
    ecBlocks.push(rsEncode(blk, spec.ec));
  }

  const out = [];
  const maxDataLen = Math.max(spec.d1, spec.d2);
  for (let i = 0; i < maxDataLen; i++) {
    for (const blk of dataBlocks) if (i < blk.length) out.push(blk[i]);
  }
  for (let i = 0; i < spec.ec; i++) {
    for (const blk of ecBlocks) out.push(blk[i]);
  }
  return { spec, codewords: out };
}

function makeBaseMatrix(spec) {
  const N = spec.size;
  const mod = Array.from({ length: N }, () => new Int8Array(N));
  const reserved = Array.from({ length: N }, () => new Uint8Array(N));
  const setFunc = (r, c, dark) => {
    if (r < 0 || r >= N || c < 0 || c >= N) return;
    mod[r][c] = dark ? 1 : 0;
    reserved[r][c] = 1;
  };

  // Finder patterns + separators
  const drawFinder = (r0, c0) => {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const inBox = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
        const onOuter = dr === 0 || dr === 6 || dc === 0 || dc === 6;
        const inInner = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
        setFunc(r0 + dr, c0 + dc, inBox && (onOuter || inInner));
      }
    }
  };
  drawFinder(0, 0);
  drawFinder(0, N - 7);
  drawFinder(N - 7, 0);

  // Timing patterns
  for (let i = 8; i < N - 8; i++) {
    const d = i % 2 === 0;
    setFunc(6, i, d);
    setFunc(i, 6, d);
  }

  // Alignment patterns
  const a = spec.align;
  for (let i = 0; i < a.length; i++) {
    for (let j = 0; j < a.length; j++) {
      const cr = a[i], cc = a[j];
      // 只避开三个定位符。V7 起，中间的校正图形需要覆盖第 6 行/列的时序点。
      if ((i === 0 && (j === 0 || j === a.length - 1)) || (j === 0 && i === a.length - 1)) continue;
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          const dist = Math.max(Math.abs(dr), Math.abs(dc));
          setFunc(cr + dr, cc + dc, dist !== 1);
        }
      }
    }
  }

  // Dark module
  setFunc(N - 8, 8, true);

  // Reserve format info slots
  for (let i = 0; i < 9; i++) {
    if (!reserved[8][i]) setFunc(8, i, false);
    if (!reserved[i][8]) setFunc(i, 8, false);
  }
  for (let i = 0; i < 8; i++) {
    if (!reserved[8][N - 1 - i]) setFunc(8, N - 1 - i, false);
    if (!reserved[N - 1 - i][8]) setFunc(N - 1 - i, 8, false);
  }

  // Version info for V7+
  if (spec.ver >= 7) {
    const vbits = bchVersionBits(spec.ver);
    for (let i = 0; i < 18; i++) {
      const dark = ((vbits >>> i) & 1) === 1;
      const r = Math.floor(i / 3);
      const c = N - 11 + (i % 3);
      setFunc(r, c, dark);
      setFunc(c, r, dark);
    }
  }

  return { mod, reserved };
}

function maskBit(maskId, r, c) {
  switch (maskId) {
    case 0: return (r + c) % 2 === 0;
    case 1: return r % 2 === 0;
    case 2: return c % 3 === 0;
    case 3: return (r + c) % 3 === 0;
    case 4: return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
    case 5: return ((r * c) % 2) + ((r * c) % 3) === 0;
    case 6: return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
    case 7: return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
    default: return false;
  }
}

function applyFormatBits(mod, N, maskId) {
  const f = bchFormatBits(maskId);
  const bit = (i) => ((f >>> i) & 1);
  // Top-left around finder
  for (let i = 0; i <= 5; i++) mod[i][8] = bit(i);
  mod[7][8] = bit(6);
  mod[8][8] = bit(7);
  mod[8][7] = bit(8);
  for (let i = 9; i <= 14; i++) mod[8][14 - i] = bit(i);
  // Bottom-left & top-right
  for (let i = 0; i <= 7; i++) mod[8][N - 1 - i] = bit(i);
  for (let i = 8; i <= 14; i++) mod[N - 15 + i][8] = bit(i);
}

function penaltyScore(mod, N) {
  let score = 0;
  // Rule 1: runs of 5+
  for (let r = 0; r < N; r++) {
    let run = 1;
    for (let c = 1; c < N; c++) {
      if (mod[r][c] === mod[r][c - 1]) {
        run++;
        if (run === 5) score += 3;
        else if (run > 5) score += 1;
      } else run = 1;
    }
  }
  for (let c = 0; c < N; c++) {
    let run = 1;
    for (let r = 1; r < N; r++) {
      if (mod[r][c] === mod[r - 1][c]) {
        run++;
        if (run === 5) score += 3;
        else if (run > 5) score += 1;
      } else run = 1;
    }
  }
  // Rule 2: 2x2 blocks
  for (let r = 0; r < N - 1; r++) {
    for (let c = 0; c < N - 1; c++) {
      const v = mod[r][c];
      if (v === mod[r][c + 1] && v === mod[r + 1][c] && v === mod[r + 1][c + 1]) score += 3;
    }
  }
  // Rule 3: finder-like pattern
  const matchPat = (arr, i) =>
    (arr[i] && !arr[i + 1] && arr[i + 2] && arr[i + 3] && arr[i + 4] && !arr[i + 5] && arr[i + 6] && !arr[i + 7] && !arr[i + 8] && !arr[i + 9] && !arr[i + 10]) ||
    (!arr[i] && !arr[i + 1] && !arr[i + 2] && !arr[i + 3] && arr[i + 4] && !arr[i + 5] && arr[i + 6] && arr[i + 7] && arr[i + 8] && !arr[i + 9] && arr[i + 10]);
  const colBuf = new Int8Array(N);
  for (let r = 0; r < N; r++) {
    for (let c = 0; c <= N - 11; c++) if (matchPat(mod[r], c)) score += 40;
  }
  for (let c = 0; c < N; c++) {
    for (let r = 0; r < N; r++) colBuf[r] = mod[r][c];
    for (let r = 0; r <= N - 11; r++) if (matchPat(colBuf, r)) score += 40;
  }
  // Rule 4: dark ratio
  let dark = 0;
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) dark += mod[r][c];
  const pct = (dark * 100) / (N * N);
  score += Math.floor(Math.abs(pct - 50) / 5) * 10;
  return score;
}

export function encodeQRMatrix(text) {
  const { spec, codewords } = encodeBytes(text);
  const N = spec.size;
  const bitStream = [];
  for (const cw of codewords) {
    for (let b = 7; b >= 0; b--) bitStream.push((cw >>> b) & 1);
  }

  let bestMod = null;
  let bestScore = Infinity;
  const base = makeBaseMatrix(spec);

  for (let maskId = 0; maskId < 8; maskId++) {
    const mod = base.mod.map((row) => row.slice());
    let bitIdx = 0;
    let upward = true;
    for (let col = N - 1; col >= 0; col -= 2) {
      if (col === 6) col--; // Skip vertical timing column
      for (let step = 0; step < N; step++) {
        const r = upward ? N - 1 - step : step;
        for (let dc = 0; dc < 2; dc++) {
          const c = col - dc;
          if (c < 0 || base.reserved[r][c]) continue;
          const raw = bitIdx < bitStream.length ? bitStream[bitIdx++] : 0;
          mod[r][c] = raw ^ (maskBit(maskId, r, c) ? 1 : 0);
        }
      }
      upward = !upward;
    }
    applyFormatBits(mod, N, maskId);
    const sc = penaltyScore(mod, N);
    if (sc < bestScore) {
      bestScore = sc;
      bestMod = mod;
    }
  }
  return { size: N, modules: bestMod, version: spec.ver };
}

export function drawQRToCanvas(ctx, text, x, y, drawSize, { fg = '#2B2520', bg = '#FFFFFF', quiet = 3 } = {}) {
  const qr = encodeQRMatrix(text);
  const total = qr.size + quiet * 2;
  const cell = drawSize / total;
  ctx.save();
  ctx.fillStyle = bg;
  ctx.fillRect(x, y, drawSize, drawSize);
  ctx.fillStyle = fg;
  for (let r = 0; r < qr.size; r++) {
    for (let c = 0; c < qr.size; c++) {
      if (qr.modules[r][c]) {
        const rx = x + Math.floor((c + quiet) * cell);
        const ry = y + Math.floor((r + quiet) * cell);
        const rw = Math.ceil((c + quiet + 1) * cell) - Math.floor((c + quiet) * cell);
        const rh = Math.ceil((r + quiet + 1) * cell) - Math.floor((r + quiet) * cell);
        ctx.fillRect(rx, ry, rw, rh);
      }
    }
  }
  ctx.restore();
  return qr;
}
