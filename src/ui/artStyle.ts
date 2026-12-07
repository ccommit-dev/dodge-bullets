/**
 * 그림체 선택 (2026-11-17, /goal ③ "도트") — 셀(기본) · 도트 · 실사(2026-12-07, 사용자 "실사버전" → "그림체 선택지로 추가").
 * 실사는 털 · 사진 질감으로 다시 구운 그림(public/titans/*-real)을 쓰고, 목록(realAssets.ts)에 없는 칸은 지금 그림 그대로 — 다 못 채운 갈래가 있어도 깨지지 않는다.
 * 도트는 같은 3D 리그를 낮은 해상도 · 픽셀마다 한 점으로 렌더한 시트(public/titans/anim-px · gear-px)와 픽셀화한 배경(backgrounds-px)을 쓴다.
 * 경로는 assetUrl 한 곳에서 바꾼다(asset.ts) — 시트 · 무기 · 입는 파츠 · 사냥터 배경. 화면에 맞춰 키울 때는 image-rendering: pixelated(ui/pixelMode.css).
 * 기기마다의 편의 값이라 localStorage 에 둔다(못 읽으면 셀). 바꾸면 다시 불러온다 — 미리 읽어 둔 그림 · 캔버스가 섞이지 않게.
 */
import { REAL_ASSETS } from "./realAssets";

export type ArtStyle = "cel" | "pixel" | "real";
const KEY = "dodgebullets:art-style";

let cached: ArtStyle | null = null;
export function getArtStyle(): ArtStyle {
  if (cached) return cached;
  let v: string | null = null;
  try { v = typeof localStorage !== "undefined" ? localStorage.getItem(KEY) : null; } catch { v = null; }
  cached = v === "pixel" ? "pixel" : v === "real" && REAL_ASSETS.size > 0 ? "real" : "cel";
  return cached;
}
export function isPixelArt(): boolean { return getArtStyle() === "pixel"; }
export function isRealArt(): boolean { return getArtStyle() === "real"; }
/** 실사 그림이 한 장이라도 있나 — 없으면 설정에 실사 칸을 내지 않는다 */
export function hasRealArt(): boolean { return REAL_ASSETS.size > 0; }
/** 설정 단추가 넘기는 다음 그림체 — 셀 → 실사(있으면) → 도트 → 셀 */
export function nextArtStyle(s: ArtStyle = getArtStyle()): ArtStyle { return s === "cel" ? (hasRealArt() ? "real" : "pixel") : s === "real" ? "pixel" : "cel"; }
export const ART_STYLE_LABEL: Record<ArtStyle, string> = { cel: "셀", pixel: "도트", real: "실사" };

export function setArtStyle(style: ArtStyle, reload = true): void {
  try { localStorage.setItem(KEY, style); } catch { /* 저장 못 하면 이번만 */ }
  cached = style;
  applyArtStyleClass();
  if (reload && typeof location !== "undefined") location.reload();
}

/** html.art-pixel · art-real — 첫 그리기 전에 부른다(main) */
export function applyArtStyleClass(): void {
  if (typeof document === "undefined") return;
  document.documentElement.classList.toggle("art-pixel", isPixelArt());
  document.documentElement.classList.toggle("art-real", isRealArt());
}

/** 도트 그림이 있는 경로 → 도트 경로 (없는 경로는 그대로) */
const PIXEL_PATHS: [RegExp, string][] = [
  [/^titans\/anim\/(allies|monsters|monsters-hd|hero|hero-gear)\//, "titans/anim-px/$1/"],
  [/^titans\/gear\/(skins\/[\w-]+\/)?(weapon|spear|bow|staff)-(\d)\.png$/, "titans/gear-px/$1$2-$3.png"],
  [/^titans\/backgrounds\//, "titans/backgrounds-px/"],
  [/^titans\/mounts\//, "titans/mounts-px/"],   // 탈것 아이콘(장비창) — scripts/make-mount-icons.mjs
];
/** 실사 그림이 있는 경로 → 실사 경로 — 목록에 있을 때만 */
const REAL_PATHS: [RegExp, string][] = [
  [/^titans\/anim\//, "titans/anim-real/"],
  [/^titans\/backgrounds\//, "titans/backgrounds-real/"],
  [/^titans\/mounts\//, "titans/mounts-real/"],
  [/^titans\/relics\//, "titans/relics-real/"],
  [/^titans\/gear\//, "titans/gear-real/"],
  [/^titans\/generated\//, "titans/generated-real/"],
];
export function realPath(path: string): string {
  for (const [re, to] of REAL_PATHS) {
    if (!re.test(path)) continue;
    const p = path.replace(re, to);
    return REAL_ASSETS.has(p) ? p : path;
  }
  return path;
}
/** 지금 그림체의 경로 — 도트 · 실사 그림이 있으면 그쪽(이름은 예전 그대로 pixelPath, asset.ts 한 곳에서 부른다) */
export function pixelPath(path: string): string {
  if (isRealArt()) return realPath(path);
  if (!isPixelArt()) return path;
  if (/\/hero-portrait\.webp$/.test(path)) return path;   // 초상은 셀 그림 그대로(아이콘 칸)
  for (const [re, to] of PIXEL_PATHS) if (re.test(path)) return path.replace(re, to);
  return path;
}
