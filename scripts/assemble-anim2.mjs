/**
 * 애니메이션 2판 조립 (2026-10-19, 사용자: "모든 캐릭터, 동료의 애니메이션이 아직도 어색 — 다시 만들어서 적용").
 *   node scripts/assemble-anim2.mjs [id…]   (입력: art-gen/out/b3d2/<id>/<동작>_<i>.png + meta.json — art-gen/blender/render_anim2.py)
 * art-gen/anim-layout.json(칸 크기·줄·칸 수·재생 시간)을 읽어 시트를 짠다 — 줄 = 동작, 칸 = 프레임:
 *   동료·스킨  public/titans/anim/allies/<id>.webp   (8칸 × 4줄: 대기 · 걷기 · 공격 · 피격)
 *   몬스터     public/titans/anim/monsters/<art>.webp (4칸 × 4줄: 대기 · 예비 · 덤빔 · 피격)
 *   주인공     public/titans/anim/hero/hero-{idle,walk,attack}.webp (한 줄씩) + src/equipment/heroAnchors.ts(손 뼈 투영 — 무기가 따라간다)
 *              무기별 공격(2026-10-27) hero-attack-{spear,bow,staff}.webp — 렌더 id hero-spear · hero-bow · hero-staff, 주인공과 같은 배율(k)
 * 그리고 게임이 읽는 src/titans/animLayout.ts(배치 + 시트가 있는 id) 를 쓴다.
 * 배율: 비버(동료·스킨)는 전원 같은 값 하나(칸을 넘는 자세가 있으면 그 값으로 전원), 몬스터·주인공은 각자 하나 — 칸마다 바꾸지 않는다(크기 팝 없음).
 * 피격 칸은 meta 의 tint(0~1)만큼 흰·붉게 물들인다.
 */
import sharp from "sharp";
import { existsSync, readFileSync, writeFileSync, mkdirSync, readdirSync } from "node:fs";
import { makeHeroPortrait } from "./make-hero-portrait.mjs";
import { dirname } from "node:path";
import { addMonsterRim, rimmedMonster } from "./lib/monster-rim.mjs";

// 도트 그림체 (2026-11-17, /goal ③) — --pixel: render_anim2 ART_STYLE=pixel 이 쓴 낮은 해상도 원본(b3d2-px, PIXEL_RES 기본 89)을
// 같은 칸 · 같은 배율 규칙으로 최근접 확대해 public/titans/anim-px 에 쓴다(무손실 webp). 앵커 · 배치 TS · 초상 · 아틀라스는 셀 그림(기본) 것을 그대로 쓴다
const PX = process.argv.includes("--pixel");
const PX_RES = Number(process.env.PIXEL_RES ?? 89);
/** 1024 렌더 기준 상수(몸 단위 · 주인공 키 · 탈것 배율)를 도트 해상도로 — 1024 / PX_RES */
const RS = PX ? 1024 / PX_RES : 1;
// 실사 그림체 (2026-12-07, 사용자 "실사버전" → "털 비버로 진행") — --real: render_anim2 REAL_ART=1 이 쓴 털 원본(b3d2-real)을 public/titans/anim-real 에.
// 게임은 셀 조립이 쓴 앵커 · 배치 TS 를 그대로 쓰므로 배율은 셀 원본(b3d2)에서 잰다(털이 경계 상자를 키워 배율이 깎이면 무기가 손에서 어긋난다).
// 앵커 TS · 초상 · 아틀라스 · 테두리빛은 셀 조립에서만(DERIVED). 실사 시트가 없는 칸은 게임이 셀 그림을 쓴다(ui/realAssets.ts)
const REAL = process.argv.includes("--real");
const CEL_SRC = "art-gen/out/b3d2";
const DERIVED = !PX && !REAL;
const SRC = PX ? "art-gen/out/b3d2-px" : REAL ? "art-gen/out/b3d2-real" : CEL_SRC;
const PUB = PX ? "public/titans/anim-px" : REAL ? "public/titans/anim-real" : "public/titans/anim";
const GEAR_SRC = PX ? "art-gen/out/b3d2-gear-px" : REAL ? "art-gen/out/b3d2-gear-real" : "art-gen/out/b3d2-gear";
const KERNEL = PX ? "nearest" : "lanczos3";
const WEBP = (q) => (PX ? { lossless: true, effort: 4 } : q);
const LAYOUT = JSON.parse(readFileSync("art-gen/anim-layout.json", "utf8"));
const roster = readFileSync("art-gen/blender/roster.py", "utf8");
const keysOf = (name) => { const a = roster.indexOf(`${name} = {`); let d = 0, i = roster.indexOf("{", a); const st = i; for (; i < roster.length; i += 1) { if (roster[i] === "{") d += 1; else if (roster[i] === "}") { d -= 1; if (!d) break; } } return [...roster.slice(st, i).matchAll(/^    '([a-z0-9_-]+)':/gm)].map((m) => m[1]); };
// 동료 3배 (2026-10-27) — 새 40명은 roster_ext.py 의 NEW_ALLIES (roster.py 가 ALLIES.update 로 합친다)
const rosterExt = existsSync("art-gen/blender/roster_ext.py") ? readFileSync("art-gen/blender/roster_ext.py", "utf8") : "";
const NEW_ALLY_KEYS = [...rosterExt.matchAll(/^    '([a-z0-9_-]+)': dict\(/gm)].map((m) => m[1]);
// Sketchfab 몬스터(2026-11-23, art-gen/blender/sketchfab_monsters.py) — roster.py 밖 렌더. meta.source === "sketchfab" 인 b3d2 폴더를 몬스터로 더한다
// 상점 펫(pet-cat · pet-fox · pet-penguin · pet-frog, 2026-11-24)도 같은 렌더라 sf- 말고 pet- 도 받는다(roster.py 의 pet-* 는 source 가 없어 안 겹친다)
// 상점 전용 동료(2026-11-24) — 같은 렌더(sketchfab_monsters.py kind='ally'), meta.kind === "ally" 인 폴더. 동료 시트 배치로 · 오른쪽을 보게 뒤집는다
const SKETCHFAB_ALLIES = existsSync(SRC) ? readdirSync(SRC).filter((d) => existsSync(`${SRC}/${d}/meta.json`) && (() => { const m = JSON.parse(readFileSync(`${SRC}/${d}/meta.json`, "utf8")); return (m.source === "sketchfab" && m.kind === "ally") || m.source === "kaykit"; })()) : [];   // KayKit 동료(2026-11-30, kaykit_allies.py)도 같은 길 — 왼쪽을 보게 굽고 칸마다 뒤집는다
const SKETCHFAB_MONSTERS = existsSync(SRC) ? readdirSync(SRC).filter((d) => /^(sf|pet)-/.test(d) && existsSync(`${SRC}/${d}/meta.json`) && JSON.parse(readFileSync(`${SRC}/${d}/meta.json`, "utf8")).source === "sketchfab") : [];
const ALLIES = [...keysOf("ALLIES"), ...NEW_ALLY_KEYS], SKINS = keysOf("SKINS"), MONSTERS = [...keysOf("MONSTERS"), ...SKETCHFAB_MONSTERS];
const blank = (w, h) => ({ create: { width: Math.round(w), height: Math.round(h), channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } });

async function bbox(file) {
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  let x0 = info.width, x1 = -1, y0 = info.height, y1 = -1;
  for (let y = 0; y < info.height; y += 1) for (let x = 0; x < info.width; x += 1) if (data[(y * info.width + x) * 4 + 3] > 24) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  return { x0, x1: x1 + 1, y0, y1: y1 + 1 };
}
async function load(id, src = SRC) {
  const dir = `${src}/${id}`;
  if (!existsSync(`${dir}/meta.json`)) return null;
  const meta = JSON.parse(readFileSync(`${dir}/meta.json`, "utf8"));
  const actions = {};
  for (const [name, frames] of Object.entries(meta.actions)) {
    actions[name] = [];
    for (let i = 0; i < frames.length; i += 1) {
      const file = `${dir}/${name}_${i}.png`;
      if (!existsSync(file)) throw new Error(`없는 칸 ${file}`);
      actions[name].push({ file, ...frames[i], box: await bbox(file) });
    }
  }
  return { id, res: meta.res, actions };
}
const allFrames = (c) => Object.values(c.actions).flat();
/** 피격 번쩍임 — t 0~1 */
async function tint(buf, t) {
  const { data, info } = await sharp(buf).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let i = 0; i < data.length; i += 4) if (data[i + 3]) { data[i] += (255 - data[i]) * 0.35 * t; data[i + 1] += (230 - data[i + 1]) * 0.14 * t; data[i + 2] += (230 - data[i + 2]) * 0.14 * t; }
  return sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } }).png().toBuffer();
}
/** 칸 하나 — 렌더를 k 배로 줄여 발(pivot)을 칸 안 (px, py) 에. 칸 밖은 잘라낸다 */
async function cellOps(f, res, k, cellX, cellY, cw, ch, px, py) {
  const R = Math.round, w = R(res * k);
  let buf = await sharp(f.file).resize(w, w, { kernel: KERNEL }).png().toBuffer();
  if (f.tint > 0) buf = await tint(buf, f.tint);
  if (f.flip) buf = await sharp(buf).flop().png().toBuffer();   // Sketchfab 동료 — 칸마다 좌우를 뒤집어 오른쪽을 보게(2026-11-24)
  const ox = R(px - (f.flip ? w - f.pivot[0] * k : f.pivot[0] * k)), oy = R(py - f.pivot[1] * k);
  const left = Math.max(0, -ox), top = Math.max(0, -oy), right = Math.min(w, cw - ox), bottom = Math.min(w, ch - oy);
  if (right <= left || bottom <= top) return [];
  return [{ input: await sharp(buf).extract({ left, top, width: right - left, height: bottom - top }).png().toBuffer(), left: cellX + ox + left, top: cellY + oy + top }];
}
/** 모든 칸이 [m, cw−m]×[m, ch] 안에 들도록 배율 k 를 줄인다 (발 고정) */
function fitScale(frames, k, cw, ch, px, py, m, floor = true) {
  for (const f of frames) {
    const up = f.pivot[1] - f.box.y0, left = f.pivot[0] - f.box.x0, right = f.box.x1 - f.pivot[0], down = f.box.y1 - f.pivot[1];
    if (up > 0) k = Math.min(k, (py - m) / up);
    if (left > 0) k = Math.min(k, (px - m) / left);
    if (right > 0) k = Math.min(k, (cw - m - px) / right);
    if (floor && down > 0 && ch - 1 - py > 3) k = Math.min(k, (ch - 1 - py) / down);
  }
  return k;
}
/** 줄 = 동작 · 칸 = 프레임 격자 */
/** post: 시트 버퍼 후처리(몬스터 테두리빛) — 원본(후처리 전)은 rimBak 경로에 남긴다(scripts/monster-rim.mjs 가 늘 원본에서 만든다) */
async function grid(c, spec, k, dest, post = null, rimBak = null) {
  const [cw, ch] = spec.cell, rows = Object.keys(spec.actions).length;
  const px = cw * (spec.pivotX ?? 0.5), py = ch * spec.feet, ops = [];
  for (const [name, a] of Object.entries(spec.actions)) {
    const frames = c.actions[name];
    if (!frames || frames.length !== a.frames) throw new Error(`${c.id} ${name}: 칸 ${frames?.length} ≠ ${a.frames}`);
    for (const [i, f] of frames.entries()) ops.push(...(await cellOps(f, c.res, k, i * cw, a.row * ch, cw, ch, px, py)));
  }
  const buf = await sharp(blank(cw * spec.cols, ch * rows)).composite(ops).png().toBuffer();
  if (post && rimBak) { mkdirSync(dirname(rimBak), { recursive: true }); await sharp(buf).webp(WEBP({ quality: 88, alphaQuality: 92, effort: 5 })).toFile(rimBak); }
  await sharp(post ? await post(buf) : buf).webp(WEBP({ quality: 88, alphaQuality: 92, effort: 5 })).toFile(dest);
  return buf;
}

const only = process.argv.slice(2).filter((a) => a !== "--pixel" && a !== "--real");
const want = (id) => !only.length || only.includes(id);
const done = { allies: [], monsters: [], hero: false, hd: {} };
/** 대장으로 나오는 종 — 성문 방어 장 대장(draw.ts BOSS_SPRITE) + 중간·비밀 대장(stages.ts art) */
// Sketchfab 대장(2026-11-24, meta.boss) 도 큰 칸 시트를 — 사냥터 대장은 화면에 크게 그린다
const SKETCHFAB_BOSSES = SKETCHFAB_MONSTERS.filter((d) => JSON.parse(readFileSync(`${SRC}/${d}/meta.json`, "utf8")).boss === true);
const BOSS_ARTS = [...SKETCHFAB_BOSSES, "moss-golem-clean", "moon-wolf-king-clean", "wolf-king-clean", "flame-wyvern-clean", "abyss-titan", "ancient-treant", "bone-dragon", "fire-demon", "goblin-warlord", "magma-golem", "minotaur", "ruin-sentinel", "spider-queen", "thorn-boar-king", "void-lich"];
const UNIT = 1024 / RS / 2.3;   // 렌더 해상도에서 캐릭터 1단위(도트는 PX_RES)   // 렌더 1024px 에서 캐릭터 1단위

// ── 비버(동료·스킨) ── 몸(머리 꼭대기 z≈0.95)이 칸 높이의 65.5% — 1판과 같은 비율. 전원 같은 배율
{
  const A = LAYOUT.ally, [CW, CH] = A.cell;
  const K = (CH * 0.655) / (0.95 * UNIT);
  let kB = K;
  const beavers = {};
  for (const id of [...ALLIES, ...SKINS]) {
    if (SKETCHFAB_ALLIES.includes(id)) continue;   // 받은 모델로 바꾼 동료(KayKit)는 아래 뒤집는 줄에서 — 비버 배율 계산에 섞지 않는다
    const c = await load(id); if (!c) continue;
    beavers[id] = c;
    kB = Math.min(kB, fitScale(allFrames(c), K, CW, CH, CW / 2, CH * A.feet, 3));
  }
  if (Object.keys(beavers).length) console.log("beaver k", kB.toFixed(3), "(목표", K.toFixed(3) + ")");
  // 새 동료가 공유 배율을 깎으면 기존 동료까지 작아진다 — 기존만으로 잰 값과 견준다
  { let kOld = K; for (const [id, c] of Object.entries(beavers)) if (!NEW_ALLY_KEYS.includes(id)) kOld = Math.min(kOld, fitScale(allFrames(c), K, CW, CH, CW / 2, CH * A.feet, 3)); console.log("beaver k (기존만)", kOld.toFixed(3)); }
  mkdirSync(`${PUB}/allies`, { recursive: true });
  for (const [id, c] of Object.entries(beavers)) {
    if (!want(id)) continue;
    await grid(c, A, kB, `${PUB}/allies/${id}.webp`);
    done.allies.push(id);
    if (!DERIVED) { console.log("ally", id); continue; }
    await allyExtras(id, c, kB);
    console.log("ally", id);
  }
}

/**
 * 초상 · 스킨 썸네일 · 아틀라스 행도 새 렌더로 — 2판은 주 무기를 왼손(적 쪽)에 쥐어 1판 그림과 손이 다르다(파티 목록과 전투가 같은 그림이게).
 * 비버 동료와 KayKit 동료(2026-11-30) 둘 다 — 상점 스킨 썸네일 · 이벤트 상품 · 공유 카드가 이 그림을 읽는다(전투 시트만 바꾸면 그 셋이 옛 몸으로 남는다)
 */
async function allyExtras(id, c, k) {
  const A = LAYOUT.ally, [CW, CH] = A.cell;
  const idle0 = await sharp(blank(CW, CH)).composite(await cellOps(c.actions.idle[0], c.res, k, 0, 0, CW, CH, CW / 2, CH * A.feet)).png().toBuffer();
  const portrait = `public/titans/generated/allies/${id}.png`;
  if (existsSync(portrait)) await sharp(idle0).trim().png().toFile(portrait);
  const thumb = `public/titans/generated/allies/skins/${id}.png`;
  if (existsSync(thumb)) await sharp(idle0).resize(313, 239, { fit: "fill" }).png().toFile(thumb);
  const cells = [c.actions.idle[0], c.actions.attack[1], c.actions.attack[4], c.actions.hit[0]];
  const rowOps = [];
  for (const [i, f] of cells.entries()) rowOps.push(...(await cellOps(f, c.res, k, i * CW, 0, CW, CH, CW / 2, CH * A.feet)));
  const rowPng = await sharp(await sharp(blank(CW * 4, CH)).composite(rowOps).png().toBuffer()).resize(1254, 239, { fit: "fill" }).png().toBuffer();
  if (SKINS.includes(id)) { mkdirSync("art-gen/skin-rows", { recursive: true }); await sharp(rowPng).toFile(`art-gen/skin-rows/${id}-row.png`); }
  else { mkdirSync(`${SRC}/${id}`, { recursive: true }); await sharp(rowPng).toFile(`${SRC}/${id}/row.png`); }
}

/** 동료 아틀라스(기본 6 · 변형 12 · 스킨 13) 행 덮기 — 1판(assemble-b3d)과 같은 자리(SpriteArt BASE_ROW · VARIANT_ROW · SKIN_ROW) */
async function mergeAllyAtlases() {
  const BASE_ROW = { mia: 0, leon: 1, sera: 2, garen: 3, ari: 4, nox: 5 };
  const VARIANT_ROW = { pyro: 0, marina: 1, terra: 2, zephyr: 3, bronn: 4, iris: 5, cain: 6, sylph: 7, orion: 8, ember: 9, luna: 10, volt: 11 };
  const SKIN_ROW = { "garen-magma": 0, "leon-frost": 1, "ari-blaze": 2, "nox-abyss": 3, "bronn-iron": 4, "iris-prism": 5, "cain-ash": 6, "sylph-dawn": 7, "orion-nova": 8, "ember-ruby": 9, "season-1": 10, "season-2": 11, "luna-eclipse": 12 };
  const rowFile = (id) => (SKINS.includes(id) ? `art-gen/skin-rows/${id}-row.png` : `${SRC}/${id}/row.png`);
  for (const [file, rowsOf] of !DERIVED ? [] : [["ally-animation-atlas-v1.png", BASE_ROW], ["ally-variant-atlas-v1.png", VARIANT_ROW], ["ally-skin-atlas-v1.png", SKIN_ROW]]) {
    const path = `public/titans/generated/allies/${file}`, ops = [];
    for (const id of done.allies) if (rowsOf[id] !== undefined && existsSync(rowFile(id))) ops.push({ input: readFileSync(rowFile(id)), left: 0, top: rowsOf[id] * 239 });
    if (!ops.length || !existsSync(path)) continue;
    const solid = await sharp({ create: { width: 1254, height: 239, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 1 } } }).png().toBuffer();
    const cleared = await sharp(path).composite(ops.map((o) => ({ input: solid, left: 0, top: o.top, blend: "dest-out" }))).png().toBuffer();
    const merged = await sharp(cleared).composite(ops).png().toBuffer();
    writeFileSync(path, merged);
    console.log("atlas", file, ops.length);
  }
}

// ── 몬스터 ── 대기 높이(발~머리)가 칸의 76%
{
  const M = LAYOUT.monster, [MW, MH] = M.cell;
  mkdirSync(`${PUB}/monsters`, { recursive: true });
  const rideAnchors = {}, seatOf = {};
  for (const id of MONSTERS) {
    if (!want(id)) continue;
    const c = await load(id); if (!c) continue;
    // 탈것은 자기 배치(달리기 · 방어 줄) + 안장 자리 — 칸 비율로, 대기 0칸 기준 움직인 값만 (titans/mountRide.ts)
    if (id.startsWith("mount-")) {
      // 배율 고정 — 넷의 몸 크기를 같게. 칸을 넘으면 알린다(비룡 날개)
      const MM = LAYOUT.mount, [CW, CH] = MM.cell, k = 0.6 * RS, s0 = c.actions.idle[0].parts.saddle, p0 = c.actions.idle[0].pivot;
      const fit = fitScale(Object.values(c.actions).flat(), k, CW, CH, CW * MM.pivotX, CH * MM.feet, 2, false);
      if (fit < k * 0.985) console.warn(`${id}: 칸을 넘는 칸 — 필요한 배율 ${fit.toFixed(3)}`);
      seatOf[id] = [Math.round((1 - (CW * MM.pivotX + (s0.x - p0[0]) * k) / CW) * 1000) / 1000, Math.round(((CH * MM.feet + (s0.y - p0[1]) * k) / CH) * 1000) / 1000];
      await grid(c, MM, k, `${PUB}/monsters/${id}.webp`);
      const r3 = (v) => Math.round(v * 1000) / 1000;
      rideAnchors[id] = Object.fromEntries(Object.entries(c.actions).map(([name, frames]) => [name, frames.map((f) => [r3(((f.parts.saddle.x - s0.x) * k) / CW), r3(((f.parts.saddle.y - s0.y) * k) / CH), Math.round((f.parts.saddle.rot - s0.rot) * 10) / 10])]));
      done.monsters.push(id);
      console.log("mount", id, "k", k.toFixed(3));
      continue;
    }
    // 탈것은 넷의 몸 크기를 같게 (2026-11-03) — 게임은 대기 줄만 쓰니 대기 칸으로만 재고 0.66(옛 세 탈것의 배율)에 맞춘다. 비룡 날개까지 다 재면 몸만 작아져 주인공과 안 맞았다
    const f0 = c.actions.idle[0], up0 = f0.pivot[1] - f0.box.y0;
    const k = id.startsWith("mount-") ? fitScale(c.actions.idle, 0.66 * RS, MW, MH, MW / 2, MH * M.feet, 4, false) : fitScale(allFrames(c), (MH * 0.76) / up0, MW, MH, MW / 2, MH * M.feet, 4, false);
    // 적은 테두리빛(리소스 피드백 ③, lib/monster-rim) — 셀만 · 탈것 · 펫 빼고
    const rim = DERIVED && rimmedMonster(id);
    await grid(c, M, k, `${PUB}/monsters/${id}.webp`, rim ? (b) => addMonsterRim(b, MW) : null, rim ? `art-gen/out/monster-sheets-orig/anim/${id}.webp` : null);
    done.monsters.push(id);
    // 대장으로 나오는 종(성문 방어 장 대장·중간/비밀 대장)은 큰 칸(576²) 시트도 — 성문 방어 대장은 화면에 ~330px(실픽셀 ~1000) 로 그려 384 칸은 흐렸다.
    // 같은 렌더(1024)에서 배율만 키운다. 원래 원화(PNG)의 몸 높이 비율도 재 두어 게임이 화면 크기(밸런스 값)를 그대로 맞춘다
    if (BOSS_ARTS.includes(id)) {
      const HD = { ...M, cell: [576, 576] };
      mkdirSync(`${PUB}/monsters-hd`, { recursive: true });
      await grid(c, HD, k * (576 / MW), `${PUB}/monsters-hd/${id}.webp`, rim ? (b) => addMonsterRim(b, 576) : null, rim ? `art-gen/out/monster-sheets-orig/hd/${id}.webp` : null);
      const png = `public/titans/generated/monsters/${id}.png`;
      if (existsSync(png)) { const b = await bbox(png); const m = await sharp(png).metadata(); done.hd[id] = Math.round(((b.y1 - b.y0) / m.height) * 1000) / 1000; }
      else done.hd[id] = 0.85;
    }
    console.log("monster", id, "k", k.toFixed(3));
  }
  if (DERIVED && Object.keys(rideAnchors).length) writeFileSync("src/titans/mountRide.ts", `/** 탈것 안장 자리 — scripts/assemble-anim2.mjs 가 쓴다 (손대지 말 것). 동작별 칸마다 [가로, 세로, 기울기°] · 대기 0칸 기준 · 칸 비율(왼쪽 보는 원본) */
export const MOUNT_RIDE: Record<string, Record<string, ReadonlyArray<readonly [number, number, number]>>> = ${JSON.stringify(rideAnchors)};
/** 안장 자리 — 뒤집은 뒤 칸 비율 [가로, 세로] (참고값, CSS 가 쓴다) */
export const MOUNT_SEAT: Record<string, readonly [number, number]> = ${JSON.stringify(seatOf)};
`);
}

// ── 주인공 ── 시트 셋(대기·걷기·공격) + 손 뼈 앵커(무기만 든다 — 2026-10-19)
/** 주인공 배율 — 서 있는 시트 기준(탈것 위 시트 · 입는 파츠도 같은 값) */
function heroScale(c) {
  const H = LAYOUT.hero, FH = H.cellHeight, FW = H.sheets.idle.width, FX = H.feet[0] * FW, PY = H.feet[1] * FH;
  let k = (FH * 0.69) / (435.35 / RS);
  for (const [mode, s] of Object.entries(H.sheets)) if (c.actions[mode]) k = Math.min(k, fitScale(c.actions[mode], k, s.width, FH, FX + (s.width - FW) / 2, PY, 3));
  return k;
}
// 탈것 위 주인공 — 앉은 자세 시트 · 앵커 (render_anim2 hero-ride). 내린 다리가 발바닥 밑으로 가서 발 기준선을 올린다(layout hero.ride.feetY)
if (only.includes("hero-ride")) {
  const hero = await load("hero"), c = await load("hero-ride"), H = LAYOUT.hero, FH = H.cellHeight, FW = H.sheets.idle.width;
  const k = heroScale(REAL ? (await load("hero", CEL_SRC)) ?? hero : hero), FX = H.feet[0] * FW, PY = H.ride.feetY * FH, idle0 = c.actions.idle[0];
  mkdirSync(`${PUB}/hero`, { recursive: true });   // 실사 · 도트 첫 조립엔 폴더가 없다(주인공 블록보다 먼저 돈다)
  const r1 = (v) => Math.round(v * 10) / 10;
  const BASE = { hand: [20, 0.32], shoulderLeft: [-6, 0.55], shoulderRight: [10, 0.58], head: [-4, 0.62], chest: [0, 0.52], offHand: [0, 0.42], feet: [0, 0.5], footL: [0, 0.5], footR: [0, 0.5] };
  const out = {};
  for (const [name, frames] of Object.entries(c.actions)) {
    const mode = name.split("-")[0], s = H.sheets[mode], px = FX + (s.width - FW) / 2;
    if (frames.length !== s.frames) throw new Error(`hero-ride ${name}: ${frames.length} ≠ ${s.frames}`);
    if (fitScale(frames, k, s.width, FH, px, PY, 2, false) < k * 0.985) console.warn(`hero-ride ${name}: 칸을 넘는다`);
    const ops = [];
    for (const [i, f] of frames.entries()) ops.push(...(await cellOps(f, c.res, k, i * s.width, 0, s.width, FH, px, PY)));
    await sharp(await sharp(blank(s.width * s.frames, FH)).composite(ops).png().toBuffer()).webp(WEBP({ quality: 74, alphaQuality: 85, effort: 6 })).toFile(`${PUB}/hero/hero-ride-${name}.webp`);
    out[name] = frames.map((f) => Object.fromEntries(Object.entries(BASE).map(([part, [rot0, sc]]) => {
      const p = f.parts[part], p0 = idle0.parts[part];
      return [part, { x: r1(((px + (p.x - f.pivot[0]) * k) / s.width) * 100), y: r1(((PY + (p.y - f.pivot[1]) * k) / FH) * 100), rotation: r1(rot0 + (p.rot - p0.rot)), scale: sc, ...(part === "hand" && f.weaponBehind ? { behind: true } : {}) }];
    })));
  }
  if (DERIVED) writeFileSync("src/equipment/rideAnchors.ts", `/** 탈것 위 주인공 앵커 — scripts/assemble-anim2.mjs 가 쓴다 (손대지 말 것) */
import type { EquipmentFrameAnchors } from "./anchors";

export const HERO_RIDE_ANCHORS: Record<string, EquipmentFrameAnchors[]> = ${JSON.stringify(out)};
`);
  console.log("hero-ride k", k.toFixed(4));
}
// 입는 파츠 (hero_gear.py) — 대기 0칸 그대로 칸 하나 크기. 칸마다 뼈 앵커만큼 옮긴다(EquippedCharacter)
if (only.includes("hero-gear")) {
  const c = await load("hero"), H = LAYOUT.hero, FH = H.cellHeight, FW = H.sheets.idle.width;
  // 2026-11-18: 발 x좌표 이름이 PX 여서 전역 PX(--pixel)를 가렸다 — 셀 조립도 도트 폴더(b3d2-gear-px)를 읽어 입는 파츠가 계단처럼 깨졌다(사용자: "캐릭터 리소스 퀄이 너무 후진데")
  const FX = H.feet[0] * FW, PY = H.feet[1] * FH;
  const k = heroScale(REAL ? (await load("hero", CEL_SRC)) ?? c : c);
  mkdirSync(`${PUB}/hero-gear`, { recursive: true });
  const pivot = c.actions.idle[0].pivot, ride = await load("hero-ride");
  for (const name of readdirSync(GEAR_SRC).filter((n) => n.endsWith(".png") && !n.includes("preview"))) {
    const seated = name.includes("-ride-");
    if (seated && !ride) continue;
    const ops = await cellOps({ file: `${GEAR_SRC}/${name}`, pivot: seated ? ride.actions.idle[0].pivot : pivot, tint: 0 }, c.res, k, 0, 0, FW, FH, FX, seated ? H.ride.feetY * FH : PY);
    await sharp(await sharp(blank(FW, FH)).composite(ops).png().toBuffer()).webp(WEBP({ quality: 90, alphaQuality: 94, effort: 5 })).toFile(`${PUB}/hero-gear/${name.replace(".png", ".webp")}`);
  }
  console.log("hero-gear k", k.toFixed(4));
}
if (want("hero")) {
  const c = await load("hero");
  if (c) {
    const H = LAYOUT.hero, FH = H.cellHeight, FW = H.sheets.idle.width;
    const FX = H.feet[0] * FW, PY = H.feet[1] * FH;
    const idle = c.actions.idle;
    // 몸 높이는 값으로 고정 (2026-11-03) — 털 뭉치(roster.HERO marks)까지 재면 배율이 15% 깎여 게임 속 주인공이 작아진다. 머리 꼭대기까지 렌더 435.35px(1024²)
    const up0 = 435.35 / RS;
    let k = (FH * 0.69) / up0;   // 대기 인물(왕관 꼭대기~발)이 칸 높이의 69% (FIG_IDLE · verify-systems)
    for (const [mode, s] of Object.entries(H.sheets)) if (c.actions[mode]) k = Math.min(k, fitScale(c.actions[mode], k, s.width, FH, FX + (s.width - FW) / 2, PY, 3));
    if (REAL) k = heroScale((await load("hero", CEL_SRC)) ?? c);   // 셀과 같은 키 — 앵커(heroAnchors.ts)가 셀 조립 값이다
    mkdirSync(`${PUB}/hero`, { recursive: true });
    const r1 = (v) => Math.round(v * 10) / 10;
    // 앵커 기준값(대기 0칸의 회전·크기)은 1판(assemble-b3d)과 같다 — 칸마다 뼈가 돈 만큼만 더한다
    const BASE = { hand: [20, 0.32], shoulderLeft: [-6, 0.55], shoulderRight: [10, 0.58], head: [-4, 0.62], chest: [0, 0.52], offHand: [0, 0.42], feet: [0, 0.5], footL: [0, 0.5], footR: [0, 0.5] };
    const anchorsOf = (frames, w) => frames.map((f) => Object.fromEntries(Object.entries(BASE).map(([name, [rot0, sc]]) => {
      const p = f.parts[name], p0 = idle[0].parts[name];
      const x = FX + (w - FW) / 2 + (p.x - f.pivot[0]) * k, y = PY + (p.y - f.pivot[1]) * k;
      return [name, { x: r1((x / w) * 100), y: r1((y / FH) * 100), rotation: r1(rot0 + (p.rot - p0.rot)), scale: sc, ...(name === "hand" && f.weaponBehind ? { behind: true } : {}) }];
    })));
    const out = {};
    for (const [mode, s] of Object.entries(H.sheets)) {
      const frames = c.actions[mode];
      if (!frames) continue;
      if (frames.length !== s.frames) throw new Error(`hero ${mode}: ${frames.length} ≠ ${s.frames}`);
      const ops = [];
      for (const [i, f] of frames.entries()) ops.push(...(await cellOps(f, c.res, k, i * s.width, 0, s.width, FH, FX + (s.width - FW) / 2, PY)));
      const buf = await sharp(blank(s.width * s.frames, FH)).composite(ops).png().toBuffer();
      await sharp(buf).webp(WEBP({ quality: 90, alphaQuality: 94, effort: 5 })).toFile(`${PUB}/hero/hero-${mode}.webp`);
      out[mode] = anchorsOf(frames, s.width);
    }
    // 무기별 공격 시트 — 배율 k 는 주인공 기본 시트에서 정한 값 그대로(무기를 바꿔도 몸 크기가 같다). 칸을 넘으면 잘리니 경고만
    const weaponOut = {};
    for (const kind of ["spear", "bow", "staff"]) {
      const w = await load(`hero-${kind}`);
      if (!w) continue;
      const s = H.sheets.attack, frames = w.actions.attack;
      if (frames.length !== s.frames) throw new Error(`hero-${kind} attack: ${frames.length} ≠ ${s.frames}`);
      const kk = fitScale(frames, k, s.width, FH, FX + (s.width - FW) / 2, PY, 3);
      if (kk < k * 0.985) console.warn(`hero-${kind}: 칸을 넘는 칸이 있다 — 필요한 배율 ${kk.toFixed(3)} < ${k.toFixed(3)} (잘린다)`);
      const ops = [];
      for (const [i, f] of frames.entries()) ops.push(...(await cellOps(f, w.res, k, i * s.width, 0, s.width, FH, FX + (s.width - FW) / 2, PY)));
      const buf = await sharp(blank(s.width * s.frames, FH)).composite(ops).png().toBuffer();
      await sharp(buf).webp(WEBP({ quality: 90, alphaQuality: 94, effort: 5 })).toFile(`${PUB}/hero/hero-attack-${kind}.webp`);
      weaponOut[kind] = anchorsOf(frames, s.width);
      console.log("hero weapon sheet", kind);
    }
    const fmt = (f) => "  { " + Object.entries(f).map(([n, a]) => `${n}: { x: ${a.x}, y: ${a.y}, rotation: ${a.rotation}, scale: ${a.scale}${a.behind ? ", behind: true" : ""} }`).join(", ") + " },";
    const b = idle[0].box;
    const fig = { x0: r1(((FX + (b.x0 - idle[0].pivot[0]) * k) / FW) * 100), x1: r1(((FX + (b.x1 - idle[0].pivot[0]) * k) / FW) * 100), y0: r1(((PY - up0 * k) / FH) * 100), y1: 99.9 };
    if (DERIVED) writeFileSync("src/equipment/heroAnchors.ts", `/** 주인공 손·몸 앵커 — scripts/assemble-anim2.mjs 가 쓴다 (손대지 말 것).
 * 2026-10-19 애니메이션 2판: Blender 3D 리그(art-gen/blender/anim2.py)의 뼈를 칸마다 카메라로 투영한 값(칸 %). 주인공은 무기만 들어(사용자 지시)
 * 실제로 쓰는 건 hand(무기)뿐이지만, 형식(EquipmentFrameAnchors)을 맞추려 다른 뼈도 적는다. 회전은 대기 0칸 대비 뼈가 돈 만큼 더한다 */
import type { EquipmentFrameAnchors } from "./anchors";

export const HERO_IDLE_ANCHORS: EquipmentFrameAnchors[] = [
${out.idle.map(fmt).join("\n")}
];
export const HERO_WALK_ANCHORS: EquipmentFrameAnchors[] = [
${out.walk.map(fmt).join("\n")}
];
export const HERO_ATTACK_ANCHORS: EquipmentFrameAnchors[] = [
${out.attack.map(fmt).join("\n")}
];
/** 무기별 공격 시트(hero-attack-<무기>.webp, 2026-10-27) — 창 찌르기 · 활 당기기 · 지팡이 들어 내뻗기. 검은 HERO_ATTACK_ANCHORS */
export const HERO_WEAPON_ATTACK_ANCHORS: Partial<Record<"spear" | "bow" | "staff", EquipmentFrameAnchors[]>> = {
${Object.entries(weaponOut).map(([kind, fr]) => `  ${kind}: [\n${fr.map((f) => "  " + fmt(f)).join("\n")}\n  ],`).join("\n")}
};
/** 성문 방어 — 대기 시트 인물 상자(칸 %) */
export const HERO_FIG = ${JSON.stringify(fig)};
`);
    if (DERIVED) await makeHeroPortrait("public/titans/anim/hero/hero-idle.webp", H.sheets.idle.frames);   // 아이콘용 초상
    done.hero = true;
    console.log("hero k", k.toFixed(3), "fig", JSON.stringify(fig));
  }
}

// ── 플레이어블 캐릭터 스킨 (2026-11-19, art-gen/blender/hero_skins.py) ── `node scripts/assemble-anim2.mjs hero@obsidian [--pixel]`
// 렌더 id hero@<스킨> · hero-<무기>@<스킨> · hero-ride@<스킨>. 몸 · 뼈는 기본 주인공과 같아 배율 k · 앵커(heroAnchors.ts · rideAnchors.ts)를 그대로 쓴다 —
// 발 · 손 뼈가 기본과 1px 넘게 다르면 멈춘다(입는 파츠 · 무기가 어긋난다). 시트 이름은 예전 팔레트 스킨과 같다(anim.ts sheetFor · rideSheetFor)
for (const id of only.filter((a) => /^hero@[a-z]+$/.test(a))) {
  const skin = id.split("@")[1], base = await load("hero"), c = await load(id);
  if (!base || !c) throw new Error(`${id}: 렌더가 없다 (기본 hero 와 ${id} 둘 다 필요)`);
  const H = LAYOUT.hero, FH = H.cellHeight, FW = H.sheets.idle.width, FX = H.feet[0] * FW, PY = H.feet[1] * FH;
  const k = heroScale(base);
  const same = (a, b, what) => {
    for (const [mode, frames] of Object.entries(a.actions)) for (const [i, f] of frames.entries()) {
      const g = b.actions[mode]?.[i];
      if (!g) throw new Error(`${what} ${mode}#${i}: 기본에 없는 칸`);
      const d = Math.hypot(f.pivot[0] - g.pivot[0], f.pivot[1] - g.pivot[1]);
      const dh = f.parts && g.parts ? Math.hypot(f.parts.hand.x - g.parts.hand.x, f.parts.hand.y - g.parts.hand.y) : 0;
      if (d * k > 1 || dh * k > 1) throw new Error(`${what} ${mode}#${i}: 발/손 뼈가 기본 주인공과 다르다(${(d * k).toFixed(1)} · ${(dh * k).toFixed(1)}px) — 몸 배율을 바꾸지 말 것`);
    }
  };
  same(c, base, id);
  const sheet = async (frames, res, w, py, dest, opts) => {
    const ops = [];
    for (const [i, f] of frames.entries()) ops.push(...(await cellOps(f, res, k, i * w, 0, w, FH, FX + (w - FW) / 2, py)));
    await sharp(await sharp(blank(w * frames.length, FH)).composite(ops).png().toBuffer()).webp(PX ? { lossless: true, effort: 4 } : WEBP(opts)).toFile(dest);
  };
  const HI = { quality: 90, alphaQuality: 94, effort: 5 }, LO = { quality: 74, alphaQuality: 85, effort: 6 };
  for (const [mode, s] of Object.entries(H.sheets)) {
    const frames = c.actions[mode];
    if (!frames) continue;
    if (frames.length !== s.frames) throw new Error(`${id} ${mode}: ${frames.length} ≠ ${s.frames}`);
    await sheet(frames, c.res, s.width, PY, `${PUB}/hero/hero-${mode}-${skin}.webp`, HI);
  }
  for (const kind of ["spear", "bow", "staff"]) {
    const w = await load(`hero-${kind}@${skin}`), wb = await load(`hero-${kind}`);
    if (!w) { console.warn(`${id}: hero-${kind}@${skin} 렌더 없음 — 무기 공격 시트 건너뜀`); continue; }
    if (wb) same(w, wb, `hero-${kind}@${skin}`);
    await sheet(w.actions.attack, w.res, H.sheets.attack.width, PY, `${PUB}/hero/hero-attack-${kind}-${skin}.webp`, HI);
  }
  const r = await load(`hero-ride@${skin}`), rb = await load("hero-ride");
  if (r) {
    if (rb) same(r, rb, `hero-ride@${skin}`);
    for (const [name, frames] of Object.entries(r.actions)) {
      const s = H.sheets[name.split("-")[0]];
      if (frames.length !== s.frames) throw new Error(`hero-ride@${skin} ${name}: ${frames.length} ≠ ${s.frames}`);
      await sheet(frames, r.res, s.width, H.ride.feetY * FH, `${PUB}/hero/hero-ride-${name}-${skin}.webp`, LO);
    }
  } else console.warn(`${id}: hero-ride@${skin} 렌더 없음 — 탈것 위 시트 건너뜀`);
  console.log("skin", skin, "k", k.toFixed(4));
}

// ── Sketchfab 플레이어블 캐릭터 (2026-11-25, art-gen/blender/lib/sf_rig.py) ── `node scripts/assemble-anim2.mjs char@fox [--pixel]`
// 렌더 id char@<id> · char-<무기>@<id>(render_anim2). 남의 리그라 몸 · 손 자리가 비버와 다르다 — 스킨처럼 기본 주인공 배율 · 앵커를 빌리지 않고
// 자기 배율(대기 인물 = 칸 높이 69%, 비버 주인공과 같은 키) · 자기 앵커 표(src/equipment/charAnchors.ts)를 쓴다. 시트 이름은 스킨과 같은 꼴(anim.ts sheetFor)
const CHAR_ANCHORS_TS = "src/equipment/charAnchors.ts";
for (const id of only.filter((a) => /^char@[a-z]+$/.test(a))) {
  const cid = id.split("@")[1], c = await load(id);
  if (!c) throw new Error(`${id}: 렌더가 없다`);
  const H = LAYOUT.hero, FH = H.cellHeight, FW = H.sheets.idle.width, FX = H.feet[0] * FW, PY = H.feet[1] * FH;
  // 배율은 셀 렌더(1024²)에서 정해 도트에도 같은 키로 — 89px 렌더의 경계 상자는 1px 이 1% 라 따로 재면 두 그림체 키가 달라진다
  const t = !DERIVED ? await (async () => { const d = `art-gen/out/b3d2/${id}`, m = JSON.parse(readFileSync(`${d}/meta.json`, "utf8")); return { pivot: m.actions.idle[0].pivot, box: await bbox(`${d}/idle_0.png`) }; })() : { pivot: c.actions.idle[0].pivot, box: c.actions.idle[0].box };
  // 키 = 비버 주인공 대기 0칸의 실제 그림 높이(셀 시트 첫 칸 알파 상자 — 털 뭉치까지, HERO_FIG 는 왕관까지라 낮게 잡혀 여우가 작았다)
  const beaverH = await (async () => { const f = "public/titans/anim/hero/hero-idle.webp", m = await sharp(f).metadata(), w = Math.round(m.width / H.sheets.idle.frames); const tmp = await sharp(f).extract({ left: 0, top: 0, width: w, height: m.height }).png().toBuffer(); const { data, info } = await sharp(tmp).ensureAlpha().raw().toBuffer({ resolveWithObject: true }); let y0 = info.height, y1 = -1; for (let y = 0; y < info.height; y += 1) for (let x = 0; x < info.width; x += 1) if (data[(y * info.width + x) * 4 + 3] > 24) { if (y < y0) y0 = y; if (y > y1) y1 = y; } return ((y1 - y0) / m.height) * FH; })();
  let k = (beaverH / (t.box.y1 - t.box.y0)) * RS;
  const fitAll = [c, ...(await Promise.all(["spear", "bow", "staff"].map((w) => load(`char-${w}@${cid}`)))).filter(Boolean)];
  for (const r of fitAll) for (const [mode, s] of Object.entries(H.sheets)) if (r.actions[mode]) k = Math.min(k, fitScale(r.actions[mode], k, s.width, FH, FX + (s.width - FW) / 2, PY, 3));
  const r1 = (v) => Math.round(v * 10) / 10, idle0 = c.actions.idle[0];
  // 앵커 기준값은 기본 주인공과 같다(대기 0칸 회전 · 크기) — 칸마다 뼈가 돈 만큼만 더한다(assemble 주인공 블록 anchorsOf 와 같은 셈)
  const BASE = { hand: [20, 0.32], shoulderLeft: [-6, 0.55], shoulderRight: [10, 0.58], head: [-4, 0.62], chest: [0, 0.52], offHand: [0, 0.42], feet: [0, 0.5], footL: [0, 0.5], footR: [0, 0.5] };
  const anchorsOf = (frames, w) => frames.map((f) => Object.fromEntries(Object.entries(BASE).map(([name, [rot0, sc]]) => {
    const p = f.parts[name], p0 = idle0.parts[name];
    const x = FX + (w - FW) / 2 + (p.x - f.pivot[0]) * k, y = PY + (p.y - f.pivot[1]) * k;
    return [name, { x: r1((x / w) * 100), y: r1((y / FH) * 100), rotation: r1(rot0 + (p.rot - p0.rot)), scale: sc, ...(name === "hand" && f.weaponBehind ? { behind: true } : {}) }];
  })));
  const sheet = async (frames, res, w, dest) => {
    const ops = [];
    for (const [i, f] of frames.entries()) ops.push(...(await cellOps(f, res, k, i * w, 0, w, FH, FX + (w - FW) / 2, PY)));
    await sharp(await sharp(blank(w * frames.length, FH)).composite(ops).png().toBuffer()).webp(WEBP({ quality: 90, alphaQuality: 94, effort: 5 })).toFile(dest);
  };
  mkdirSync(`${PUB}/hero`, { recursive: true });
  const set = { weapon: {} };
  for (const [mode, s] of Object.entries(H.sheets)) {
    const frames = c.actions[mode];
    if (!frames) continue;
    if (frames.length !== s.frames) throw new Error(`${id} ${mode}: ${frames.length} ≠ ${s.frames}`);
    await sheet(frames, c.res, s.width, `${PUB}/hero/hero-${mode}-${cid}.webp`);
    set[mode] = anchorsOf(frames, s.width);
  }
  for (const kind of ["spear", "bow", "staff"]) {
    const w = await load(`char-${kind}@${cid}`);
    if (!w) { console.warn(`${id}: char-${kind}@${cid} 렌더 없음 — 무기 공격 시트 건너뜀(검 시트를 쓴다)`); continue; }
    await sheet(w.actions.attack, w.res, H.sheets.attack.width, `${PUB}/hero/hero-attack-${kind}-${cid}.webp`);
    set.weapon[kind] = anchorsOf(w.actions.attack, H.sheets.attack.width);
  }
  if (DERIVED) {   // 앵커 표는 셀 조립에서만 — 여러 캐릭터가 한 파일을 나눠 쓴다(이 캐릭터 줄만 바꾼다)
    const prev = existsSync(CHAR_ANCHORS_TS) ? JSON.parse(readFileSync(CHAR_ANCHORS_TS, "utf8").split("/*JSON*/")[1] ?? "{}") : {};
    prev[cid] = set;
    writeFileSync(CHAR_ANCHORS_TS, `/** Sketchfab 플레이어블 캐릭터 손·몸 앵커 — scripts/assemble-anim2.mjs char@<id> 가 쓴다 (손대지 말 것).
 * 2026-11-25: 남의 리그(art-gen/blender/lib/sf_rig.py)의 뼈를 칸마다 카메라로 투영한 값(칸 %) — 형식은 heroAnchors.ts 와 같다. 무기만 hand 를 따라간다 */
import type { EquipmentFrameAnchors } from "./anchors";

export type CharAnchorSet = { idle: EquipmentFrameAnchors[]; walk: EquipmentFrameAnchors[]; attack: EquipmentFrameAnchors[]; weapon: Partial<Record<"spear" | "bow" | "staff", EquipmentFrameAnchors[]>> };
export const CHAR_ANCHORS: Record<string, CharAnchorSet> = /*JSON*/${JSON.stringify(prev)}/*JSON*/;
`);
  }
  console.log("char", cid, "k", k.toFixed(4));
}

// ── 게임이 읽는 배치 + 시트가 있는 id ── (도트는 셀과 같은 배치 · 같은 id 라 쓰지 않는다)
// ── Sketchfab 상점 동료 (2026-11-24) ── 비버 동료와 같은 칸(360×274 · 발 0.87) · 몸 높이는 비버처럼 칸의 약 65%
for (const id of SKETCHFAB_ALLIES) {
  if (!want(id)) continue;
  const c = await load(id);
  if (!c) continue;
  const AL = LAYOUT.ally, [CW, CH] = AL.cell, px = CW / 2, py = CH * AL.feet;
  const allyK = (s) => {
    for (const f of allFrames(s)) f.flip = true;
    const mirrored = allFrames(s).map((f) => ({ ...f, box: { ...f.box, x0: 2 * f.pivot[0] - f.box.x1, x1: 2 * f.pivot[0] - f.box.x0 } }));
    const f0 = s.actions.idle[0], up0 = f0.pivot[1] - f0.box.y0;
    return fitScale(mirrored, (CH * 0.655) / up0, CW, CH, px, py, 3, false);
  };
  let k = allyK(c);
  if (REAL) { const cel = await load(id, CEL_SRC); if (cel) k = allyK(cel); }   // 실사 털 머리가 상자를 키워도 셀과 같은 몸 크기
  await grid(c, AL, k, `${PUB}/allies/${id}.webp`);
  done.allies.push(id);
  if (DERIVED) await allyExtras(id, c, k);
  console.log("sketchfab ally", id, "k", k.toFixed(3));
}
await mergeAllyAtlases();

if (DERIVED) {
  const path = "src/titans/animLayout.ts";
  const cur = existsSync(path) ? readFileSync(path, "utf8") : "";
  const keep = (name) => JSON.parse((cur.match(new RegExp(`${name}[^=]*=\\s*(\\[[^\\]]*\\])`)) ?? [, "[]"])[1]);
  const heroReady = done.hero || /HERO_ANIM_READY = true/.test(cur);
  const keepHd = () => { const m = cur.match(/MONSTER_HD[^=]*=\s*({[^}]*})/); return m ? JSON.parse(m[1]) : {}; };
  const strip = (o) => JSON.parse(JSON.stringify(o, (k, v) => (k === "_note" ? undefined : v)));
  writeFileSync(path, `/** 애니메이션 2판 배치 — scripts/assemble-anim2.mjs 가 art-gen/anim-layout.json 에서 쓴다 (손대지 말 것).
 * 시트는 줄 = 동작 · 칸 = 프레임. ms 는 한 바퀴(loop) 또는 한 번 재생 시간. 게임(SpriteArt · EquippedCharacter · player · sprite-anim.css)이 이 값으로 칸을 넘긴다 */
export type AnimAction = { row: number; frames: number; ms: number; loop: boolean };
export type HeroSheet = { width: number; frames: number; ms: number; loop: boolean };
export const ANIM_LAYOUT = ${JSON.stringify(strip(LAYOUT), null, 2)} as const;
export const ALLY_ANIM_SET: readonly string[] = ${JSON.stringify([...new Set([...keep("ALLY_ANIM_SET"), ...done.allies])].sort())};
export const MONSTER_ANIM_SET: readonly string[] = ${JSON.stringify([...new Set([...keep("MONSTER_ANIM_SET"), ...done.monsters])].sort())};
export const HERO_ANIM_READY = ${heroReady};
/** 큰 칸(576²) 대장 시트가 있는 종 → 원래 원화(PNG)에서 몸이 차지한 세로 비율(그 화면 크기를 지키려고) */
export const MONSTER_HD: Readonly<Record<string, number>> = ${JSON.stringify({ ...keepHd(), ...done.hd })};
`);
}
console.log("done", JSON.stringify({ allies: done.allies.length, monsters: done.monsters.length, hero: done.hero }));
