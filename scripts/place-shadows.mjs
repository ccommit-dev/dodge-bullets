/**
 * 랭크 시험 그림자 상대 초상 배치 — 지금 동료 전투 시트(public/titans/anim/allies/<동료>.webp)의 대기 첫 칸 → public/titans/generated/shadow/<직업>.png (트림).
 *   node scripts/place-shadows.mjs
 * 화면에서는 어두운 보라 톤(그림자)으로 표시된다 — events/shadowArena.ts shadowPortrait() · idle.css .shadow-portrait.
 * 2026-12-10: 10월 SDXL 보라 비버(art-gen/out/char-shadow-*)가 동료 그림 교체 뒤에도 남아 있었다 — 직업에 맞는 무기를 든 지금 동료로 바꾼다.
 * 그림자 상대는 적이라 왼쪽을 본다(동료 시트는 오른쪽) — 좌우를 뒤집는다.
 */
import { mkdirSync } from "node:fs";
import sharp from "sharp";

const COLS = 8, ROWS = 4;   // art-gen/anim-layout.json ally — SpriteArt ALLY_LAYOUT_COLS · ROWS
/** 직업 명사(shadowArena PORTRAIT) → 그 무기를 든 동료 */
const MAP = { swordsman: "storm", tracker: "gugu", ascetic: "sage", gatekeeper: "haha", wanderer: "toto", executor: "titan", observer: "tide", blacksmith: "anvil" };
mkdirSync("public/titans/generated/shadow", { recursive: true });
for (const [job, ally] of Object.entries(MAP)) {
  const src = `public/titans/anim/allies/${ally}.webp`;
  const { width, height } = await sharp(src).metadata();
  const cell = await sharp(src).extract({ left: 0, top: 0, width: Math.floor(width / COLS), height: Math.floor(height / ROWS) }).png().toBuffer();
  const trimmed = await sharp(cell).trim({ threshold: 1 }).png().toBuffer();
  await sharp(trimmed).flop().extend({ top: 4, bottom: 4, left: 4, right: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } }).png({ compressionLevel: 9 }).toFile(`public/titans/generated/shadow/${job}.png`);
  console.log("placed", job, "←", ally);
}
