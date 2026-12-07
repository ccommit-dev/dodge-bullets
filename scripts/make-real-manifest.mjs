#!/usr/bin/env node
/**
 * 실사 그림체 목록 (2026-12-07, 사용자: "실사버전" → "그림체 선택지로 추가") — public/titans 아래 *-real 폴더에 있는 파일을 모아
 * src/ui/realAssets.ts 에 적는다. ui/artStyle 이 실사 그림체일 때 이 목록에 있는 경로만 실사로 바꾸고, 없는 칸은 지금 그림(셀)을 쓴다 —
 * 다 못 채운 갈래(몬스터 등)가 있어도 화면이 깨지지 않게.
 *   node scripts/make-real-manifest.mjs
 * 실사 폴더 ↔ 원래 폴더: anim-real ↔ anim · backgrounds-real ↔ backgrounds · mounts-real ↔ mounts · relics-real ↔ relics · gear-real ↔ gear
 */
import { existsSync, readdirSync, statSync, writeFileSync } from "node:fs";

const ROOT = "public/titans", out = [];
function walk(dir, rel) {
  for (const f of readdirSync(dir)) {
    const p = `${dir}/${f}`, r = rel ? `${rel}/${f}` : f;
    if (statSync(p).isDirectory()) walk(p, r);
    else if (/\.(webp|png)$/.test(f)) out.push(r);
  }
}
for (const d of readdirSync(ROOT)) {
  if (!/-real$/.test(d) || !statSync(`${ROOT}/${d}`).isDirectory()) continue;
  walk(`${ROOT}/${d}`, `titans/${d}`);
}
out.sort();
writeFileSync("src/ui/realAssets.ts", `/** 실사 그림이 있는 경로 — scripts/make-real-manifest.mjs 가 쓴다(손대지 말 것). 없는 칸은 지금 그림을 쓴다 */
export const REAL_ASSETS: ReadonlySet<string> = new Set<string>(${JSON.stringify(out, null, 0).replace(/","/g, '",\n  "').replace(/^\["/, '[\n  "').replace(/"\]$/, '",\n]')});
`);
console.log("real assets", out.length, existsSync(ROOT) ? "" : "(public/titans 없음)");
