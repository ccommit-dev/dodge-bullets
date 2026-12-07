import { silverFromOld } from "./economy/units";
import { gearTierOfEnhance } from "./equipment/parts";
import { setSkillDockLeft, skillDockLeft } from "./ui/skillDockPref";
import { fullscreenMode, isFullscreen, toggleFullscreen } from "./ui/fullscreen";
import { bootsTierOf, chestTierOf, helmetTierOf, shieldTierOf, weaponTierOf } from "./equipment/anchors";
import { preloadStageBackgrounds, preloadStageSprites, STAGE_BACKGROUNDS, stageBossArt, takeDrawnMonsters } from "./game/draw";
import { bestiaryThumb } from "./titans/bestiary";
import { NAMES } from "./ui/names";
import { ladderOpen } from "./progression/ladder";
import { QA_BUILD, QA_GEMS_AMOUNT, QA_GEMS_KEY, QA_MODE_KEY, QA_PROFILE_KEY, TEST_PHASE_KEY, freshProfileActive, profileHash, qaGemsEnabled, qaUnlockAll } from "./progression/storage";
import { qaUnlockOpen, setQaUnlockOpen, subscribeQaUnlock } from "./progression/qaUnlock";
import { Suspense, lazy, useCallback, useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import "./App.css";
import "./idle.css";
import "./weight.css";
import "./unify.css";   // 2026-10-14 UI 통일(글꼴·남색 판·글자 잘림)
import "./gacha-fx.css";   // 2026-10-16 뽑기 빛·폭죽 (원래 연출 위에 덧댐 — gacha-cute 재설계는 되돌렸다)
import "./anim-plus.css";   // 2026-10-15 동료·몬스터 애니메이션 보강
import "./sprite-anim.css";   // 2026-10-19 애니메이션 2판 — 칸 시트가 동작을 갖고, 겹치던 CSS 흔들기는 끈다
import "./fx-sprites.css";   // 2026-10-16 무기·스킬 이펙트 스프라이트(Blender)
import "./ui-polish.css";   // 2026-10-21 단순화 · 상점 판 · 자동 강화 — 반드시 마지막(아래 hunt-motion 은 사냥터 움직임만)
import "./hunt-motion.css";   // 2026-10-28 몬스터 쓰러짐 · 무기별 공격 · 다가가 싸우기 — hit-a/b 의 !important 를 이겨야 해서 맨 뒤
import "./ui/tiers.css";   // 2026-11-04 등급이 한눈에 — 동료 · 스킬 · 유물 틀 · 이름표 · 시전 폭발
import "./game/expeditionHud.css";   // 2026-11-06 원정 전투 2판 — 한 줄 상단바 · 무기 업그레이드 카드 (옛 알약 규칙을 덮어 맨 뒤)
import "./ui/clarity.css";   // 2026-11-10 단순 명료 층 — 색 셋 · 단추 하나 · 겹친 판 정리 (맨 뒤)
import "./ui/focus2.css";   // 2026-11-16 집중 정리 2판 — 성문 방어 위로 · 설정 톱니 · 지갑 은화 · 상점 구매 추천 (clarity 뒤)
import "./ui/allyShowcase.css";   // 2026-11-16 상위 동료 갖고 싶게 — 전장 몸집 · 시그니처 큰 폭발 · 전설 이상 컷인 · 뽑기 새 동료 소개 (맨 뒤)
import "./ui/upgradeGlow.css";   // 2026-11-17 강화가 눈에 보이게 — 무기 단계 빛 · 세트 파츠 강화 빛 (맨 뒤)
import "./ui/gearRunes.css";   // 2026-11-17 세트 파츠 룬 홈 — 홈 세 칸 · 후보 세 장 · 공명 빛 (맨 뒤)
import "./ui/huntFocus.css";   // 2026-11-17 사냥 화면 집중 — 큰 무대 · 얇은 HUD 띠 · 성장 판 서랍 · 캐릭터 1.5배 (맨 뒤)
import "./ui/pixelMode.css";   // 2026-11-17 도트 그림체 — html.art-pixel 일 때 시트 · 배경을 번지지 않게 (맨 뒤)
import "./ui/realMode.css";   // 2026-12-07 실사 그림체 — html.art-real 일 때 사냥터 하늘 · 바닥 사진의 이음매를 잇는다
import "./ui/card-grid.css";   // 2026-11-18 카드 격자 · 출전 무대 — 등급색 정사각 카드 · 받침대 위 동료 · 오두막 무대 배경 (맨 뒤)
import "./ui/skill-grid.css";   // 2026-11-18 스킬 탭 단순화 1판 — 3열 아이콘 판 · 접힌 판엔 이름 · Lv · 장착 · 카드 · 단추 하나 (맨 뒤)
import "./ui/codexCompact.css";   // 2026-11-19 도감 촘촘하게 — 4열 · 꽉 찬 등급 타일 · 캐릭터 5장 초상 · 펫 · 칭호 (맨 뒤)
import "./ui/blueTheme.css";   // 2026-11-20 파란 그림결 판 — 남색 테 · 파란 띠 · 노란 고른 칸 · 연한 하늘 시트 몸 (장비창 · 동료 · 뽑기 판보다 앞)
import "./ui/costumes.css";   // 2026-11-19 동물 옷 스킨 — 옷을 입으면 투구 · 갑옷 · 견갑 그림은 옷 아래로
import "./ui/equipBlue.css";   // 2026-11-20 장비창 3판 — 파란 무대 · 꽉 찬 등급 타일 · 가방 5열 (맨 뒤)
import "./ui/allyStage.css";   // 2026-11-20 동료 목록 = 파란 무대 · 남색 판 4열 카드 · 큰 노란 출전 단추 (맨 뒤)
import "./ui/perkBlue.css";   // 2026-11-20 성문 방어 레벨 업 카드 2판 — 남색 카드 · 하늘 그림 판 · NEW 꼬리표 (맨 뒤)
import "./ui/gachaBanner.css";   // 2026-11-20 동료 뽑기 배너 2판 — 자홍 점무늬 판 · 노란 리본 · 빛살 · 1회 노랑/10회 초록 (맨 뒤)
import "./ui/glowTiles.css";   // 2026-11-23 스킬 · 퀘스트 빛 판 아이콘 — 어두운 정사각 판 · 속성색 빛 (맨 뒤)
import "./ui/forgeTidy.css";   // 2026-11-23 대장간 무대 정리 — 무대 높이 180~230px · 그림 60% (맨 뒤)
import "./ui/mypageTidy.css";   // 2026-11-23 마이페이지 — 초상 칸 채우기 · 잠긴 캐릭터 색 · 배지 스티커 그림 (맨 뒤)
import "./ui/iconUnify.css";   // 2026-11-23 그림결 통일 — 빛 판 · 이벤트 상점 그림 틀에 스티커와 같은 남색 테 (맨 뒤)
import "./ui/huntTidy.css";   // 2026-11-23 사냥터 읽기 — 피해 숫자 16px · 남색 외곽 · 치명 버프 빛 은은하게 (맨 뒤)
import "./ui/dodgeForgeBlue.css";   // 2026-11-23 성문 방어 출발 화면 · 대장간 = 파란 그림결 — 남색 판 · 흰 칸 남색 테 · 칸 얼굴 (맨 뒤)
import "./ui/medalTiles.css";   // 2026-11-30 스킬 · 퀘스트 칸 = 남색 메달(빛 판 네모 바탕 걷어냄) (맨 뒤)
import { haptic } from "./ui/haptics";
import { subscribeAppVisibility } from "./ui/appLifecycle";
import { assetUrl } from "./asset";
import { ART_STYLE_LABEL, getArtStyle, isPixelArt, nextArtStyle, setArtStyle } from "./ui/artStyle";
// 번들 분할: 비트·대장간·마이페이지·이벤트 센터는 첫 화면(사냥터)에 필요 없다 — 동적 import로 분리
import { installChunkReload, withChunkReload } from "./ui/chunkReload";
import { setBgmScene } from "./ui/bgm";
import { GameGuide, guideSeen, isNewPlayer, markGuideSeen } from "./ui/GameGuide";
import { LazyBoundary } from "./ui/LazyBoundary";
installChunkReload();
const BeatGame = lazy(() => withChunkReload(() => import("./BeatGame")).then((m) => ({ default: m.BeatGame })));
const ForgeGame = lazy(() => withChunkReload(() => import("./ForgeGame")).then((m) => ({ default: m.ForgeGame })));
import { TitansGame } from "./TitansGame";
const CharacterStatus = lazy(() => withChunkReload(() => import("./CharacterStatus")).then((m) => ({ default: m.CharacterStatus })));
import { AttendanceModal, readAttendanceClaimedToday, readAttendanceDone } from "./AttendanceModal";
import { TOWER_DAILY_TICKETS, TOWER_TICKET_SEALS, buyTowerTicketWithSeals, consumeTowerTicket, refillTowerTickets } from "./game/towerTickets";
import { SWEEP_MULTIPLIERS, applySweep, canSweep, sweepBudget, sweepStageIndex, sweepsLeft, type SweepMultiplier, type SweepReward } from "./game/sweep";
import { MERCHANT_SEALS, applyDayChoice, dayEventFor, type DayEvent, type DayEventChoice } from "./game/dayEvents";
import { TALENT_EFFECT, hasTalent } from "./forge/talents";
import { grantChest } from "./economy/chests";
const EventCenter = lazy(() => withChunkReload(() => import("./EventCenter")).then((m) => ({ default: m.EventCenter })));
import { combatPower, emptyCharacterProgress, type CharacterProgress, type ShoulderId } from "./progression/model";
import { renderShareCard, shareCard } from "./ui/shareCard";
import { WalletBar } from "./ui/WalletBar";
import { appWidth } from "./ui/webFrame";
import { ORIENTATION_LABEL, applyOrientation, loadOrientationPref, saveOrientationPref, type OrientationPref } from "./ui/orientation";
import { shareCardExtras } from "./ui/shareCardData";
import { applyLowFx, frameMonitor, lowFxOn, setLowFx } from "./ui/perfMode";
import { governorEnabled, isSafeBoot, maxCanvasScale, scaleGovernor } from "./ui/perfGovernor";
import { TITLES, WEAPON_SKINS, weaponSkinIcon } from "./economy/gemCatalog";
import { weaponHuntLevel, weaponIconPath } from "./titans/weapons";
import { CREDIT_LICENSE, SKETCHFAB_CREDITS } from "./ui/credits";
import { sheetFor } from "./titans/anim";
import { dodgeClearReward } from "./progression/balance";
import { HUNTING_AREAS, formatGold } from "./titans/model";
import { TREASURE_DAILY, spendTreasureRun, treasureBonusGold, treasureRunsToday } from "./game/treasureRuns";
import { loadTitansSave } from "./titans/storage";
import { ALLY_ELEMENT, ALLY_RARITY, effectiveStars, randomOwnedAlly } from "./titans/allies";
import { HEROES } from "./titans/model";
import { ALLY_SKINS } from "./titans/skins";
import { hasAllyAnim } from "./titans/spriteAnim";
import { makeSupportAlly } from "./game/supportAlly";
import { sfxAreaUnlock, sfxTowerFloor, sfxTowerMilestone } from "./ui/sfx";
import { AreaUnlockBanner } from "./AreaUnlockBanner";
import { IdleQaPanel } from "./dev/IdleQaPanel";
import { bindAndroidBackButton, exitAppNative, isNativePlatform, requestReviewOnce } from "./game/native";
import { detectPaymentEnvironment, setPaymentEnvironment } from "./payments/environment";
import { reconcileStore } from "./payments/reconcile";
import { barrierRatio, starsForClear } from "./game/barrierLife";
import { TUNING, syncBarrierLives } from "./game/arrows";
import { primeRewardedAds } from "./ads/rewarded";
import { SaveBackupModal } from "./SaveBackupModal";
import { copyToClipboard } from "./game/backup";
import { errorLogCount, serializeErrorLog } from "./game/errlog";
import { ContentIcon } from "./ui/ContentIcon";
import {
  grantCharacterReward,
  loadCharacterProgress,
  migrateLegacyProgress,
  updateCharacterProgress,
} from "./progression/storage";
import { activeMomentOffers, MOMENT_OFFERS, momentTimeLeft, paidOffersUnlocked } from "./economy/momentOffers";
import { STORE_PRODUCTS } from "./economy/productCatalog";
import { claimGateFundTier, gemValueRatio, GATE_FUND_TOTAL_GEMS } from "./economy/gateFund";
import { paidStoreNote, paidStoreVisible, purchaseInFlight, purchaseProduct } from "./payments/store";
import { onStorePricesChanged, priceLabel, productOnSale } from "./payments/prices";
import { paymentEnvironment } from "./payments/environment";
import { subscribeAppVisibility as subscribeResume } from "./ui/appLifecycle";
import { drawFrame } from "./game/draw";
import {
  applyKeyDown,
  applyKeyUp,
  clearKeys,
  consumeActionEdges,
  createInputState,
  FOCUS_SLOW,
  setPointer,
  type InputState,
} from "./game/input";
import {
  derivedShopLevels,
  emptyShopLevels,
  mergeShopLevels,
  statsFromLevels,
} from "./game/shop";
import { createSoundController, loadSoundEnabled } from "./game/sound";
import { BRANCHES, CHAPTERS, PATTERN_LABEL, STAGES, STAGES_PER_CHAPTER, TOWER_START_INDEX, TOWER_UNLOCK_STAGE, areaOpenedByClear, branchOf, getStage, isBranchIndex, isLastStage, nextStageIndex, rewardDepth, stageTag, stageUnlocked, towerFloorOf, waveAt } from "./game/stages";
import { RouteMap, branchRewardLabel } from "./game/RouteMap";
import { addRelicSpare, grantRelicShards, relicMerged } from "./titans/relics";
import { RewardIcon, type RewardIconKind } from "./ui/RewardIcon";
import { track as trackEvent } from "./analytics/events";
import { bossPatternFor } from "./game/bossPatterns";
import { applyPerk, pickPerks, rarityOdds, RARITY_LABEL, type PerkDef, type PerkId } from "./game/perks";
import { basicCooldown, skillCooldown } from "./game/skillShots";
import { chipCost, chipModsOf, chipSlotsOpen, CHIP_MAX_LEVEL, type ChipId } from "./game/chips";
import {
  DAILIES, dailyClaimable, DAILY_BY_ID, PRIMED_MS, rolledDaily, SUPPLIES, SUPPLY_BY_ID, SUPPLY_MAX,
  type DailyId, type SupplyId,
} from "./game/expeditionOps";
import { applySkillLevels, collectionCooldownMul, LOADOUT_MAX, shardDrops, skillCost, SKILL_BY_ID, SKILL_MAX_LEVEL, skillUnlocked, type ExpeditionSkillId, type ExpeditionSkillLevels, type RangedWeaponId, type SkillWeaponId } from "./game/skills";
import { ELEMENT_COLOR, ELEMENT_LABEL, EXPEDITION_SKILLS, SKILL_TIER, skillLinked, WEAPON_BY_ID, weaponUnlocked, type Element as SkillElement } from "./game/skills";
import { SkillPanel } from "./game/SkillPanel";
import { consumeAdReward, rewardedAvailability, showRewarded } from "./ads/rewarded";
import { LockIcon } from "./ui/LockIcon";
import { VolumeSliders } from "./ui/VolumeSliders";
import {
  computeClearReward,
  loadCoins,
  loadHighScore,
  loadShopLevels,
  saveCoins,
  saveHighScore,
  saveShopLevels,
} from "./game/storage";
import {
  closeMiniApp,
  lockScreenForGame,
  normalizeInsets,
  readSafeInsets,
  resolveUserKey,
  subscribeSafeInsets,
  type SafeInsets,
} from "./game/toss";
import type { GameState, GameWorld, ShopLevels, ShopUpgradeId } from "./game/types";
import {
  applyStats,
  beginStage,
  createWorld,
  playerXRange,
  resetRun,
  resizeWorld,
  updateWorld,
  runXpToNext,
} from "./game/world";

// 테스트 모드 해금을 첫 그리기 전에 정한다 — 사냥터 카드·스킬 칸이 처음부터 같은 값을 본다 (progression/qaUnlock)
if (QA_BUILD) setQaUnlockOpen(qaUnlockAll());

function applyInsetsToWorld(world: GameWorld, insets: SafeInsets): void {
  world.safeTop = insets.top;
  world.safeRight = insets.right;
  world.safeBottom = insets.bottom;
  world.safeLeft = insets.left;
}

function clientToCanvas(canvas: HTMLCanvasElement, clientX: number, clientY: number) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((clientX - rect.left) / rect.width) * canvas.clientWidth,
    y: ((clientY - rect.top) / rect.height) * canvas.clientHeight,
  };
}

/** 지금 귀환하면 받는 코인 — 귀환 보상과 전투 HUD 코인 칸이 같은 식을 쓴다 (2026-11-06) */
function extractCoinValue(world: GameWorld, talents: CharacterProgress["talents"]): number {
  const stage = getStage(world.stageIndex);
  const survivalRatio = Math.min(1, world.stageElapsedMs / stage.durationMs);
  // 은화 ÷10 (2026-11-18) — 식은 옛 단위 그대로 두고 마지막에 나눈다(silverFromOld). 항마다 나누면 작은 항이 0 으로 잘렸다
  return silverFromOld(Math.max(20, Math.floor(stage.baseReward * survivalRatio * 0.72 + world.maxCombo * 2 + world.supplies * 2
    + world.enemyKills * 4 + world.perfectDodges * 6 + world.chests * 24) * world.coinBonusMul * (hasTalent(talents, "gold-digger") ? TALENT_EFFECT.goldDiggerCoinMul : 1)));   // coinBonusMul: 2택 사건 "통과" · 골드 디거 특성 (2026-10-13)
}

type AppMode = "profile" | "dodge" | "beat" | "forge" | "titans";
/** 성장 선택 아이콘 — 일반 카드는 기존 보상 아이콘 재사용 (게이지=스킬 오브 · HP=경험 오브) */
const PERK_ICON: Partial<Record<PerkId, RewardIconKind | "exp">> = { heal: "exp" };
/** 스킬을 바꾸는 카드는 그 스킬의 아이콘을 그대로 쓴다 — 무엇이 세지는지 한 눈에 보이게. basic 은 기본 사격(활) (2026-09-29) */
const PERK_SKILL_ICON: Partial<Record<PerkId, string>> = {
  learnFire: "fire", learnWater: "water", learnIce: "ice", learnEarth: "earth", learnBolt: "bolt",
  gauge: "ultimate",   // 화살비 게이지 카드는 화살비 아이콘
  damageUp: "basic", convertFire: "fire", convertWater: "water", convertIce: "ice", convertEarth: "earth", convertBolt: "bolt",
  shotExtra: "basic", quickdraw: "basic", shotPierce: "basic", arrowStorm: "basic", overdrive: "basic",
  evoBeam: "basic", evoSeeker: "basic",
  boltExtra: "bolt", waterMore: "water", fireWide: "fire", iceDeep: "ice", earthHeavy: "earth",
  chillHunt: "ice", chillBurst: "fire", evoCluster: "fire", evoPyre: "fire", evoShatter: "ice", evoLingering: "ice",
  // 새 스킬 무기 5종 카드 · 진화 8종 (2026-11-11) — 빠져 있으면 RewardIcon 이 빈 종류로 터져 레벨업 화면이 멈췄다
  windTwin: "wind", poisonDeep: "poison", holyMend: "holy", shadowMore: "shadow", meteorWide: "meteor",
  evoTide: "water", evoSplit: "water", evoQuake: "earth", evoBarrage: "earth", evoChain: "bolt", evoSmite: "bolt", evoCyclone: "wind", evoGale: "wind",
  evoCloud: "poison", evoVenom: "poison", evoSanctum: "holy", evoJudgment: "holy", evoSwarm: "shadow", evoAssassin: "shadow", evoShower: "meteor", evoTitan: "meteor",
};

const COMMUNITY_URL = import.meta.env.VITE_COMMUNITY_URL?.trim() ?? "";
/** 설정 메뉴에 보이는 빌드 표기 */
const BUILD_LABEL = "2026.10";
/** 사망 원인 → 다음 판을 위한 한 줄 (RETENTION G) */
/** 패배 팁 — 방어막을 마지막으로 깎은 쪽 기준 (방어막이 유일한 생명, 2026-10-02) */
const DEATH_TIPS: Record<string, string> = {
  homing: "달빛 늑대왕은 단단하고 방어막을 세게 두드립니다 — 보이면 먼저 떨구세요",
  explosive: "불씨 바위는 돔에 닿으면 터져 한 번에 크게 깎습니다 — 물살 작살(물화살)이 불을 끕니다",
  ricochet: "큰 바위는 느리지만 단단합니다 — 바위 투석기·독침 단궁이 큰 바위에 강합니다",
  fan: "자갈은 셋이 나란히 쏟아집니다 — 화염 석궁 폭발·그림자 표창으로 한꺼번에 부수세요",
  aimed: "뾰족 바위는 곧장 내리꽂힙니다 — 돔에 박히기 전에 떨구세요, 번개 창이 먼저 끊습니다",
  fragment: "대장을 깎으면 조각이 흩어져 돔을 두드립니다 — 화살비로 한 번에 지우세요",
  boss: "대장의 마력탄이 돔을 깎습니다 — 대장을 빨리 쓰러뜨릴수록 덜 맞습니다. 대장간에서 활·지팡이를 강화하거나 운석 낙하포·바위 투석기를 장착해 보세요",
  normal: "돌멩이가 돔에 쌓이면 조금씩 깎습니다 — 정비에서 스킬 무기를 올리고 4칸을 다 채워 보세요",
  barrier: "방어막이 깨지면 집니다 — 붙은 몬스터부터 떨구고, 성장 카드의 방어막 수리를 챙기세요",
};
const EXPEDITION_SHOULDERS: ShoulderId[] = ["scout", "shadow", "ogre", "dragon"];
/**
 * 원정 스탯 조립의 **유일한** 지점 — 파생(캐릭터 성장) → 견갑 → 영구 스킬 순으로 얹는다.
 * 세 호출부가 모두 이 함수를 지나므로 전투·시뮬·미리보기가 같은 값을 본다 (2026-09-28).
 */
/** 지금 강화할 수 있는 스킬이 하나라도 있나 — 탭의 "!" 배지 */
function EXPEDITION_SKILL_READY(p: CharacterProgress | null): boolean {
  if (!p) return false;
  return EXPEDITION_SKILLS.some((d) => {
    const lv = p.expeditionSkills[d.id] ?? 0;
    if (lv >= SKILL_MAX_LEVEL || !skillUnlocked(d, p.level, lv)) return false;
    const c = skillCost(d, lv + 1);
    return p.sharedCoins >= c.gold && (p.expeditionShards[d.id] ?? 0) >= c.shards && p.expeditionSeals >= c.seals;
  });
}

/**
 * 출격 적재 — 스탯 · 스킬 레벨 · 장착 무기를 **한 군데서** 월드에 싣는다 (2026-09-28).
 * 스탯만 넣고 스킬 레벨을 빠뜨리면 화면에는 Lv.10 인데 전투에서는 아무것도 쏘지 않는다.
 */
function loadLoadout(world: GameWorld, levels: ShopLevels, p: CharacterProgress) {
  const stats = statsWithShoulder(levels, p.equippedShoulder, p.expeditionSkills);
  // 이번 런에서 고른 카드를 다시 얹는다 — 스테이지가 넘어갈 때 여기를 지나며 상점 값으로
  // 덮이므로, 안 얹으면 "이번 런 동안 적용"이 스테이지 하나짜리 거짓말이 된다 (2026-09-28)
  // 칩은 랜덤이 아니라 고정 패시브 — 카드보다 먼저 얹는다
  world.chips = chipModsOf(p.expeditionChips, p.equippedChips, chipSlotsOpen(p.dodgeBestStage));
  // 수집 보너스 — 배너의 숫자가 실제로 걸린다
  world.collectionMul = collectionCooldownMul(p.expeditionSkills);
  stats.extraLives += world.chips.extraLives;
  const m = world.runMods;
  stats.moveSpeed *= m.moveSpeedMul;
  stats.dashCooldownMs *= m.dashCooldownMul;
  stats.slashLevel += m.slashLevelBonus;
  stats.extraLives += m.maxHpBonus;
  applyStats(world, stats);
  world.skillLevels = { ...p.expeditionSkills };
  // 기본 사격 = 대장간 활 단계 · 스킬 무기는 장착한 넷(2026-10-02)
  world.weaponForge = { ...p.expeditionWeaponForge };
  // 파츠 티어 (2026-10-12) — 사냥터와 같은 규칙: 투구 ← 견갑 강화, 가슴 ← 견갑 종류, 무기 ← 검 강화
  // 영구 특성 (forge/talents, 2026-10-13): 지식욕 런 XP · 황야 서바이벌 휴식 보너스
  world.runXpMul = hasTalent(p.talents, "scholar") ? TALENT_EFFECT.scholarRunXpMul : 1;
  world.evolutionPath = p.evolutionPath;   // 빌드 계열 → 카드 풀 가중 (perks.buildWeight)
  world.restBonus = hasTalent(p.talents, "survivor") ? TALENT_EFFECT.survivorRestBarrier - 0.2 : 0;
  // 파츠 그림 티어 = 예전 규칙과 대장간 장비 강화(equipment/parts) 중 높은 쪽 (2026-10-14)
  const ge = p.gearEnhance ?? { helmet: 0, armor: 0, gloves: 0, boots: 0 };
  const hi = (a: number, b: number) => Math.max(a, b) as 0 | 1 | 2 | 3;
  world.player.gear = { helmet: hi(helmetTierOf(p.armorLevel ?? 0), gearTierOfEnhance(ge.helmet)), armor: hi(chestTierOf(p.equippedShoulder), gearTierOfEnhance(ge.armor)), weapon: weaponTierOf(p.equippedWeaponLevel), shield: shieldTierOf(p.dodgeBestStage), gloves: gearTierOfEnhance(ge.gloves), boots: hi(bootsTierOf(p.towerBestFloor), gearTierOfEnhance(ge.boots)) };
  // 무기 4종 (2026-10-27) — 댐 방어전 무기 = 사냥터 장착 무기. 기본 사격 단계 = 그 무기의 단계(검은 대장간 0~15 → 0~20), 물리 스킬 배수도 장착 물리 무기의 단계
  const wk = p.equippedWeaponKind;
  const swordLv20 = Math.round((Math.min(15, p.equippedWeaponLevel) * 20) / 15);
  const physLv = wk === "sword" ? swordLv20 : wk === "spear" ? p.expeditionWeaponForge.spear : p.expeditionWeaponForge.bow;
  world.weaponForge = { ...p.expeditionWeaponForge, bow: physLv };
  world.basicLevel = wk === "sword" ? swordLv20 : p.expeditionWeaponForge[wk];
  world.loadout = p.expeditionLoadout.filter((id) => (p.expeditionSkills[id] ?? 0) > 0);
  // 테스트 모드에서 낀 잠긴 무기는 테스트 모드를 끄면 활로 쏜다 — 읽을 때만 바꾸고 저장은 그대로 (2026-10-16)
  const wdef = WEAPON_BY_ID[wk];
  world.rangedWeapon = wdef && !weaponUnlocked(wdef, p.dodgeBestStage) ? "sword" : wk;
  world.wornGear = p.equippedGear;
  // 손에 든 무기 그림(2026-11-23, 사용자: "댐방어전 애니메이션 어색") — 캔버스 선 그림 대신 사냥터와 같은 장비 그림 · 단계 · 외형
  { const kind = world.rangedWeapon, wl = weaponHuntLevel(kind, p.equippedWeaponLevel, p.expeditionWeaponForge);
    world.weaponArt = p.equippedWeaponSkin && WEAPON_SKINS[p.equippedWeaponSkin] ? weaponSkinIcon(p.equippedWeaponSkin, kind, wl) : weaponIconPath(kind, wl); }
  // 동료 출격 (game/supportAlly.ts, 2026-11-11) — 편성에 있는 동료만. 같은 동료면 판 중 타이머 · 자리를 그대로 둔다
  const sid = p.supportAlly && p.partyIds.includes(p.supportAlly) ? p.supportAlly : null;
  if (!sid) world.supportAlly = null;
  else {
    const fresh = makeSupportAlly(supportAllyDef(sid, p));
    const prev = world.supportAlly;
    world.supportAlly = prev && prev.id === sid ? { ...fresh, timer: prev.timer, x: prev.x, attackMs: prev.attackMs, shots: prev.shots } : fresh;
  }
  return stats;
}

/** 동료 출격에 쓸 동료 정보 — 이름 · 그림 시트(입힌 스킨) · 속성 · 등급 · 별 */
function supportAllyDef(id: string, p: CharacterProgress) {
  const skin = p.equippedAllySkins[id as keyof typeof p.equippedAllySkins];
  const sheet = skin && ALLY_SKINS[skin]?.ally === id && hasAllyAnim(skin) ? skin : id;
  const hid = id as keyof typeof ALLY_RARITY;
  return { id, name: HEROES.find((h) => h.id === id)?.name ?? id, sheetId: sheet, element: ALLY_ELEMENT[hid], rarity: ALLY_RARITY[hid], stars: effectiveStars(p.allyStars[hid], 1) };
}

function statsWithShoulder(levels: ShopLevels, shoulder: ShoulderId | null, skills?: ExpeditionSkillLevels) {
  const base = statsFromLevels(levels);
  if (shoulder === "scout") base.moveSpeed *= 1.03;
  if (shoulder === "shadow") base.dashCooldownMs *= .95;
  if (shoulder === "ogre") base.extraLives += 1;
  if (shoulder === "dragon") base.dashIFramesMs *= 1.1;
  if (!skills) return base;
  return applySkillLevels(base, skills);
}

function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const worldRef = useRef<GameWorld | null>(null);
  const inputRef = useRef<InputState>(createInputState());
  const soundRef = useRef(createSoundController());
  const stateRef = useRef<GameState>("ready");
  const scoreRef = useRef(0);
  const userHashRef = useRef("mock-local-dev");
  const rafRef = useRef<number>(0);
  const lastTsRef = useRef<number>(0);
  const insetsRef = useRef<SafeInsets>(normalizeInsets(null));
  const lastJumpAtRef = useRef(0);
  /** 끌기 기준점 — 누른 순간의 손가락 x 와 주인공 x */
  const dragAnchorRef = useRef({ finger: 0, hero: 0 });
  /** 이번 판에 "손을 떼면 느려져요" 안내를 띄웠는지 — 처음 3판만 띄운다 */
  const focusHintRef = useRef(false);
  const lastSpaceAtRef = useRef(0);
  const dodgeRunIdRef = useRef(`boot-${Date.now()}`);
  /** 죽는 동작이 재생되는 0.65초 — 이 동안은 계속 '플레이 중'으로 그리되 입력·3택·재사망을 막는다 */
  const dyingRef = useRef(false);

  const hudRemainSecRef = useRef(0);
  const hudHpRef = useRef(1);
  const hudMaxHpRef = useRef(1);
  const hudComboRef = useRef(0);
  const coinsRef = useRef(0);
  const shopLevelsRef = useRef<ShopLevels>(emptyShopLevels());
  const [bootReady, setBootReady] = useState(false);
  // 값은 화면에 안 쓴다 — 개발용 배선 상태라 로비에서 뺐다(2026-09-21). 세터는 부팅 경로가 계속 쓴다
  const [, setUserKeySource] = useState<"sdk" | "mock">("mock");
  const [gameState, setGameState] = useState<GameState>("ready");
  // 구 '보급소' 탭은 용도 불명으로 삭제돼 상태만 남아 있었다 — 그 자리에 영구 스킬 화면을 넣는다 (2026-09-28)
  const [menuTab, setMenuTab] = useState<"play" | "skill">("play");
  /** 배속 — 참고 게임의 전투 배속. 빨리 돌리면 그만큼 위험해서 인장을 더 준다 */
  const [speedMul, setSpeedMul] = useState(1);
  const speedRef = useRef(1);
  /** 스킬 슬롯 — 자동 발사라 쿨타임이 안 보이면 내 스킬이 도는지 알 수 없다 */
  const [skillHud, setSkillHud] = useState<{ id: ExpeditionSkillId | "basic"; lv: number; ready: number; linked?: boolean }[]>([]);
  const skillHudTsRef = useRef(0);
  /** 효과음 — 로직이 센 값(world.sfx)과 마지막으로 본 값을 비교해 여기서 낸다 */
  const sfxSeenRef = useRef({ shot: 0, hit: 0, boom: 0, freeze: 0, zap: 0, thud: 0, learn: 0 });
  const shotSfxTsRef = useRef(0);
  /** 방어막 붕괴 햅틱 — 마지막으로 본 붕괴 수 */
  const breachSeenRef = useRef(0);
  const [, setScore] = useState(0);   // 전투 HUD 점수 알약은 뺐다(2026-11-06) — 결과 화면은 lastScore
  const [lastScore, setLastScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [coins, setCoins] = useState(0);
  const [coinGain, setCoinGain] = useState(0);
  /** 런 중 성장 선택 (P1) — 스테이지당 1회, 마지막 웨이브 앞 */
  const perkStageRef = useRef(-1);
  const hudLevelRef = useRef(1);
  const hudXpRef = useRef(0);
  const [runHud, setRunHud] = useState({ level: 1, pct: 0, tempo: 1 });
  /** 전투 HUD 오른쪽 숫자 — 처치 수 · 지금 귀환하면 받는 코인 */
  const [runTally, setRunTally] = useState({ kills: 0, coins: 0 });
  const runTallyRef = useRef({ kills: 0, coins: 0 });
  const qaGodmodeRef = useRef(false);
  useEffect(() => { try { qaGodmodeRef.current = import.meta.env.DEV && localStorage.getItem("dodgebullets:qa-godmode") === "1"; } catch { qaGodmodeRef.current = false; } }, []);
  const [perkOptions, setPerkOptions] = useState<PerkDef[]>([]);
  /** 웨이브 전환·보스 등장 배너 (아트 후속) — key 가 바뀔 때마다 CSS 애니메이션이 다시 돈다 */
  const [hudBanner, setHudBanner] = useState<{ key: number; title: string; sub: string; boss: boolean } | null>(null);
  const hudWaveRef = useRef(0);
  const hudBossRef = useRef(false);
  const bannerTimerRef = useRef(0);
  const showBanner = (title: string, sub: string, boss: boolean) => {
    setHudBanner({ key: Date.now(), title, sub, boss });
    window.clearTimeout(bannerTimerRef.current);
    bannerTimerRef.current = window.setTimeout(() => setHudBanner(null), boss ? 2600 : 1700);
  };
  /** 클리어 보상 ×2 광고 (P1) */
  const [adBusy, setAdBusy] = useState(false);
  const [adDoubled, setAdDoubled] = useState(false);
  const [, setShopLevels] = useState<ShopLevels>(() => emptyShopLevels());   // 값은 화면에 안 쓴다 — 점프·대시·일제 사격 버튼이 빠지며 표시할 레벨이 없다 (2026-10-01)
  const [stageIndex, setStageIndex] = useState(0);
  const [stageLabel, setStageLabel] = useState(STAGES[0].name);
  const [stageIntro, setStageIntro] = useState(STAGES[0].intro);
  const [, setHp] = useState(1);   // 하트 HUD 는 없앴다(방어막이 유일한 생명) — 값은 다른 화면용으로만 갱신
  const [, setMaxHp] = useState(1);
  const [combo, setCombo] = useState(0);
  /** 첫 원정 슬로모션 튜토리얼 (점검표 #6) — 1회만 */
  const [tutorialActive, setTutorialActive] = useState(false);
  const tutorialRef = useRef(false);
  const tutorialEligibleRef = useRef(false);
  const tutorialStartRef = useRef(0);
  /** dodge 별점 획득 연출 (§4) — 클리어 직후 2.4초 팝업 */
  const [starResult, setStarResult] = useState<{ stars: number; improved: boolean; total: number } | null>(null);
  /** 실패 완화 (RETENTION G): 사망 원인별 한 줄 팁 */
  const [deathTip, setDeathTip] = useState("");
  const [stageRemainMs, setStageRemainMs] = useState(STAGES[0].durationMs);
  const [soundOn, setSoundOn] = useState(() => loadSoundEnabled());
  /** 사냥터의 도감 단추로 마이페이지에 갈 때 열 쪽 (2026-11-03) */
  const [profileCodex, setProfileCodex] = useState<"monster" | "ally" | "relic" | "pet" | null>(null);
  /** 이펙트 토글 (2026-10-14 보완): 저사양 모드(ui/perfMode)를 설정에서 직접 켜고 끈다 — 자동 감지(느린 기기)와 같은 키 */
  const [fxLow, setFxLow] = useState(() => lowFxOn());
  /** 화면 방향 — 자동 · 세로 · 가로 (2026-10-07). 부팅과 바뀔 때 기기에 건다 */
  const [orientationPref, setOrientationPref] = useState<OrientationPref>(() => loadOrientationPref());
  useEffect(() => { void applyOrientation(orientationPref); }, [orientationPref]);
  const cycleOrientation = () => {
    const order: OrientationPref[] = ["portrait", "auto", "landscape"];
    const next = order[(order.indexOf(orientationPref) + 1) % order.length];
    saveOrientationPref(next);
    setOrientationPref(next);
    showToast(next === "auto" ? "화면 방향 자동 — 기기를 돌리면 따라갑니다" : next === "portrait" ? "세로 고정" : "가로 고정", 2000);
  };
  const [exitOpen, setExitOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsMore, setSettingsMore] = useState(false);
  const [creditsOpen, setCreditsOpen] = useState(false);   // 외부 그림 크레딧(2026-11-23, ui/credits)
  // 테스트 모드 — 빌드 라벨을 3초 안에 7번 탭하면 토글 (안드로이드 개발자 옵션식 숨은 제스처)
  // 출시 빌드(QA_BUILD false)에서는 제스처도 플래그도 없다 — 테스터 기기에 남은 qa-mode=1 도 무시
  // 테스트 모드 = 콘텐츠·스킬 칸 전부 해금 (2026-10-16) — QA 빌드는 기본 켜짐, 끄면 qa-mode="0" 이 남는다 (storage.qaUnlockAll)
  const [testMode, setTestMode] = useState(() => qaUnlockAll());
  const qaOpen = useSyncExternalStore(subscribeQaUnlock, qaUnlockOpen, () => false);
  const buildTapsRef = useRef<number[]>([]);
  const tapBuildLabel = () => {
    // 한 번 탭하면 빌드 정보를 보여 준다 — 예전엔 아무 반응이 없어 고장 난 메뉴로 보였다 (2026-10-02)
    const env = paymentEnvironment();
    setSettingsToast(`비버 키우기 · 빌드 ${BUILD_LABEL} · ${env === "toss" ? "토스" : env === "android" ? "안드로이드" : "웹"}`);
    window.setTimeout(() => setSettingsToast(""), 2200);
    if (!QA_BUILD) return;
    const now = Date.now();
    buildTapsRef.current = [...buildTapsRef.current.filter((t) => now - t < 3000), now];
    if (buildTapsRef.current.length < 7) return;
    buildTapsRef.current = [];
    const next = !testMode;
    // 끌 때 removeItem 이 아니라 "0" — 지우면 다시 불러올 때 QA 기본값(켜짐)으로 돌아가 해금이 다시 풀린다
    try { if (next) localStorage.setItem(QA_MODE_KEY, "1"); else { localStorage.setItem(QA_MODE_KEY, "0"); localStorage.removeItem(QA_GEMS_KEY); } } catch { /* 저장 불가 환경 */ }
    setTestMode(next);
    setQaUnlockOpen(next);
    setSettingsToast(next ? "테스트 모드 ON — 콘텐츠·스킬 칸 전부 열림 · 보석 무제한 메뉴" : "테스트 모드 OFF — 해금 규칙이 다시 걸립니다");
    window.setTimeout(() => setSettingsToast(""), 2200);
  };
  const [insets, setInsets] = useState<SafeInsets>(() => normalizeInsets(null));
  const [allClear, setAllClear] = useState(false);
  const [extracted, setExtracted] = useState(false);
  const [appMode, setAppMode] = useState<AppMode>("titans");
  // 마이페이지 진입 시 저장소에서 진행도를 다시 읽는다 — 사냥터 상점에서 산 외형(이펙트·테마)·보석이
  // App의 progress 상태에 반영되지 않은 채 프로필이 열리는 문제(계획안 I) 방지.
  // 성문 방어도 같다 — 사냥터에서 바꾼 편성이 정비 탭 '동료 출격' 줄에 옛 편성으로 남았다(2026-11-12)
  useEffect(() => {
    if ((appMode !== "profile" && appMode !== "dodge") || !userHashRef.current) return;
    let cancelled = false;
    void loadCharacterProgress(userHashRef.current).then((next) => { if (!cancelled) setProgress(next); });
    return () => { cancelled = true; };
  }, [appMode]);
  const [profileRefresh, setProfileRefresh] = useState(0);
  const [progress, setProgress] = useState<CharacterProgress>(() => emptyCharacterProgress());
  /**
   * 최신 진행도 — 게임 루프(한 번 만들어지는 effect)가 읽는다. 루프가 `progress` 를 직접 잡으면 **만들어질 때의
   * 초기값**이라, 스테이지를 깨고 자동으로 넘어갈 때 영구 스킬·칩·무기가 기본값으로 실렸다 (2026-09-29 캡처:
   * 2스테이지 슬롯이 불화살 Lv1 하나로 줄어 있었다).
   */
  const progressRef = useRef(progress);
  useEffect(() => { progressRef.current = progress; }, [progress]);
  const [shoulderDrop, setShoulderDrop] = useState("");
  /** 허브에서 "끝없는 성벽"을 눌러 성문 메뉴에 들어왔다 — 메뉴가 뜨면 한 번 등반을 시작한다 (2026-10-13 P0) */
  const [towerIntent, setTowerIntent] = useState(false);
  /** 2택 사건 (2026-10-13 P1, game/dayEvents): 출발 전 선택(메뉴에서 고름, 기본 첫째) · 대장 직전 계약 제안(HUD, 8초) */
  const [startChoice, setStartChoice] = useState<DayEventChoice["id"] | null>(null);
  const startChoiceRef = useRef<DayEventChoice["id"] | null>(null);
  useEffect(() => { startChoiceRef.current = startChoice; }, [startChoice]);
  const [pactOffer, setPactOffer] = useState<DayEvent | null>(null);
  const pactTimerRef = useRef(0);
  /** 등반권은 시작이 아니라 첫 층을 깼을 때 쓴다(실패해도 미소모, 카피바라 Go! 자원 던전 규칙) — 이번 등반에서 아직 안 썼으면 true */
  const towerTicketPendingRef = useRef(false);
  /** 갈림길 클리어 안내 — 견갑 드롭 문구가 덮어쓰지 않게 따로 둔다 */
  const [branchNote, setBranchNote] = useState("");
  const [pioneeredAreaIndex, setPioneeredAreaIndex] = useState<number | null>(null);
  // 부팅 때 저장을 읽고 정한다 — 30일을 다 받았거나(attendanceDone) 오늘 이미 받았으면 자동으로 열지 않는다 (2026-10-02)
  const [attendanceOpen, setAttendanceOpen] = useState(false);
  /** 첫 접속 게임 가이드 (ui/GameGuide, 2026-10-26) — 처음 온 사람에게만 · 한 번 닫으면 끝 · 설정 메뉴에서 다시 연다 */
  const [guideOpen, setGuideOpen] = useState(false);
  const guideCheckedRef = useRef(false);
  const [attendanceDone, setAttendanceDone] = useState(false);
  // 설정 메뉴로 연 출석 — 테스트 모드에선 신규(step<4)도 메뉴로 열 수 있다. 부팅 자동 열림은 그대로 step 4 부터 (2026-10-16)
  const [attendanceByMenu, setAttendanceByMenu] = useState(false);
  /** 원정 메뉴에서 펼친 장 — null 이면 다음 스테이지의 장 */
  const [expChapter, setExpChapter] = useState<number | null>(null);
  /** 웹에서 '게임 종료' — 토스 closeView 도 네이티브 종료도 없으면 탭이 그대로라 아무 일도 없던 것을 종료 화면으로 (2026-10-02) */
  const [gameClosed, setGameClosed] = useState(false);
  /** 클립보드가 막힌 환경(인앱 브라우저)에서 오류 로그를 직접 복사하도록 보여 주는 창 */
  const [errorLogText, setErrorLogText] = useState("");
  const [eventOpen, setEventOpen] = useState(false);
  const [eventTab, setEventTab] = useState<"daily" | "rift" | "weekly" | "journal" | "season">("daily");
  const [backupOpen, setBackupOpen] = useState(false);
  const [settingsToast, setSettingsToast] = useState("");
  /** 사냥터를 다시 열 때 첫 탭 — 마이페이지 바로가기는 "hub"(모험 허브) */
  const [titansStartTab, setTitansStartTab] = useState<"sword" | "hub">("sword");
  // 인앱 브라우저 가로 안내 (2026-10-14) — 카카오톡 등에서 가로로 돌리면 도구줄이 화면을 먹는다. 한 번 닫으면 그 기기에선 다시 안 뜬다
  const [inAppLandscape, setInAppLandscape] = useState(false);
  useEffect(() => {
    const fm = fullscreenMode();
    if (fm.kind !== "external" && fm.kind !== "guide") return;
    let dismissed = false;
    try { dismissed = localStorage.getItem("dodgebullets:inapp-fs-hint") === "1"; } catch { /* 저장 불가 환경 */ }
    if (dismissed) return;
    const mq = window.matchMedia("(orientation: landscape) and (max-height: 560px)");
    const on = () => setInAppLandscape(mq.matches);
    on(); mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  // 앞 안내의 지우기 타이머를 끊는다 — 안 그러면 연달아 띄운 새 안내를 앞 타이머가 일찍 지웠다(빌드 정보 → 오류 로그 복사, verify-settings 2026-10-20)
  const settingsToastTimer = useRef<number | null>(null);
  const showToast = (msg: string, ms = 2400) => {
    setSettingsToast(msg);
    if (settingsToastTimer.current !== null) window.clearTimeout(settingsToastTimer.current);
    settingsToastTimer.current = window.setTimeout(() => { settingsToastTimer.current = null; setSettingsToast(""); }, ms);
  };
  // 성문 보급소 결제 (2026-10-02) — 진행 중인 결제 상품 · 같은 판에서 성문에 진 횟수(3·4스테이지)
  const [buyingProduct, setBuyingProduct] = useState<string | null>(null);
  const [, setStoreTick] = useState(0);
  useEffect(() => { const off = onStorePricesChanged(() => setStoreTick((t) => t + 1)); return () => { off(); }; }, []);
  const appModeRef = useRef<AppMode>("titans");

  const setMode = useCallback((mode: AppMode) => {
    appModeRef.current = mode;
    setAppMode(mode);
    setSettingsOpen(false);
    if (mode !== "dodge") {
      soundRef.current.stopBgm();
      clearKeys(inputRef.current);
      setPointer(inputRef.current, false);
    }
  }, []);

  // Android 하드웨어 뒤로가기 — 콘텐츠 안이면 허브로, 허브면 앱 최소화.
  // 웹/앱인토스에서는 native.ts 가드가 no-op을 돌려준다.
  useEffect(() => {
    let dispose = () => undefined as void;
    void bindAndroidBackButton({
      onBack: () => {
        // 앱 안 공유 카드(ui/shareCard)가 떠 있으면 그것부터 닫는다 — 웹의 "탭 닫기"와 같은 자리
        const card = document.querySelector<HTMLButtonElement>(".share-card-overlay button");
        if (card) { card.click(); return true; }
        // 2026-10-06 에뮬레이터 실기 플레이: 뒤로 가기가 무엇이 열려 있든 곧장 허브로 나가(전투 중이면 판을 버렸다) 앱을 최소화했다.
        // ① 열린 시트·창(구매 추천 · 상점 시트 · 설정 등 '닫기' 버튼)부터 닫는다
        const sheet = document.querySelector<HTMLElement>(".advice-backdrop");
        if (sheet) { sheet.click(); return true; }
        const close = [...document.querySelectorAll<HTMLButtonElement>('.hub-sheet-close, .modal-close, button[aria-label="닫기"]')].find((b) => b.offsetParent !== null);
        if (close) { close.click(); return true; }
        // ② 성문 방어 전투 중이면 일시정지, 일시정지면 이어 하기 — 판을 버리지 않는다
        if (appModeRef.current === "dodge" && (stateRef.current === "playing" || stateRef.current === "paused")) {
          const next = stateRef.current === "paused" ? "playing" : "paused";
          lastTsRef.current = 0;
          stateRef.current = next;
          setGameState(next);
          return true;
        }
        // ③ 비트 곡 연주 중 — 멈춤 카드(BeatGame .beat-quit-modal)를 연다 · 카드가 떠 있으면 닫고 이어 친다 (2026-10-26 모바일 점검: 예전 "두 번 누르면 나감"은 판을 버렸다)
        if (appModeRef.current === "beat" && document.querySelector(".beat-battle-canvas")) {
          const resume = [...document.querySelectorAll<HTMLButtonElement>(".beat-quit-card .cta")].find((b) => b.textContent?.includes("계속"));
          if (resume) { resume.click(); return true; }
          const pause = document.querySelector<HTMLButtonElement>(".beat-quit-btn");
          if (pause) { pause.click(); return true; }
        }
        if (appModeRef.current !== "titans") {
          setMode("titans");
          return true;
        }
        return false;
      },
    }).then((fn) => {
      dispose = fn;
    });
    return () => dispose();
  }, [setMode]);

  // 성문 방어에서 그린 몬스터를 도감 발견 기록에 — 판이 멈출 때마다(클리어·게임 오버·메뉴) 한 번 (2026-10-06)
  useEffect(() => {
    if (gameState === "playing" || gameState === "intro") return;
    const drawn = takeDrawnMonsters();
    if (drawn.length === 0) return;
    void updateCharacterProgress(userHashRef.current, (current) => {
      const add = drawn.filter((a) => !current.seenMonsters.includes(a));
      return add.length ? { ...current, seenMonsters: [...current.seenMonsters, ...add] } : current;
    }).then(setProgress).catch(() => {});
  }, [gameState]);

  const syncState = useCallback((next: GameState) => {
    stateRef.current = next;
    setGameState(next);
    if (next !== "playing" && next !== "intro") {
      clearKeys(inputRef.current);
      setPointer(inputRef.current, false);
      soundRef.current.stopBgm();
    }
  }, []);

  const unlockAudio = useCallback(async () => {
    await soundRef.current.unlock();
  }, []);

  // 배경 음악 (2026-10-26, ui/bgm.ts) — 화면마다 한 곡. 비트 수련은 곡이 게임이라 끄고, 성문 방어는 전투 중엔 자기 음악(SoundController)이 있어 메뉴에서만
  useEffect(() => {
    setBgmScene(appMode === "titans" ? "hunt" : appMode === "forge" ? "forge" : appMode === "profile" ? "menu" : appMode === "dodge" ? (gameState === "playing" ? "off" : "dodge") : "off");
  }, [appMode, gameState]);

  // 부팅이 끝나고 저장을 읽은 뒤 한 번만 판단 — 기존 사용자는 띄우지 않고 본 것으로 기록(업데이트 뒤 갑자기 뜨지 않게)
  useEffect(() => {
    if (!bootReady || guideCheckedRef.current) return;
    guideCheckedRef.current = true;
    if (guideSeen()) return;
    if (isNewPlayer(progress)) setGuideOpen(true);
    else markGuideSeen();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bootReady]);

  const toggleSound = useCallback(async () => {
    await unlockAudio();
    const next = !soundRef.current.isEnabled();
    soundRef.current.setEnabled(next);
    setSoundOn(next);
    if (next && stateRef.current === "playing") {
      soundRef.current.startBgm();
    } else {
      soundRef.current.stopBgm();
    }
  }, [unlockAudio]);

  const applyInsets = useCallback((next: SafeInsets) => {
    insetsRef.current = next;
    setInsets(next);
    document.documentElement.style.setProperty("--safe-top", `${next.top}px`);
    document.documentElement.style.setProperty("--safe-right", `${next.right}px`);
    document.documentElement.style.setProperty("--safe-bottom", `${next.bottom}px`);
    document.documentElement.style.setProperty("--safe-left", `${next.left}px`);
    if (worldRef.current) applyInsetsToWorld(worldRef.current, next);
  }, []);

  // 동적 해상도 (ui/perfGovernor ① — 첨부 엔진 차용 2026-11-19): 느린 기기는 캔버스 뒷면 배율을 1 까지 내리고, 빠르면 다시 올린다. 출시 빌드만
  const scaleGovRef = useRef<ReturnType<typeof scaleGovernor> | null>(null);
  const fitCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    if (!scaleGovRef.current && governorEnabled()) scaleGovRef.current = scaleGovernor("dodge", maxCanvasScale(), { startLow: isSafeBoot() });
    scaleGovRef.current?.reset();
    const dpr = scaleGovRef.current?.scale ?? maxCanvasScale();
    const width = appWidth();   // PC 웹이면 폰 폭 기둥 (ui/webFrame)
    const height = window.innerHeight;

    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    if (!worldRef.current) {
      worldRef.current = createWorld(width, height, dpr);
      // 개발 전용 관찰 창구 — 헤드리스 하니스가 전투 내부(스킬 탄·장착 무기)를 읽을 수 있게.
      // DOM 만으로는 "강화했는데 실제로 쏘는가"를 확인할 길이 없다 (2026-09-28)
      if (import.meta.env.DEV) (window as unknown as { __dodgeWorld?: GameWorld }).__dodgeWorld = worldRef.current;
    } else {
      resizeWorld(worldRef.current, width, height, dpr);
    }
    applyInsetsToWorld(worldRef.current, insetsRef.current);
  }, []);

  useEffect(() => {
    if (appMode === "dodge") {
      fitCanvas();
    }
  }, [appMode, fitCanvas]);

  useEffect(() => {
    let cancelled = false;
    let unsub: () => void = () => undefined;
    let offResume: () => void = () => undefined;

    (async () => {
      const [key, safe] = await Promise.all([
        resolveUserKey(),
        readSafeInsets(),
        lockScreenForGame(),
      ]);
      if (cancelled) return;

      userHashRef.current = profileHash(key.hash);   // 신규 유저로 보기면 따로 둔 빈 저장 (QA 빌드)
      setUserKeySource(key.source);
      applyInsets(safe);
      const [best, savedCoins, levels, character] = await Promise.all([
        loadHighScore(key.hash),
        loadCoins(key.hash),
        loadShopLevels(key.hash),
        loadCharacterProgress(key.hash),
      ]);
      if (cancelled) return;
      setHighScore(best);
      // 지갑 권위는 sharedCoins다. 레거시 코인 키는 마이그레이션 하한으로만 쓰이므로
      // (progression/storage.ts 참조) 부팅 시 진행도 쪽 잔고로 맞추고 레거시 키를 따라오게 한다.
      const wallet = Math.max(savedCoins, character.sharedCoins);
      setCoins(wallet);
      coinsRef.current = wallet;
      if (wallet !== savedCoins) void saveCoins(key.hash, wallet);
      // 보급소 삭제 — 저장된 구매 레벨과 성장 파생 레벨 중 높은 쪽 (기존 구매 손실 없음)
      const mergedLevels = mergeShopLevels(levels, derivedShopLevels(character));
      setShopLevels(mergedLevels);
      shopLevelsRef.current = mergedLevels;
      setProgress(character);
      tutorialEligibleRef.current = !character.claimedRewards.includes("dodge-tutorial") && character.dodgeBestStage <= 1;
      const stats = worldRef.current
        ? loadLoadout(worldRef.current, mergedLevels, character)
        : statsWithShoulder(mergedLevels, character.equippedShoulder, character.expeditionSkills);
      setMaxHp(1 + stats.extraLives);
      setHp(1 + stats.extraLives);
      setBootReady(true);
      // 끝없는 성벽 등반권 — 날짜가 바뀌었으면 무료분(3장)까지 채운다
      if (refillTowerTickets(character) !== character) void updateCharacterProgress(key.hash, (c) => refillTowerTickets(c)).then(setProgress);
      void Promise.all([readAttendanceDone(key.hash), readAttendanceClaimedToday(key.hash)]).then(([done, claimedToday]) => {
        setAttendanceDone(done);
        if (!done && !claimedToday) setAttendanceOpen(true);
      });

      // 결제 환경은 부팅 때 한 번 정하고(토스 · 안드로이드 · 웹), 뒤에서 스토어 정산 — 가격 · 지급 전에 죽은 구매 복구 ·
      // 재설치 영구 상품 복원 · 환불 회수 (payments/reconcile). 부팅을 기다리게 하지 않는다
      const payEnv = detectPaymentEnvironment(key.source, isNativePlatform());
      setPaymentEnvironment(payEnv);
      void primeRewardedAds(payEnv);
      const applyReconcile = async (r: { granted: number; revoked: number; cores: number }) => {
        if (cancelled || (!r.granted && !r.revoked && !r.cores)) return;
        const detail = { ...r, handled: false };
        window.dispatchEvent(new CustomEvent("dodgebullets:store-reconciled", { detail }));
        // 스킬 코어는 진행도의 pendingSkillCores 로 쌓였다 — 사냥터가 준비되면 옮긴다 (TitansGame)
        setProgress(await loadCharacterProgress(key.hash));
      };
      void reconcileStore(key.hash).then(applyReconcile).catch(() => undefined);
      // 복귀 정산 — 대기 중이던 플레이 결제가 승인됐으면 다음 실행까지 기다리지 않는다. 결제 시트에서 돌아오는 순간에는
      // 실시간 결제가 지급하므로 건너뛴다(purchaseInFlight) — 둘이 겹치면 실시간 쪽이 "이미 지급"을 보게 된다
      let lastReconcile = Date.now();
      offResume = subscribeResume((hidden) => {
        if (hidden || cancelled || purchaseInFlight() || Date.now() - lastReconcile < 30_000) return;
        lastReconcile = Date.now();
        void reconcileStore(key.hash).then(applyReconcile).catch(() => undefined);
      });

      unsub = await subscribeSafeInsets((next) => {
        if (!cancelled) applyInsets(next);
      });
    })();

    return () => {
      cancelled = true;
      unsub();
      offResume();
    };
  }, [applyInsets]);

  // 지갑 단일화 — 다른 콘텐츠(방치 정산·대장간 이관)가 sharedCoins를 올리면
  // 원정 코인 UI와 레거시 코인 키가 따라온다. 소비 경로는 둘을 함께 내리므로 여기서 no-op이 된다.
  useEffect(() => {
    if (!bootReady || progress.sharedCoins === coinsRef.current) return;
    coinsRef.current = progress.sharedCoins;
    setCoins(progress.sharedCoins);
    void saveCoins(userHashRef.current, progress.sharedCoins);
  }, [bootReady, progress.sharedCoins]);

  useEffect(() => {
    const sound = soundRef.current;
    fitCanvas();

    const onResize = () => {
      void readSafeInsets().then(applyInsets);
      fitCanvas();
    };
    window.addEventListener("resize", onResize);
    window.addEventListener("orientationchange", onResize);

    // 웹 visibilitychange + Capacitor pause/resume — 상태가 바뀔 때만 (ui/appLifecycle)
    const onVisibility = (hidden: boolean) => {
      if (hidden) {
        sound.enterBackground();
      } else {
        sound.enterForeground();
        if (stateRef.current === "playing" && sound.isEnabled() && appModeRef.current === "dodge") {
          sound.startBgm();
        }
      }
    };
    const onPageHide = () => sound.enterBackground();
    const onPageShow = () => {
      sound.enterForeground();
      if (stateRef.current === "playing" && sound.isEnabled() && appModeRef.current === "dodge") {
        sound.startBgm();
      }
    };

    const offVisibility = subscribeAppVisibility(onVisibility);
    window.addEventListener("pagehide", onPageHide);
    window.addEventListener("pageshow", onPageShow);

    const canvas = canvasRef.current;
    if (!canvas) {
      return () => {
        window.removeEventListener("resize", onResize);
        window.removeEventListener("orientationchange", onResize);
        offVisibility();
        window.removeEventListener("pagehide", onPageHide);
        window.removeEventListener("pageshow", onPageShow);
      };
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (appModeRef.current !== "dodge") return;
      if (stateRef.current !== "playing") return;
      if (applyKeyDown(inputRef.current, e.code)) {
        // 점프·대시·일제 사격 키는 더 없다 (2026-10-01) — 좌우만 뜻이 있다. 나머지 키는 삼키기만 한다
        lastSpaceAtRef.current = performance.now();
        e.preventDefault();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (applyKeyUp(inputRef.current, e.code)) e.preventDefault();
    };
    const onBlur = () => {
      clearKeys(inputRef.current);
      setPointer(inputRef.current, false);
    };

    const onPointerDown = (e: PointerEvent) => {
      if (appModeRef.current !== "dodge") return;
      if (stateRef.current !== "playing") return;
      if (e.pointerType === "mouse" && e.button !== 0) return;
      canvas.setPointerCapture(e.pointerId);
      const { x, y } = clientToCanvas(canvas, e.clientX, e.clientY);
      // 더블탭 점프는 없다 (2026-10-01). 누른 자리로 가지 않고 끈 만큼 움직인다 (2026-11-06, 사용자: "부드러운 조작감이 제일 중요") —
      // 예전엔 손가락 밑으로 달려가 손가락이 주인공을 가렸고, 화면 아무 데나 짚으면 순간 이동하듯 끌려갔다
      lastJumpAtRef.current = performance.now();
      const heroX = worldRef.current?.player.x ?? x;
      dragAnchorRef.current = { finger: x, hero: heroX };
      setPointer(inputRef.current, true, heroX, y);
      e.preventDefault();
    };
    const onPointerMove = (e: PointerEvent) => {
      if (appModeRef.current !== "dodge") return;
      if (stateRef.current !== "playing") return;
      if (!inputRef.current.pointerActive) return;
      const { x, y } = clientToCanvas(canvas, e.clientX, e.clientY);
      const a = dragAnchorRef.current, w = worldRef.current;
      let target = a.hero + (x - a.finger);
      if (w && !w.focusArmed && Math.abs(x - a.finger) >= FOCUS_SLOW.armPx) w.focusArmed = true;
      if (w) {
        // 벽에 막히면 기준점을 옮긴다 — 손가락을 되돌리는 즉시 반대로 움직이게
        const { min, max } = playerXRange(w);
        const clamped = Math.min(max, Math.max(min, target));
        if (clamped !== target) { a.hero += clamped - target; target = clamped; }
      }
      setPointer(inputRef.current, true, target, y);
      e.preventDefault();
    };
    const onPointerUp = (e: PointerEvent) => {
      if (inputRef.current.pointerActive) {
        setPointer(inputRef.current, false);
        e.preventDefault();
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      if (stateRef.current === "playing") e.preventDefault();
    };
    const onGesture = (e: Event) => e.preventDefault();

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);
    canvas.addEventListener("pointerdown", onPointerDown);
    canvas.addEventListener("pointermove", onPointerMove);
    canvas.addEventListener("pointerup", onPointerUp);
    canvas.addEventListener("pointercancel", onPointerUp);
    canvas.addEventListener("touchmove", onTouchMove, { passive: false });
    document.addEventListener("gesturestart", onGesture, { passive: false });
    document.addEventListener("gesturechange", onGesture, { passive: false });

    const watchDodgeFrames = frameMonitor();
    const loop = (ts: number) => {
      if (appModeRef.current !== "dodge") {
        rafRef.current = requestAnimationFrame(loop);
        return;
      }
      const world = worldRef.current;
      const ctx = canvasRef.current?.getContext("2d");
      if (world && ctx) {
        if (!lastTsRef.current) lastTsRef.current = ts;
        // 저사양 모드 (ui/perfMode) — 전투 첫 3초가 느리면 캔버스 흐림 그림자를 끈다. 비트에서 켜졌어도 같이 적용
        if (stateRef.current === "playing" && watchDodgeFrames(ts - lastTsRef.current)) setLowFx(true);
        if (stateRef.current === "playing" && scaleGovRef.current?.sample(ts - lastTsRef.current) != null) fitCanvas();
        applyLowFx(ctx);
        if (isPixelArt()) ctx.imageSmoothingEnabled = false;   // 도트 그림체 — 시트를 키울 때 번지지 않게(ui/artStyle)
        // 첫 스테이지 슬로모션 튜토리얼 (점검표 #6): 첫 원정의 처음 7초만 45% 속도로,
        // 분열 화살 규칙을 안전하게 한 번 본 뒤 정상 속도로 복귀한다
        // 실시간 기준 7초 — 감속된 게임 시간(stageElapsedMs)으로 재면 실제로는 15초가 걸린다
        const tutorialSlow = tutorialRef.current && world.stageIndex === 0 && performance.now() - tutorialStartRef.current < 7000;
        if (tutorialRef.current && !tutorialSlow) {
          tutorialRef.current = false;
          setTutorialActive(false);
        }
        const rawMs = Math.min(ts - lastTsRef.current, 50);
        let dtSec = (rawMs / 1000) * (tutorialSlow ? 0.45 : speedRef.current);
        lastTsRef.current = ts;
        // 히트스톱 — 보스 격추·방어막 붕괴·화살비 순간 세계가 한 박자 멈춘다 (실시간 기준이라 시뮬엔 없다, 2026-10-01)
        if (world.hitStopMs > 0) { world.hitStopMs = Math.max(0, world.hitStopMs - rawMs); dtSec *= 0.1; }
        // 손 떼면 느려짐 (input.FOCUS_SLOW) — 키보드로 좌우를 누르고 있으면 끈 것과 같다. 3택 · 일시 정지 · 쓰러지는 동안은 보통 속도
        {
          const inp = inputRef.current;
          const want = stateRef.current === "playing" && !dyingRef.current && world.focusArmed && !inp.pointerActive && !inp.left && !inp.right && !tutorialSlow;
          const k = rawMs / (want ? FOCUS_SLOW.inMs : FOCUS_SLOW.outMs);
          world.focusSlow = want ? Math.min(1, world.focusSlow + k) : Math.max(0, world.focusSlow - k);
          dtSec *= 1 - (1 - FOCUS_SLOW.scale) * world.focusSlow;
          if (!world.focusArmed) focusHintRef.current = false;
          else if (world.focusSlow >= 1 && !focusHintRef.current) {
            focusHintRef.current = true;
            let seen = 3;
            try { seen = Number(localStorage.getItem("dodgebullets:focus-hint") ?? "0") || 0; localStorage.setItem("dodgebullets:focus-hint", String(seen + 1)); } catch { /* 저장 못 하면 안내 없이 */ }
            if (seen < 3) showBanner("손을 떼면 느려져요", "다시 끌면 원래 속도 — 피할 틈을 보세요", false);
          }
        }
        if (world.barrierBreaks !== breachSeenRef.current) { breachSeenRef.current = world.barrierBreaks; if (world.barrierBreaks > 0) haptic("heavy"); }

        // QA(개발 빌드 전용): localStorage dodgebullets:qa-godmode=1 이면 피격해도 죽지 않는다 — 클리어·성장 선택·보스 화면을 브라우저 검증이 볼 수 있게
        if (import.meta.env.DEV && qaGodmodeRef.current && stateRef.current === "playing") world.barrierHp = world.barrierMaxHp;
        // 성장 선택: 런 XP 로 레벨업할 때마다(perks.ts) 멈추고 3택 — 레벨이 오를수록 화살도 빨라진다(world.tempo)
        if (stateRef.current === "playing" && !dyingRef.current && world.levelUps > 0) {
          world.levelUps = 0;
          setPerkOptions(pickPerks(world));
          stateRef.current = "perk";
          setGameState("perk");
        }
        // ×2 배속에서 느린 프레임(50ms)이면 한 번에 100ms 가 흐른다 — 기본 화살(720px/s)이 72px 를 건너뛰어 몬스터를 지나친다.
        // 33ms 넘게 흐르면 나눠서 돌리고, 사건(피격·사망·클리어)이 나면 거기서 멈춘다
        const steps = Math.max(1, Math.ceil(dtSec / 0.033));
        let event: ReturnType<typeof updateWorld> = { type: "none" };
        for (let i = 0; i < steps; i += 1) {
          event = updateWorld(world, dtSec / steps, stateRef.current === "playing", inputRef.current);
          if (event.type !== "none") break;
        }
        consumeActionEdges(inputRef.current);
        drawFrame(ctx, world);
        // 활 사격 효과음 — 한 프레임에 여럿이 겹치면 시끄럽다. 센 것 하나만, 발사음은 90ms 에 한 번
        {
          const f = world.sfx, seen = sfxSeenRef.current;
          if (f.shot < seen.shot) sfxSeenRef.current = { ...f };   // 새 런 — 계수기가 되돌아갔다
          else {
            if (f.boom !== seen.boom) sound.playBoom();
            else if (f.thud !== seen.thud) sound.playThud();
            else if (f.zap !== seen.zap) sound.playZap();
            else if (f.freeze !== seen.freeze) sound.playFreeze();
            else if (f.hit !== seen.hit) sound.playArrowHit();
            else if (f.shot !== seen.shot && ts - shotSfxTsRef.current > 90) { shotSfxTsRef.current = ts; sound.playShot(); }
            if (f.learn !== seen.learn) sound.playLearn();
            sfxSeenRef.current = { ...f };
          }
        }

        if (stateRef.current === "playing") {
          if (world.score !== scoreRef.current) {
            scoreRef.current = world.score;
            setScore(world.score);
          }
          if (ts - skillHudTsRef.current > 100) {
            skillHudTsRef.current = ts;
            // 기본 사격은 무기의 것 — 스킬이 없어도 독이 비지 않게 맨 앞에 (2026-09-29)
            const basic = world.rangedWeapon !== "none"
              ? [{ id: "basic" as const, lv: 0, ready: 1 - Math.max(0, world.basicTimer) / Math.max(0.01, basicCooldown(world)) }]
              : [];
            // 장착한 순서대로(정비에서 고른 칸 순서) — 예전엔 스킬 정의 순서라 칸 자리가 고른 것과 달랐다 (2026-11-09)
            const order = (id: string) => { const k = ((world.loadout ?? []) as string[]).indexOf(id); return k < 0 ? 99 : k; };
            setSkillHud([...basic, ...EXPEDITION_SKILLS
              .filter((d) => d.id !== "ultimate" && !!world.runSkills[d.id] && (world.skillLevels[d.id] ?? 0) > 0)
              .sort((a, b) => order(a.id) - order(b.id))
              .map((d) => {
                // 쏘는 쪽과 같은 값 — 칩·수집 보너스·화살통을 빼고 재면 게이지가 실제보다 늦게 찬다
                const full = skillCooldown(world, d.id as Exclude<typeof d.id, "ultimate">);
                const left = Math.max(0, world.skillTimers[d.id] ?? 0);
                return { id: d.id, lv: world.skillLevels[d.id], ready: full > 0 ? 1 - left / full : 1, linked: skillLinked(world.rangedWeapon, d.id) };
              })]);
          }
          if (world.runLevel !== hudLevelRef.current || Math.abs(world.runXp - hudXpRef.current) >= 1) {
            hudLevelRef.current = world.runLevel;
            hudXpRef.current = world.runXp;
            setRunHud({ level: world.runLevel, pct: Math.min(100, Math.round((world.runXp / runXpToNext(world.runLevel)) * 100)), tempo: world.tempo });
          }
          {
            const t = { kills: world.enemyKills, coins: extractCoinValue(world, progressRef.current.talents) };
            if (t.kills !== runTallyRef.current.kills || t.coins !== runTallyRef.current.coins) { runTallyRef.current = t; setRunTally(t); }
          }
          const stage = getStage(world.stageIndex);
          const remain = Math.max(0, stage.durationMs - world.stageElapsedMs);
          const remainSecNow = Math.ceil(remain / 1000 / TUNING.pace);   // 실제 초 — 월드 시간은 1/3 로 흐른다
          if (remainSecNow !== hudRemainSecRef.current) {
            hudRemainSecRef.current = remainSecNow;
            setStageRemainMs(remain);
          }
          if (world.player.hp !== hudHpRef.current) {
            hudHpRef.current = world.player.hp;
            setHp(world.player.hp);
          }
          if (world.player.maxHp !== hudMaxHpRef.current) {
            hudMaxHpRef.current = world.player.maxHp;
            setMaxHp(world.player.maxHp);
          }
          // 웨이브 전환 · 보스 등장 배너
          {
            const wv = waveAt(getStage(world.stageIndex), world.stageElapsedMs);
            const waveKey = world.stageIndex * 100 + wv.index;
            if (waveKey !== hudWaveRef.current) {
              const first = hudWaveRef.current === 0 || Math.floor(hudWaveRef.current / 100) !== world.stageIndex;
              hudWaveRef.current = waveKey;
              hudBossRef.current = false;
              if (!first && !world.bossSpawned) showBanner(`WAVE ${wv.index}`, PATTERN_LABEL[getStage(world.stageIndex).patterns[wv.index - 1]?.kind ?? ""] ?? "", false);
            }
            if (world.bossSpawned && !hudBossRef.current) {
              hudBossRef.current = true;
              const bp = bossPatternFor(world.stageIndex + 1);
              showBanner(`BOSS · ${bp.name}`, bp.hint, true);
              // 2택 사건(계약) — 8초 동안 HUD 에 두 버튼, 안 고르면 그냥 지나간다(멈추지 않는다)
              const pact = dayEventFor(world.stageIndex, "boss");
              if (pact) { setPactOffer(pact); window.clearTimeout(pactTimerRef.current); pactTimerRef.current = window.setTimeout(() => setPactOffer(null), 8000); }
            }
          }
          if (world.combo !== hudComboRef.current) {
            if (world.combo > hudComboRef.current && world.combo > 0 && world.combo % 5 === 0) {
              sound.playWhoosh();
            }
            hudComboRef.current = world.combo;
            setCombo(world.combo);
          }
        }

        if (event.type === "hit" && stateRef.current === "playing") {
          sound.playHit();
          haptic("hit");
        }

        // 쓰러지는 동작(0.5초)이 보이게 — 전에는 죽는 프레임에 바로 결과 화면이 떠서 주인공이 선 채로 멈췄다 (2026-10-01)
        if (event.type === "dead" && stateRef.current === "playing" && !dyingRef.current) {
          haptic("fail");
          dyingRef.current = true;
          clearKeys(inputRef.current);
          setPointer(inputRef.current, false);
          sound.stopBgm();
          sound.playHit();
          window.setTimeout(() => {
            dyingRef.current = false;
            if (stateRef.current !== "playing") return;
            clearKeys(inputRef.current);
            setPointer(inputRef.current, false);
            const finalScore = world.score;
            scoreRef.current = finalScore;
            setScore(finalScore);
            setLastScore(finalScore);
            setAllClear(false);
            setExtracted(false);
            void saveHighScore(userHashRef.current, finalScore).then(setHighScore);
            stateRef.current = "gameover";
            setGameState("gameover");
            // 일일 임무는 결과와 무관하게 이 스테이지에서 한 만큼 센다 (클리어 보상과 다른 id)
            void grantCharacterReward(userHashRef.current, `dodge:${dodgeRunIdRef.current}:fail:${world.stageIndex}`, {
              dailyProgress: { skillKills: world.skillKills, epicPicks: world.epicPicks, clears: 0 },
              skillShards: shardDrops(world.runSkills, world.stageIndex, false, world.ultCount),
              lastContent: "dodge",
            }).then((next) => {
              setProgress(next);
            });
            trackEvent("arrow_expedition_fail", { stage: world.stageIndex + 1, score: finalScore, duration: Math.round(world.elapsedMs / 1000) });
            setDeathTip(DEATH_TIPS[world.lastHitCause] ?? "");
          }, 650);
        }

        if (event.type === "clear" && stateRef.current === "playing") {
          sound.stopBgm();
          sound.playClear();
          haptic("success");
          const stage = getStage(world.stageIndex);
          const reward = silverFromOld(
            computeClearReward(
              stage.baseReward,
              world.barrierHp,
              world.barrierMaxHp,
              world.stageElapsedMs,
              stage.durationMs,
            ) + Math.min(40, world.maxCombo * 2) + world.supplies * 3
              + world.enemyKills * 5 + world.perfectDodges * 8 + world.chests * 30 + world.expeditionSeals * 20);
          setCoinGain(reward);
          sound.playCoin();
          // dodge 별점 — ★ 클리어 · ★★ 방어막 50% 이상 · ★★★ 방어막 90% 이상 + 콤보 10 (방어막이 유일한 생명, 2026-10-02).
          // 성벽(무한)은 층수가 이미 목적이라 미적용.
          const starFloor = towerFloorOf(world.stageIndex);
          const starsGained = starFloor > 0 ? 0 : starsForClear(world);
          void (async () => {
            // 보물 동굴 반복 보너스 (game/treasureRuns, 2026-11-11) — 하루 3번까지 그 칸 기본 보상 1.5배를 골드로 더 (별 · 첫 보상과 별개)
            let treasureBonus = 0, treasureLeft = -1;
            if (branchOf(world.stageIndex)?.kind === "treasure") {
              const day = new Date().toLocaleDateString("sv-SE");
              let granted = false;
              const after = await updateCharacterProgress(userHashRef.current, (current) => {
                const t = spendTreasureRun(current.treasureRuns, day);
                granted = t !== current.treasureRuns;
                return granted ? { ...current, treasureRuns: t } : current;
              });
              treasureLeft = TREASURE_DAILY - treasureRunsToday(after.treasureRuns, day);
              if (granted) { treasureBonus = treasureBonusGold(stage.baseReward); setCoinGain(reward + treasureBonus); }
            }
            const nextCoins = await saveCoins(
              userHashRef.current,
              coinsRef.current + reward + treasureBonus,
            );
            coinsRef.current = nextCoins;
            setCoins(nextCoins);
            const growth = dodgeClearReward(rewardDepth(world.stageIndex), world.maxCombo);
            const branch = branchOf(world.stageIndex);
            let nextProgress = await grantCharacterReward(
              userHashRef.current,
              `dodge:${dodgeRunIdRef.current}:stage:${world.stageIndex}`,
              {
                exp: growth.exp,
                sharedCoins: reward,
                enhancementMaterials: growth.materials + Math.floor(world.supplies / 8)
                  + world.enemyKills + world.perfectDodges * 2 + world.chests * 4,
                // 성벽 층은 일반 원정 최고 기록이 아니다 — 예전엔 층 + 4 로 올라가 50 스테이지 시대엔 스테이지를 건너뛰게 했다
                // 갈림길도 본선 기록이 아니다 (2026-10-06)
                dodgeStage: towerFloorOf(world.stageIndex) > 0 || branch ? undefined : world.stageIndex + 1,
                dailyProgress: { skillKills: world.skillKills, epicPicks: world.epicPicks, clears: 1 },
                skillShards: shardDrops(world.runSkills, rewardDepth(world.stageIndex), true, world.ultCount),
                // 배속은 순수한 손해가 아니라 선택이어야 한다 — 빨리 돌린 만큼 인장을 더 준다 (2026-09-28)
                expeditionSeals: Math.round(world.expeditionSeals * (speedRef.current > 1 ? 1.25 : 1)),
                lastContent: "dodge",
              },
            );

            // 원정 장 대장 클리어 = 사냥터 지역 개척. 1~4장 대장(10·20·30·40) → 지역 2~5 (2026-10-02, 예전엔 Stage 1~4)
            const openedArea = Math.min(HUNTING_AREAS.length, areaOpenedByClear(world.stageIndex));
            // 끝없는 성벽 — 1장 대장(10 스테이지)을 깨면 열린다
            if (towerFloorOf(world.stageIndex) === 0 && !branch && world.stageIndex + 1 >= TOWER_UNLOCK_STAGE && !nextProgress.towerOpen) {
              nextProgress = await updateCharacterProgress(userHashRef.current, (current) => ({ ...current, towerOpen: true }));
              setShoulderDrop("끝없는 성벽이 열렸다 · 매일 등반권 3장");
            }
            // 장 대장 격파 — 「대장의 활시위」: 대장간 방지권 + 강화석 (예전 4스테이지 추격대장 특수 드랍을 장 대장마다)
            if (towerFloorOf(world.stageIndex) === 0 && !branch && getStage(world.stageIndex).slotKind === "boss") {
              const ch = getStage(world.stageIndex).chapter;
              nextProgress = await updateCharacterProgress(userHashRef.current, (current) => ({
                ...current,
                forgeTicketsPending: current.forgeTicketsPending + 2,
                enhancementMaterials: current.enhancementMaterials + 30 + ch * 15,
              }));
            }
            if (openedArea > 0 && nextProgress.pioneeredArea < openedArea) {
              // 개척 축하 세트(순간 제안)는 BM 간결화로 뺐다 (2026-10-08) — 개척 기록만 남긴다
              nextProgress = await updateCharacterProgress(userHashRef.current, (current) => ({
                ...current,
                pioneeredArea: Math.max(current.pioneeredArea, openedArea),
              }));
              sfxAreaUnlock();
              setPioneeredAreaIndex(openedArea);
              // 첫 지역 개척 = 게임 루프가 처음으로 완성되는 감정 고점 — 리뷰 요청 적기
              if (openedArea === 2) void requestReviewOnce("first-pioneer");
            }

            // 끝없는 성벽 — 층 기록은 방치 배율(M)로 환산된다. 100층당 ×+0.05.
            const floor = towerFloorOf(world.stageIndex);
            if (floor > 0) {
              if (towerTicketPendingRef.current) {
                towerTicketPendingRef.current = false;
                nextProgress = await updateCharacterProgress(userHashRef.current, (current) => consumeTowerTicket(current) ?? current);
              }
              if (floor > nextProgress.towerBestFloor) {
                nextProgress = await updateCharacterProgress(userHashRef.current, (current) => ({
                  ...current,
                  towerBestFloor: Math.max(current.towerBestFloor, floor),
                }));
              }
              if (floor % 10 === 0) {
                sfxTowerMilestone();
                // 비버 상자 (economy/chests, 2026-10-13 P2): 성벽 10층마다 1개 — 허브 상자 줄에서 연다
                nextProgress = await updateCharacterProgress(userHashRef.current, (current) => grantChest(current));
                // 성벽 10층마다 동료 조각 +1 (LIVEOPS §2.2)
                const titansSave = await loadTitansSave(userHashRef.current);
                nextProgress = await updateCharacterProgress(userHashRef.current, (current) => {
                  const target = randomOwnedAlly(titansSave.heroes, Math.random, current.partyIds);
                  return {
                    ...current,
                    allyShards: { ...current.allyShards, [target]: (current.allyShards[target] ?? 0) + 1 },
                  };
                });
              } else {
                sfxTowerFloor(floor);
              }
            }

            // 갈림길 — 별은 따로 기록하고(본선 별 합·마일스톤 밖), 첫 클리어 보상은 한 번 (2026-10-06)
            if (branch && starsGained > 0) {
              const firstId = `dodge-branch:${branch.id}`;
              const first = !nextProgress.claimedRewards.includes(firstId);
              const r = branch.firstReward;
              nextProgress = await updateCharacterProgress(userHashRef.current, (current) => {
                const already = current.claimedRewards.includes(firstId);
                return {
                  ...current,
                  dodgeBranches: { ...current.dodgeBranches, [branch.id]: Math.max(current.dodgeBranches[branch.id] ?? 0, starsGained) },
                  ...(already ? {} : {
                    claimedRewards: [...current.claimedRewards, firstId],
                    sharedCoins: current.sharedCoins + (r.coins ?? 0),
                    enhancementMaterials: current.enhancementMaterials + (r.materials ?? 0),
                    expeditionSeals: current.expeditionSeals + (r.seals ?? 0),
                    redGems: current.redGems + (r.gems ?? 0),
                    forgeTicketsPending: current.forgeTicketsPending + (r.forgeTickets ?? 0),
                    shoulderShards: current.shoulderShards + (r.shoulderShards ?? 0),
                    // 유물 조각 (titans/relics.ts, 2026-10-26) — 남은 조각으로(2026-10-28 중복 소진, 유물 탭에서 소진해 ★ 에)
                    relicSpare: addRelicSpare(current.relicSpare, grantRelicShards(relicMerged(current.relics, current.relicSpare), r.relicShards ?? 0).got),
                  }),
                };
              });
              const treasureNote = treasureBonus > 0 ? ` · 보물 보너스 +${formatGold(treasureBonus)}골드 (오늘 남은 ${treasureLeft}/${TREASURE_DAILY})` : treasureLeft === 0 ? " · 오늘 보물 보너스는 다 받았어요" : "";
              setBranchNote((first ? `갈림길 첫 클리어 · ${branchRewardLabel(r)}` : `갈림길 ${branch.name} · 별 ${starsGained}`) + treasureNote);
            }
            // 별점 기록 — 스테이지별 최고 기록만 남긴다. 12개 마일스톤은 1회 보상.
            if (starsGained > 0 && !branch) {
              const stageKey = String(world.stageIndex);
              const prevStars = nextProgress.dodgeStars[stageKey] ?? 0;
              if (starsGained > prevStars) {
                nextProgress = await updateCharacterProgress(userHashRef.current, (current) => ({
                  ...current,
                  dodgeStars: {
                    ...current.dodgeStars,
                    [stageKey]: Math.max(current.dodgeStars[stageKey] ?? 0, starsGained),
                  },
                }));
              }
              const totalStars = Object.values(nextProgress.dodgeStars).reduce((a, b) => a + b, 0);
              setStarResult({ stars: starsGained, improved: starsGained > prevStars, total: totalStars });
              window.setTimeout(() => setStarResult(null), 2400);
              // 별 단계 보상 — 12(예전 하나) 위로 30 · 60 · 100 · 150 (50 스테이지 × 3 = 150, 2026-10-02)
              for (const [need, gems] of [[30, 10], [60, 15], [100, 20], [150, 30]] as const) {   // 보석 ÷10 (2026-11-18)
                const id = `dodge-stars-${need}`;
                if (totalStars < need || nextProgress.claimedRewards.includes(id)) continue;
                nextProgress = await updateCharacterProgress(userHashRef.current, (current) => (current.claimedRewards.includes(id) ? current : {
                  ...current, redGems: current.redGems + gems, claimedRewards: [...current.claimedRewards, id],
                }));
                setShoulderDrop(`성문 별 ${need}개 달성 · 보석 +${gems}`);
              }
              if (totalStars >= 12 && !nextProgress.claimedRewards.includes("dodge-stars-12")) {
                const titansForStars = await loadTitansSave(userHashRef.current);
                nextProgress = await updateCharacterProgress(userHashRef.current, (current) => {
                  if (current.claimedRewards.includes("dodge-stars-12")) return current;
                  const shards = { ...current.allyShards };
                  for (let i = 0; i < 10; i += 1) {
                    const target = randomOwnedAlly(titansForStars.heroes, Math.random, current.partyIds);
                    shards[target] = (shards[target] ?? 0) + 1;
                  }
                  return {
                    ...current,
                    redGems: current.redGems + 6,
                    allyShards: shards,
                    claimedRewards: [...current.claimedRewards, "dodge-stars-12"],
                  };
                });
                setShoulderDrop("성문 전 별 12개 달성 · 보석 +6 · 동료 조각 +10");
              }
            }

            // 오늘의 첫 원정 클리어 2배 (LIVEOPS §2.4)
            const dodgeToday = new Date().toLocaleDateString("sv-SE");
            if (nextProgress.firstClearDates.dodge !== dodgeToday) {
              nextProgress = await updateCharacterProgress(userHashRef.current, (current) => ({
                ...current,
                sharedCoins: current.sharedCoins + reward, // 기본 보상만큼 추가 = 2배
                firstClearDates: { ...current.firstClearDates, dodge: dodgeToday },
              }));
              setShoulderDrop("오늘의 첫 성문 방어 클리어 · 은화 2배!");
            }

            const chapterIndex = towerFloorOf(world.stageIndex) > 0 ? 3 : getStage(world.stageIndex).chapter;
            const shoulder = EXPEDITION_SHOULDERS[Math.min(3, chapterIndex)];
            const first = !nextProgress.ownedShoulders.includes(shoulder);
            const dropped = first || Math.random() < (barrierRatio(world) >= 0.9 ? .35 : .18);
            if (dropped) {
              const equipped = await updateCharacterProgress(userHashRef.current, (current) => ({
                ...current,
                ownedShoulders: [...new Set([...current.ownedShoulders, shoulder])],
                shoulderShards: current.shoulderShards + (first ? 0 : 15 + Math.min(3, chapterIndex) * 10),
              }));
              setProgress(equipped);
              setShoulderDrop(first ? `${getStage(world.stageIndex).name} 견갑 획득!` : "중복 견갑 · 조각으로 변환");
            } else {
              setProgress(nextProgress);
              setShoulderDrop("");
            }
          })();
          void saveHighScore(userHashRef.current, world.score).then(setHighScore);
          setLastScore(world.score);
          const last = isLastStage(world.stageIndex);
          setAllClear(last);
          setExtracted(false);

          // 성벽은 층을 잇는다(한 번 오르기 = 등반권 1장). 일반 스테이지는 한 판 = 한 스테이지 — 결과 화면에서 다음 스테이지를 고른다 (2026-10-02)
          if (towerFloorOf(world.stageIndex) > 0) {
            const next = world.stageIndex + 1;
            prepareWorldForStage(next);
            lastTsRef.current = 0;
            sound.playStart();
            stateRef.current = "intro";
            setGameState("intro");
          } else {
            stateRef.current = "clear";
            setGameState("clear");
            setStageLabel(getStage(world.stageIndex).name);
            trackEvent("arrow_expedition_clear", { stage: world.stageIndex + 1, score: world.score, duration: Math.round(world.elapsedMs / 1000), combo: world.maxCombo });
          }
        }
      }
      rafRef.current = requestAnimationFrame(loop);
    };

    rafRef.current = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafRef.current);
      sound.stopBgm();
      sound.enterBackground();
      window.removeEventListener("resize", onResize);
      window.removeEventListener("orientationchange", onResize);
      offVisibility();
      window.removeEventListener("pagehide", onPageHide);
      window.removeEventListener("pageshow", onPageShow);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerup", onPointerUp);
      canvas.removeEventListener("pointercancel", onPointerUp);
      canvas.removeEventListener("touchmove", onTouchMove);
      document.removeEventListener("gesturestart", onGesture);
      document.removeEventListener("gesturechange", onGesture);
    };
  // The stage preparer reads mutable world refs and is intentionally not an effect dependency.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [applyInsets, fitCanvas]);

  const prepareWorldForStage = (index: number) => {
    const world = worldRef.current;
    if (!world) return;
    applyInsetsToWorld(world, insetsRef.current);
    // progressRef — 이 함수는 게임 루프의 오래된 클로저에서도 불린다
    loadLoadout(world, shopLevelsRef.current, progressRef.current);
    beginStage(world, index);
    preloadStageSprites(index);
    const stage = getStage(index);
    setStageIndex(index);
    setStageLabel(stage.name);
    setStageIntro(stage.intro);
    setStageRemainMs(stage.durationMs);
    setHp(world.player.hp);
    setMaxHp(world.player.maxHp);
  };

  const handleStart = async (fromStage = 0) => {
    if (!bootReady) return;
    setBranchNote("");
    await unlockAudio();
    dodgeRunIdRef.current = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    trackEvent("arrow_expedition_start", { stage: fromStage + 1, player_power: progress.equippedWeaponLevel });
    perkStageRef.current = -1;
    setAdDoubled(false);
    hudWaveRef.current = 0;
    hudBossRef.current = false;
    setHudBanner(null);
    const world = worldRef.current;
    if (world) {
      applyInsetsToWorld(world, insetsRef.current);
      loadLoadout(world, shopLevelsRef.current, progress);
      resetRun(world, fromStage);
      // 보급 소모 — 산 것을 이번 런에 쓴다. 안 쓰고 남겨 두면 인장만 잠긴다
      const stock = progress.expeditionSupplies;
      const used: SupplyId[] = [];
      if (stock.draft > 0) { world.draftBoost = true; used.push("draft"); }
      if (stock.primed > 0) {
        world.primedMs = PRIMED_MS;
        world.slashGauge = Math.min(99, world.slashGauge + 30);
        used.push("primed");
      }
      if (stock.insurance > 0) {
        world.player.maxHp += 1;
        world.player.hp += 1;
        world.runMods.maxHpBonus += 1;   // 스테이지가 넘어가도 유지되게
        syncBarrierLives(world);          // 생명 +1 = 방어막 +15%
        used.push("insurance");
      }
      if (used.length) {
        setHp(world.player.hp);
        setMaxHp(world.player.maxHp);
        showBanner("보급 사용", used.map((id) => SUPPLY_BY_ID[id].name).join(" · "), false);
        void (async () => {
          const next = await updateCharacterProgress(userHashRef.current, (p) => {
            const s = { ...p.expeditionSupplies };
            used.forEach((id) => { s[id] = Math.max(0, (s[id] ?? 0) - 1); });
            return { ...p, expeditionSupplies: s };
          });
          setProgress(next);
        })();
      }
    }
    prepareWorldForStage(fromStage);
    // 출발 전 2택 사건 — 메뉴에서 고른 것(없으면 첫째 = 안전한 쪽). 상인은 인장이 있어야 한다
    setPactOffer(null);
    const startEv = dayEventFor(fromStage, "start");
    if (startEv && world) {
      let pick: DayEventChoice["id"] = startEv.choices.some((c) => c.id === startChoiceRef.current) ? (startChoiceRef.current as DayEventChoice["id"]) : startEv.choices[0].id;
      const chosen = startEv.choices.find((c) => c.id === pick)!;
      if (chosen.seals) {
        if (progress.expeditionSeals >= chosen.seals) {
          const cost = chosen.seals;
          void updateCharacterProgress(userHashRef.current, (p) => ({ ...p, expeditionSeals: Math.max(0, p.expeditionSeals - cost) })).then(setProgress);
        } else pick = startEv.choices[0].id;
      }
      applyDayChoice(world, pick);
      const shown = startEv.choices.find((c) => c.id === pick)!;
      showBanner(shown.label, shown.desc, false);
    }
    scoreRef.current = 0;
    setScore(0);
    setCombo(0);
    hudComboRef.current = 0;
    setCoinGain(0);
    setAllClear(false);
    setExtracted(false);
    clearKeys(inputRef.current);
    setPointer(inputRef.current, false);
    lastTsRef.current = 0;
    soundRef.current.playStart();
    syncState("intro");
  };

  /** 결과 공유 카드 (RETENTION H) — 별점·전투력·칭호를 canvas 카드로 */
  const shareDodgeCard = async () => {
    const stars = Object.values(progress.dodgeStars).reduce((a, b) => a + b, 0);
    const st = getStage(stageIndex);
    const blob = await renderShareCard({
      headline: extracted ? "보급품 확보" : allClear ? "전 스테이지 클리어" : `${stageLabel} 클리어`,
      // 예전 "원정 별 n/12" 는 4 스테이지 시절 숫자였다 — 50 스테이지 × 3 (2026-10-06)
      subline: `${CHAPTERS[st.chapter]?.name ?? ""} · 점수 ${lastScore.toLocaleString()} · 성문 별 ${stars}/${STAGES.length * 3}`,
      backdrop: STAGE_BACKGROUNDS[Math.max(0, Math.min(STAGE_BACKGROUNDS.length - 1, st.chapter))],
      ...(await shareCardExtras(userHashRef.current, progress)),
      stars: (branchOf(stageIndex) ? progress.dodgeBranches[branchOf(stageIndex)!.id] : progress.dodgeStars[String(stageIndex)]) ?? 0,
      power: combatPower(progress),
      titleName: progress.activeTitle ? TITLES[progress.activeTitle]?.name : undefined,
      titleColor: progress.activeTitle ? TITLES[progress.activeTitle]?.color : undefined,
      characterSheet: sheetFor(progress.activeCharacter, "idle"),
      accent: "#7dd3fc",
    });
    if (!blob) return;
    const result = await shareCard(blob);
    setShoulderDrop(result === "shared" ? "기록 카드를 공유했습니다" : result === "opened" ? "기록 카드를 새 탭에 열었습니다 — 길게 눌러 저장" : result === "shown" ? "기록 카드를 띄웠습니다 — 스크린샷으로 저장하세요" : "공유를 지원하지 않는 환경입니다");
  };

  /** 성문 보급소 결제 — QA 빌드 테스트 모드면 무료 테스트 지급, 아니면 스토어 (payments/store.purchaseProduct) */
  const handleBuyProduct = async (productId: string) => {
    if (buyingProduct) return;
    setBuyingProduct(productId);
    try {
      const r = await purchaseProduct(userHashRef.current, productId);
      const name = STORE_PRODUCTS.find((p) => p.id === productId)?.name ?? productId;
      if (r.status === "granted" && r.progress) { setProgress(r.progress); showToast(`${name} 구매 완료${r.bonus ? ` · 보너스 보석 +${r.bonus}` : ""}`); }
      else if (r.status === "duplicate") showToast("이미 지급된 구매입니다");
      else if (r.status === "pending") showToast("결제 확인 중입니다 — 확인되면 자동으로 지급됩니다", 3200);
      else if (r.status === "unavailable") showToast(paidStoreNote(), 3200);
    } finally {
      setBuyingProduct(null);
    }
  };
  /** 원정 기금 단계 수령 */
  const handleClaimFund = (tierId: string) => {
    let gems = 0;
    void updateCharacterProgress(userHashRef.current, (current) => { const r = claimGateFundTier(current, tierId); gems = r.gems; return r.progress; })
      .then((next) => { setProgress(next); if (gems > 0) showToast(`성문 기금 보석 +${gems}`); });
  };
  /** 구매 복원 — 스토어 내역으로 지급 전에 죽은 구매·재설치 영구 상품을 되살리고 환불을 거둔다 */
  const handleRestorePurchases = async () => {
    showToast("구매 내역을 확인하는 중…", 6000);
    const r = await reconcileStore(userHashRef.current);
    // 바뀐 것이 있을 때만 사냥터에 알린다 — 없을 때 알리면 사냥터가 "0건 회수" 토스트를 띄웠다
    if (r.granted || r.revoked || r.cores) window.dispatchEvent(new CustomEvent("dodgebullets:store-reconciled", { detail: { ...r, handled: false } }));
    setProgress(await loadCharacterProgress(userHashRef.current));
    showToast(r.granted || r.revoked ? `구매 ${r.granted}건 지급 · ${r.revoked}건 회수` : "되살릴 구매가 없습니다");
  };

  /** 기본 사격 강화 — 골드만 쓴다 (2026-10-02). 즉시 전투 월드에 반영 */

  /** 스킬 강화 — 골드(공용 코인)와 **그 스킬의 조각**을 쓰고 레벨을 올린다. 즉시 스탯에 반영된다 */
  const handleUpgradeSkill = useCallback((id: ExpeditionSkillId) => {
    const current = progress;
    const def = SKILL_BY_ID[id];
    const lv = current.expeditionSkills[id] ?? 0;
    if (lv >= SKILL_MAX_LEVEL || !skillUnlocked(def, current.level, lv)) return;
    const cost = skillCost(def, lv + 1);
    if (current.sharedCoins < cost.gold || (current.expeditionShards[id] ?? 0) < cost.shards || current.expeditionSeals < cost.seals) return;
    void (async () => {
      const next = await updateCharacterProgress(userHashRef.current, (p) => {
        // 저장된 값으로 다시 본다 — 빠르게 두 번 누르면 밖의 검사는 둘 다 통과한다
        const now = p.expeditionSkills[id] ?? 0;
        if (now >= SKILL_MAX_LEVEL) return p;
        const c = skillCost(def, now + 1);
        if (p.sharedCoins < c.gold || (p.expeditionShards[id] ?? 0) < c.shards || p.expeditionSeals < c.seals) return p;
        return {
          ...p,
          sharedCoins: p.sharedCoins - c.gold,
          expeditionSeals: p.expeditionSeals - c.seals,
          expeditionShards: { ...p.expeditionShards, [id]: (p.expeditionShards[id] ?? 0) - c.shards },
          expeditionSkills: { ...p.expeditionSkills, [id]: now + 1 },
          // 처음 배운 스킬 무기는 빈 칸이 있으면 바로 장착 — 배우고도 장착을 몰라 안 쏘는 일이 없게 (2026-10-02)
          expeditionLoadout: now === 0 && id !== "ultimate" && p.expeditionLoadout.length < LOADOUT_MAX && !p.expeditionLoadout.includes(id)
            ? [...p.expeditionLoadout, id] : p.expeditionLoadout,
        };
      });
      setProgress(next);
      const merged = mergeShopLevels(shopLevelsRef.current, derivedShopLevels(next));
      if (worldRef.current) loadLoadout(worldRef.current, merged, next);
    })();
  }, [progress]);

  /** 스킬 무기 장착/해제 — 4칸 (2026-10-02). 배운 것만, 가득이면 아무것도 하지 않는다(화면이 먼저 해제를 안내) */
  const handleToggleLoadout = useCallback((id: SkillWeaponId) => {
    void (async () => {
      const next = await updateCharacterProgress(userHashRef.current, (p) => {
        const on = p.expeditionLoadout.includes(id);
        if (on) return { ...p, expeditionLoadout: p.expeditionLoadout.filter((x) => x !== id) };
        if ((p.expeditionSkills[id] ?? 0) <= 0 || p.expeditionLoadout.length >= LOADOUT_MAX) return p;
        return { ...p, expeditionLoadout: [...p.expeditionLoadout, id] };
      });
      setProgress(next);
      const merged = mergeShopLevels(shopLevelsRef.current, derivedShopLevels(next));
      if (worldRef.current) loadLoadout(worldRef.current, merged, next);
    })();
  }, []);

  /** 원거리 무기 교체 — 같은 캐릭터에 활/지팡이를 바꿔 끼운다. 맨손은 없다 */
  const handleEquipWeapon = useCallback((id: RangedWeaponId) => {
    void (async () => {
      const next = await updateCharacterProgress(userHashRef.current, (p) => {
        const def = id === "none" ? null : WEAPON_BY_ID[id];
        if (def && !weaponUnlocked(def, p.dodgeBestStage)) return p;   // 잠긴 무기는 못 낀다
        if (id === "none") return p;                                       // 맨손은 없다 — 활만 쓰는 콘텐츠다 (2026-10-01)
        // 2026-10-27 — 사냥터 · 댐 방어전 공용 장착 무기(equippedWeaponKind)를 바꾼다
        return { ...p, expeditionWeapon: id, equippedWeaponKind: id };
      });
      setProgress(next);
      const merged = mergeShopLevels(shopLevelsRef.current, derivedShopLevels(next));
      if (worldRef.current) loadLoadout(worldRef.current, merged, next);
    })();
  }, []);

  /** 동료 출격 고르기 (2026-11-11) — 편성 동료 중 하나 · 같은 동료를 다시 누르면 뺀다 */
  const handlePickSupportAlly = useCallback((id: string | null) => {
    void (async () => {
      const next = await updateCharacterProgress(userHashRef.current, (p) => ({ ...p, supportAlly: id && p.partyIds.includes(id as (typeof p.partyIds)[number]) ? (id as (typeof p.partyIds)[number]) : null }));
      setProgress(next);
      const merged = mergeShopLevels(shopLevelsRef.current, derivedShopLevels(next));
      if (worldRef.current) loadLoadout(worldRef.current, merged, next);
    })();
  }, []);

  /** 칩 강화 — 원정 인장을 쓴다. 보급창과 같은 재화라 "칩이냐 보급이냐"가 선택이 된다 */
  const handleUpgradeChip = useCallback((id: ChipId) => {
    const lv = progress.expeditionChips[id] ?? 0;
    if (lv >= CHIP_MAX_LEVEL) return;
    const cost = chipCost(lv + 1);
    if (progress.expeditionSeals < cost) return;
    void (async () => {
      const next = await updateCharacterProgress(userHashRef.current, (p) => {
        const now = p.expeditionChips[id] ?? 0;
        if (now >= CHIP_MAX_LEVEL) return p;
        const c = chipCost(now + 1);
        if (p.expeditionSeals < c) return p;
        return { ...p, expeditionSeals: p.expeditionSeals - c, expeditionChips: { ...p.expeditionChips, [id]: now + 1 } };
      });
      setProgress(next);
      const merged = mergeShopLevels(shopLevelsRef.current, derivedShopLevels(next));
      if (worldRef.current) loadLoadout(worldRef.current, merged, next);
    })();
  }, [progress]);

  /** 칩 탈착 — 같은 칩을 다시 누르면 빼고, 다른 칸에 이미 끼워 둔 것은 옮겨 온다 */
  const handleEquipChip = useCallback((slot: number, id: ChipId | null) => {
    void (async () => {
      const next = await updateCharacterProgress(userHashRef.current, (p) => {
        const slots = [...p.equippedChips];
        if (id && slots.includes(id)) slots[slots.indexOf(id)] = null;
        slots[slot] = slots[slot] === id ? null : id;
        return { ...p, equippedChips: slots };
      });
      setProgress(next);
      const merged = mergeShopLevels(shopLevelsRef.current, derivedShopLevels(next));
      if (worldRef.current) loadLoadout(worldRef.current, merged, next);
    })();
  }, []);

  /** 보급 구매 — 인장을 "지금 쓰는" 자리. 칩과 같은 재화라 선택이 생긴다 */
  /** 끝없는 성벽 — 등반권 1장을 쓰고 오른다. 없으면 어디서 사는지 알려 준다 (2026-10-02) */
  const startTowerClimb = async () => {
    if (progress.towerTickets <= 0) {
      setSettingsToast(`등반권이 없습니다 · 매일 3장 무료 · 정비 > 보급(인장 ${TOWER_TICKET_SEALS}) · 사냥터 상점 '특별'(보석)`);
      window.setTimeout(() => setSettingsToast(""), 3200);
      return;
    }
    // 2026-10-13 P0: 등반권은 첫 층을 깼을 때 쓴다 — 1층에서 죽으면 그대로. 시작 조건(>0)만 본다
    towerTicketPendingRef.current = true;
    void handleStart(TOWER_START_INDEX);
  };
  // 허브 "끝없는 성벽" 카드 → 출발 카드 (2026-10-26 사용자: "무한성벽 콘텐츠 수정") — 예전엔 누르자마자 1층이 시작돼 등반권·최고 층·보상을 볼 틈이 없었다.
  // 카드는 성문 메뉴 위에 뜨고, 등반 시작을 눌러야 오른다. 성문 방어를 떠나면 의도는 지운다
  useEffect(() => {
    if (towerIntent && appMode !== "dodge") setTowerIntent(false);
  }, [towerIntent, appMode]);

  /** 소탕 — 예산을 쓰고 보상을 받는다 (game/sweep) */
  const doSweep = async (stageIndex: number, mult: SweepMultiplier) => {
    const check = canSweep(progress, stageIndex, mult);
    if (!check.ok) { setSettingsToast(check.reason); window.setTimeout(() => setSettingsToast(""), 2800); return; }
    const box: { reward: SweepReward | null } = { reward: null };
    const next = await updateCharacterProgress(userHashRef.current, (p) => { const r = applySweep(p, stageIndex, mult); box.reward = r.reward; return r.progress; });
    setProgress(next);
    const got = box.reward;
    if (got) setShoulderDrop(`소탕 ×${mult} · S${stageIndex + 1} · 은화 +${got.coins.toLocaleString()} · 견갑 조각 +${got.shoulderShards}`);
  };

  /** 원정 보급창에서 인장으로 등반권 1장 */
  const handleBuyTowerTicket = useCallback(() => {
    void (async () => {
      const next = await updateCharacterProgress(userHashRef.current, (p) => buyTowerTicketWithSeals(p) ?? p);
      setProgress(next);
    })();
  }, []);

  const handleBuySupply = useCallback((id: SupplyId) => {
    const def = SUPPLY_BY_ID[id];
    if (progress.expeditionSeals < def.seals) return;
    if ((progress.expeditionSupplies[id] ?? 0) >= SUPPLY_MAX) return;
    void (async () => {
      const next = await updateCharacterProgress(userHashRef.current, (p) => {
        const have = p.expeditionSupplies[id] ?? 0;
        if (p.expeditionSeals < def.seals || have >= SUPPLY_MAX) return p;
        return { ...p, expeditionSeals: p.expeditionSeals - def.seals, expeditionSupplies: { ...p.expeditionSupplies, [id]: have + 1 } };
      });
      setProgress(next);
    })();
  }, [progress]);

  /** 일일 임무 보상 수령 — 보상은 인장이라 칩·보급으로 되돌아간다 */
  const handleClaimDaily = useCallback((id: DailyId) => {
    if (!dailyClaimable(rolledDaily(progress.expeditionDaily), id)) return;
    void (async () => {
      const next = await updateCharacterProgress(userHashRef.current, (p) => {
        const d = rolledDaily(p.expeditionDaily);
        if (!dailyClaimable(d, id)) return p;
        return {
          ...p,
          expeditionSeals: p.expeditionSeals + DAILY_BY_ID[id].seals,
          expeditionDaily: { ...d, claimed: [...d.claimed, id] },
        };
      });
      setProgress(next);
    })();
  }, [progress]);

  const handleBeginPlay = useCallback(() => {
    lastTsRef.current = 0;
    // 첫 원정 1회: 슬로모션 튜토리얼 시작 + 기록 (다음 판부터는 정상 속도)
    if (tutorialEligibleRef.current && worldRef.current?.stageIndex === 0) {
      tutorialEligibleRef.current = false;
      tutorialRef.current = true;
      tutorialStartRef.current = performance.now();
      setTutorialActive(true);
      void updateCharacterProgress(userHashRef.current, (current) =>
        current.claimedRewards.includes("dodge-tutorial")
          ? current
          : { ...current, claimedRewards: [...current.claimedRewards, "dodge-tutorial"] },
      );
    }
    syncState("playing");
    soundRef.current.startBgm();
  }, [syncState]);

  useEffect(() => {
    if (gameState !== "intro") return;
    const id = window.setTimeout(() => {
      if (stateRef.current === "intro") handleBeginPlay();
    }, 750);
    return () => window.clearTimeout(id);
  }, [gameState, stageIndex, handleBeginPlay]);

  /** 갈림길을 깬 뒤 '다음' — 같은 루트의 다음 칸, 끝이면 지도로 */
  const nextBranchIndex = (() => {
    const b = branchOf(stageIndex);
    if (!b) return null;
    const next = BRANCHES.find((x) => "branch" in x.requires && x.requires.branch === b.id);
    return next ? next.index : null;
  })();
  const handleNextStage = () => {
    if (isBranchIndex(stageIndex)) {
      if (nextBranchIndex !== null) void handleStart(nextBranchIndex);
      else { syncState("ready"); setMenuTab("play"); }
      return;
    }
    if (allClear || extracted) {
      syncState("ready");
      setMenuTab("play");
      // 본선 50 을 다 깨면 그다음은 끝없는 성벽 — 출발 카드(등반권 · 최고 층 · 보상)를 바로 띄운다 (2026-11-13 사용자: "성벽으로 잇기")
      if (allClear && !extracted) { setStarResult(null); setTowerIntent(true); }
      return;
    }
    // 한 판 = 한 스테이지 — 다음 스테이지는 새 판으로 (카드·런 레벨은 새로) (2026-10-02)
    void handleStart(Math.min(STAGES.length - 1, stageIndex + 1));
  };

  const handleRestart = () => {
    void handleStart(stageIndex);
  };

  const handleExtract = () => {
    const world = worldRef.current;
    if (!world || stateRef.current !== "playing" || world.stageElapsedMs < 15_000) return;
    const stage = getStage(world.stageIndex);
    const survivalRatio = Math.min(1, world.stageElapsedMs / stage.durationMs);
    const reward = extractCoinValue(world, progress.talents);
    const growth = dodgeClearReward(world.stageIndex, world.maxCombo);
    soundRef.current.stopBgm();
    soundRef.current.playCoin();
    clearKeys(inputRef.current);
    setPointer(inputRef.current, false);
    stateRef.current = "clear";
    setGameState("clear");
    setExtracted(true);
    setAllClear(false);
    setCoinGain(reward);
    setLastScore(world.score);
    void (async () => {
      const nextCoins = await saveCoins(userHashRef.current, coinsRef.current + reward);
      coinsRef.current = nextCoins;
      setCoins(nextCoins);
      const nextProgress = await grantCharacterReward(
        userHashRef.current,
        `dodge:${dodgeRunIdRef.current}:extract:${world.stageIndex}`,
        {
          exp: Math.floor(growth.exp * survivalRatio * 0.65),
          sharedCoins: reward,
          enhancementMaterials: Math.max(1, Math.floor(growth.materials * survivalRatio * 0.6)
            + Math.floor(world.supplies / 10) + world.enemyKills + world.perfectDodges + world.chests * 3),
          dailyProgress: { skillKills: world.skillKills, epicPicks: world.epicPicks, clears: 0 },
          skillShards: shardDrops(world.runSkills, world.stageIndex, false, world.ultCount),
          lastContent: "dodge",
        },
      );
      setProgress(nextProgress);
    })();
  };

  const handleBackToReady = () => {
    soundRef.current.stopBgm();
    syncState("ready");
    setMenuTab("play");
  };

  const handleBackToHub = () => {
    soundRef.current.stopBgm();
    syncState("ready");
    setMenuTab("play");
    setProfileRefresh((value) => value + 1);
    setMode("titans");
    // 화면의 progress 가 아니라 저장본에서 합친다 — 오래된 화면 값이 부팅 결제 정산·다른 화면의 저장을 덮어쓰지 않게
    void migrateLegacyProgress(userHashRef.current).then(setProgress);
  };

  // 보급소 삭제 후: 기동·검격 스탯은 캐릭터 성장에서 파생된다. 진행도가 바뀔 때마다
  // (강화·레벨업 후 복귀) 저장된 구매 레벨과 파생 레벨 중 높은 쪽을 적용한다.
  useEffect(() => {
    if (!bootReady) return;
    const merged = mergeShopLevels(shopLevelsRef.current, derivedShopLevels(progress));
    const changed = (Object.keys(merged) as ShopUpgradeId[]).some((id) => merged[id] !== shopLevelsRef.current[id]);
    if (!changed) return;
    shopLevelsRef.current = merged;
    setShopLevels(merged);
    if (worldRef.current) loadLoadout(worldRef.current, merged, progress);
    void saveShopLevels(userHashRef.current, merged);
  }, [bootReady, progress]);

  const confirmExit = async () => {
    soundRef.current.stopBgm();
    soundRef.current.enterBackground();
    setExitOpen(false);
    // 네이티브(안드로이드/iOS)면 Capacitor 경로, 아니면 앱인토스 closeView.
    if (await exitAppNative()) return;
    await closeMiniApp();
    // 토스 closeView 가 화면을 닫으면 여기까지 와도 보이지 않는다. 웹(카톡·브라우저 탭)은 스크립트로 탭을 닫을 수 없어
    // 아무 일이 없었다 — 창 닫기를 시도하고, 남아 있으면 종료 화면을 덮는다 (저장은 이미 끝나 있다)
    try { window.close(); } catch { /* 스크립트가 연 창이 아니면 닫히지 않는다 */ }
    window.setTimeout(() => { if (!document.hidden) setGameClosed(true); }, 400);
  };

  const openCommunity = () => {
    if (!COMMUNITY_URL) return;
    window.open(COMMUNITY_URL, "_blank", "noopener,noreferrer");
    setSettingsOpen(false);
  };

  const qaMode = import.meta.env.DEV && new URLSearchParams(location.search).has("qa");
  const isNewRecord = lastScore > 0 && lastScore >= highScore;
  const stage = getStage(stageIndex);
  const towerFloor = towerFloorOf(stageIndex);
  const expeditionElapsed = Math.max(0, stage.durationMs - stageRemainMs);
  const expeditionRatio = Math.min(1, expeditionElapsed / stage.durationMs);

  const dockStyle = {
    paddingTop: insets.top,
    paddingLeft: insets.left,
    paddingRight: insets.right,
  } as const;

  const [dockLeft, setDockLeft] = useState(skillDockLeft);
  // 설정 메뉴 — 사냥터에서는 TitansGame 헤더(마이페이지 옆)에, 마이페이지에서는 독에 그린다 (2026-10-08 사용자: "설정 버튼을 마이페이지 쪽으로")
  const settingsNode = (
          <div className="settings-wrap">
            <button
              type="button"
              className="settings-toggle"
              onClick={() => setSettingsOpen((open) => !open)}
              aria-expanded={settingsOpen}
              aria-haspopup="menu"
            >
              {/* 2026-10-08 사용자: 설정 아이콘을 마이페이지 쪽에 — 생성 톱니 아이콘, 글자는 보조기술·검사용으로만 */}
              <img className="settings-gear" src={assetUrl("ui/content-icons/nav-settings.png")} alt="" aria-hidden="true" /><span className="settings-label">설정</span>
            </button>
            {settingsOpen && <div className="settings-backdrop" onClick={() => setSettingsOpen(false)} aria-hidden="true" />}
            {settingsOpen && (
              <div className="settings-menu" role="menu">
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    // setMode 로 — appModeRef 가 "titans" 에 남아 안드로이드 뒤로 가기가 앱을 내렸다 (2026-10-21)
                    setMode("profile");
                  }}
                >
                  <span><ContentIcon name="profile" /> 마이페이지</span><b>›</b>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => void toggleSound()}
                  aria-pressed={soundOn}
                >
                  <span>사운드</span>
                  <b>{soundOn ? "ON" : "OFF"}</b>
                </button>
                {soundOn && <VolumeSliders />}
                {/* 마이페이지 · 소리만 위에, 나머지는 더 보기 안 (2026-11-05) */}
                <button type="button" role="menuitem" className="settings-more" aria-expanded={settingsMore} onClick={() => setSettingsMore((v) => !v)}>
                  <span>더 보기</span><b>{settingsMore ? "▴" : "▾"}</b>
                </button>
                {settingsMore && <>
                <button
                  type="button"
                  role="menuitem"
                  className="settings-skill-dock"
                  aria-pressed={dockLeft}
                  onClick={() => { setSkillDockLeft(!dockLeft); setDockLeft(!dockLeft); }}
                >
                  <span>스킬 칸 위치</span>
                  <b>{dockLeft ? "왼쪽" : "주인공 곁"}</b>
                </button>
                {/* 그림체 (2026-11-17, /goal ③) — 셀(기본) · 도트 · 실사(2026-12-07, 실사 그림이 있을 때만). 바꾸면 다시 불러온다(ui/artStyle) */}
                <button
                  type="button"
                  role="menuitem"
                  className="settings-art-style"
                  aria-pressed={getArtStyle() !== "cel"}
                  data-art={getArtStyle()}
                  onClick={() => { const next = nextArtStyle(); setSettingsOpen(false); showToast(`${ART_STYLE_LABEL[next]} 그림체로 바꿔요`, 1200); window.setTimeout(() => setArtStyle(next), 250); }}
                  title="셀: 평면 색 · 굵은 외곽선(기본) / 실사: 털 · 사진 질감(그림이 있는 칸만) / 도트: 같은 캐릭터를 낮은 해상도 도트로"
                >
                  <span>그림체</span>
                  <b>{ART_STYLE_LABEL[getArtStyle()]}</b>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  className="settings-fx"
                  onClick={() => { const next = !fxLow; setLowFx(next); setFxLow(next); }}
                  aria-pressed={!fxLow}
                  title="저사양: 반짝이·광선·흐림 그림자 같은 이펙트를 줄인다 (느린 기기에서 자동으로 켜지기도 한다)"
                >
                  <span>이펙트</span>
                  <b>{fxLow ? "저사양" : "전체"}</b>
                </button>
                {/* 외부 그림 크레딧 (2026-11-23) — Sketchfab CC BY 모델(우리 그림체로 다시 렌더). CC BY 는 작가 표기가 조건이라 게임 안에서 볼 수 있게 */}
                <button type="button" role="menuitem" className="settings-credits-toggle" aria-expanded={creditsOpen} onClick={() => setCreditsOpen((v) => !v)}>
                  <span>외부 그림 크레딧</span><b>{creditsOpen ? "▴" : "▾"}</b>
                </button>
                {creditsOpen && (
                  <div className="settings-credits" role="note">
                    <small>{CREDIT_LICENSE}</small>
                    {SKETCHFAB_CREDITS.map((c) => <p key={c.url}><b>{c.title}</b> · {c.author}<br /><small>{c.use} · {c.url.replace("https://", "")}</small></p>)}
                  </div>
                )}
                {/* 전체 화면 (2026-10-14, 사용자: "가로모드 전체화면"): 브라우저 주소창·도구줄을 숨긴다. 지원 브라우저(안드로이드 크롬 등)에서만 보이고, 앱(Capacitor)은 이미 전체 화면 */}
                {/* 인앱 브라우저(카카오톡 등)는 Fullscreen API 가 없다 → "브라우저로 열기"(카카오 openExternal · 안드로이드 크롬 intent) 또는 안내 (2026-10-14 보완) */}
                {(() => {
                  const fm = fullscreenMode();
                  if (fm.kind === "none") return null;
                  return (
                    <button
                      type="button"
                      role="menuitem"
                      className={`settings-fullscreen fs-${fm.kind}`}
                      onClick={() => {
                        setSettingsOpen(false);
                        if (fm.kind === "toggle") void toggleFullscreen();
                        else if (fm.kind === "external") { showToast(`${fm.app} 밖 브라우저로 엽니다 — 거기서 전체 화면이 됩니다`, 2600); window.location.href = fm.url; }
                        else showToast(`${fm.app} 안에서는 전체 화면이 안 됩니다 — 오른쪽 위 메뉴 → '다른 브라우저로 열기'`, 3600);
                      }}
                    >
                      <span>전체 화면</span>
                      <b>{fm.kind === "toggle" ? (isFullscreen() ? "끄기" : "켜기") : "브라우저로 열기"}</b>
                    </button>
                  );
                })()}
                <button type="button" role="menuitem" className="settings-orientation" onClick={cycleOrientation} aria-label={`화면 방향 ${ORIENTATION_LABEL[orientationPref]}`}>
                  <span>화면 방향</span><b>{ORIENTATION_LABEL[orientationPref]}</b>
                </button>
                <button type="button" role="menuitem" onClick={() => { setSettingsOpen(false); setGuideOpen(true); }}>
                  <span>게임 가이드</span><b>진행법</b>
                </button>
                {/* 온보딩(§8) — 이벤트류는 마지막 단계(4)에서 열린다 */}
                {!attendanceDone && (
                  <button
                    type="button"
                    role="menuitem"
                    disabled={((progress.onboardingStep < 4 || !ladderOpen("events", progress.titanBestStage)) && !qaOpen)}
                    onClick={() => { setSettingsOpen(false); setAttendanceByMenu(true); setAttendanceOpen(true); }}
                  >
                    <span>출석 이벤트</span><b>{((progress.onboardingStep < 4 || !ladderOpen("events", progress.titanBestStage)) && !qaOpen) ? "잠김" : "30일"}</b>
                  </button>
                )}
                <button
                  type="button"
                  role="menuitem"
                  disabled={((progress.onboardingStep < 4 || !ladderOpen("events", progress.titanBestStage)) && !qaOpen)}
                  onClick={() => { setSettingsOpen(false); setEventOpen(true); }}
                >
                  <span>모험가 이벤트</span><b>{((progress.onboardingStep < 4 || !ladderOpen("events", progress.titanBestStage)) && !qaOpen) ? "잠김" : "NEW"}</b>
                </button>
                <button type="button" role="menuitem" onClick={() => { setSettingsOpen(false); setBackupOpen(true); }}>
                  <span>세이브 백업</span><b className="menu-badge-warn">권장</b>
                </button>
                {paymentEnvironment() !== "web" && (
                  <button type="button" role="menuitem" onClick={() => { setSettingsOpen(false); void handleRestorePurchases(); }}>
                    <span>구매 복원</span><b>스토어</b>
                  </button>
                )}
                {/* 테스트용 — 보석 무제한. 라이브에 노출되지 않도록 DEV 빌드이거나 빌드 라벨을 7번 탭해 테스트 모드를 연 뒤에만 보인다 */}
                {QA_BUILD && (import.meta.env.DEV || testMode) && <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    const on = localStorage.getItem(QA_GEMS_KEY) === "1";
                    if (on) localStorage.removeItem(QA_GEMS_KEY); else localStorage.setItem(QA_GEMS_KEY, "1");
                    setSettingsOpen(false);
                    void updateCharacterProgress(userHashRef.current, (current) => (on ? current : { ...current, redGems: QA_GEMS_AMOUNT })).then((next) => setProgress(next));
                  }}
                  aria-pressed={qaGemsEnabled()}
                >
                  <span>테스트 · 보석 무제한</span><b>{qaGemsEnabled() ? "ON" : "OFF"}</b>
                </button>}
                {/* QA 빌드 전용 (2026-11-13, 사용자 목표 "신규 유저 시점으로 보기") — 숨은 7탭 대신 보이는 두 줄. 바꾸면 다시 불러온다 */}
                {QA_BUILD && (
                  <button type="button" role="menuitem" className="settings-qa-test" disabled={freshProfileActive()} aria-pressed={testMode}
                    onClick={() => { try { const on = !testMode; localStorage.setItem(TEST_PHASE_KEY, on ? "1" : "0"); localStorage.setItem(QA_MODE_KEY, on ? "1" : "0"); if (!on) localStorage.removeItem(QA_GEMS_KEY); } catch { /* 저장 불가 */ } location.reload(); }}>
                    <span>테스트 모드 · 전부 해금 · 보석 ∞</span><b>{freshProfileActive() ? "신규 보기 중" : testMode ? "ON" : "OFF"}</b>
                  </button>
                )}
                {QA_BUILD && (
                  <button type="button" role="menuitem" className="settings-qa-fresh" aria-pressed={freshProfileActive()}
                    onClick={() => { try { if (freshProfileActive()) localStorage.removeItem(QA_PROFILE_KEY); else localStorage.setItem(QA_PROFILE_KEY, "fresh"); } catch { /* 저장 불가 */ } location.reload(); }}>
                    <span>신규 유저로 보기 · 빈 저장</span><b>{freshProfileActive() ? "ON" : "OFF"}</b>
                  </button>
                )}
                <button type="button" role="menuitem" className="settings-build" onClick={tapBuildLabel}>
                  <span>비버 키우기</span><b>{testMode ? "테스트 모드" : `빌드 ${BUILD_LABEL}`}</b>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  title="문의 시 GitHub Issues에 붙여넣어 주세요"
                  onClick={() => {
                    // 0건이면 비활성 버튼이라 눌러도 아무 일이 없었다 — 안내를 띄운다. 클립보드가 막힌 인앱 브라우저에선 직접 복사 창 (2026-10-02)
                    if (errorLogCount() === 0) {
                      setSettingsToast("기록된 오류가 없습니다");
                      window.setTimeout(() => setSettingsToast(""), 2200);
                      return;
                    }
                    const text = serializeErrorLog();
                    void copyToClipboard(text).then((done) => {
                      if (!done) { setSettingsOpen(false); setErrorLogText(text); return; }
                      setSettingsToast("오류 로그를 클립보드에 복사했습니다");
                      window.setTimeout(() => setSettingsToast(""), 2200);
                    });
                  }}
                >
                  <span>오류 로그 복사</span>
                  <b>{errorLogCount()}건</b>
                </button>
                {/* 카페 주소가 없는 빌드에선 숨긴다 — "준비 중" 비활성 버튼은 고장 난 메뉴로 보였다 (2026-10-02) */}
                {COMMUNITY_URL && (
                  <button type="button" role="menuitem" onClick={openCommunity} title="공식 카페 글 열기">
                    <span>카페 글 가기</span>
                    <b>↗</b>
                  </button>
                )}
                <button
                  type="button"
                  role="menuitem"
                  className="settings-exit"
                  onClick={() => {
                    setSettingsOpen(false);
                    setExitOpen(true);
                  }}
                >
                  <span>게임 종료</span>
                  <b>›</b>
                </button>
                </>}
              </div>
            )}
          </div>
  );

  return (
    <div className="game-root">
      <canvas
        ref={canvasRef}
        className={`game-canvas ${appMode === "dodge" ? "is-active" : "is-inactive"}`}
        aria-label="성문 방어 게임 화면"
        aria-hidden={appMode !== "dodge"}
      />

      <div className={`sound-dock ${appMode === "dodge" && (gameState === "playing" || gameState === "paused") ? "in-battle" : ""}`} style={dockStyle}>
        {appMode === "profile" && settingsNode}
        {appMode === "dodge" && (
          <>
            {/* 전투 중엔 일시정지 · 배속만 왼쪽 위에 (2026-11-06, 참고 슈팅 화면) — 사운드 · 사냥터로는 일시정지 창 안으로 */}
            {!(gameState === "playing" || gameState === "paused" || gameState === "perk") && <button
              type="button"
              className="sound-toggle"
              onClick={() => void toggleSound()}
              aria-pressed={soundOn}
              aria-label={soundOn ? "사운드 끄기" : "사운드 켜기"}
            >
              {soundOn ? "사운드 On" : "사운드 Off"}
            </button>}
            {(gameState === "playing" || gameState === "paused") && (
              <>
                <button
                  type="button"
                  className="battle-toggle"
                  aria-pressed={gameState === "paused"}
                  aria-label={gameState === "paused" ? "계속하기" : "일시정지"}
                  onClick={() => {
                    const next = stateRef.current === "paused" ? "playing" : "paused";
                    lastTsRef.current = 0;
                    stateRef.current = next;
                    setGameState(next);
                  }}
                >
                  <i className="pause-glyph" aria-hidden="true" />
                  <span className="vh">{gameState === "paused" ? "계속" : "일시정지"}</span>
                </button>
                <button
                  type="button"
                  className="battle-toggle speed-toggle"
                  aria-label={`전투 속도 ${speedMul}배`}
                  onClick={() => {
                    // ×3 는 유료(dodge-x3). 미보유면 ×2 에서 안내만 하고 ×1 로 돌아간다 (2026-10-12)
                    const cur = speedRef.current;
                    const next = cur === 1 ? 2 : cur === 2 ? (progress.dodgeSpeed3 ? 3 : 1) : 1;
                    if (cur === 2 && !progress.dodgeSpeed3) showBanner("×3 배속은 상점 · 패키지의 '성문 방어 ×3 배속'", "영구 ₩2,900", false);
                    speedRef.current = next;
                    setSpeedMul(next);
                  }}
                >
                  ×{speedMul}{!progress.dodgeSpeed3 && speedMul === 2 ? <i className="speed-lock" aria-hidden="true"><LockIcon />3</i> : null}
                </button>
              </>
            )}
            {!(gameState === "playing" || gameState === "paused" || gameState === "perk") && <button
              type="button"
              className="exit-toggle"
              onClick={handleBackToHub}
              aria-label="사냥터로 돌아가기"
            >
              사냥터로
            </button>}
          </>
        )}
      </div>

      {!bootReady && (
        <div className="game-overlay">
          <div className="overlay-content">
            <p className="brand">통합 성장 허브</p>
            <p className="subtitle">준비 중…</p>
          </div>
        </div>
      )}

      {bootReady && appMode === "profile" && (
        <LazyBoundary label="마이페이지" onBack={() => { setTitansStartTab("sword"); setMode("titans"); }}>
        <Suspense fallback={<div className="lazy-screen" aria-busy="true" />}>
        <CharacterStatus
          insets={insets}
          userHash={userHashRef.current}
          coins={coins}
          highScore={highScore}
          progress={progress}
          onProgressChange={setProgress}
          refreshKey={profileRefresh}
          onOpenContent={(content) => {
            // 마이페이지에서 성문 방어·비트·대장간을 바로 켜던 버그 (2026-10-14, 사용자: "마이 페이지 쪽에서는 모험 플레이할 수 있는 버그") —
            // 잠금(온보딩 단계)도 거치지 않고 출격했다. 이제 사냥터 말고는 모험 허브로 보내 잠금·안내를 거친다
            setProfileCodex(null);
            setTitansStartTab(content === "titans" ? "sword" : "hub");
            setMode("titans");
          }}
          onBack={() => { setProfileCodex(null); setTitansStartTab("sword"); setMode("titans"); }}
          initialCodex={profileCodex}
        />
        </Suspense>
        </LazyBoundary>
      )}

      {bootReady && appMode === "beat" && (
        <LazyBoundary label="비트 수련" onBack={handleBackToHub}>
        <Suspense fallback={<div className="lazy-screen" aria-busy="true" />}>
        <BeatGame
          insets={insets}
          soundEnabled
          userHash={userHashRef.current}
          coins={coins}
          onCoins={(n) => {
            coinsRef.current = n;
            setCoins(n);
          }}
          onBack={handleBackToHub}
        />
        </Suspense>
        </LazyBoundary>
      )}

      {bootReady && appMode === "forge" && (
        <LazyBoundary label="대장간" onBack={handleBackToHub}>
        <Suspense fallback={<div className="lazy-screen" aria-busy="true" />}>
          <ForgeGame insets={insets} userHash={userHashRef.current} onBack={handleBackToHub} />
        </Suspense>
        </LazyBoundary>
      )}

      {bootReady && appMode === "titans" && (
        <TitansGame
          initialTab={titansStartTab}
          settingsNode={settingsNode}
          insets={insets}
          userHash={userHashRef.current}
          forgedWeaponLevel={progress.equippedWeaponLevel}
          armorLevel={progress.armorLevel}
          onOpenEvents={(tab) => { setEventTab(tab); setEventOpen(true); }}
          onOpenCodex={(sub) => { setProfileCodex(sub); setMode("profile"); }}
          onOpenContent={(content) => {
            // 허브 카드 "끝없는 성벽" (2026-10-13 P0): 성문 메뉴로 가서 등반권이 있으면 바로 오른다
            if (content === "tower") { syncState("ready"); setMode("dodge"); setTowerIntent(true); return; }
            if (content === "dodge") syncState("ready");
            setMode(content);
          }}
        />
      )}

      {bootReady && appMode === "dodge" && gameState === "ready" && preloadStageBackgrounds() && (
        <div className="game-overlay">
          <div className="overlay-content overlay-wide exp-menu-content">
            <p className="brand">성문 방어</p>
            <h1 className="title">{NAMES.dodge}</h1>
            <p className="subtitle">몬스터가 성문 <b>방어막</b>으로 걸어 내려온다 — <b>활</b>이 알아서 쏘고, 방어막이 깨지면 진다. 곁의 <b>무기 정령</b>이 속성 화살을 보태고, 게이지가 차면 <b>화살비</b>가 하늘을 덮는다</p>
            {/* 정비 화면의 칩·보급은 인장으로 산다 — 잔액이 안 보이면 살 수 있는지 알 수 없다 (2026-09-29) */}
            {/* 지갑 줄 — 골드·보석·강화석·인장 (2026-10-06, 예전 한 줄 글자 "코인 · 인장 · 최고") */}
            <WalletBar testGems={qaGemsEnabled()} items={[
              // 사냥터 지갑과 같은 순서(2026-11-16 정리): 은화 · 강화석 · 보석, 이 모드에만 쓰는 인장은 끝
              { kind: "silver", amount: coins },
              { kind: "stone", amount: progress.enhancementMaterials },
              { kind: "gem", amount: progress.redGems },
              { kind: "seal", amount: progress.expeditionSeals },
            ]} />
            <p className="score-line exp-best-line">최고 점수 {highScore.toLocaleString()} · 인장 <b data-testid="exp-seals">{progress.expeditionSeals.toLocaleString()}</b></p>

            {/* 원정대 보급소는 삭제됐다 (사용자 지시: 용도 불명). 기동·검격 스탯은
                캐릭터 성장(레벨·강화)에서 자동 파생된다 — derivedShopLevels 참조 */}
            <div className="exp-menu-tabs" role="tablist">
              <button type="button" role="tab" aria-selected={menuTab === "play"} className={menuTab === "play" ? "on" : ""} onClick={() => setMenuTab("play")}>{NAMES.sortie}</button>
              <button type="button" role="tab" aria-selected={menuTab === "skill"} className={menuTab === "skill" ? "on" : ""} onClick={() => setMenuTab("skill")} aria-label="정비 — 스킬 · 무기 · 칩 · 보급 · 임무">
                정비
                {/* 하나라도 지금 강화할 수 있으면 배지 — 참고 게임의 "!" */}
                {(EXPEDITION_SKILL_READY(progress) || DAILIES.some((d) => dailyClaimable(rolledDaily(progress.expeditionDaily), d.id))) && <i className="exp-tab-badge">!</i>}
              </button>
            </div>
            {menuTab === "play" ? (
              <>
                {/* 키 안내는 마우스·키보드 기기에서만 — 미니앱은 터치라 Space/Shift 가 없다.
                    '식별키 … 로컬 mock' 줄은 개발용 배선 상태였다 — 플레이어에게는 뜻이 없어 뺐다 (2026-09-21) */}
                <p className="controls-hint desktop-keys">
                  ← → 또는 A/D 로 이동 · 활은 자동으로 당긴다 · 게이지가 차면 화살비
                </p>

                {/* 50 스테이지 — 장(10칸) 탭 + 그 장의 칸 목록 (2026-10-02). 한 판 = 한 스테이지, 순서대로 열린다 */}
                {(() => {
                  const stars = progress.dodgeStars;
                  const next = nextStageIndex(progress.dodgeBestStage, stars);
                  const shownChapter = expChapter ?? Math.floor(next / STAGES_PER_CHAPTER);
                  const totalStars = Object.values(stars).reduce((a, b) => a + b, 0);
                  const clearedCount = STAGES.filter((_, i) => (stars[String(i)] ?? 0) >= 1).length;
                  return (
                    <>
                      <div className="pioneer-board">
                        <p className="pioneer-heading">
                          <b>성문 진척</b>
                          <span>{clearedCount} / {STAGES.length} 스테이지 · ★{totalStars}/{STAGES.length * 3} · 갈림길 {BRANCHES.filter((x) => (progress.dodgeBranches[x.id] ?? 0) >= 1).length}/{BRANCHES.length} · 지역 {progress.pioneeredArea}/{HUNTING_AREAS.length}</span>
                        </p>
                        <div className="chapter-tabs" role="tablist">
                          {CHAPTERS.map((ch, c) => {
                            const open = stageUnlocked(c * STAGES_PER_CHAPTER, progress.dodgeBestStage, stars);
                            const chStars = Array.from({ length: STAGES_PER_CHAPTER }, (_, k) => stars[String(c * STAGES_PER_CHAPTER + k)] ?? 0).reduce((a, b) => a + b, 0);
                            return (
                              <button key={ch.name} type="button" role="tab" aria-selected={c === shownChapter}
                                className={`chapter-tab ${c === shownChapter ? "on" : ""} ${open ? "" : "locked"}`}
                                onClick={() => setExpChapter(c)}>
                                <b>{c + 1}장</b><small>{open ? `★${chStars}` : "잠김"}</small>
                              </button>
                            );
                          })}
                        </div>
                        <p className="chapter-title">{CHAPTERS[shownChapter].name} · 대장 {CHAPTERS[shownChapter].boss}{shownChapter < 4 ? ` · 깨면 ${HUNTING_AREAS[shownChapter + 1]?.name ?? ""} 개척` : ""}</p>
                        {/* 원정 지도 — 본선 10칸 + 갈림길(보물 동굴 · 정예 우회로 ①② → 비밀 대장) (2026-10-06) */}
                        <RouteMap
                          chapter={shownChapter}
                          best={progress.dodgeBestStage}
                          stars={stars}
                          branchStars={progress.dodgeBranches}
                          claimed={progress.claimedRewards}
                          treasureLeft={TREASURE_DAILY - treasureRunsToday(progress.treasureRuns, new Date().toLocaleDateString("sv-SE"))}
                          next={next}
                          onStart={(index) => void handleStart(index)}
                        />
                        <p className="pioneer-star-hint">
                          ★★ 방어막 50% 이상 지킴 · ★★★ 방어막 90% 이상 + 콤보 10 — 별 12·30·60·100·150개마다 보석 · 장 대장을 깨면 사냥터 지역이 열린다
                        </p>
                      </div>

                      <button type="button" className="cta" onClick={() => void handleStart(next)}>
                        스테이지 {Math.floor(next / STAGES_PER_CHAPTER) + 1}-{(next % STAGES_PER_CHAPTER) + 1} 시작 · {STAGES[next].name}
                      </button>
                      {/* 출발 전 2택 사건 (2026-10-13 P1, game/dayEvents) — 첫째가 기본값, 상인은 인장이 있어야 */}
                      {(() => {
                        const ev = dayEventFor(next, "start");
                        if (!ev) return null;
                        const sel = ev.choices.some((c) => c.id === startChoice) ? startChoice : ev.choices[0].id;
                        return (
                          <div className="day-event-row" data-day-event={ev.id}>
                            <b>{ev.title}</b>
                            <div className="day-event-choices">
                              {ev.choices.map((c) => (
                                <button key={c.id} type="button" className={sel === c.id ? "on" : ""} disabled={!!c.seals && progress.expeditionSeals < c.seals} onClick={() => setStartChoice(c.id)}>
                                  <b>{c.label}</b><small>{c.desc}{c.seals && progress.expeditionSeals < c.seals ? ` · 인장 ${progress.expeditionSeals}/${MERCHANT_SEALS}` : ""}</small>
                                </button>
                              ))}
                            </div>
                          </div>
                        );
                      })()}
                      {/* 소탕 (2026-10-13, docs/FOCUS_CAPYGO P0 — 카피바라 Go! 탐방 배율): 최고 −1 스테이지 보상을 전투 없이 배율만큼. 하루 5회(×3 배속 보유자 10회, ×10 은 그들만) */}
                      {(() => {
                        const top = sweepStageIndex(progress);
                        if (top === null) return null;
                        const left = sweepsLeft(progress);
                        return (
                          <div className="sweep-row" data-sweep-stage={top}>
                            <b>소탕 · S{top + 1} 보상을 전투 없이 · 오늘 {left}/{sweepBudget(progress)}</b>
                            <div className="sweep-buttons">
                              {SWEEP_MULTIPLIERS.map((m) => {
                                const c = canSweep(progress, top, m);
                                return (
                                  <button key={m} type="button" className={`sweep-x${m}`} disabled={!c.ok} title={c.ok ? `×${m} 소탕` : c.reason} onClick={() => void doSweep(top, m)}>
                                    ×{m}{m === 10 && !progress.dodgeSpeed3 ? <> <LockIcon /></> : null}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })()}
                    </>
                  );
                })()}
                {SUPPLIES.some((sp) => (progress.expeditionSupplies[sp.id] ?? 0) > 0) && (
                  <p className="exp-next-supply">
                    다음 출격 보급 · {SUPPLIES.filter((sp) => (progress.expeditionSupplies[sp.id] ?? 0) > 0)
                      .map((sp) => `${sp.name}${progress.expeditionSupplies[sp.id] > 1 ? ` (남은 ${progress.expeditionSupplies[sp.id]})` : ""}`).join(" · ")}
                  </p>
                )}
                {(progress.towerOpen || qaOpen) && (
                  <button
                    type="button"
                    className={`cta cta-tower ${progress.towerTickets <= 0 ? "no-ticket" : ""}`}
                    onClick={() => void startTowerClimb()}
                  >
                    <img src={assetUrl("ui/idle/tower.png")} alt="" aria-hidden="true" />
                    <b>끝없는 성벽 등반 <i className="tower-ticket-count">등반권 {progress.towerTickets}</i></b>
                    <small>
                      최고 {progress.towerBestFloor}층 · 방치 배율 +
                      {(Math.min(10, Math.floor(progress.towerBestFloor / 100)) * 0.05).toFixed(2)}
                      {progress.towerTickets <= 0 ? " · 등반권 없음" : " · 1회 1장"}
                    </small>
                  </button>
                )}
                <button type="button" className="cta cta-ghost" onClick={handleBackToHub}>
                  사냥터로 돌아가기
                </button>
                {towerIntent && gameState === "ready" && (
                  <div className="tower-brief-modal" role="dialog" aria-modal="true" aria-label="끝없는 성벽">
                    <div className="tower-brief-card">
                      <img src={assetUrl("ui/idle/tower.png")} alt="" aria-hidden="true" />
                      <b className="tower-brief-title">끝없는 성벽</b>
                      <p className="tower-brief-rule">쓰러질 때까지 1층부터 층을 잇는 한 판 · 1층을 깨야 등반권 1장을 써요</p>
                      <div className="tower-brief-stats">
                        <span><small>최고 기록</small><b>{progress.towerBestFloor}층</b></span>
                        <span className={progress.towerTickets <= 0 ? "empty" : ""}><small>등반권</small><b>{progress.towerTickets}장</b></span>
                        <span><small>방치 배율</small><b>+{(Math.min(10, Math.floor(progress.towerBestFloor / 100)) * 0.05).toFixed(2)}</b></span>
                      </div>
                      <ul className="tower-brief-rewards">
                        <li>10층마다 비버 상자 1개 · 동료 조각 +1</li>
                        <li>최고 기록 100층마다 방치 배율 +0.05</li>
                        {progress.towerBestFloor < 100 && <li>최고 {progress.towerBestFloor < 50 ? 50 : 100}층 첫 도달 · 동료 출전 자리 +1</li>}
                      </ul>
                      {progress.towerTickets <= 0 && <p className="tower-brief-empty">등반권이 없어요 · 매일 {TOWER_DAILY_TICKETS}장 무료 · 정비 › 보급(인장 {TOWER_TICKET_SEALS})</p>}
                      <button type="button" className="cta" disabled={progress.towerTickets <= 0} onClick={() => { setTowerIntent(false); void startTowerClimb(); }}>등반 시작</button>
                      <button type="button" className="cta cta-ghost" onClick={() => setTowerIntent(false)}>성문 메뉴 보기</button>
                      <button type="button" className="cta cta-ghost" onClick={() => { setTowerIntent(false); handleBackToHub(); }}>사냥터로 돌아가기</button>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <SkillPanel
                levels={progress.expeditionSkills}
                gold={progress.sharedCoins}
                seals={progress.expeditionSeals}
                shards={progress.expeditionShards}
                dodgeBestStage={progress.dodgeBestStage}
                supplies={progress.expeditionSupplies}
                daily={rolledDaily(progress.expeditionDaily)}
                onBuySupply={handleBuySupply}
                towerTickets={progress.towerTickets}
                towerUnlocked={progress.towerOpen || qaOpen}
                onBuyTowerTicket={handleBuyTowerTicket}
                onClaimDaily={handleClaimDaily}
                chipLevels={progress.expeditionChips}
                equippedChips={progress.equippedChips}
                chipSlots={chipSlotsOpen(progress.dodgeBestStage)}
                onUpgradeChip={handleUpgradeChip}
                onEquipChip={handleEquipChip}
                weapon={progress.equippedWeaponKind}
                onEquipWeapon={handleEquipWeapon}
                supportParty={progress.partyIds.map((id) => supportAllyDef(id, progress))}
                supportAlly={progress.supportAlly}
                onPickSupportAlly={handlePickSupportAlly}
                onUpgrade={handleUpgradeSkill}
                basicLevel={progress.equippedWeaponKind === "sword" ? Math.round((Math.min(15, progress.equippedWeaponLevel) * 20) / 15) : progress.expeditionWeaponForge[progress.equippedWeaponKind]}
                accountLevel={progress.level}
                loadout={progress.expeditionLoadout}
                onToggleLoadout={handleToggleLoadout}
                forge={progress.expeditionWeaponForge}
                shop={{
                  visible: paidStoreVisible(),
                  unlocked: paidOffersUnlocked(progress),
                  note: paidStoreNote(),
                  busy: buyingProduct,
                  price: (id) => { const p = STORE_PRODUCTS.find((x) => x.id === id); return p ? priceLabel(p) : ""; },
                  onSale: productOnSale,
                  onBuy: (id) => void handleBuyProduct(id),
                  fund: progress.gateFund,
                  stars: progress.dodgeStars,
                  fundRatio: (() => {
                    const fund = STORE_PRODUCTS.find((x) => x.id === "gate-fund"), base = STORE_PRODUCTS.find((x) => x.id === "gems-80");
                    return fund && base ? gemValueRatio(GATE_FUND_TOTAL_GEMS, priceLabel(fund), priceLabel(base), 80) : null;
                  })(),
                  onClaimFund: handleClaimFund,
                }}
              />
            )}
          </div>
        </div>
      )}

      {appMode === "dodge" && gameState === "intro" && (
        <div className="game-overlay">
          <div className="overlay-content">
            <p className="brand">{stageTag(stageIndex).toUpperCase()}</p>
            <h1 className="title">{stageLabel}</h1>
            <p className="subtitle">{stageIntro}</p>
            <p className="score-line">몰려오는 몬스터를 넘기고 대장 몬스터를 끝까지 쓰러뜨리면 스테이지 클리어</p>
            <button type="button" className="cta" onClick={handleBeginPlay}>
              바로 시작
            </button>
          </div>
        </div>
      )}

      {appMode === "dodge" && gameState === "playing" && (
        <>
          <div
            className="hud"
            style={{
              paddingTop: insets.top,
              paddingLeft: insets.left,
              paddingRight: insets.right,
            }}
          >
            <div className="hud-left hud-v2">
              {/* 한 줄 상단바 (2026-11-06, 사용자 참고 슈팅 화면) — 가운데 웨이브 · 레벨 막대, 오른쪽 코인 · 처치. 점수 · 위험도 알약은 뺐다 */}
              <span className="hud-score">
                {worldRef.current?.bossDefeated ? "CLEAR" : worldRef.current?.bossSpawned ? `BOSS ${worldRef.current.bossCutsLeft} · ${bossPatternFor(worldRef.current.stageIndex + 1).name}` : (() => { const wv = waveAt(stage, worldRef.current?.stageElapsedMs ?? 0); return (
                  // 웨이브 진행 점 + 끝의 대장 얼굴 (2026-11-13, 사용자 참고 화면 "이런 느낌") — 지나온 칸 · 지금 칸 · 남은 칸이 한눈에
                  <span className="wave-track" aria-label={`제 ${wv.index}/${wv.count} 웨이브`}>
                    <span className="wave-num">웨이브 <em>{wv.index}</em>/{wv.count}</span>
                    <span className="wave-dots" aria-hidden="true">
                      {Array.from({ length: wv.count }, (_, i) => <i key={i} className={i < wv.index - 1 ? "done" : i === wv.index - 1 ? "cur" : ""} />)}
                      <img className="wave-boss" src={assetUrl(bestiaryThumb(stageBossArt(worldRef.current?.stageIndex ?? 0)))} alt="" />
                    </span>
                  </span>
                ); })()}
              </span>
              <span className="run-level" title={`런 레벨 ${runHud.level}${runHud.tempo > 1 ? ` · 몬스터 속도 ×${runHud.tempo.toFixed(2)}` : ""}`}>
                <b className="run-lv">Lv.{runHud.level}</b>
                <span className="run-bars"><i className="run-xp"><b style={{ width: `${runHud.pct}%` }} /></i>
                <i className="expedition-progress" aria-label={`스테이지 진행 ${Math.round(expeditionRatio * 100)}%`}><b style={{ width: `${expeditionRatio * 100}%` }} /></i></span>
              </span>
              <span className="hud-coins" title="지금 귀환하면 받는 은화" aria-label={`귀환 은화 ${runTally.coins}`}><RewardIcon kind="silver" size={18} /><b>{runTally.coins.toLocaleString()}</b></span>
              <span className="hud-hint" title="처치" aria-label={`처치 ${runTally.kills}`}><i className="kill-glyph" aria-hidden="true" /><b>{runTally.kills}</b></span>
              {towerFloor > 0 && (
                <span className="hud-tower">
                  성벽 {towerFloor}층
                  {towerFloor > progress.towerBestFloor && <em> NEW</em>}
                </span>
              )}
              {combo >= 2 && <span className="hud-combo">x{combo}</span>}
            </div>
            {combo >= 3 && <div className="combo-flash">NEAR x{combo}</div>}
            {pactOffer && (
              <div className="pact-offer" role="group" aria-label={pactOffer.title}>
                <b>{pactOffer.title}</b>
                <div>
                  {pactOffer.choices.map((c) => (
                    <button key={c.id} type="button" className={`pact-${c.id}`} onClick={() => { const w = worldRef.current; if (w) applyDayChoice(w, c.id); showBanner(c.label, c.desc, true); window.clearTimeout(pactTimerRef.current); setPactOffer(null); }}>
                      <b>{c.label}</b><small>{c.desc}</small>
                    </button>
                  ))}
                </div>
              </div>
            )}
            {hudBanner && (
              <div key={hudBanner.key} className={`wave-banner ${hudBanner.boss ? "is-boss" : ""}`} aria-live="polite">
                <b>{hudBanner.title}</b>
                {hudBanner.sub && <small>{hudBanner.sub}</small>}
              </div>
            )}
            {tutorialActive && (
              <div className="dodge-tutorial" role="status">
                <b>슬로모션 튜토리얼</b>
                <span>몬스터는 <em>위에서</em> 성문 <em>방어막</em>으로 내려옵니다 — 방어막이 깨지면 집니다. 활은 <em>알아서</em> 가장 가까운 몬스터를 쏘고, 곁의 <em>무기 정령</em>이 속성 화살을 쏩니다. 게이지가 차면 <em>화살비</em>가 화면을 비웁니다.</span>
              </div>
            )}
          </div>
          {skillHud.length > 0 && (
            <div className="skill-dock" style={{ paddingBottom: insets.bottom, paddingRight: insets.right, paddingLeft: insets.left }} aria-label="장착 스킬">
              {skillHud.map((s) => (
                // 2026-11-09 (사용자: "댐 방어전 스킬 ui 조금 더 고급지고 스킬에 연관된 거로") — 스킬 무기 그림 메달 · 등급 테두리(data-tier) · 짝 무기면 '연계'
                <span key={s.id} className={`skill-slot ${s.ready >= 1 ? "on" : ""} ${s.ready < 0.12 ? "fired" : ""} ${s.linked ? "is-linked" : ""}`} data-tier={s.id === "basic" ? "basic" : SKILL_TIER[s.id]} data-el={s.id === "basic" ? "basic" : SKILL_BY_ID[s.id].element} title={s.id === "basic" ? "기본 사격" : `${SKILL_BY_ID[s.id].weapon}${s.linked ? " · 무기 연계(재사용 −3.5%)" : ""}`}>
                  <img src={assetUrl(s.id === "basic" ? `dodge/skills/basic-${progress.equippedWeaponKind}.png` : `dodge/skills/${SKILL_BY_ID[s.id].icon}.png`)} alt="" aria-hidden="true" />
                  {/* 아직 안 찬 만큼 위에서 덮는다 — 자동 발사라도 언제 나가는지는 보여야 한다 */}
                  <i style={{ height: `${Math.round((1 - Math.min(1, s.ready)) * 100)}%` }} />
                  {s.id !== "basic" && <b>{s.lv}</b>}
                  {s.linked && <em className="skill-link-mark" aria-label="무기 연계">연계</em>}
                </span>
              ))}
              <span className="skill-dock-auto"><i className="aim-mark" aria-hidden="true" />자동 조준</span>
            </div>
          )}
          <div
            className="action-dock"
            style={{
              paddingBottom: insets.bottom,
              paddingRight: insets.right,
              paddingLeft: insets.left,
            }}
          >
            {/* 점프·대시·일제 사격은 없다 (2026-10-01, 아웃로 디펜스) — 이동은 화면을 누르거나 ←→, 활은 자동 */}
            <span className="action-note">끌어서 이동 · 손을 떼면 느려짐 · 방어막을 지키세요</span>
            <button
              type="button"
              className="action-btn extract-btn"
              disabled={expeditionElapsed < 15_000}
              onClick={handleExtract}
            >
              {expeditionElapsed < 15_000 ? `${Math.ceil((15_000 - expeditionElapsed) / 1000 / TUNING.pace)}s` : "귀환"}
            </button>
          </div>
        </>
      )}

      {appMode === "dodge" && starResult && (
        <div className="star-result" role="status" aria-label={`별 ${starResult.stars}개 획득`}>
          <div className="star-result-row">
            {[1, 2, 3].map((n) => (
              <img
                key={n}
                src={assetUrl("ui/idle/star.png")}
                alt=""
                className={n <= starResult.stars ? "earned" : "empty"}
                style={{ animationDelay: `${(n - 1) * 0.16}s` }}
              />
            ))}
          </div>
          <p>
            {starResult.improved && <b>신기록! </b>}성문 별 {starResult.total}/{STAGES.length * 3}
          </p>
        </div>
      )}

      {appMode === "dodge" && gameState === "paused" && (
        <div className="game-overlay">
          <div className="overlay-content">
            <p className="brand">일시 정지</p>
            <h1 className="title">일시정지</h1>
            <p className="subtitle">몬스터는 멈춰 있습니다. 장착 스킬은 계속 자동으로 나갑니다 — 재개하면 쿨타임이 이어집니다.</p>
            <div className="pause-actions">
              <button type="button" className="cta cta-ghost sound-toggle" onClick={() => void toggleSound()} aria-pressed={soundOn}>{soundOn ? "사운드 On" : "사운드 Off"}</button>
              <button type="button" className="cta cta-ghost exit-toggle" onClick={handleBackToHub} aria-label="사냥터로 돌아가기">사냥터로</button>
            </div>
            <button type="button" className="cta" onClick={() => { lastTsRef.current = 0; stateRef.current = "playing"; setGameState("playing"); }}>계속하기</button>
          </div>
        </div>
      )}

      {appMode === "dodge" && gameState === "perk" && (
        <div className="game-overlay perk-overlay">
          <div className="overlay-content">
            <p className="brand">레벨 업 · Lv.{worldRef.current?.runLevel ?? runHud.level}</p>
            {/* 무기 업그레이드 (2026-11-06, 사용자 참고 슈팅 화면) — 가로 세로 카드 · 머리띠 · 아래 안내. 등급 점(일반 1 · 레어 2 · 에픽 3)과 속성 표는 카드 값 그대로 */}
            <h1 className="title perk-banner">무기 업그레이드</h1>
            <div className={`perk-cards n-${perkOptions.length}`}>
            {perkOptions.map((perk, i) => {
              const need = perk.needs?.[0];
              const el: SkillElement | null = !need ? null : need === "basic" ? "basic" : (SKILL_BY_ID as Partial<Record<string, { element: SkillElement }>>)[need]?.element ?? null;
              const pips = perk.rarity === "epic" ? 3 : perk.rarity === "rare" ? 2 : 1;
              return (
              <button key={perk.id} type="button" className={`cta perk-choice perk-${perk.id} rarity-${perk.rarity}`} style={{ "--i": i } as CSSProperties} onClick={() => {
                const world = worldRef.current;
                if (world) {
                  applyPerk(world, perk.id as PerkId);
                  if (perk.rarity === "epic") world.epicPicks += 1;
                  world.draftBoost = false;   // [선발 보급]은 한 번만 듣는다
                }
                trackEvent("upgrade", { content: "dodge", result: `${perk.rarity}:${perk.id}`, stage: (world?.stageIndex ?? 0) + 1 });
                lastTsRef.current = 0;
                stateRef.current = "playing";
                setGameState("playing");
                showBanner(`[${RARITY_LABEL[perk.rarity]}] ${perk.label}`, "이번 런 동안 적용", perk.rarity === "epic");
              }}>
                <b className="perk-name">{perk.label}</b>
                  <span className="perk-icon">
                    {PERK_SKILL_ICON[perk.id as PerkId]
                      ? <img src={assetUrl(PERK_SKILL_ICON[perk.id as PerkId] === "basic" ? `dodge/weapons/icon-${progress.equippedWeaponKind}.png` : `dodge/skills-tile/${PERK_SKILL_ICON[perk.id as PerkId]}.png`)} alt="" width={56} height={56} />
                      : PERK_ICON[perk.id as PerkId] === "exp"
                        ? <img src={assetUrl("ui/idle/exp-orb.png")} alt="" width={56} height={56} />
                        : PERK_ICON[perk.id as PerkId]
                          ? <RewardIcon kind={PERK_ICON[perk.id as PerkId] as RewardIconKind} size={56} />
                          : <img src={assetUrl("dodge/skills-tile/basic.png")} alt="" width={56} height={56} />}
                  </span>
                <span className="perk-pips" aria-label={`${RARITY_LABEL[perk.rarity]} 등급`}>{[0, 1, 2].map((k) => <i key={k} className={k < pips ? "on" : ""} />)}</span>
                <span className="perk-copy">
                  <b>
                    <i className={`perk-rarity r-${perk.rarity}`}>{RARITY_LABEL[perk.rarity]}</i>
                    {perk.combo && <i className="perk-combo">콤보</i>}
                    {perk.evolution && <i className="perk-evo">진화</i>}
                    {perk.learns && <i className="perk-learn">습득</i>}
                  </b>
                  <small>{perk.desc}</small>
                </span>
                <span className="perk-element" style={{ "--el": el ? ELEMENT_COLOR[el] : "#cbd5e1" } as CSSProperties}>{el ? ELEMENT_LABEL[el] : "공용"}</span>
              </button>
              );
            })}
            </div>
            <p className="subtitle perk-caption">위에서 카드 하나를 골라 이번 판에 <b>습득</b>하세요{(worldRef.current?.tempo ?? 1) > 1 ? ` · 몬스터 속도 ×${(worldRef.current?.tempo ?? 1).toFixed(2)}` : ""}</p>
            {(() => {
              // 스테이지가 깊을수록 상위 등급이 잘 나온다 — 지금 확률을 밝혀 둔다
              const odds = rarityOdds(worldRef.current?.stageIndex ?? 0);
              return (
                <p className="perk-odds">
                  STAGE {(worldRef.current?.stageIndex ?? 0) + 1} 등급 확률 ·
                  <i className="perk-rarity r-common">일반</i> <span>{Math.round(odds.common * 100)}%</span>
                  <i className="perk-rarity r-rare">레어</i> <span>{Math.round(odds.rare * 100)}%</span>
                  <i className="perk-rarity r-epic">에픽</i> <span>{Math.round(odds.epic * 100)}%</span>
                </p>
              );
            })()}
            {hasTalent(progress.talents, "flex") && !(worldRef.current?.perkRerolled ?? true) && (
              <button type="button" className="perk-reroll" onClick={() => { const w = worldRef.current; if (!w || w.perkRerolled) return; w.perkRerolled = true; setPerkOptions(pickPerks(w)); }}>
                융통 · 카드 다시 뽑기 (이번 판 1회)
              </button>
            )}
          </div>
        </div>
      )}

      {appMode === "dodge" && gameState === "clear" && (
        <div className="game-overlay">
          <div className="overlay-content">
            <p className="brand">{extracted ? "SAFE RETURN" : allClear ? "ALL CLEAR" : "STAGE CLEAR"}</p>
            <button type="button" className="share-card-btn" onClick={() => void shareDodgeCard()}>기록 카드 공유</button>
            <h1 className="title">{extracted ? "보급품 확보!" : allClear ? "전 스테이지 클리어!" : stageLabel}</h1>
            <p className="score-line">+{coinGain} 은화{adDoubled ? " (광고 ×2 적용)" : ""}</p>
            <p className="subtitle">보유 은화 {coins} · 점수 {lastScore}</p>
            {/* 계획안 §25 — 선택형 광고: 클리어 보상 ×2 (미연동·한도 소진이면 자리 없음) */}
            {!adDoubled && coinGain > 0 && (() => {
              const avail = rewardedAvailability(progress, "dodgeDouble", new Date().toLocaleDateString("sv-SE"));
              if (avail === "none") return null;
              return (
                <button type="button" className="cta idle-claim-ad" disabled={adBusy} onClick={() => void (async () => {
                  if (adBusy) return;
                  setAdBusy(true);
                  trackEvent("ad_start", { placement: "dodgeDouble" });
                  try {
                    const ok = avail === "free" ? true : await showRewarded("dodgeDouble");
                    if (!ok) return;
                    trackEvent("ad_complete", { placement: "dodgeDouble" });
                    const today = new Date().toLocaleDateString("sv-SE");
                    const next = await updateCharacterProgress(userHashRef.current, (current) => consumeAdReward(current, "dodgeDouble", today));
                    setProgress(next);
                    const nextCoins = await saveCoins(userHashRef.current, coinsRef.current + coinGain);
                    coinsRef.current = nextCoins;
                    setCoins(nextCoins);
                    setAdDoubled(true);
                  } finally {
                    setAdBusy(false);
                  }
                })()}>
                  {adBusy ? "광고 재생 중…" : avail === "free" ? "광고 제거 보유 · 은화 ×2" : "광고 보고 은화 ×2"}
                  <small>+{coinGain} 은화 추가 · 오늘 남은 횟수 포함</small>
                </button>
              );
            })()}
            {!extracted && worldRef.current && (
              <p className="controls-hint">
                철광석 ×{worldRef.current.enemyKills} · 속성 결정 ×{worldRef.current.perfectDodges} · 정제 강철 ×{worldRef.current.chests * 4} · 성문 인장 ×{worldRef.current.expeditionSeals} · 보급 ×{worldRef.current.supplies}
                {worldRef.current.player.hp === worldRef.current.player.maxHp ? " · 노히트 설계도 판정" : ""}
              </p>
            )}
            {/* 쓴 스킬의 조각이 돌아온다 — 무엇을 얼마나 받았는지 보여야 고리가 읽힌다 (2026-09-29) */}
            {worldRef.current && (() => {
              const drops = shardDrops(worldRef.current.runSkills, worldRef.current.stageIndex, !extracted, worldRef.current.ultCount);
              const rows = (Object.keys(drops) as ExpeditionSkillId[]).filter((id) => (drops[id] ?? 0) > 0);
              if (!rows.length) return null;
              return <p className="subtitle exp-shard-line">스킬 조각 · {rows.map((id) => `${SKILL_BY_ID[id].name} +${drops[id]}`).join(" · ")}</p>;
            })()}
            {shoulderDrop && <p className="shop-toast">{shoulderDrop}</p>}
            {branchNote && <p className="shop-toast branch-note">{branchNote}</p>}
            {allClear && !extracted && <p className="shop-toast tower-next-note">본선 {STAGES.length}스테이지 완료 · 이제 끝없는 성벽이 이어져요 (최고 {progress.towerBestFloor}층)</p>}
            <button type="button" className="cta" onClick={handleNextStage}>
              {isBranchIndex(stageIndex) ? (nextBranchIndex !== null ? `갈림길 계속 · ${getStage(nextBranchIndex).name}` : "성문 지도로") : allClear && !extracted ? "끝없는 성벽 오르기" : extracted ? "출전 준비" : "다음 스테이지"}
            </button>
            <button type="button" className="cta cta-ghost" onClick={handleBackToReady}>
              상점 / 메뉴
            </button>
            <button type="button" className="cta cta-ghost" onClick={handleBackToHub}>
              사냥터로 돌아가기
            </button>
          </div>
        </div>
      )}

      {appMode === "dodge" && gameState === "gameover" && (
        <div className="game-overlay">
          <div className="overlay-content">
            <p className="brand">게임 오버</p>
            <h1 className="title">{isNewRecord ? "신기록!" : "다시 도전?"}</h1>
            <p className="score-line">점수 {lastScore}</p>
            <p className="subtitle">
              {stageTag(stageIndex)} · 최고 {highScore} · 은화 {coins}
            </p>
            {deathTip && <p className="death-tip"><b>다음엔 이렇게</b> {deathTip}</p>}
            {(() => {
              const offer = activeMomentOffers(progress).find((o) => o.productId === "gate-supply");
              const product = STORE_PRODUCTS.find((p) => p.id === "gate-supply");
              if (!offer || !product || !paidStoreVisible() || !productOnSale(product.id)) return null;
              const def = MOMENT_OFFERS[offer.kind];
              return (
                <div className="gate-offer">
                  <img src={assetUrl("ui/idle/gate-supply.png")} alt="" aria-hidden="true" />
                  <div>
                    <b>{def.title}</b>
                    <small>{def.subtitle}</small>
                    <em>지금 사면 보석 +{offer.bonusGems} · {momentTimeLeft(offer.until)} 남음</em>
                  </div>
                  <button type="button" className="gate-offer-buy" disabled={buyingProduct !== null} onClick={() => void handleBuyProduct(product.id)}>
                    {buyingProduct === product.id ? "결제 중…" : priceLabel(product)}
                  </button>
                </div>
              );
            })()}
            <button type="button" className="cta" onClick={handleRestart}>
              이 스테이지 다시
            </button>
            <button type="button" className="cta cta-ghost" onClick={handleBackToReady}>
              시작 화면
            </button>
            <button type="button" className="cta cta-ghost" onClick={handleBackToHub}>
              사냥터로 돌아가기
            </button>
          </div>
        </div>
      )}

      {exitOpen && (
        <div className="exit-modal" role="dialog" aria-modal="true" aria-labelledby="exit-title">
          <div className="exit-card">
            <h2 id="exit-title" className="exit-title">
              게임을 종료할까요?
            </h2>
            <p className="exit-desc">진행 중인 판은 저장되지 않아요. 은화·강화는 유지됩니다.</p>
            <button type="button" className="cta" onClick={() => void confirmExit()}>
              종료하기
            </button>
            <button type="button" className="cta cta-ghost" onClick={() => setExitOpen(false)}>
              계속하기
            </button>
          </div>
        </div>
      )}
      {/* 첫 접속 가이드 — 출석 창보다 위 (가이드를 닫은 뒤에 출석이 보인다) */}
      {bootReady && guideOpen && <GameGuide onClose={() => setGuideOpen(false)} />}
      {/* 온보딩 첫 5분 대본(§8) — 신규(step<4)에게는 출석 모달을 띄우지 않는다 */}
      {bootReady && appMode === "titans" && ((progress.onboardingStep >= 4 && ladderOpen("events", progress.titanBestStage)) || (qaOpen && attendanceByMenu)) && (
        <AttendanceModal userHash={userHashRef.current} open={attendanceOpen && !attendanceDone} onClose={() => { setAttendanceOpen(false); setAttendanceByMenu(false); }} onUpdated={setProgress} onDone={() => setAttendanceDone(true)} />
      )}
      {bootReady && appMode === "titans" && eventOpen && (
        <LazyBoundary label="이벤트" onBack={() => setEventOpen(false)}>
        <Suspense fallback={null}>
          <EventCenter userHash={userHashRef.current} progress={progress} open={eventOpen} initialTab={eventTab} onClose={() => setEventOpen(false)} onUpdated={setProgress} />
        </Suspense>
        </LazyBoundary>
      )}

      {pioneeredAreaIndex !== null && (
        <AreaUnlockBanner
          area={HUNTING_AREAS[pioneeredAreaIndex - 1]}
          onDone={() => setPioneeredAreaIndex(null)}
        />
      )}

      {bootReady && backupOpen && (
        <SaveBackupModal userHash={userHashRef.current} onClose={() => setBackupOpen(false)} />
      )}
      {settingsToast && <div className="titans-toast settings-copy-toast">{settingsToast}</div>}
      {inAppLandscape && (() => {
        const fm = fullscreenMode();
        if (fm.kind !== "external" && fm.kind !== "guide") return null;
        const close = () => { setInAppLandscape(false); try { localStorage.setItem("dodgebullets:inapp-fs-hint", "1"); } catch { /* 저장 불가 */ } };
        return (
          <div className="inapp-fs-hint" role="status">
            <span>{fm.app} 안에서는 위아래 도구줄이 화면을 가립니다</span>
            {fm.kind === "external"
              ? <button type="button" onClick={() => { close(); window.location.href = fm.url; }}>브라우저로 열어 전체 화면</button>
              : <small>오른쪽 위 메뉴 → 다른 브라우저로 열기</small>}
            <button type="button" className="inapp-fs-close" aria-label="닫기" onClick={close}>×</button>
          </div>
        );
      })()}
      {errorLogText && (
        <div className="exit-modal error-log-modal" role="dialog" aria-modal="true">
          <div className="exit-card">
            <h2 className="exit-title">오류 로그</h2>
            <p className="exit-desc">이 브라우저는 자동 복사를 막았어요 · 아래 글을 길게 눌러 전체 선택 후 복사하세요</p>
            <textarea className="error-log-text" readOnly value={errorLogText} onFocus={(e) => e.currentTarget.select()} rows={8} />
            <button type="button" className="cta cta-ghost" onClick={() => setErrorLogText("")}>닫기</button>
          </div>
        </div>
      )}
      {gameClosed && (
        <div className="exit-modal game-closed" role="dialog" aria-modal="true">
          <div className="exit-card">
            <p className="brand">비버 키우기</p>
            <h2 className="exit-title">게임을 종료했습니다</h2>
            <p className="exit-desc">진행 상황은 저장됐어요. 이 탭(창)을 닫아도 됩니다.</p>
            <button type="button" className="cta" onClick={() => window.location.reload()}>다시 시작</button>
          </div>
        </div>
      )}

      {/* 개발 전용 UI 점검 패널 — `?qa=1`. DEV 상수 뒤라 프로덕션 번들에서 제거된다. */}
      {import.meta.env.DEV && qaMode && <IdleQaPanel userHash={userHashRef.current} />}
    </div>
  );
}

export default App;
