#!/usr/bin/env node
/**
 * 실사 사냥터 배경 자르기 (2026-12-07, 그림체 '실사') — art-gen/blender/real_field.py 가 구운 한 장(1440×2236)을
 *   public/titans/backgrounds-real/<지역>.webp      위 984 줄(하늘 · 먼 풍경) 1440×984
 *   public/titans/backgrounds-real/ground-<지역>.webp  아래 1252 줄(바닥) → 1024×890
 * 로 자른다. 바닥은 1440:1252 비율을 지켜야 한다 — 게임이 하늘(위 44%) · 바닥(아래 56%)을 따로 cover 로 까는데,
 * 이 비율이면 두 장이 늘 같은 배율로 늘어나 이음매가 이어진다(ui/realMode.css).
 *   node scripts/assemble-real-field.mjs [meadow forest ruins volcano abyss]
 * 다 자른 뒤 node scripts/make-real-manifest.mjs 로 목록을 다시 쓴다.
 */
import sharp from "sharp";
import { existsSync, mkdirSync, statSync } from "node:fs";

const SRC = "art-gen/out/real-field", OUT = "public/titans/backgrounds-real", SKY = 984;
const areas = process.argv.slice(2).length ? process.argv.slice(2) : ["meadow", "forest", "ruins", "volcano", "abyss"];
mkdirSync(OUT, { recursive: true });
for (const a of areas) {
  const src = `${SRC}/${a}.png`;
  if (!existsSync(src)) { console.log("없음", src); continue; }
  const { width: w, height: h } = await sharp(src).metadata();
  if (w !== 1440 || h !== SKY + 1252) throw new Error(`${src} 크기 ${w}×${h} — 1440×${SKY + 1252} 여야 이음매가 맞는다`);
  await sharp(src).extract({ left: 0, top: 0, width: w, height: SKY }).webp({ quality: 80 }).toFile(`${OUT}/${a}.webp`);
  await sharp(src).extract({ left: 0, top: SKY, width: w, height: h - SKY }).resize(1024, 890).webp({ quality: 80 }).toFile(`${OUT}/ground-${a}.webp`);
  const kb = (f) => Math.round(statSync(`${OUT}/${f}`).size / 1024);
  console.log(a, `하늘 ${kb(`${a}.webp`)}KB · 바닥 ${kb(`ground-${a}.webp`)}KB`);
}
