#!/usr/bin/env node
/**
 * 스토어 스크린샷 · 대표 이미지 다시 찍기 (docs/LAUNCH.md 「스토어 페이지」, 2026-12-07)
 *
 *   node scripts/store-capture.mjs            출시 빌드를 저장소 밖 임시 폴더에 만들고 직접 띄워서 찍는다
 *   SKIP_BUILD=<폴더> node scripts/store-capture.mjs   이미 만든 빌드 폴더를 쓴다
 *   ONLY=hunt,dodge node scripts/store-capture.mjs     몇 장만
 *
 * 결과: store/play/screenshots/NN-<id>.png (1080×1920, 위 문구 띠 + 게임 화면) · store/play/raw/<id>.png (문구 없는 원본)
 *       store/play/feature-graphic.png (1024×500)
 * 그림이 바뀌면(실사 트랙 · 새 동료) 제출 직전에 다시 돌린다. 문구는 SHOTS 의 cap · sub 만 고치면 된다 —
 * 문구는 게임 안 이름(src/ui/names.ts)과 실제 수치에 맞춘다(숏폼 문구처럼 소스 대조).
 * 출시 빌드라 테스트 모드 · 무료 구매 흔적이 화면에 없다. 진행 상태는 localStorage 로 심는다.
 */
import { spawnSync } from "node:child_process";
import { createReadStream, existsSync, mkdirSync, rmSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { dirname, extname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "store", "play");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ONLY = (process.env.ONLY ?? "").split(",").filter(Boolean);

/** 장면 — 순서가 스토어 순서. cap = 큰 문구(한 줄, 14자 안팎), sub = 작은 문구 */
const ALL_SHOTS = [
  { id: "hunt", cap: "놓아도 자라는 비버 원정대", sub: "사냥터 · 자동 전투와 동료 연계" },
  { id: "dodge", cap: "몰려오는 몬스터, 성문을 지켜라", sub: "성문 방어 · 활과 무기 정령" },
  { id: "beat", cap: "박자에 맞추면 스킬이 터진다", sub: "비트 수련 · 리듬으로 키우는 스킬" },
  { id: "heroes", cap: "개성 넘치는 동료 64명", sub: "역할 · 속성 · 성급으로 원정대 짜기" },
  { id: "hub", cap: "세 가지 성장이 하나로", sub: "사냥터 · 성문 방어 · 비트 수련" },
  { id: "shop", cap: "동료 · 유물 · 스킬 뽑기", sub: "확률은 게임 안 「확률 정보」에서" },
];
const SHOTS = ALL_SHOTS.map((s, i) => ({ ...s, n: i + 1 })).filter((s) => !ONLY.length || ONLY.includes(s.id));

// ── 1) 출시 빌드 (저장소 밖) ──────────────────────────────────────────
let dist = process.env.SKIP_BUILD ? resolve(process.env.SKIP_BUILD) : undefined;
if (!dist) {
  dist = join(tmpdir(), `dodge-store-capture-${Date.now()}`);
  console.log(`출시 빌드 → ${dist}`);
  const r = spawnSync("npx", ["vite", "build", "--outDir", dist, "--emptyOutDir"], { cwd: ROOT, stdio: "inherit", shell: true, env: { ...process.env, GITHUB_PAGES: "", VITE_QA_BUILD: "" } });
  if (r.status !== 0) { console.error("빌드 실패"); process.exit(1); }
}

// ── 2) 정적 서버 ──────────────────────────────────────────────────────
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".webp": "image/webp", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".mp3": "audio/mpeg", ".ogg": "audio/ogg", ".wav": "audio/wav", ".m4a": "audio/mp4" };
const server = createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
  if (p === "/__blank") { res.writeHead(200, { "content-type": "text/html" }).end("<!doctype html><title>seed</title>"); return; }
  let f = join(dist, p);
  if (!f.startsWith(dist)) { res.writeHead(403).end(); return; }
  if (!existsSync(f) || statSync(f).isDirectory()) f = existsSync(join(f, "index.html")) ? join(f, "index.html") : join(dist, "index.html");
  res.writeHead(200, { "content-type": TYPES[extname(f)] ?? "application/octet-stream" });
  createReadStream(f).pipe(res);
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const BASE = `http://127.0.0.1:${server.address().port}/`;

// ── 3) 진행 상태 심기 — 볼만한 중반 진행 ─────────────────────────────
const H = "mock-local-dev", today = new Date().toLocaleDateString("sv-SE"), now = Date.now();
const PARTY = ["mia", "leon", "sera", "garen"];
const seed = {
  [`dodgebullets:progression:v1:${H}`]: JSON.stringify({ version: 5, unitRev: 1, level: 42, redGems: 320, sharedCoins: 84000, skillPoints: 0, beatSpMigrated: 40, titanBestStage: 60, dodgeBestStage: 8, pioneeredArea: 6, idleClaimedAt: now, updatedAt: now, onboardingStep: 4, sessionCount: 30, partyIds: PARTY, partyCap: 4, beatSkills: { kick: 12, hat: 10, snare: 8, fire: 6, throat: 4 }, claimedRewards: ["dodge-tutorial", "welcome-gift", "surprise-gift"], routineClaimedDate: today, discoverySeeded: true, discovered: ["monster:slime", ...PARTY.map((a) => `ally:${a}`)] }),
  [`dodgebullets:titans:${H}`]: JSON.stringify({ gold: 420000, stage: 24, bestStage: 60, heroes: { mia: 30, leon: 26, sera: 22, garen: 18, ari: 8, nox: 6 }, lastActiveAt: now }),
  [`dodgebullets:attendance:v1:${H}`]: JSON.stringify({ lastClaimDate: today, totalDays: 9, consecutiveDays: 9 }),
  [`dodgebullets:beatRpg:${H}`]: JSON.stringify({ sp: 40, skills: { kick: 12, hat: 10, snare: 8, fire: 6, throat: 4 }, records: {}, grades: {} }),
  "dodge-bullets:soundEnabled": "0", "dodgebullets:test-phase": "0", "dodgebullets:beat:calibrationMs": "0", "dodgebullets:guide-seen:v1": "1", "dodgebullets:inapp-fs-hint": "1",
};

const { launchBrowser } = await import("./launch-browser.mjs");
const browser = await launchBrowser({ args: ["--no-sandbox", "--autoplay-policy=no-user-gesture-required"] });
mkdirSync(join(OUT, "raw"), { recursive: true });
mkdirSync(join(OUT, "screenshots"), { recursive: true });
const errors = [];

async function fresh() {
  const page = await browser.newPage();
  page.on("pageerror", (e) => errors.push(String(e).slice(0, 200)));
  await page.setViewport({ width: 360, height: 640, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  page.setDefaultNavigationTimeout(120000); page.setDefaultTimeout(60000);
  await page.goto(`${BASE}__blank`, { waitUntil: "domcontentloaded" });
  await page.evaluate((s) => { localStorage.clear(); for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v); }, seed);
  await page.goto(BASE, { waitUntil: "load" });
  await sleep(2000);
  await dismiss(page); await sleep(300); await dismiss(page);
  return page;
}
const dismiss = (page) => page.evaluate(() => {
  for (let k = 0; k < 8; k += 1) {
    const c = document.querySelector(".idle-claim, .rebalance-modal"); if (c) { c.click(); continue; }
    const b = [...document.querySelectorAll("button")].filter((x) => !x.closest(".titans-bottom-nav, .hub-sheet, .nav-popup-grid, .settings-menu")).find((x) => /^(닫기|확인|나중에|수령|받기|시작하기)$/.test(x.textContent.trim()));
    if (!b) break; b.click();
  }
});
const clickText = (page, sel, re) => page.evaluate(({ sel, src }) => { const el = [...document.querySelectorAll(sel)].find((b) => new RegExp(src).test(b.textContent)); el?.click(); return !!el; }, { sel, src: re.source });
const openHub = async (page, re) => { await clickText(page, ".titans-bottom-nav button", /모험/); await sleep(900); return clickText(page, ".nav-popup-grid button, .hub-cards > button, .hub-card", re); };

/** 장면마다 화면을 띄우는 법 — 실패하면 false */
const STAGE = {
  async hunt(page) { await page.waitForSelector(".titans-field", { timeout: 20000 }); await sleep(4500); return true; },
  async dodge(page) {
    await page.waitForSelector(".titans-bottom-nav", { timeout: 30000 }).catch(() => {});
    if (!(await openHub(page, /성문 방어/))) return false;
    await sleep(1800);
    const inBattle = () => page.evaluate(() => /웨이브/.test(document.body.innerText));
    for (let k = 0; k < 4 && !(await inBattle()); k += 1) { (await page.evaluate(() => { const t = [...document.querySelectorAll("button, span, div")].find((x) => x.childElementCount === 0 && x.textContent.trim() === "도전"); const b = t?.closest("button") ?? t; b?.click(); return !!b; })) || (await clickText(page, "button", /출전/)); await sleep(1800); }
    if (!(await inBattle())) return false;
    await sleep(800);
    // 손가락으로 끌어서 시작 · 좌우로 조금씩 움직이며 첫 무리를 기다린다
    const box = await page.evaluate(() => { const c = document.querySelector("canvas"); if (!c) return null; const r = c.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; });
    if (box) {
      const y = box.y + box.h * 0.8;
      await page.mouse.move(box.x + box.w / 2, y); await page.mouse.down();
      for (let k = 0; k < 110; k += 1) { await page.mouse.move(box.x + box.w * (0.35 + 0.3 * ((k % 10) / 10)), y, { steps: 3 }); await sleep(250); }
    }
    return !!box;
  },
  async beat(page) {
    if (!(await openHub(page, /비트 수련/))) return false;
    await page.waitForSelector(".schedule-card", { timeout: 40000 }).catch(() => {}); await sleep(500);
    await clickText(page, "button", /^확인$/); await sleep(400);
    await page.evaluate(() => document.querySelector(".schedule-card")?.click()); await sleep(600);
    for (let k = 0; k < 5 && !(await page.$(".beat-command-track, .beat-monster-wrap")); k += 1) { await clickText(page, "button", /시작/); await sleep(900); }
    const ok = await page.waitForSelector(".beat-command-track, .beat-monster-wrap", { timeout: 15000 }).then(() => true, () => false);
    await sleep(3500);
    return ok;
  },
  async heroes(page) { const ok = await clickText(page, ".titans-bottom-nav button", /동료/); await sleep(1500); await dismiss(page); return ok; },
  async hub(page) { const ok = await clickText(page, ".titans-bottom-nav button", /모험/); await sleep(1500); return ok; },
  async shop(page) {
    const ok = await clickText(page, ".titans-bottom-nav button", /상점/); await sleep(1200);
    await clickText(page, "button", /^뽑기$/); await sleep(1200);
    return ok;
  },
};

// ── 4) 찍기 → 문구 띠 합성 ────────────────────────────────────────────
const made = [];
for (const s of SHOTS) {
  const page = await fresh();
  let ok = false;
  try { ok = await STAGE[s.id](page); } catch (e) { errors.push(`${s.id}: ${String(e).slice(0, 160)}`); }
  const raw = join(OUT, "raw", `${s.id}.png`);
  await page.screenshot({ path: raw });
  await page.close();
  console.log(`${ok ? "PASS" : "FAIL"} ${s.id} 화면`);
  if (!ok) continue;
  made.push({ ...s, raw });
}

const compose = await browser.newPage();
await compose.setViewport({ width: 1080, height: 1920, deviceScaleFactor: 1 });
await compose.goto(`${BASE}__blank`);
const { readFileSync } = await import("node:fs");
for (const s of made) {
  const img = `data:image/png;base64,${readFileSync(s.raw).toString("base64")}`;
  await compose.setContent(`<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="${BASE}fonts/jua.css"><style>
    html,body{margin:0;width:1080px;height:1920px;overflow:hidden}
    body{background:linear-gradient(180deg,#3b2414 0%,#6b4423 38%,#c98a3e 100%);font-family:'Jua',sans-serif;color:#fff8ea}
    .cap{position:absolute;left:0;right:0;top:70px;text-align:center;font-size:78px;line-height:1.1;text-shadow:0 6px 0 #2a170b,0 0 24px rgba(0,0,0,.35);letter-spacing:-1px}
    .sub{position:absolute;left:0;right:0;top:178px;text-align:center;font-size:40px;color:#ffe2a8;opacity:.95}
    .shot{position:absolute;left:90px;top:262px;width:900px;height:1600px;border-radius:44px;overflow:hidden;box-shadow:0 0 0 10px #2a170b,0 24px 60px rgba(0,0,0,.45)}
    .shot img{width:100%;height:100%;object-fit:cover;object-position:top}
  </style></head><body><div class="cap">${s.cap}</div><div class="sub">${s.sub}</div><div class="shot"><img src="${img}"></div></body></html>`, { waitUntil: "load" });
  await compose.evaluate(() => document.fonts.ready);
  await sleep(300);
  const out = join(OUT, "screenshots", `${String(s.n).padStart(2, "0")}-${s.id}.png`);
  await compose.screenshot({ path: out });
  console.log(`  → ${out.replace(ROOT, ".")}`);
}

// 대표 이미지 1024×500 — 왼쪽 게임 이름 · 오른쪽 세 콘텐츠 화면(사냥터 · 성문 방어 · 비트 수련)을 휴대폰 틀로
const FG = ["hunt", "dodge", "beat"].map((id) => join(OUT, "raw", `${id}.png`)).filter((p) => existsSync(p));
if (FG.length === 3) {
  await compose.setViewport({ width: 1024, height: 500, deviceScaleFactor: 1 });
  const imgs = FG.map((p) => `data:image/png;base64,${readFileSync(p).toString("base64")}`);
  await compose.setContent(`<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="${BASE}fonts/jua.css"><style>
    html,body{margin:0;width:1024px;height:500px;overflow:hidden;font-family:'Jua',sans-serif}
    body{background:radial-gradient(circle at 75% 40%,#d9a04f 0%,#8a5a2b 45%,#3b2414 100%)}
    .t{position:absolute;left:48px;top:140px;font-size:68px;color:#fff3d6;text-shadow:0 6px 0 #2a170b;white-space:nowrap}
    .s{position:absolute;left:52px;top:236px;font-size:30px;line-height:1.35;color:#ffd58a}
    .ph{position:absolute;top:0;width:200px;height:356px;border-radius:26px;overflow:hidden;box-shadow:0 0 0 7px #2a170b,0 18px 40px rgba(0,0,0,.45)}
    .ph img{width:100%;height:100%;object-fit:cover;object-position:top}
  </style></head><body><div class="t">DODGE LAB</div><div class="s">비버 키우기<br>방치형 비트 디펜스</div>
    <div class="ph" style="left:470px;top:96px;transform:rotate(-6deg)"><img src="${imgs[1]}"></div>
    <div class="ph" style="left:784px;top:96px;transform:rotate(6deg)"><img src="${imgs[2]}"></div>
    <div class="ph" style="left:626px;top:62px;width:216px;height:384px;z-index:2"><img src="${imgs[0]}"></div>
  </body></html>`, { waitUntil: "load" });
  await compose.evaluate(() => document.fonts.ready);
  await sleep(300);
  await compose.screenshot({ path: join(OUT, "feature-graphic.png") });
  console.log("  → ./store/play/feature-graphic.png");
}

await browser.close();
server.close();
if (!process.env.SKIP_BUILD) rmSync(dist, { recursive: true, force: true });
if (errors.length) console.log(`페이지 오류 ${errors.length}건:\n  ${errors.slice(0, 5).join("\n  ")}`);
const failed = SHOTS.length - made.length;
console.log(failed || errors.length ? `FAIL 장면 ${failed} · 오류 ${errors.length}` : `ALL PASS ${made.length}장`);
process.exit(failed || errors.length ? 1 : 0);
