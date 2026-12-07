import { drawStickman } from "./player";
import { predecode } from "../ui/predecode";
import { drawSupportAlly } from "./supportAlly";
import { getStage } from "./stages";
import { ELEMENT_COLOR, ELEMENT_LABEL, SKILL_BY_ID, type Element } from "./skills";
import { weakSkillFor } from "./skillShots";
import { drawWoodArrow } from "./arrowArt";
import { BARRIER_BREACH_MS, barrierRx, barrierY, barrierYAt, bossSize } from "./arrows";
import type { Arrow, GameWorld } from "./types";
import { assetUrl } from "../asset";
import { ANIM_LAYOUT, MONSTER_ANIM_SET, MONSTER_HD } from "../titans/animLayout";
import { drawDropShape, drawLeafShape } from "../ui/shapes";
import { drawRock, drawRockCrumble, isRock, preloadRocks, rocksOffForDev } from "./rockArt";

/**
 * 스테이지 배경 — 성문 방어 **전용** 배경 4종 (art-gen/batch-dodge-bg.sh).
 * 전에는 사냥터 지역 배경(초원·폐허·용암·심연)을 재사용해 스테이지 이름
 * (외곽 초소·붉은 협곡·왕실 사격장·검은 성문)과 장소가 맞지 않았고, 화살 가독성을 위해
 * 62% 어둡게 덮어 무엇이 있는지 보이지도 않았다 — 콘텐츠 고유의 장소로 읽히지 않았다 (2026-09-22).
 * 새 배경은 '어둡게 깔릴 판'으로 뽑았으므로(가운데 비움·강한 대비 없음) 덮는 막을 48% 로 줄인다.
 */
// 720px 축소본 — 원본(832×1216)을 매 프레임 그리면 저사양에서 첫 프레임이 끊긴다
/** 장별 배경 (2026-10-02) — 1장 초원 외곽(s1) · 2장 달빛 숲(s5, 새로) · 3장 왕실 폐허(s3) · 4장 용암 협곡(s2) · 5장 심연의 성(s4) */
export const STAGE_BACKGROUNDS = [1, 5, 3, 2, 4].map((n) => assetUrl(`dodge/bg/s${n}.webp`));
// 가로 화면(태블릿·PC)용 지평선 띠 (2026-10-13 보완): 세로 그림은 가로가 긴 화면에서 좌우가 잘린다 → 캔버스가 가로로 길면 2차 가로 띠를 쓴다
export const STAGE_BACKGROUNDS_WIDE = [1, 5, 3, 2, 4].map((n) => assetUrl(`dodge/bg/s${n}-wide.webp`));
const bgCache: Array<HTMLImageElement | null> = [];
const bgCacheWide: Array<HTMLImageElement | null> = [];
/** 캔버스 비율로 고른다 — 바닥선 위 영역이 가로로 더 길면 가로 띠 */
let preferWide = false;
function stageBackground(stageIndex: number): HTMLImageElement | null {
  return chapterBackground(getStage(stageIndex).chapter);
}
function chapterBackground(chapter: number, wide: boolean = preferWide): HTMLImageElement | null {
  if (typeof Image === "undefined") return null;
  const i = Math.max(0, Math.min(STAGE_BACKGROUNDS.length - 1, chapter));
  const cache = wide ? bgCacheWide : bgCache;
  if (cache[i] === undefined) {
    const img = new Image();
    img.decoding = "async";
    img.src = (wide ? STAGE_BACKGROUNDS_WIDE : STAGE_BACKGROUNDS)[i];
    cache[i] = img;
  }
  const img = cache[i];
  return img && img.complete && img.naturalWidth > 0 ? img : null;
}

const spriteCache = new Map<string, HTMLImageElement>();
/** 캔버스용 이미지 캐시 — 로드 전엔 null (그 프레임은 건너뛴다) */
function sprite(path: string): HTMLImageElement | null {
  if (typeof Image === "undefined") return null;
  let img = spriteCache.get(path);
  if (!img) { img = new Image(); img.decoding = "async"; img.src = assetUrl(path); predecode(img); spriteCache.set(path, img); }
  return img.complete && img.naturalWidth > 0 ? img : null;
}

/** 시작 화면에서 4스테이지 배경을 미리 받아 둔다 (JSX 조건식에서 호출되므로 항상 true 를 돌려준다) */
export function preloadStageBackgrounds(): true {
  // 장(0~4)마다 — 예전엔 stageBackground(0~4) 를 불러 스테이지 0~4(전부 1장)의 배경 하나만 받았다 (2026-10-06)
  for (let c = 0; c < STAGE_BACKGROUNDS.length; c += 1) { chapterBackground(c, false); chapterBackground(c, true); }
  return true;
}

/**
 * 출격 안내 동안 그 스테이지의 몬스터·대장 그림을 받아 **디코딩까지** 끝내 둔다 (2026-10-06 실기 플레이) —
 * 처음 그리는 순간 큰 PNG(대장 1024px)를 해독하느라 전투 첫 몇 초가 25 FPS 로 끊겼다(에뮬레이터 WebView, 자리 잡은 뒤 50).
 */
export function preloadStageSprites(stageIndex: number): void {
  if (typeof Image === "undefined") return;
  const st = getStage(stageIndex);
  const names = new Set<string>();
  // 일반 다섯 종류는 바위(rockArt.ts, 2026-11-13) — 괴물 그림은 정예(homing)만
  names.add(MONSTER_VARIANTS.homing[Math.max(0, Math.min(MONSTER_VARIANTS.homing.length - 1, st.chapter))]);
  preloadRocks(st.chapter, sprite);
  for (const s of ["pebble", "chunk", "shard", "boulder", "blast", "bit0", "bit1", "bit2", "bit3"]) spriteCache.get(`dodge/rocks/${Math.max(0, Math.min(4, st.chapter))}-${s}.webp`)?.decode?.().catch(() => {});
  names.add(st.bossArt ?? BOSS_SPRITE[Math.max(0, Math.min(BOSS_SPRITE.length - 1, st.bossTier))]);
  chapterBackground(st.chapter);
  for (const n of names) if (MONSTER_ANIM_SET.includes(n)) sprite(`titans/anim/monsters/${n}.webp`);   // 애니메이션 2판 시트(일반 몬스터)
  for (const n of names) for (const suf of ["", "-hit", "-defeat"]) {
    const path = `titans/generated/monsters/${n}${suf}.png`;
    sprite(path);
    const img = spriteCache.get(path);
    img?.decode?.().catch(() => {});
  }
}

/** 화살 스프라이트 캐시 — dodge/arrows/<element>.png (수평, 촉이 오른쪽) */
const arrowImgs: Partial<Record<Element, HTMLImageElement>> = {};
/** 기본(basic) 화살은 arrowArt.drawWoodArrow 가 그린다 — 원화는 속성 화살만 */
function arrowImg(element: Element): HTMLImageElement | null {
  if (typeof Image === "undefined") return null;
  if (!arrowImgs[element]) {
    const img = new Image();
    img.src = assetUrl(`dodge/arrows/${element}.png`);
    arrowImgs[element] = img;
  }
  return arrowImgs[element] ?? null;
}

/** 원소별 명중 폭발 띠 — public/titans/fx/impact-<name>.webp (6칸 × 256², art-gen/blender/fx.py) */
const IMPACT_OF: Record<Element, string> = { basic: "blade", fire: "fire", water: "water", ice: "ice", earth: "earth", bolt: "bolt", wind: "wind", poison: "poison", holy: "light", shadow: "shadow", meteor: "fire" };
const impactImgs: Record<string, HTMLImageElement> = {};
function impactStrip(element: Element): HTMLImageElement | null {
  if (typeof Image === "undefined") return null;
  const name = IMPACT_OF[element] ?? "blade";
  if (!impactImgs[name]) { const img = new Image(); img.src = assetUrl(`titans/fx/impact-${name}.webp`); impactImgs[name] = predecode(img); }
  const img = impactImgs[name];
  return img.complete && img.naturalWidth > 0 ? img : null;
}

/**
 * 활 사격 — 실제 화살 물체 · 궤적 · 명중 이펙트 (2026-09-29).
 * 적 화살(붉은 계열)과 섞이지 않게 아군 화살은 스프라이트 + 속성색 궤적으로 그린다.
 */
function drawSkillShots(ctx: CanvasRenderingContext2D, world: GameWorld): void {
  // 성광 홀 — 하늘에서 표적으로 내리꽂는 빛기둥 (2026-10-02)
  const hb = world.holyBeam;
  if (hb && hb.ms > 0) {
    ctx.save();
    const k = Math.min(1, hb.ms / 160);
    const g = ctx.createLinearGradient(hb.tx, world.safeTop, hb.tx, hb.ty);
    g.addColorStop(0, "rgba(254,249,195,0)"); g.addColorStop(1, `rgba(254,249,195,${0.85 * k})`);
    ctx.fillStyle = g;
    ctx.fillRect(hb.tx - 10 * k - 4, world.safeTop, 20 * k + 8, hb.ty - world.safeTop);
    ctx.strokeStyle = `rgba(255,255,255,${0.7 * k})`; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(hb.x, hb.y); ctx.lineTo(hb.tx, hb.ty); ctx.stroke();
    ctx.restore();
  }
  // 번개 연쇄 선
  const b = world.boltFrom;
  if (b && b.ms > 0) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, b.ms / 120);
    ctx.strokeStyle = ELEMENT_COLOR.bolt; ctx.lineWidth = 2.5; ctx.lineCap = "round";
    ctx.shadowColor = ELEMENT_COLOR.bolt; ctx.shadowBlur = 8;
    for (const t of b.targets) {
      ctx.beginPath();
      ctx.moveTo(b.x, b.y);
      const mx = (b.x + t.x) / 2 + ((b.ms * 7) % 30) - 15;
      ctx.lineTo(mx, (b.y + t.y) / 2);
      ctx.lineTo(t.x, t.y);
      ctx.stroke();
    }
    ctx.restore();
  }

  for (const s of world.skillShots) {
    if (!s.active) continue;
    const color = ELEMENT_COLOR[s.element];
    const moving = s.vx !== 0 || s.vy !== 0;
    ctx.save();
    ctx.globalAlpha = s.fade;
    if (!moving) {
      // 화염 장판 — 머무는 불
      const g = ctx.createRadialGradient(s.x, s.y, 2, s.x, s.y, s.radius);
      g.addColorStop(0, "rgba(255,247,237,.9)"); g.addColorStop(0.45, "rgba(251,146,60,.6)"); g.addColorStop(1, "rgba(249,115,22,0)");
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      continue;
    }
    const ang = Math.atan2(s.vy, s.vx);
    // 기본 화살은 활 앞에서 출발한 것처럼 그린다 — 판정 위치와의 차이(drawOx/Oy)를 60px 날아가는 동안 0 으로 줄인다
    const blend = s.basic ? Math.max(0, 1 - s.dist / 60) : 0;
    const sx = s.x + s.drawOx * blend, sy = s.y + s.drawOy * blend;
    // 궤적 — 속성색, 날아간 만큼 길어진다(최대 36px)
    // 2026-11-23 (리소스 피드백 ① "화살 · 마력탄이 가는 선이라 맞히는 순간이 약하다") — 그림만 굵게: 궤적 48px · 굵기 ×1.6, 물체 기본 사격 ×1.6 · 스킬 ×1.2. 판정(radius)은 그대로
    const tail = Math.min(48, s.dist * 0.6);
    ctx.strokeStyle = color; ctx.lineWidth = s.element === "earth" ? 6 : 4; ctx.lineCap = "round";
    ctx.globalAlpha = s.fade * 0.55;
    ctx.beginPath();
    ctx.moveTo(sx - Math.cos(ang) * tail, sy - Math.sin(ang) * tail);
    ctx.lineTo(sx, sy);
    ctx.stroke();
    ctx.globalAlpha = s.fade;
    // 화살 물체
    ctx.translate(sx, sy); ctx.rotate(ang);
    { const k = s.basic ? 1.6 : 1.2; ctx.scale(k, k); }
    if (s.basic && world.rangedWeapon === "sword") {
      // 검기 (2026-10-27) — 초승달 모양 빛 베기
      const tint = s.element === "basic" ? "#e0f2fe" : color;
      ctx.shadowColor = tint; ctx.shadowBlur = 12;
      ctx.strokeStyle = tint; ctx.lineWidth = 5; ctx.lineCap = "round";
      ctx.beginPath(); ctx.arc(-6, 0, 16, -1.1, 1.1); ctx.stroke();
      ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(-6, 0, 16, -0.8, 0.8); ctx.stroke();
      ctx.restore();
      continue;
    }
    if (s.basic && world.rangedWeapon === "spear") {
      // 창끝 찌르기 (2026-10-27) — 긴 자루 끝 날 · 꿰뚫는 잔상
      ctx.strokeStyle = "#8a5a2b"; ctx.lineWidth = 3; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(-26, 0); ctx.lineTo(4, 0); ctx.stroke();
      ctx.fillStyle = s.element === "basic" ? "#e5e7eb" : color; ctx.strokeStyle = "#374151"; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(14, 0); ctx.lineTo(3, -5); ctx.lineTo(3, 5); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
      continue;
    }
    if (s.basic && world.rangedWeapon === "staff") {
      // 지팡이의 기본 사격은 마력탄 — 나무 화살이 지팡이에서 나가면 어색하다 (2026-09-29)
      const r = s.radius > 10 ? 9 : 7;
      // [원소 전환]을 골랐으면 마력탄도 그 속성색으로
      const tint = s.element === "basic" ? "#7dd3fc" : color;
      const g = ctx.createRadialGradient(0, 0, 1, 0, 0, r);
      g.addColorStop(0, "#f0f9ff"); g.addColorStop(0.5, tint); g.addColorStop(1, "rgba(56,189,248,0)");
      ctx.shadowColor = tint; ctx.shadowBlur = 10;
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      continue;
    }
    if (!s.basic && (s.element === "wind" || s.element === "poison" || s.element === "shadow" || s.element === "meteor")) {
      drawWeaponProjectile(ctx, s.element, s.radius, s.dist, world.animClock);
      ctx.restore();
      continue;
    }
    if (s.basic && s.element === "basic") {
      // 기본 화살 — 주인공의 활에서 나간 나무 화살 (2026-10-02, 회색 바늘 원화 대신). 지팡이의 마력탄은 위 그대로.
      // 날아간 거리만큼 밝은 바람 자국이 늘고, 깃이 18px 마다 뒤집혀 도는 것처럼 보인다
      const streak = Math.min(64, s.dist * 0.7);
      if (streak > 4) {
        const g = ctx.createLinearGradient(-streak, 0, 0, 0);
        g.addColorStop(0, "rgba(254,243,199,0)"); g.addColorStop(1, `rgba(254,243,199,${0.6 * s.fade})`);
        ctx.strokeStyle = g; ctx.lineWidth = s.radius > 10 ? 4 : 2.6;
        ctx.beginPath(); ctx.moveTo(-streak, 0); ctx.lineTo(-6, 0); ctx.stroke();
      }
      const alen = s.radius > 10 ? 44 : 36;
      drawWoodArrow(ctx, -alen * 0.6, alen, s.dist / 18);
      ctx.restore();
      continue;
    }
    const img = arrowImg(s.element);
    const len = s.element === "earth" ? 34 : s.element === "basic" && s.radius > 10 ? 40 : 30;
    if (img?.complete && img.naturalWidth > 0) {
      const h = len * (img.naturalHeight / img.naturalWidth);
      ctx.shadowColor = color; ctx.shadowBlur = s.element === "basic" ? 0 : 8;
      ctx.drawImage(img, -len * 0.55, -h / 2, len, h);
    } else {
      // 스프라이트가 아직이면 선으로
      ctx.strokeStyle = color; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-len * 0.55, 0); ctx.lineTo(len * 0.35, 0); ctx.stroke();
      ctx.fillStyle = "#fff7ed";
      ctx.beginPath(); ctx.moveTo(len * 0.45, 0); ctx.lineTo(len * 0.2, -4); ctx.lineTo(len * 0.2, 4); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }

  // 상성 명중 — "상성!" 이 튀어 오른다. 표에만 있던 상성을 여기서 체감한다
  const ap = world.affinityPop;
  if (ap) {
    const t = 1 - ap.ms / 520;
    ctx.save();
    ctx.globalAlpha = Math.min(1, ap.ms / 200);
    ctx.fillStyle = ELEMENT_COLOR[ap.element];
    ctx.strokeStyle = "rgba(2,6,23,.85)"; ctx.lineWidth = 3; ctx.lineJoin = "round";
    ctx.font = "700 15px Sunflower, sans-serif"; ctx.textAlign = "center";
    const popText = ap.text ?? "상성!";
    ctx.strokeText(popText, ap.x, ap.y - 14 - t * 26);
    ctx.fillText(popText, ap.x, ap.y - 14 - t * 26);
    ctx.restore();
  }

  // 명중 이펙트 — 속성별 링 + 파편
  for (const f of world.skillFx) {
    if (!f.active) continue;
    const t = 1 - f.ms / f.total;           // 0 → 1
    // 2026-10-16 2차 (사용자: "성문 방어(캔버스) 쪽 이펙트도"): Blender 로 렌더한 원소별 폭발 띠(6칸) — 사냥터와 같은 그림. 못 읽으면 아래 선 그림
    const strip = impactStrip(f.element);
    if (strip) {
      const size = Math.max(56, f.radius * 3.2);
      const frame = Math.min(5, Math.floor(t * 6));
      ctx.drawImage(strip, frame * 256, 0, 256, 256, f.x - size / 2, f.y - size / 2, size, size);
      continue;
    }
    const color = ELEMENT_COLOR[f.element];
    ctx.save();
    ctx.globalAlpha = (1 - t) * 0.9;
    ctx.strokeStyle = color; ctx.lineWidth = f.element === "earth" ? 5 : 3;
    ctx.beginPath(); ctx.arc(f.x, f.y, f.radius * (0.3 + t * 0.7), 0, Math.PI * 2); ctx.stroke();
    if (f.element === "fire") {
      const g = ctx.createRadialGradient(f.x, f.y, 2, f.x, f.y, f.radius * (0.4 + t * 0.6));
      g.addColorStop(0, "rgba(255,247,237,.8)"); g.addColorStop(0.5, "rgba(251,146,60,.5)"); g.addColorStop(1, "rgba(249,115,22,0)");
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(f.x, f.y, f.radius * (0.4 + t * 0.6), 0, Math.PI * 2); ctx.fill();
    }
    // 파편 6개 — 얼음은 날카롭게, 흙은 굵게
    ctx.fillStyle = color; ctx.lineWidth = 2;
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2 + t * 0.6;
      const d = f.radius * (0.2 + t * 0.9);
      const px = f.x + Math.cos(a) * d, py = f.y + Math.sin(a) * d;
      if (f.element === "ice") { ctx.beginPath(); ctx.moveTo(px, py - 5); ctx.lineTo(px + 3, py); ctx.lineTo(px, py + 5); ctx.lineTo(px - 3, py); ctx.closePath(); ctx.fill(); }
      else if (f.element === "bolt") { ctx.strokeStyle = color; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + 4, py - 6); ctx.lineTo(px + 2, py + 2); ctx.stroke(); }
      else { ctx.beginPath(); ctx.arc(px, py, f.element === "earth" ? 3.5 : 2.2, 0, Math.PI * 2); ctx.fill(); }
    }
    ctx.restore();
  }
}

/** 납작 구름 (2026-10-12, 보완 1): 흰 타원 3개를 겹친 덩어리 4개가 띠 위 하늘을 천천히 흐른다. 외곽선은 하늘색보다 조금 짙게 */
function drawFlatClouds(ctx: CanvasRenderingContext2D, width: number, skyH: number, clock: number, shift: number): void {
  if (skyH < 60) return;
  const clouds = [[0.12, 0.28, 1.0], [0.48, 0.16, 0.8], [0.78, 0.36, 1.15], [0.95, 0.12, 0.7]];
  ctx.save();
  ctx.lineWidth = 3; ctx.lineJoin = "round";
  for (const [fx, fy, sc] of clouds) {
    const x = ((fx * width + clock * 6 * sc - shift * 0.5) % (width + 160)) - 80;
    const y = Math.min(skyH - 24, fy * skyH + 20);
    const s = 26 * sc;
    const blob = (dx: number, dy: number, r: number) => { ctx.beginPath(); ctx.ellipse(x + dx, y + dy, r * 1.35, r, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); };
    ctx.fillStyle = "rgba(255,255,255,.92)"; ctx.strokeStyle = "rgba(90,120,150,.55)";
    blob(0, 0, s); blob(s * 1.1, -s * 0.25, s * 0.8); blob(-s * 1.0, s * 0.1, s * 0.7); blob(s * 0.3, s * 0.35, s * 0.9);
    // 겹친 외곽선을 지운다 — 덩어리 전체를 한 번 더 흰색으로
    ctx.strokeStyle = "transparent"; blob(0, 0, s * 0.96); blob(s * 1.1, -s * 0.25, s * 0.76); blob(-s * 1.0, s * 0.1, s * 0.66); blob(s * 0.3, s * 0.35, s * 0.86);
  }
  ctx.restore();
}

/** 가로 띠 배경의 하늘색 — 그림 맨 윗줄 가운데 픽셀을 한 번 읽어 둔다 (띠 위 빈 하늘을 같은 색으로) */
const skyCache = new WeakMap<HTMLImageElement, string>();
function skyColorOf(img: HTMLImageElement): string {
  const hit = skyCache.get(img);
  if (hit) return hit;
  let color = "#9fd8f0";
  try {
    const c = document.createElement("canvas"); c.width = 8; c.height = 2;
    const cc = c.getContext("2d");
    // 맨 윗줄 8칸 중 가장 밝고 파란 칸(나무·집이 걸린 칸은 어둡다)을 하늘색으로 — 평균을 쓰면 올리브색 벽이 됐다 (2026-10-12)
    if (cc) { cc.drawImage(img, 0, 0, img.naturalWidth, Math.max(2, Math.round(img.naturalHeight * 0.06)), 0, 0, 8, 2); const d = cc.getImageData(0, 0, 8, 2).data; let best = -1; for (let i = 0; i < 16; i += 1) { const r = d[i * 4], g = d[i * 4 + 1], b = d[i * 4 + 2]; const score = b * 1.2 + g * 0.6 + r * 0.2; if (score > best) { best = score; color = `rgb(${r},${g},${b})`; } } }
  } catch { /* 캔버스 오염 등 — 기본 하늘색 */ }
  skyCache.set(img, color);
  return color;
}
function drawStageBackground(ctx: CanvasRenderingContext2D, world: GameWorld): void {
  const { width, height, floorY } = world;
  // 바닥선 위 영역이 가로로 더 길면(태블릿 가로·PC) 가로 띠, 아니면 세로 그림 (2026-10-13 보완)
  preferWide = width > floorY * 1.15;
  const img = stageBackground(world.stageIndex);
  { const st = getStage(world.stageIndex); frameBossArt = st.bossArt; frameChapter = st.chapter; }
  // 땅을 걷는 맵 (2026-10-12): 배경은 지평선 띠 — 아래 가장자리를 바닥선에 맞추고(가로 꽉 채움), 그 아래는 평평한 흙 띠
  if (img) {
    const wide = img.naturalWidth > img.naturalHeight;
    // 가로 띠는 폭에 맞춰 바닥선 위에 앉히고(세로로 늘리지 않는다 — 늘리면 울타리만 꽉 찬다), 위 남는 하늘은 띠 꼭대기 색으로 채운다
    // 2026-10-12 (사용자: "맵 잘려 보임"): 폭 맞춤(세로 폰에서 띠가 화면 1/4)이 아니라 바닥선 위 높이의 62% 까지 키우고 가로는 가운데를 쓴다
    const scale = wide ? Math.max(width / img.naturalWidth, (floorY * 0.62) / img.naturalHeight) : Math.max(width / img.naturalWidth, (floorY + 40) / img.naturalHeight);
    const dw = img.naturalWidth * scale, dh = img.naturalHeight * scale;
    const shift = ((world.player.x / Math.max(1, width)) - 0.5) * width * 0.06;
    ctx.save();
    ctx.globalAlpha = 1;
    if (wide) {
      // 띠 위 하늘: 꼭대기는 띠 색보다 밝게, 띠에 닿을수록 띠 색으로 — 단색 벽처럼 보이지 않게
      const base = skyColorOf(img);
      // 꼭대기는 고정 하늘색 — 띠 꼭대기에서 뽑은 색을 밝히면 올리브·회색이 됐다 (2026-10-12 캡처)
      const top = "#bfe4f6";
      const skyH = Math.max(0, floorY + 12 - dh + 2);
      const sky = ctx.createLinearGradient(0, 0, 0, skyH);
      sky.addColorStop(0, top); sky.addColorStop(1, base);
      ctx.fillStyle = sky; ctx.fillRect(0, 0, width, skyH);
      drawFlatClouds(ctx, width, skyH, world.animClock, shift);
    }
    ctx.drawImage(img, (width - dw) / 2 - shift, (wide ? floorY + 12 : floorY + 40) - dh, dw, dh);
    // 옛 세로 그림은 어둡게 눌렀다 — 납작한 가로 띠는 밝은 그대로, 위쪽만 살짝 눌러 HUD 가 읽히게
    const dim = ctx.createLinearGradient(0, 0, 0, floorY);
    // 2026-11-23 (리소스 피드백 ①): 굵은 선 · 밝은 성문 그림이 적과 시선을 다퉜다 → 가로 띠도 한 단 더 눌러 적 · 화살이 앞으로 나오게(위 .26 · 아래 .12). 캔버스 filter 는 폰에서 비싸 그러데이션으로만
    dim.addColorStop(0, wide ? "rgba(8, 14, 28, 0.26)" : "rgba(8, 14, 28, 0.48)");
    dim.addColorStop(1, wide ? "rgba(8, 14, 28, 0.12)" : "rgba(8, 14, 28, 0.48)");
    ctx.fillStyle = dim;
    ctx.fillRect(0, 0, width, floorY);
    ctx.restore();
  }
  // 흙 띠: 평평한 황토 + 위 가장자리 잔디 줄 + 띄엄띄엄 흙 자국 (참고: 카피바라 키우기)
  ctx.fillStyle = "#c9a062";
  ctx.fillRect(0, floorY, width, height - floorY);
  ctx.fillStyle = "#7fb84a";
  ctx.fillRect(0, floorY - 2, width, 5);
  ctx.fillStyle = "#5e8f36";
  ctx.fillRect(0, floorY + 3, width, 2);
  ctx.fillStyle = "rgba(120, 86, 40, 0.28)";
  for (let x = ((world.animClock * 8) % 96) - 96; x < width + 96; x += 96) {
    ctx.beginPath(); ctx.ellipse(x + 30, floorY + 22, 16, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(x + 74, floorY + 44, 10, 4, 0, 0, Math.PI * 2); ctx.fill();
  }
}

/**
 * 몬스터 원화 — 사냥터와 같은 그림(titans/generated/monsters). 종류(kind)마다 한 종, 보스는 스테이지 지역 보스 (2026-10-01).
 *   idle · -hit(피격) · -defeat(쓰러짐) 세 프레임이 있다
 */
const MONSTER_SPRITE: Record<Arrow["kind"], string> = {
  normal: "slime", aimed: "shadow-wolf-clean", fan: "goblin", ricochet: "ogre", explosive: "dragon", homing: "moon-wolf-king-clean",
};
/**
 * 장마다 같은 종족의 지역 변종 (2026-10-06, 사용자: "몬스터 종류가 너무 적음") — 몸집·움직임(종류)은 그대로라
 * 오우거 계열은 튕기고 비룡 계열은 터진다는 것을 그림으로 읽는다. 장 0 새벽 초원 · 1 달빛 숲 · 2 왕실 폐허 · 3 용암 협곡 · 4 심연의 성
 */
// Sketchfab 몬스터(2026-11-24, 사용자: "sketchfab 에서 바꿀 수 있는 거 다") — 장마다 같은 그림이 되풀이되던 칸을 사냥터 지역 변종(sf-*)으로 바꿨다. 종류(움직임 · 탄)는 그대로
export const MONSTER_VARIANTS: Record<Arrow["kind"], string[]> = {
  normal: ["slime", "sf-mushy", "skeleton-goblin", "magma-imp", "void-imp"],
  aimed: ["shadow-wolf-clean", "frost-wolf", "sf-tentacle", "hellhound", "sf-cyclops"],
  fan: ["goblin", "sf-plant", "skeleton-goblin", "goblin-shaman", "sf-eyeplant"],
  ricochet: ["ogre", "ogre", "stone-troll", "stone-troll", "armored-ogre"],   // 2026-11-25 셀 그림 통일 — Sketchfab 골렘 셋을 빼고 원래 칸으로
  explosive: ["dragon", "sf-bat", "dragon", "sf-dragon-red", "storm-drake"],   // 아기 청룡(사실적인 질감)은 원래 폭풍 드레이크로
  homing: ["moon-wolf-king-clean", "moon-wolf-king-clean", "moon-wolf-king-clean", "moon-wolf-king-clean", "sf-ghost"],
};
function monsterSpriteFor(kind: Arrow["kind"], chapter: number): string {
  const list = MONSTER_VARIANTS[kind];
  return list?.[Math.max(0, Math.min(list.length - 1, chapter))] ?? MONSTER_SPRITE[kind];
}
/** 장 대장 — 사냥터 지역 보스와 같은 그림 (2026-10-02 다섯 장): 이끼 골렘 · 달빛 늑대왕 · 늑대 왕 · 화염 비룡 · 심연의 타이탄 */
const BOSS_SPRITE = ["moss-golem-clean", "moon-wolf-king-clean", "wolf-king-clean", "flame-wyvern-clean", "abyss-titan"];
/** 보스 바에 쓰는 대장 이름 — 사냥터 지역 보스와 같은 그림이라 이름도 같다 */
export const BOSS_NAME = ["이끼 골렘", "달빛 늑대왕", "늑대 왕", "화염 비룡", "심연의 타이탄"];
/** 그 스테이지 대장 그림 — HUD 웨이브 점 끝의 대장 얼굴(2026-11-13). 중간 보스 · 비밀 대장은 stages.bossArt */
export function stageBossArt(stageIndex: number): string {
  const st = getStage(stageIndex);
  return st.bossArt ?? BOSS_SPRITE[Math.max(0, Math.min(BOSS_SPRITE.length - 1, st.bossTier))];
}
/** 이번 프레임 스테이지의 대장 그림 덮어쓰기(중간 보스·비밀 대장)와 장 — drawWorld 첫머리에서 맞춘다 (2026-10-06) */
let frameBossArt: string | undefined;
let frameChapter = 0;
/** 이번 판에 그린 몬스터 그림 — 판이 끝나면 App 이 도감 발견 기록에 합친다 (2026-10-06) */
const drawnMonsters = new Set<string>();
export function takeDrawnMonsters(): string[] { const out = [...drawnMonsters]; drawnMonsters.clear(); return out; }
function monsterBase(a: Pick<Arrow, "kind" | "boss" | "bossTier">): string {
  return a.boss ? (frameBossArt ?? BOSS_SPRITE[Math.min(BOSS_SPRITE.length - 1, Math.max(0, a.bossTier - 1))]) : monsterSpriteFor(a.kind, frameChapter);
}
/**
 * 애니메이션 2판 시트(2026-10-19, 사냥터와 같은 3D 리그 칸) — 일반 몬스터만. 대장은 화면에 아주 크게(수백 px) 그려 384px 칸이 흐려지므로
 * 1024px 원화를 그대로 쓴다. 줄: 대기(내려오며 숨) · 덤빔(방어막에 붙어 찧을 때) · 피격(맞은 140ms)
 */
/** 오른쪽을 보게 그린 종 — 사냥터 SpriteArt 의 FLIP_MONSTERS(face-flip)와 같은 넷 */
const FLIP_RIGHT_FACING = new Set<string>([]);   // 2026-12-03 비움 — 11-25 부터 모두 왼쪽으로 굽는다(SpriteArt 와 같은 까닭)
function monsterSheet(a: Pick<Arrow, "kind" | "boss" | "bossTier">): HTMLImageElement | null {
  const base = monsterBase(a);
  // 대장은 큰 칸(576²) 시트 — 없으면 원화(1024px)를 그대로(작은 칸은 대장 크기에서 흐렸다)
  if (a.boss) return MONSTER_HD[base] ? sprite(`titans/anim/monsters-hd/${base}.webp`) : null;
  return MONSTER_ANIM_SET.includes(base) ? sprite(`titans/anim/monsters/${base}.webp`) : null;
}
function monsterImg(a: Pick<Arrow, "kind" | "boss" | "bossTier">, state: "idle" | "hit" | "defeat"): HTMLImageElement | null {
  const base = monsterBase(a);
  drawnMonsters.add(base);
  return sprite(`titans/generated/monsters/${base}${state === "idle" ? "" : "-" + state}.png`);
}
/** 종류별 몸 크기(그림 높이 px) — 판정 반지름보다 크게, 사냥터 몬스터와 비슷한 체감 (34~52 → 56~88, 2026-10-01) */
/** 대장 그림만 키우는 배율 (2026-11-17, 사용자: 몬스터 · 대장 그림 2판 + "대장 크기도 키우기").
 *  bossSize 는 내려오는 자리 · 마력탄 위치 · 등장 시점과 묶인 밸런스 값이라 그대로 두고(memory boss-hover-y-balance-coupled), 그리는 크기만 키운다 */
export const BOSS_DRAW_GROW = 1.15;
function monsterSize(a: Pick<Arrow, "kind" | "boss" | "bossTier">): number {
  if (a.boss) return bossSize(a.bossTier) * BOSS_DRAW_GROW;   // 5배 (2026-10-02) → 2/3 → 그림만 ×1.15 (11-17)
  return a.kind === "ricochet" ? 88 : a.kind === "explosive" ? 84 : a.kind === "homing" ? 76 : a.kind === "aimed" ? 68 : a.kind === "fan" ? 60 : 56;
}

/**
 * 몬스터 약점 표시 (2026-11-10, 사용자 "탕탕에이스와 비교 — 집중도" 2순위: 적 위 초록 화살표로 약점 속성) — 판정은 skillShots.weakSkillFor.
 * 머리 오른쪽 위에 그 스킬의 메달(아래 스킬 칸과 같은 그림)을 초록 테 · 꺾쇠로 띄워 칸의 메달과 몬스터를 바로 잇는다
 */
function drawWeakMarks(ctx: CanvasRenderingContext2D, world: GameWorld): void {
  const t = (typeof performance !== "undefined" ? performance.now() : 0) * 0.001;
  for (const a of world.arrows) {
    if (!a.active || a.reflected) continue;
    const id = weakSkillFor(world, a);
    if (!id) continue;
    const icon = sprite(`dodge/skills/${SKILL_BY_ID[id].icon}.png`);
    if (!icon) continue;
    const size = monsterSize(a), r = 11;
    const x = a.x + size * 0.36, y = a.y - size * 0.5 + Math.sin(t * 3 + a.x * 0.05) * 1.5;
    ctx.save();
    ctx.fillStyle = "rgba(11,18,32,.72)";
    ctx.beginPath(); ctx.arc(x, y, r + 2, 0, Math.PI * 2); ctx.fill();
    ctx.save();
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.clip();
    ctx.drawImage(icon, x - r - 2, y - r - 2, (r + 2) * 2, (r + 2) * 2);
    ctx.restore();
    ctx.strokeStyle = "#4ade80"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x, y, r + 1, 0, Math.PI * 2); ctx.stroke();
    // 아래로 몬스터를 가리키는 작은 초록 꺾쇠 — "이 몬스터" 를 짚는다
    ctx.fillStyle = "#4ade80";
    ctx.beginPath(); ctx.moveTo(x - 4, y + r + 2); ctx.lineTo(x + 4, y + r + 2); ctx.lineTo(x, y + r + 7); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
}

function drawArrow(ctx: CanvasRenderingContext2D, a: Arrow): void {
  if (a.reflected) return;   // 되쏘기는 없다 — 호환용 플래그
  const cos = Math.cos(a.angle);
  const sin = Math.sin(a.angle);
  const half = a.length * 0.5;
  const tx = a.x + cos * half;
  const ty = a.y + sin * half;
  const bossPalette = ["#fb7185", "#f97316", "#a78bfa", "#facc15", "#22d3ee"];
  const bossColor = bossPalette[Math.max(0, a.bossTier - 1) % bossPalette.length];

  if (a.splitLevel > 0) {
    // 보스가 흩뿌린 조각 — 떠다니는 정령 구슬 (몬스터가 아니다)
    ctx.save();
    const splitColor = a.splitLevel === 1 ? "#67e8f9" : a.splitLevel === 2 ? "#c084fc" : "#fbbf24";
    ctx.globalAlpha = a.orbitMs > 0 ? 0.82 : 0.42;
    ctx.strokeStyle = splitColor;
    ctx.lineWidth = 2 + a.splitLevel * 0.45;
    ctx.shadowColor = splitColor;
    ctx.shadowBlur = 12;
    ctx.beginPath();
    if (a.orbitMs > 0) {
      ctx.ellipse(a.orbitX, a.orbitY, a.orbitRadius * a.orbitStretch, a.orbitRadius / a.orbitStretch, a.orbitAngle * 0.18, 0, Math.PI * 1.72);
    } else {
      ctx.arc(a.x, a.y, 7 + a.splitLevel * 2, 0, Math.PI * 2);
    }
    ctx.stroke();
    ctx.restore();
  }

  if (a.warningMs > 0) {
    const pulse = 0.25 + 0.45 * (1 - a.warningMs / 560);
    ctx.save();
    ctx.globalAlpha = pulse;
    const warningColor = a.telegraph === "homing" ? "#c084fc" : a.telegraph === "dash" ? "#38bdf8" : a.telegraph === "perfect" ? "#facc15" : a.telegraph === "blast" ? "#f97316" : "#fb3f5c";
    ctx.strokeStyle = warningColor;
    ctx.lineWidth = a.telegraph === "blast" ? 9 : 3;
    ctx.setLineDash([8, 8]);
    if (a.telegraph === "blast") {
      ctx.beginPath();
      ctx.ellipse(a.x, Math.max(a.y, ty), 34, 12, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(a.x + cos * 900, a.y + sin * 900);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.fillStyle = warningColor;
    ctx.font = "700 11px Sunflower, sans-serif";
    const warningText = a.fromBoss ? (a.smallOrb ? "정예 사격" : "대장 사격") : a.telegraph === "homing" ? "정예" : a.telegraph === "sniper" ? "돌진" : a.telegraph === "blast" ? "폭발" : a.telegraph === "charge" ? "측면 돌진" : a.telegraph === "aerial" ? "낙하" : a.telegraph === "dash" ? "돌파" : "떼";
    // 위는 상단 버튼·HUD 글자(왼쪽 열이 더 길다)·일섬 게이지, 아래는 스킬 슬롯·조작 버튼이 덮는다 — 그 사이에만 쓴다
    const lx = Math.max(8, Math.min(ctx.canvas.clientWidth - 76, a.x));
    const top = labelBounds.top + (lx < labelBounds.leftColumn ? labelBounds.leftExtra : 0);
    ctx.fillText(warningText, lx, Math.max(top, Math.min(labelBounds.bottom, a.y + 18)));
    ctx.restore();
  }

  if (a.splitLevel > 0) return;   // 조각은 위에서 그렸다
  if (a.fromBoss) {
    // 대장 몬스터의 마력탄 — 보스색 구슬에 꼬리. 몬스터가 몬스터를 던지는 그림을 피한다
    ctx.save();
    const tailAng = Math.atan2(a.vy, a.vx);
    // 정예 사격(smallOrb)은 작은 주황 구슬 — 대장 마력탄과 한눈에 갈린다
    const orbR = a.smallOrb ? 9 : 13, orbCol = a.smallOrb ? "#fb923c" : bossColor, tail = a.smallOrb ? 20 : 30;
    ctx.strokeStyle = orbCol; ctx.lineWidth = a.smallOrb ? 3 : 4; ctx.lineCap = "round"; ctx.globalAlpha = 0.45;
    ctx.beginPath(); ctx.moveTo(a.x - Math.cos(tailAng) * tail, a.y - Math.sin(tailAng) * tail); ctx.lineTo(a.x, a.y); ctx.stroke();
    ctx.globalAlpha = 1;
    const g = ctx.createRadialGradient(a.x, a.y, 2, a.x, a.y, orbR);
    g.addColorStop(0, "#fff7ed"); g.addColorStop(0.45, orbCol); g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.shadowColor = orbCol; ctx.shadowBlur = a.smallOrb ? 10 : 14;
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(a.x, a.y, orbR, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    return;
  }
  // ── 낙석 (rockArt.ts, 2026-11-13) — 일반 다섯 종류는 그 장 재질 바위. 판정 · 체력은 그대로, 그림만
  if (isRock(a) && drawRock(ctx, a, monsterSize(a), frameChapter, sprite, performance.now() * 0.001)) {
    if (a.kind === "explosive") drawBlastRing(ctx, a, monsterSize(a), performance.now() * 0.001);
    return;
  }
  // ── 몬스터 몸 ──
  const img = monsterImg(a, a.hitFlashMs > 0 ? "hit" : "idle");
  const size = monsterSize(a);
  const t = performance.now() * 0.001;
  const walk = Math.sin(t * 9 + a.x * 0.05);                    // 걷는 들썩임 — 개체마다 위상이 다르다
  // 몬스터·대장은 늘 왼쪽을 본다(방향 규칙) — 움직임 따라 뒤집으면 왼쪽으로 갈 때 오른쪽을 봤다. 오른쪽을 보게 그린 4종만 뒤집는다 (2026-10-19)
  const facing = FLIP_RIGHT_FACING.has(monsterBase(a)) ? -1 : 1;
  ctx.save();
  // 발밑 그림자
  ctx.fillStyle = "rgba(0,0,0,.28)";
  ctx.beginPath(); ctx.ellipse(a.x, a.y + size * 0.42, size * 0.34, size * 0.1, 0, 0, Math.PI * 2); ctx.fill();
  if (a.boss) {
    ctx.shadowColor = bossColor; ctx.shadowBlur = 18;
  } else if (a.kind === "homing") {
    ctx.shadowColor = "#c084fc"; ctx.shadowBlur = 12; ctx.globalAlpha = 0.9;
  } else if (a.kind === "explosive") {
    ctx.shadowColor = "#f59e0b"; ctx.shadowBlur = 10;
  }
  if (a.chilledMs > 0) { ctx.filter = "saturate(.4) brightness(1.2)"; }
  // 방어막에 붙었으면 아래로 찧는 동작 — 들썩임 대신 내리찍기
  const lunge = a.atBarrier ? Math.max(0, Math.sin(t * 7 + a.x * 0.1)) * 8 : 0;
  ctx.translate(a.x, a.y + walk * 2 + lunge);
  ctx.scale(facing, 1);
  const sheet = monsterSheet(a);
  // 걷기 — 가로 폭이 살짝 벌어졌다 오므라든다 (슬라임은 더 출렁인다). 2판 시트는 칸이 숨을 쉬어 눌림을 더하지 않는다
  const squash = sheet ? 0 : (a.kind === "normal" ? 0.08 : 0.035) * walk;
  ctx.scale(1 + squash, 1 - squash);
  if (sheet) {
    // 칸 안 몬스터: 대기 높이가 칸의 76% · 발이 95.5% → 몸 가운데가 칸 위에서 57.5% (assemble-anim2). 대기 높이를 size 에 맞춘다
    const L = ANIM_LAYOUT.monster, rows = Object.keys(L.actions).length;
    const act = a.hitFlashMs > 0 ? L.actions.hit : a.atBarrier ? L.actions.attack : L.actions.idle;
    const phase = a.hitFlashMs > 0 ? 1 - a.hitFlashMs / 140 : a.atBarrier ? (((t * 7 + a.x * 0.1) / (Math.PI * 2)) % 1 + 1) % 1 : ((t * 1000 + a.x * 37) % act.ms) / act.ms;
    const fi = Math.max(0, Math.min(act.frames - 1, Math.floor(phase * act.frames)));
    const sw = sheet.naturalWidth / L.cols, sh = sheet.naturalHeight / rows;
    // 일반: 대기 몸 높이 = size. 대장: 예전 원화에서 몸이 차지하던 높이(size × 비율)를 지킨다 — 대장 크기는 밸런스 값
    const dh = (a.boss ? size * (MONSTER_HD[monsterBase(a)] ?? 0.85) : size) / 0.76, dw = dh * (sw / sh);
    if (a.boss) ctx.imageSmoothingQuality = "high";
    ctx.drawImage(sheet, fi * sw, act.row * sh, sw, sh, -dw / 2, -dh * 0.575, dw, dh);
  } else if (img) {
    const w = size * (img.naturalWidth / img.naturalHeight);
    if (a.boss) ctx.imageSmoothingQuality = "high";   // 1024px 원화(2026-10-02 고해상도화)를 폰에서 960~1440 실픽셀로 — 부드럽게
    ctx.drawImage(img, -w / 2, -size / 2, w, size);
  } else {
    ctx.fillStyle = a.boss ? bossColor : "#f87171";
    ctx.beginPath(); ctx.arc(0, 0, size * 0.4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  if (a.kind === "explosive") drawBlastRing(ctx, a, size, t);
  void tx; void ty;
}

/** 터지기 직전의 불씨 — 폭발 반경 예고 (불씨 바위 · 괴물 그림 둘 다) */
function drawBlastRing(ctx: CanvasRenderingContext2D, a: Arrow, size: number, t: number): void {
  ctx.save();
  ctx.globalAlpha = 0.35 + Math.sin(t * 10) * 0.15;
  ctx.strokeStyle = "#f59e0b"; ctx.lineWidth = 2; ctx.setLineDash([4, 6]);
  ctx.beginPath(); ctx.arc(a.x, a.y, size * 0.75, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
}

/** 성문 방어막 — 주인공 머리 위 띠. 색은 남은 HP(청록 → 호박 → 붉음), 맞으면 하얗게 번쩍이며 파문. 붕괴 중엔 점선과 복구 시계 */
function drawBarrier(ctx: CanvasRenderingContext2D, world: GameWorld): void {
  const y = barrierY(world);
  const { width } = world;
  const t = world.animClock;
  ctx.save();
  const breach = world.barrierDownMs > 0 ? world.barrierDownMs / BARRIER_BREACH_MS : 0;   // 1 → 0
  if (breach > 0) {
    // 붕괴 충격파 — 띠에서 퍼지는 붉은 고리와 글자
    const k = 1 - breach;
    ctx.globalAlpha = breach * 0.9; ctx.strokeStyle = "#fb7185"; ctx.lineWidth = 3 + k * 4; ctx.shadowColor = "#fb7185"; ctx.shadowBlur = 16;
    ctx.beginPath(); ctx.ellipse(width * 0.5, world.floorY, barrierRx(world) * (0.3 + k * 0.9), (world.floorY - y) * (0.3 + k * 0.9), 0, Math.PI, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha = Math.min(1, breach * 1.6); ctx.fillStyle = "#fecaca"; ctx.font = "700 13px Sunflower, sans-serif"; ctx.textAlign = "center"; ctx.shadowColor = "#000"; ctx.shadowBlur = 6;
    ctx.fillText("방어막 붕괴", width * 0.5, y - 30 - k * 12);
    ctx.shadowBlur = 0;
  }
  const ratio = world.barrierMaxHp > 0 ? world.barrierHp / world.barrierMaxHp : 0;
  const flash = world.barrierFlashMs > 0 ? world.barrierFlashMs / 220 : 0;
  const color = ratio > 0.5 ? "#38bdf8" : ratio > 0.25 ? "#fbbf24" : "#fb7185";
  // ── 돔 (2026-10-02, 황야의 무법자) — 바닥선을 중심으로 한 반타원. 안은 육각 격자, 테두리는 HP 색 ──
  const cx = width * 0.5, rx = barrierRx(world), ry = world.floorY - y, baseY = world.floorY;
  const dome = () => { ctx.beginPath(); ctx.ellipse(cx, baseY, rx, ry, 0, Math.PI, Math.PI * 2); };
  // 채움 — 위로 갈수록 진한 결계빛
  const g = ctx.createLinearGradient(0, y, 0, baseY);
  g.addColorStop(0, color); g.addColorStop(0.55, "rgba(56,189,248,.12)"); g.addColorStop(1, "rgba(56,189,248,0)");
  ctx.globalAlpha = 0.16 + flash * 0.3 + Math.sin(t * 3) * 0.03;
  dome(); ctx.closePath(); ctx.fillStyle = g; ctx.fill();
  // 육각 격자 — 돔 안에만
  ctx.save(); dome(); ctx.closePath(); ctx.clip();
  ctx.globalAlpha = 0.14 + flash * 0.2; ctx.strokeStyle = color; ctx.lineWidth = 1;
  const hr = 22, hw = hr * Math.sqrt(3), hh = hr * 1.5;
  for (let row = -1; row * hh < ry + hh; row += 1) {
    for (let col = -1; col * hw < width + hw; col += 1) {
      const hx = col * hw + (row % 2 ? hw / 2 : 0) + ((t * 6) % hw), hy = baseY - row * hh;
      ctx.beginPath();
      for (let k = 0; k < 6; k += 1) { const ang = Math.PI / 6 + k * Math.PI / 3; const px = hx + hr * Math.cos(ang), py = hy + hr * Math.sin(ang); if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); }
      ctx.closePath(); ctx.stroke();
    }
  }
  ctx.restore();
  // 테두리
  ctx.globalAlpha = 0.9 + flash * 0.1;
  ctx.strokeStyle = flash > 0 ? "#ffffff" : color; ctx.lineWidth = 3 + flash * 2; ctx.shadowColor = color; ctx.shadowBlur = 12 + flash * 10;
  dome(); ctx.stroke();
  ctx.shadowBlur = 0;
  if (flash > 0) {
    // 맞은 자리의 파문 — 돔 표면 위
    const hy = barrierYAt(world, world.barrierHitX);
    ctx.globalAlpha = flash * 0.8; ctx.strokeStyle = "#fff"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(world.barrierHitX, hy, 26 * (1.4 - flash), 10 * (1.4 - flash), 0, 0, Math.PI * 2); ctx.stroke();
  }

  // 통나무 댐 벽 — 돔 밑동을 따라 통나무 세 줄 (2026-10-07). 몬스터가 두드리는 '문'이 나무로 읽힌다
  {
    const logH = 7;
    for (let row = 0; row < 3; row += 1) {
      const ly = baseY - 4 - row * (logH + 1);
      const half = rx * (0.98 - row * 0.03);
      ctx.fillStyle = row % 2 ? "#8b5a2b" : "#a0672f";
      ctx.beginPath(); ctx.roundRect(cx - half, ly - logH, half * 2, logH, logH / 2); ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,.14)";
      ctx.fillRect(cx - half + 6, ly - logH + 1.5, half * 2 - 12, 1.5);
    }
  }
  // HP 막대 — 돔 꼭대기 바로 아래 가운데
  const bw = 150, bx = cx - bw * 0.5, by = y + 30;   // 꼭대기에 선 몬스터와 겹치지 않게 돔 안쪽으로
  ctx.globalAlpha = 1; ctx.shadowBlur = 0;
  ctx.fillStyle = "rgba(15,23,42,.85)"; ctx.fillRect(bx, by, bw, 16);
  ctx.fillStyle = color; ctx.fillRect(bx + 2, by + 2, (bw - 4) * ratio, 12);
  ctx.fillStyle = "#e2e8f0"; ctx.font = "700 10px Sunflower, sans-serif"; ctx.textAlign = "center"; ctx.shadowColor = "#000"; ctx.shadowBlur = 4;
  ctx.fillStyle = "#0f172a"; ctx.font = "700 11px Sunflower, sans-serif";
  ctx.fillText(`방어막 ${Math.ceil(world.barrierHp)} / ${world.barrierMaxHp}`, cx, by + 12);
  ctx.restore();
}

/** 쓰러지는 몬스터 — 쓰러짐 프레임이 0.42초 동안 커지며 흐려진다 */
function drawFades(ctx: CanvasRenderingContext2D, world: GameWorld): void {
  for (const f of world.fades) {
    // 바위는 와르르 부서진다 — 조각 · 먼지 (rockArt.ts). 대장 · 정예는 괴물 쓰러짐 프레임
    if (!f.boss && drawRockCrumble(ctx, f, monsterSize(f), frameChapter, sprite)) continue;
    const img = monsterImg(f, "defeat");
    const k = 1 - f.ms / 420;
    const size = monsterSize(f) * (1 + k * 0.35);
    ctx.save();
    ctx.globalAlpha = 1 - k;
    ctx.translate(f.x, f.y + k * 10);
    ctx.scale(f.facing, 1);
    if (img) { const w = size * (img.naturalWidth / img.naturalHeight); ctx.drawImage(img, -w / 2, -size / 2, w, size); }
    ctx.restore();
  }
}


/**
 * 손맛 연출 — 얼어붙은 화살 · 파편 · 연속 요격 · 습득 빛 (2026-09-29).
 * 화살과 주인공 위에 그린다. 판정과 무관하다.
 */
function drawJuice(ctx: CanvasRenderingContext2D, world: GameWorld): void {
  // 얼어붙은 화살 — 빙결은 핵심 피드백인데 화살 모양이 그대로였다. 서리가 끼고 푸르게 빛난다
  for (const a of world.arrows) {
    if (!a.active || a.chilledMs <= 0 || a.reflected) continue;
    const k = Math.min(1, a.chilledMs / 600);
    const c = Math.cos(a.angle), sn = Math.sin(a.angle), h = a.length * 0.5;
    ctx.save();
    ctx.globalAlpha = 0.85 * k;
    ctx.strokeStyle = "#a5f3fc"; ctx.lineWidth = 4; ctx.lineCap = "round";
    ctx.shadowColor = "#67e8f9"; ctx.shadowBlur = 10;
    ctx.beginPath(); ctx.moveTo(a.x - c * h, a.y - sn * h); ctx.lineTo(a.x + c * h, a.y + sn * h); ctx.stroke();
    ctx.shadowBlur = 0; ctx.lineWidth = 1.5; ctx.strokeStyle = "#f0f9ff";
    // 서리 가시 — 화살대에 직각으로 셋
    for (let i = -1; i <= 1; i += 1) {
      const mx = a.x + c * h * 0.55 * i, my = a.y + sn * h * 0.55 * i;
      ctx.beginPath(); ctx.moveTo(mx - sn * 5, my + c * 5); ctx.lineTo(mx + sn * 5, my - c * 5); ctx.stroke();
    }
    ctx.restore();
  }

  // 체력 눈금 — 맞고도 안 부서진 화살만. 몇 발 더 필요한지가 보여야 "피해"가 읽힌다 (2026-09-29)
  for (const a of world.arrows) {
    if (!a.active || a.boss || a.reflected || a.maxHp <= 0 || a.hp >= a.maxHp) continue;
    const w = 22, x = a.x - w / 2, y = a.y - 16;
    ctx.save();
    ctx.fillStyle = "rgba(2,6,23,.75)"; ctx.fillRect(x - 1, y - 1, w + 2, 5);
    ctx.fillStyle = a.hitFlashMs > 0 ? "#f8fafc" : "#fb7185";
    ctx.fillRect(x, y, w * Math.max(0, a.hp / a.maxHp), 3);
    if (a.hitFlashMs > 0) {
      // 맞은 순간 화살이 하얗게 번쩍인다
      const c = Math.cos(a.angle), sn = Math.sin(a.angle), h = a.length * 0.5;
      ctx.globalAlpha = a.hitFlashMs / 140;
      ctx.strokeStyle = "#f8fafc"; ctx.lineWidth = 5; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(a.x - c * h, a.y - sn * h); ctx.lineTo(a.x + c * h, a.y + sn * h); ctx.stroke();
    }
    ctx.restore();
  }

  // 습득한 순간 — 주인공을 감싸는 빛이 퍼져 나간다
  const aura = world.heroAura;
  if (aura) {
    const t = 1 - aura.ms / 900;
    const color = ELEMENT_COLOR[aura.element];
    ctx.save();
    for (let i = 0; i < 2; i += 1) {
      const tt = Math.min(1, t * 1.25 - i * 0.22);
      if (tt <= 0) continue;
      ctx.globalAlpha = (1 - tt) * 0.9;
      ctx.strokeStyle = color; ctx.lineWidth = 4 - i * 1.5;
      ctx.shadowColor = color; ctx.shadowBlur = 16;
      ctx.beginPath(); ctx.arc(world.player.x, world.player.y - 14, 18 + tt * 70, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
  }

  // 파편 — 수명에 따라 작아지며 사라진다. 비버 테마(2026-10-07): 홀수는 나뭇잎, 짝수는 물방울 모양
  for (let i = 0; i < world.sparks.length; i += 1) {
    const p = world.sparks[i];
    if (!p.active) continue;
    const k = p.ms / p.total;
    ctx.globalAlpha = Math.min(1, k * 1.6);
    ctx.fillStyle = p.color;
    const r = Math.max(0.6, p.size * (0.4 + k * 0.6));
    if (i % 2) drawLeafShape(ctx, p.x, p.y, r * 1.5, (1 - k) * 4 + i);
    else drawDropShape(ctx, p.x, p.y, r);
  }
  ctx.globalAlpha = 1;

  // 연속 요격 — 셋부터. 쌓일수록 커지고, 방금 오른 순간 튄다
  if (world.streak >= 3 && world.streakMs > 0) {
    const pop = Math.max(0, (world.streakMs - 1300) / 200);   // 갱신 직후 0.2초
    const size = Math.min(26, 13 + world.streak * 0.9) * (1 + pop * 0.35);
    ctx.save();
    ctx.globalAlpha = Math.min(1, world.streakMs / 400);
    ctx.font = `700 ${size.toFixed(1)}px Sunflower, sans-serif`; ctx.textAlign = "center";
    ctx.lineJoin = "round"; ctx.lineWidth = 4; ctx.strokeStyle = "rgba(2,6,23,.85)";
    ctx.fillStyle = world.streak >= 10 ? "#fde047" : world.streak >= 6 ? "#fdba74" : "#e0f2fe";
    const y = world.player.y - 62;
    ctx.strokeText(`처치 ×${world.streak}`, world.player.x, y);
    ctx.fillText(`처치 ×${world.streak}`, world.player.x, y);
    ctx.restore();
  }
}

/** 처치 코인 — 깨진 자리에서 '+n' 과 동전이 튀어 올라 0.9초에 사라진다(2026-11-13). 숫자는 작게(단위 낮추기 방침) */
function drawCoinPops(ctx: CanvasRenderingContext2D, world: GameWorld): void {
  if (!world.coinPops.length || rocksOffForDev()) return;
  ctx.save();
  ctx.font = "900 15px Sunflower, sans-serif"; ctx.textAlign = "left"; ctx.textBaseline = "middle"; ctx.lineJoin = "round";
  for (const p of world.coinPops) {
    const k = Math.max(0, Math.min(1, 1 - p.ms / 900));
    const rise = 34 * (1 - (1 - k) ** 3);
    const pop = k < 0.12 ? 1 + ((0.12 - k) / 0.12) * 0.45 : 1;
    ctx.globalAlpha = k < 0.7 ? 1 : (1 - k) / 0.3;
    const x = p.x + 6, y = p.y - rise, r = 7 * pop;
    const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, 1, x, y, r);
    g.addColorStop(0, "#fff6c2"); g.addColorStop(0.55, "#fbbf24"); g.addColorStop(1, "#d18a06");
    ctx.fillStyle = g; ctx.strokeStyle = "#5a3405"; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = "rgba(122,74,6,.6)"; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(x, y, r * 0.58, 0, Math.PI * 2); ctx.stroke();
    const txt = `+${p.n}`;
    ctx.lineWidth = 4; ctx.strokeStyle = "#3b2415"; ctx.strokeText(txt, x + r + 3, y + 1);
    ctx.fillStyle = "#fde047"; ctx.fillText(txt, x + r + 3, y + 1);
  }
  ctx.restore();
}

/** 화면 흔들림을 씌워 한 프레임을 그린다 — 폭발·강타가 묵직하게 읽히게 */
export function drawFrame(ctx: CanvasRenderingContext2D, world: GameWorld): void {
  const shaking = world.shakeMs > 0 && world.shakeAmp > 0;
  if (shaking) {
    // 시간으로 방향을 정한다(난수 없음) — 남은 시간이 줄수록 잦아든다
    const k = world.shakeAmp * Math.min(1, world.shakeMs / 120);
    ctx.save();
    ctx.translate(Math.sin(world.shakeMs * 0.19) * k, Math.cos(world.shakeMs * 0.23) * k);
  }
  drawFrameInner(ctx, world);
  if (shaking) ctx.restore();
}

/**
 * 손 떼면 느려짐 (2026-11-10, input.FOCUS_SLOW) — 가장자리를 하늘과 같은 남색으로 가라앉히고, 주인공 발밑에 다시 짚을 자리 고리를 띄운다.
 * 새 그림 없이 화면에 이미 있는 남색 · 크림색만 쓴다. 고리는 실제 시간으로 숨 쉰다 — 느려진 세계와 따로 뛰어야 "잠깐 멈춤" 으로 읽힌다
 */
function drawFocusSlow(ctx: CanvasRenderingContext2D, world: GameWorld): void {
  const f = world.focusSlow;
  if (f <= 0.01) return;
  const { width, height, player: p, floorY } = world;
  ctx.save();
  const cx = width * 0.5, cy = height * 0.55;
  const g = ctx.createRadialGradient(cx, cy, Math.min(width, height) * 0.3, cx, cy, Math.hypot(width, height) * 0.62);
  g.addColorStop(0, "rgba(11,18,32,0)");
  g.addColorStop(1, `rgba(11,18,32,${(0.62 * f).toFixed(3)})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, width, height);
  const t = (typeof performance !== "undefined" ? performance.now() : 0) / 1000;
  // 주인공 몸(약 60px)보다 넓게 — 좁으면 몸에 가려 안 보였다
  const rx = 38 + 3 * Math.sin(t * 4.2);
  ctx.strokeStyle = `rgba(255,244,214,${(0.85 * f).toFixed(3)})`;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.ellipse(p.x, floorY - 2, rx, rx * 0.32, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

/** 보스 막대의 세로 위치(safeTop 기준) — verify-dodge-hud 가 DOM HUD 와 겹치지 않는지 잰다 */
export const BOSS_BAR_TOP = 270;   // 270 → 350 → 270: 궁수 대장 원화가 사라지고 보스 몬스터(106~136px)가 412 띠에 떠서, 겹치지 않게 안내 배너 바로 아래로

/**
 * 무기 정령 — 장착한 무기(장궁·지팡이)가 주인공 곁을 떠다니며 속성 화살을 쏜다 (아웃로 디펜스의 펫, 2026-10-01).
 * 손에 든 활과 겹치지 않게 어깨 뒤 위에서 둥둥 뜨고, 가장 가까운 몬스터 쪽으로 기울며, 속성 화살을 쏠 때 번쩍인다
 */
/** 새 스킬 무기의 투사체 — 원화 대신 벡터 (로컬 좌표, +x 가 진행 방향) */
function drawWeaponProjectile(ctx: CanvasRenderingContext2D, element: "wind" | "poison" | "shadow" | "meteor", r: number, dist: number, t: number): void {
  const c = ELEMENT_COLOR[element];
  ctx.shadowColor = c; ctx.shadowBlur = 10;
  if (element === "wind") {
    // 질풍 부메랑 — 도는 초승달 날
    ctx.rotate(dist / 14);
    ctx.fillStyle = c;
    ctx.beginPath(); ctx.arc(0, 0, r + 3, 0.3, Math.PI * 1.7); ctx.arc(-3, 0, r - 2, Math.PI * 1.7, 0.3, true); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(240,253,250,.8)"; ctx.lineWidth = 1.2; ctx.stroke();
  } else if (element === "poison") {
    // 독침 — 초록 바늘 + 방울
    ctx.fillStyle = "#3f6212"; ctx.fillRect(-14, -1.4, 18, 2.8);
    ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(10, 0); ctx.lineTo(2, -3.5); ctx.lineTo(2, 3.5); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "rgba(163,230,53,.7)"; ctx.beginPath(); ctx.arc(-16, Math.sin(t * 20) * 2, 2.4, 0, Math.PI * 2); ctx.fill();
  } else if (element === "shadow") {
    // 그림자 표창 — 도는 네 날 별
    ctx.rotate(dist / 9);
    ctx.fillStyle = "#4c1d95"; ctx.strokeStyle = c; ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (let k = 0; k < 8; k += 1) { const a = (k / 8) * Math.PI * 2; const rr = k % 2 === 0 ? r + 3 : r * 0.35; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
    ctx.closePath(); ctx.fill(); ctx.stroke();
  } else {
    // 운석 — 불꼬리를 끄는 바위 (아래로 떨어지므로 +x 가 아래)
    const tail = ctx.createLinearGradient(-60, 0, 0, 0);
    tail.addColorStop(0, "rgba(251,146,60,0)"); tail.addColorStop(1, "rgba(254,215,170,.9)");
    ctx.fillStyle = tail; ctx.beginPath(); ctx.moveTo(-60, -r * 0.6); ctx.lineTo(0, -r); ctx.lineTo(0, r); ctx.lineTo(-60, r * 0.6); ctx.closePath(); ctx.fill();
    const rock = ctx.createRadialGradient(-3, -3, 2, 0, 0, r + 4);
    rock.addColorStop(0, "#fde68a"); rock.addColorStop(0.45, c); rock.addColorStop(1, "#7f1d1d");
    ctx.fillStyle = rock; ctx.beginPath(); ctx.arc(0, 0, r + 4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.shadowBlur = 0;
}

/* 주인공 머리 위에 떠 있던 스킬 무기 정령 아이콘(drawLoadoutSpirits · drawWeaponSpirit)은 지웠다 (2026-10-20, 사용자: "댐 방어전에 스킬 아이콘이 떠 있는 게 어색해 — 삭제").
   스킬 탄은 그 자리(skillShots spiritPos — 머리 위 반원)에서 그대로 나간다: 판정 출발점을 옮기면 곡선 · 게이트 밸런스가 흔들린다 (bowHand 주석) */

/** 캔버스 글자가 DOM HUD 에 가려지지 않는 세로 범위 — drawFrameInner 가 매 프레임 채운다 */
const labelBounds = { top: 120, bottom: 600, leftColumn: 205, leftExtra: 72 };

/** 일섬 게이지 — 화살·이펙트보다 **위**에 그린다. 아래에 그리면 날아가는 화살이 숫자를 가린다 (2026-09-29) */
function drawSlashGauge(ctx: CanvasRenderingContext2D, world: GameWorld): void {
  if (world.elapsedMs <= 0) return;   // 준비 화면에서는 오버레이 뒤로 비친다
  const { width } = world;
  ctx.save();
  const trackerW = Math.min(190, width - world.safeLeft - world.safeRight - 24);
  const trackerX = width - world.safeRight - trackerW - 12;
  const trackerY = world.safeTop + 76;
  const full = world.slashGauge >= 100;
  // 크림 판·진갈색 테두리 (2026-10-15 원화 감사) — 옆 DOM 알약(단계·점수·위협도)과 같은 색. 예전 남색 판만 따로 놀았다
  ctx.fillStyle = full ? "rgba(255,236,170,.95)" : "rgba(255,243,214,.92)";
  ctx.strokeStyle = full ? "#b98a16" : "#3b2415";
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(trackerX, trackerY, trackerW, 26, 9); ctx.fill(); ctx.stroke();
  const gw = trackerW - 20;
  ctx.fillStyle = "rgba(59,36,21,.22)";
  ctx.beginPath(); ctx.roundRect(trackerX + 10, trackerY + 14, gw, 7, 3.5); ctx.fill();
  ctx.fillStyle = full ? "#f2c232" : "#f59e0b";
  const fillW = gw * Math.min(1, world.slashGauge / 100);
  if (fillW > 0) { ctx.beginPath(); ctx.roundRect(trackerX + 10, trackerY + 14, fillW, 7, Math.min(3.5, fillW / 2)); ctx.fill(); }
  ctx.fillStyle = full ? "#8a5a00" : "#3b2415";
  ctx.font = "700 10px Sunflower, sans-serif";
  ctx.fillText(full ? "화살비 준비" : `화살비 ${Math.round(world.slashGauge)}%`, trackerX + 10, trackerY + 11);
  ctx.restore();
}

function drawFrameInner(ctx: CanvasRenderingContext2D, world: GameWorld): void {
  const { width, height, safeTop, safeBottom, arrows, platforms, floorY } = world;
  labelBounds.top = safeTop + (world.bossSpawned && !world.bossDefeated ? BOSS_BAR_TOP + 44 : 120);
  labelBounds.leftExtra = world.bossSpawned && !world.bossDefeated ? 0 : 72;
  labelBounds.bottom = barrierY(world) - 24;   // 예고 글자가 방어막 띠를 덮지 않게

  ctx.fillStyle = "#0b1220";
  ctx.fillRect(0, 0, width, height);
  drawStageBackground(ctx, world);

  const gradient = ctx.createLinearGradient(0, 0, 0, height);
  gradient.addColorStop(0, "rgba(30, 58, 95, 0.45)");
  gradient.addColorStop(0.55, "rgba(11, 18, 32, 0)");
  gradient.addColorStop(1, "rgba(15, 23, 42, 0.55)");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = "rgba(148, 163, 184, 0.18)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, safeTop);
  ctx.lineTo(width, safeTop);
  ctx.moveTo(0, height - safeBottom);
  ctx.lineTo(width, height - safeBottom);
  ctx.stroke();

  // Floor line
  ctx.strokeStyle = "rgba(94, 234, 212, 0.35)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, floorY);
  ctx.lineTo(width, floorY);
  ctx.stroke();

  // Platforms
  for (let i = 0; i < platforms.length; i++) {
    const pl = platforms[i];
    ctx.fillStyle = "rgba(51, 65, 85, 0.95)";
    ctx.fillRect(pl.x, pl.y, pl.w, pl.h);
    ctx.fillStyle = "rgba(94, 234, 212, 0.45)";
    ctx.fillRect(pl.x, pl.y, pl.w, 3);
  }

  const stageProgress = world.stageElapsedMs / Math.max(1, getStage(world.stageIndex).durationMs);
  if (world.chests === 0 && stageProgress >= 0.42 && stageProgress <= 0.78) {
    const chestX = width * 0.7;
    const chestY = floorY - 23;
    const chestImg = sprite("ui/attendance/event-chest.png");
    ctx.save();
    if (chestImg) {
      const bob = Math.sin(world.animClock * 3) * 2;
      ctx.shadowColor = "#fbbf24"; ctx.shadowBlur = 14;
      ctx.drawImage(chestImg, chestX - 22, chestY - 24 + bob, 44, 44);
    } else {
      ctx.fillStyle = "#92400e";
      ctx.strokeStyle = "#fde68a";
      ctx.lineWidth = 3;
      ctx.fillRect(chestX - 21, chestY - 17, 42, 27);
      ctx.strokeRect(chestX - 21, chestY - 17, 42, 27);
    }
    ctx.fillStyle = "#fbbf24";
    ctx.font = "700 11px Sunflower, sans-serif";
    ctx.fillText("재료 상자", chestX - 27, chestY - 30);
    ctx.restore();
  }

  if (world.lastCutMs > 0 && world.lastCut) {
    ctx.save();
    const label = world.lastCut === "reflect" ? "되쏘기!" : world.lastCut === "ult" ? "화살비" : "처치";
    ctx.globalAlpha = Math.min(1, world.lastCutMs / 300);
    ctx.fillStyle = world.lastCut === "reflect" ? "#fde68a" : world.lastCut === "ult" ? "#f8fafc" : "#67e8f9";
    ctx.font = `700 ${world.lastCut === "ult" ? 34 : 16}px Sunflower, sans-serif`;
    ctx.textAlign = "center";
    // 화살비는 화면 전체의 사건이라 가운데 위에 — 주인공 머리 위에 두면 "처치 ×N" 과 겹친다 (2026-10-01 캡처)
    if (world.lastCut === "ult") { ctx.shadowColor = "#fbbf24"; ctx.shadowBlur = 14; ctx.fillText(label, width * 0.5, height * 0.4); }
    else ctx.fillText(label, world.player.x, world.player.y - 46);
    ctx.restore();
  }
  if (world.ultFlashMs > 0) {
    // 화살비 — 섬광 위로 하늘에서 화살이 쏟아진다. 난수 없이 칸마다 위상을 다르게 (연출은 Math.random 을 안 쓴다)
    const t = 1 - world.ultFlashMs / 600;
    ctx.save();
    ctx.globalAlpha = Math.min(0.45, (1 - t) * 0.45);
    ctx.fillStyle = "#fef3c7";
    ctx.fillRect(0, 0, width, height);
    ctx.globalAlpha = Math.min(1, (1 - t) * 1.6);
    ctx.strokeStyle = "#fde68a"; ctx.lineWidth = 2; ctx.lineCap = "round";
    ctx.shadowColor = "#fbbf24"; ctx.shadowBlur = 6;
    const cols = 11;
    for (let i = 0; i < cols; i += 1) {
      const phase = ((i * 7919) % 97) / 97;
      const x = (i + 0.5) * (width / cols) + Math.sin(i * 1.7) * 9;
      const y = -40 + (height + 80) * Math.min(1, t * 1.4 + phase * 0.35);
      ctx.beginPath(); ctx.moveTo(x + 6, y - 42); ctx.lineTo(x, y); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x - 4, y - 7); ctx.lineTo(x, y); ctx.lineTo(x + 5, y - 6); ctx.stroke();
    }
    ctx.restore();
  }

  drawBarrier(ctx, world);
  drawFades(ctx, world);
  for (let i = 0; i < arrows.length; i++) {
    if (arrows[i].active) drawArrow(ctx, arrows[i]);
  }
  drawWeakMarks(ctx, world);

  // 베기 파편 — 두 토막·불꽃·검광. 화살 뒤, 드롭 앞
  for (const d of world.slashDebris) {
    if (!d.active) continue;
    const life = Math.max(0, d.lifeMs / d.maxLifeMs);
    ctx.save();
    ctx.translate(d.x, d.y);
    ctx.rotate(d.angle);
    if (d.kind === "streak") {
      ctx.globalAlpha = life;
      ctx.strokeStyle = d.color; ctx.lineWidth = 3 * life + 1; ctx.lineCap = "round";
      ctx.shadowColor = d.color; ctx.shadowBlur = 12;
      const l = d.len * (1 + (1 - life) * 0.9);
      ctx.beginPath(); ctx.moveTo(-l, 0); ctx.lineTo(l, 0); ctx.stroke();
    } else if (d.kind === "spark") {
      ctx.globalAlpha = life;
      ctx.fillStyle = d.color; ctx.shadowColor = d.color; ctx.shadowBlur = 8;
      drawLeafShape(ctx, 0, 0, Math.max(0.6, d.len * 0.75 * life), 0);   // 베기 파편도 잎 조각
    } else {
      ctx.globalAlpha = Math.min(1, life * 1.6);
      ctx.strokeStyle = d.color; ctx.fillStyle = d.color; ctx.lineWidth = 2.2; ctx.lineCap = "round";
      ctx.shadowColor = d.color; ctx.shadowBlur = 6;
      const h = d.len * 0.5;
      ctx.beginPath(); ctx.moveTo(-h, 0); ctx.lineTo(h, 0); ctx.stroke();
      if (d.kind === "tip") {
        // 촉 토막: 끝에 화살촉
        ctx.beginPath(); ctx.moveTo(h, 0); ctx.lineTo(h - 8, 4); ctx.lineTo(h - 8, -4); ctx.closePath(); ctx.fill();
      } else {
        // 깃 토막: 끝에 깃
        ctx.beginPath(); ctx.moveTo(-h, 0); ctx.lineTo(-h + 6, 5); ctx.moveTo(-h, 0); ctx.lineTo(-h + 6, -5); ctx.stroke();
      }
      // 잘린 단면 — 흰 점
      ctx.fillStyle = "#f8fafc"; ctx.beginPath(); ctx.arc(d.kind === "tip" ? -h : h, 0, 1.8, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  for (const drop of world.slashDrops) {
    if (!drop.active) continue;
    const color = drop.kind === "rune" ? "#f472b6" : drop.kind === "core" ? "#facc15" : "#67e8f9";
    ctx.save();
    ctx.translate(drop.x, drop.y);
    ctx.rotate(world.animClock * 2.4);
    ctx.fillStyle = color;
    ctx.strokeStyle = "#f8fafc";
    ctx.lineWidth = 2;
    ctx.shadowColor = color;
    ctx.shadowBlur = 16;
    ctx.beginPath();
    if (drop.kind === "edge") {
      ctx.moveTo(0, -13); ctx.lineTo(6, 5); ctx.lineTo(0, 12); ctx.lineTo(-6, 5);
    } else {
      ctx.moveTo(0, -11); ctx.lineTo(10, 0); ctx.lineTo(0, 11); ctx.lineTo(-10, 0);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  for (const fx of world.slashHitFx) {
    if (!fx.active) continue;
    const alpha = Math.max(0, fx.lifeMs / fx.maxLifeMs);
    const pop = 1 + (1 - alpha) * 0.35;
    ctx.save();
    ctx.translate(fx.x, fx.y);
    ctx.scale(pop, pop);
    ctx.globalAlpha = alpha;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    // 에너지 등급별 색: 낮음(시안) → 중간(보라) → 높음(주황). 치명은 금-적 + CRIT 라벨
    const tier = fx.energy >= 0.66 ? 2 : fx.energy >= 0.36 ? 1 : 0;
    const midColor = fx.boss ? "#fde047" : fx.crit ? "#fde68a" : tier === 2 ? "#fb923c" : tier === 1 ? "#a78bfa" : "#67e8f9";
    const lowColor = fx.boss ? "#fb7185" : fx.crit ? "#f97316" : tier === 2 ? "#ef4444" : tier === 1 ? "#7c3aed" : "#0ea5e9";
    const size = fx.boss ? 30 : fx.crit ? 28 : 20 + tier * 2;
    ctx.font = `italic 700 ${size}px Sunflower, sans-serif`;
    ctx.lineWidth = fx.boss || fx.crit ? 7 : 5;
    ctx.strokeStyle = fx.crit ? "#7c2d12" : "#3b0764";
    ctx.shadowColor = fx.crit ? "#fbbf24" : midColor;
    ctx.shadowBlur = fx.crit ? 22 : 16;
    ctx.strokeText(String(fx.value), 0, 0);
    const grad = ctx.createLinearGradient(0, -18, 0, 14);
    grad.addColorStop(0, "#ffffff");
    grad.addColorStop(0.45, midColor);
    grad.addColorStop(1, lowColor);
    ctx.fillStyle = grad;
    ctx.fillText(String(fx.value), 0, 0);
    if (fx.crit) {
      ctx.font = "italic 700 11px Sunflower, sans-serif";
      ctx.lineWidth = 3;
      ctx.strokeText("CRITICAL", 0, -size * 0.78);
      ctx.fillStyle = "#fef3c7";
      ctx.fillText("CRITICAL", 0, -size * 0.78);
    } else if (tier === 2 && !fx.boss) {
      ctx.font = "700 9px Sunflower, sans-serif";
      ctx.lineWidth = 3;
      ctx.strokeText("HIGH ENERGY", 0, -size * 0.8);
      ctx.fillStyle = "#ffedd5";
      ctx.fillText("HIGH ENERGY", 0, -size * 0.8);
    }
    ctx.restore();
  }

  drawFocusSlow(ctx, world);

  if (world.bossSpawned && !world.bossDefeated) {
    const barW = Math.min(280, width - world.safeLeft - world.safeRight - 36);
    const barX = (width - barW) * 0.5;
    // HUD 왼쪽 열(제목·점수·HP·위험도·레벨·진행바)과 가운데 안내 배너(BOSS · 패턴, ~262px) 아래 (2026-09-29 · 10-01 캡처)
    const barY = world.safeTop + BOSS_BAR_TOP;
    const ratio = world.bossMaxCuts > 0 ? world.bossCutsLeft / world.bossMaxCuts : 0;
    ctx.save();
    ctx.fillStyle = "rgba(15,23,42,.9)";
    ctx.strokeStyle = "#fbbf24";
    ctx.lineWidth = 2;
    ctx.fillRect(barX, barY, barW, 25);
    ctx.strokeRect(barX, barY, barW, 25);
    ctx.fillStyle = "#ef4444";
    ctx.fillRect(barX + 3, barY + 3, (barW - 6) * ratio, 19);
    ctx.fillStyle = "#fff";
    ctx.font = "700 11px Sunflower, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(`${getStage(world.stageIndex).bossName} · 남은 처치 ${world.bossCutsLeft}/${world.bossMaxCuts}${world.bossWeak ? ` · 약점 ${ELEMENT_LABEL[world.bossWeak]}` : ""}`, width * 0.5, barY + 17);
    // 약점 무기 색 점 — 글자 색만으로는 못 알아본다
    if (world.bossWeak) { ctx.fillStyle = ELEMENT_COLOR[world.bossWeak]; ctx.beginPath(); ctx.arc(barX + barW - 10, barY + 12.5, 5, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
  }

  drawSkillShots(ctx, world);
  drawSupportAlly(ctx, world);   // 동료 출격 — 주인공 뒤(주인공이 위에 겹친다)
  drawStickman(ctx, world);
  drawJuice(ctx, world);
  drawCoinPops(ctx, world);
  drawSlashGauge(ctx, world);

  // 일제 사격·되쏘기는 없다 (2026-10-01) — 수동 동작의 연출 블록을 뺐다

}

