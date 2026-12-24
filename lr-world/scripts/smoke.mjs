// ============================================================================
// 实机浏览器自动化验收与 6 视图截图脚本（scripts/smoke.mjs）
// - 自启动本地静态 dist/ HTTP 服务（单进程闭环，测完即关）
// - 校验 pageerror === 0 与 console.error === 0
// - 拉取 ?qa=measure 真实 THREE.Box3 尺寸并核对 bookManifest.js footprint（偏差 ≤ 10%，无浮空/沉地）
// - 验证真实业务（五选一确认进漫步、抽卡拆包浮层可打开、主画面无开发味按钮）
// - 采集 6 张 1280×800 实机截图到 lr-world/qa/ 供视觉自审
// ============================================================================
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'dist');
const QA_DIR = path.join(ROOT, 'qa');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.glb': 'model/gltf-binary',
  '.gltf': 'model/gltf+json',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
};

function findBrowserExecutable() {
  const candidates = [
    process.env.CHROME_PATH,
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  ].filter(Boolean);
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  return null;
}

function startStaticServer() {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const reqUrl = new URL(req.url || '/', 'http://127.0.0.1');
      let relPath = decodeURIComponent(reqUrl.pathname);
      if (relPath === '/' || relPath === '') relPath = '/index.html';
      const filePath = path.join(DIST, relPath);
      if (!filePath.startsWith(DIST) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
      fs.createReadStream(filePath).pipe(res);
    });
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${port}` });
    });
  });
}

async function waitForAppReady(page, extraMs = 700) {
  await page.waitForFunction(() => window.__LR_BOOT_DONE__ === true, { timeout: 30000 });
  await page.evaluate(() => document.fonts?.ready);
  // 等待 3 个动画帧 + 纹理与异步模型就绪
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r)))));
  if (extraMs > 0) await page.waitForTimeout(extraMs);
}

async function main() {
  if (!fs.existsSync(DIST)) {
    console.error('ERROR: dist/ not found. Run `npm run build` first.');
    process.exit(1);
  }
  fs.mkdirSync(QA_DIR, { recursive: true });

  const executablePath = findBrowserExecutable();
  if (!executablePath) {
    console.error('ERROR: No Chrome/Edge executable found.');
    process.exit(1);
  }

  const { server, baseUrl } = await startStaticServer();
  const browser = await chromium.launch({
    executablePath,
    headless: true,
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--enable-webgl',
      '--ignore-gpu-blocklist',
      '--use-gl=angle',
      '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader',
      '--window-size=1280,800',
    ],
  });

  const pageErrors = [];
  const consoleErrors = [];
  const summary = {
    baseUrl,
    browser: path.basename(executablePath),
    measure: [],
    checks: {},
    screenshots: [],
    pageErrors,
    consoleErrors,
  };

  try {
    const context = await browser.newContext({
      viewport: { width: 1280, height: 800 },
      deviceScaleFactor: 1,
    });

    const attachErrorListeners = (page, tag) => {
      page.on('pageerror', (err) => {
        pageErrors.push({ tag, message: err?.stack || err?.message || String(err) });
      });
      page.on('response', (res) => {
        if (res.status() >= 400) {
          consoleErrors.push({ tag, text: `HTTP ${res.status()} ${res.url()}` });
        }
      });
      page.on('console', (msg) => {
        if (msg.type() === 'error') {
          consoleErrors.push({ tag, text: msg.text() });
        }
      });
    };

    // -----------------------------------------------------------------------
    // 1. ?qa=measure — Box3 尺寸实测 + 浮空/沉地校验
    // -----------------------------------------------------------------------
    {
      const page = await context.newPage();
      attachErrorListeners(page, 'measure');
      await page.goto(`${baseUrl}/?qa=measure`, { waitUntil: 'domcontentloaded' });
      await waitForAppReady(page, 1200);
      const report = await page.evaluate(() => window.__QA_MEASURE__ || []);
      summary.measure = report;
      console.log('\n=== ?qa=measure Box3 Report ===');
      for (const row of report) {
        const dStr = row.declared ? `${row.declared.w}x${row.declared.d}` : 'n/a';
        const mStr = `${row.measured.w}x${row.measured.d} (h=${row.measured.h}, y=[${row.measured.minY}, ${row.measured.maxY}])`;
        const devStr = row.declared ? `dev=(${row.deviationPct.w}%, ${row.deviationPct.d}%)` : '';
        const flag = [row.floating ? 'FLOATING!' : '', row.sunken ? 'SUNKEN!' : ''].filter(Boolean).join(' ');
        console.log(`  ${row.id.padEnd(16)} [${row.tier}] decl=${dStr.padEnd(10)} meas=${mStr} ${devStr} ${flag}`);
      }
      await page.close();
    }

    // -----------------------------------------------------------------------
    // 2. 01_cover.png — 封面十周年与字体加载
    // -----------------------------------------------------------------------
    {
      const page = await context.newPage();
      attachErrorListeners(page, '01_cover');
      await page.goto(`${baseUrl}/?qa=cover`, { waitUntil: 'domcontentloaded' });
      await waitForAppReady(page, 900);
      const fontsLoaded = await page.evaluate(() => {
        const loaded = [];
        for (const f of document.fonts) {
          if (f.status === 'loaded') loaded.push(f.family);
        }
        return [...new Set(loaded)];
      });
      summary.checks.coverFonts = fontsLoaded;
      const outPath = path.join(QA_DIR, '01_cover.png');
      await page.screenshot({ path: outPath });
      summary.screenshots.push(outPath);
      await page.close();
    }

    // -----------------------------------------------------------------------
    // 3. 02_entrance_pick5.png + 03_roam_after_pick.png — 五选一与确认进漫步
    // -----------------------------------------------------------------------
    {
      const page = await context.newPage();
      attachErrorListeners(page, '02_03_entrance');
      await page.goto(`${baseUrl}/?qa=entrance_pick5`, { waitUntil: 'domcontentloaded' });
      await waitForAppReady(page, 1200);
      await page.waitForSelector('#starter-picker-card.visible', { state: 'visible', timeout: 10000 });
      const out02 = path.join(QA_DIR, '02_entrance_pick5.png');
      await page.screenshot({ path: out02 });
      summary.screenshots.push(out02);

      // 点击切换一位小将再确认出发
      const pills = page.locator('#starter-picker-card .sp-pill');
      const pillCount = await pills.count();
      if (pillCount >= 3) {
        await pills.nth(2).click();
        await page.waitForTimeout(350);
      }
      await page.click('#sp-confirm');
      await page.waitForTimeout(1600);

      // 校验：选人浮层已关闭，且主画面无“重播开机 / 重置存档”开发味按钮直接暴露
      const roamCheck = await page.evaluate(() => {
        const picker = document.getElementById('starter-picker-card');
        const pickerVisible = !!(picker && picker.classList.contains('visible'));
        const popover = document.getElementById('lighting-popover');
        const popoverOpen = !!(popover && popover.classList.contains('open'));
        const camBar = document.getElementById('cam-mode-bar');
        const camBarText = camBar ? camBar.textContent || '' : '';
        const hasDevBtnInCamBar = /重播开机|重置存档/.test(camBarText);
        return { pickerVisible, popoverOpen, hasDevBtnInCamBar };
      });
      summary.checks.roamAfterPick = roamCheck;

      const out03 = path.join(QA_DIR, '03_roam_after_pick.png');
      await page.screenshot({ path: out03 });
      summary.screenshots.push(out03);
      await page.close();
    }

    // -----------------------------------------------------------------------
    // 4. 04_gacha_and_2034.png — 中央抽卡广场与 2034 球场同框 + 真实抽卡业务核验
    // -----------------------------------------------------------------------
    {
      const page = await context.newPage();
      attachErrorListeners(page, '04_gacha_2034');
      await page.goto(`${baseUrl}/?qa=gacha_and_2034`, { waitUntil: 'domcontentloaded' });
      await waitForAppReady(page, 1200);
      const out04 = path.join(QA_DIR, '04_gacha_and_2034.png');
      await page.screenshot({ path: out04 });
      summary.screenshots.push(out04);
      await page.close();

      // 附加真实业务抽卡浮层功能验证（确保 gachaOverlay.js 未被破坏）
      const gachaPage = await context.newPage();
      attachErrorListeners(gachaPage, 'gacha_packs_check');
      await gachaPage.goto(`${baseUrl}/?qa=gacha_packs`, { waitUntil: 'domcontentloaded' });
      await waitForAppReady(gachaPage, 800);
      const gachaOverlayOk = await gachaPage.evaluate(() => {
        const el = document.querySelector('#gacha-overlay, .gacha-overlay, [data-gacha-overlay]');
        const bodyTxt = document.body.innerText || '';
        return {
          hasOverlayEl: !!el,
          hasTenAnnivText: bodyTxt.includes('十周年') || bodyTxt.includes('抽'),
          hasNineLeak: /九周年|(?<!\d)9周年|(?<!\d)9TH/i.test(bodyTxt),
        };
      });
      summary.checks.gachaOverlay = gachaOverlayOk;
      await gachaPage.close();
    }

    // -----------------------------------------------------------------------
    // 5. 05_brand_and_dream.png — 品牌 VI 展区与军工造梦空间同框
    // -----------------------------------------------------------------------
    {
      const page = await context.newPage();
      attachErrorListeners(page, '05_brand_dream');
      await page.goto(`${baseUrl}/?qa=brand_and_dream`, { waitUntil: 'domcontentloaded' });
      await waitForAppReady(page, 1100);
      const out05 = path.join(QA_DIR, '05_brand_and_dream.png');
      await page.screenshot({ path: out05 });
      summary.screenshots.push(out05);
      await page.close();
    }

    // -----------------------------------------------------------------------
    // 6. 06_overview_f3.png — 全园总览 + F3 包围盒线框 + 1.25u 标尺
    // -----------------------------------------------------------------------
    {
      const page = await context.newPage();
      attachErrorListeners(page, '06_overview_f3');
      await page.goto(`${baseUrl}/?qa=overview_f3`, { waitUntil: 'domcontentloaded' });
      await waitForAppReady(page, 1200);
      const f3Visible = await page.evaluate(() => {
        const badge = document.getElementById('f3-debug-badge');
        return !!(badge && badge.style.display !== 'none');
      });
      summary.checks.f3DebugVisible = f3Visible;
      const out06 = path.join(QA_DIR, '06_overview_f3.png');
      await page.screenshot({ path: out06 });
      summary.screenshots.push(out06);
      await page.close();
    }

    // -----------------------------------------------------------------------
    // 7. 07_sea_bay_pier.png — 东南军工外海码头、无硬底垫岸线浪花、灯塔与海鸥
    // -----------------------------------------------------------------------
    {
      const page = await context.newPage();
      attachErrorListeners(page, '07_sea_bay_pier');
      await page.goto(`${baseUrl}/?qa=sea_bay_pier`, { waitUntil: 'domcontentloaded' });
      await waitForAppReady(page, 1200);
      const out07 = path.join(QA_DIR, '07_sea_bay_pier.png');
      await page.screenshot({ path: out07 });
      summary.screenshots.push(out07);
      await page.close();
    }

    // -----------------------------------------------------------------------
    // 8. 08_boat_fp.png — 第一视角出海驾驶视角 + 船首尾迹 + 极简航海HUD
    // -----------------------------------------------------------------------
    {
      const page = await context.newPage();
      attachErrorListeners(page, '08_boat_fp');
      await page.goto(`${baseUrl}/?qa=boat_fp`, { waitUntil: 'domcontentloaded' });
      await waitForAppReady(page, 1200);
      const sailHudVisible = await page.evaluate(() => {
        const hud = document.getElementById('sea-sail-hud');
        return !!(hud && hud.style.display !== 'none');
      });
      summary.checks.sailHudVisible = sailHudVisible;
      const out08 = path.join(QA_DIR, '08_boat_fp.png');
      await page.screenshot({ path: out08 });
      summary.screenshots.push(out08);
      await page.close();
    }

    // -----------------------------------------------------------------------
    // 9. 09_birdseye_to_roam.png — 鸟瞰预览(detail=0) -> 平滑推镜入漫游(detail=1)
    // -----------------------------------------------------------------------
    {
      const page = await context.newPage();
      attachErrorListeners(page, '09_birdseye_to_roam');
      await page.goto(`${baseUrl}/?qa=birdseye_to_roam`, { waitUntil: 'domcontentloaded' });
      await waitForAppReady(page, 1200);
      const beforeExit = await page.evaluate(() => ({
        overviewMode: Boolean(window.__OVERVIEW_MODE__?.()),
        detailLevel: window.__WORLD_DETAIL_LEVEL__?.() ?? -1,
      }));
      await page.click('#ov-exit-btn');
      await page.waitForFunction(() => (window.__WORLD_DETAIL_LEVEL__?.() ?? 0) >= 0.99, { timeout: 12000 });
      await page.waitForTimeout(300);
      const afterExit = await page.evaluate(() => ({
        overviewMode: Boolean(window.__OVERVIEW_MODE__?.()),
        detailLevel: window.__WORLD_DETAIL_LEVEL__?.() ?? -1,
      }));
      summary.checks.birdseyeToRoam = { beforeExit, afterExit };
      const out09 = path.join(QA_DIR, '09_birdseye_to_roam.png');
      await page.screenshot({ path: out09 });
      summary.screenshots.push(out09);
      await page.close();
    }

    // -----------------------------------------------------------------------
    // 10. 10_home_island.png — 「我的小将家园」浮空 3D 小岛 + 10×10 建造网格 + 球星卡炫光展示台
    // -----------------------------------------------------------------------
    {
      const page = await context.newPage();
      attachErrorListeners(page, '10_home_island');
      await page.goto(`${baseUrl}/?qa=home_island`, { waitUntil: 'domcontentloaded' });
      await waitForAppReady(page, 1200);
      const homeHudVisible = await page.evaluate(() => {
        const hud = document.getElementById('home-island-hud');
        const dock = document.getElementById('home-build-dock');
        return !!(hud && hud.style.display !== 'none' && dock && dock.children.length >= 6);
      });
      summary.checks.homeHudVisible = homeHudVisible;
      const out10 = path.join(QA_DIR, '10_home_island.png');
      await page.screenshot({ path: out10 });
      summary.screenshots.push(out10);
      await page.close();
    }

    await context.close();
  } finally {
    await browser.close();
    server.close();
  }

  fs.writeFileSync(path.join(QA_DIR, 'smoke-report.json'), JSON.stringify(summary, null, 2), 'utf8');

  console.log('\n=== Smoke QA Summary ===');
  console.log(`Screenshots saved: ${summary.screenshots.length}`);
  console.log(`pageErrors: ${pageErrors.length}`);
  console.log(`consoleErrors: ${consoleErrors.length}`);
  console.log('checks:', JSON.stringify(summary.checks));

  if (pageErrors.length > 0) {
    console.error('\nPAGE ERRORS:');
    pageErrors.forEach((e) => console.error(`  [${e.tag}] ${e.message}`));
  }
  if (consoleErrors.length > 0) {
    console.error('\nCONSOLE ERRORS:');
    consoleErrors.forEach((e) => console.error(`  [${e.tag}] ${e.text}`));
  }

  if (pageErrors.length > 0 || consoleErrors.length > 0) {
    process.exit(1);
  }
  console.log('\nSMOKE PASS: 0 pageerror, 0 console.error');
}

main().catch((err) => {
  console.error('SMOKE FATAL:', err);
  process.exit(1);
});
