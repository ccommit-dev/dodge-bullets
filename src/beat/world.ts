import { trackGainFor } from "./trackGain";
import { loadVolume } from "../game/sound";
import { createAudioChain, createBeatboxPlayer, type BeatboxPlayer } from "./audio";
import { emptyBeatCosmetics } from "./shop";
import {
  hpBonusFromSkills,
  timingBonusFromSkills,
  type BeatSkills,
  emptySkills,
} from "./rpg";
import {
  angularSpeedFor,
  buildChart,
  getTrack,
  stepDurationSec,
  trackDurationMs,
  type BeatTrackDef,
  JUDGE_THRESHOLDS,
} from "./tracks";
import type {
  BeatChartStep,
  BeatCosmetics,
  BeatParticle,
  BeatSound,
  BeatSpike,
  BeatWorld,
  NoteLane,
} from "./types";
import { assetUrl } from "../asset";

/** Which pad a syllable belongs to. Drawing and judging share this map. */
const SOUND_LANE: Record<BeatSound, NoteLane> = {
  boots: 0,
  firebeat: 0,
  rim: 1,
  trumpet: 1,
  cats: 2,
  click: 2,
  breath: 2,
  throat: 3,
};

export function laneOfSound(sound: BeatSound): NoteLane {
  return SOUND_LANE[sound];
}

/** Rail geometry shared by renderer, pads and particle bursts. */
export function railGeometry(world: BeatWorld): {
  horizonY: number;
  hitY: number;
  farHalf: number;
  nearHalf: number;
} {
  return {
    horizonY: Math.max(world.safeTop + 215, world.height * 0.25),
    // 판정선과 패드 사이가 83px 비어 "보는 곳"과 "누르는 곳"이 떨어져 있었다 (2026-09-21 실측) —
    // 바닥 여백을 줄여 50px 로. 이 값은 그리기·파티클 위치에만 쓰이고 판정(beatPosition)에는 관여하지 않는다.
    hitY: world.height - world.safeBottom - Math.max(140, world.height * 0.175),
    farHalf: Math.min(world.width * 0.46, 230),
    nearHalf: Math.min(world.width * 0.46, 230),
  };
}

/** Horizontal position of a lane at depth `eased` (0 = horizon, 1 = hit line). */
export function laneXAt(world: BeatWorld, lane: NoteLane, eased: number): number {
  const { farHalf, nearHalf } = railGeometry(world);
  const half = farHalf + (nearHalf - farHalf) * eased;
  const laneWidth = (half * 2) / 4;
  return world.cx - half + laneWidth * (lane + 0.5);
}

const SPIKE_POOL = 48;
/** Playhead advance per frame that means the render loop stalled, not played. */
const MAX_JUMP_SEC = 0.5;
/** Pad lit time after a press — the only input-driven visual. */
export const PAD_FLASH_MS = 170;

const CLEAR_FX_MS = 900;

function makeSpikes(): BeatSpike[] {
  return Array.from({ length: SPIKE_POOL }, () => ({
    active: false,
    angle: 0,
    lane: 0,
    ageMs: 0,
    nearMissed: false,
  }));
}

function makeParticles(): BeatParticle[] {
  return Array.from({ length: 120 }, () => ({
    active: false,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    lifeMs: 0,
    maxLifeMs: 0,
    size: 0,
    hue: 185,
  }));
}

function layout(world: BeatWorld): void {
  const playW = world.width - world.safeLeft - world.safeRight;
  const playH = world.height - world.safeTop - world.safeBottom;
  world.cx = world.safeLeft + playW * 0.5;
  world.cy = world.safeTop + playH * 0.5;
  world.radius = Math.min(playW, playH) * 0.34;
  world.laneGap = Math.max(18, world.radius * 0.22);
}

export function createBeatWorld(
  width: number,
  height: number,
  dpr: number,
  track: BeatTrackDef,
  firstSound: BeatChartStep["sound"],
  stageIndex = 0,
  cosmetics: BeatCosmetics = emptyBeatCosmetics(),
): BeatWorld {
  const world: BeatWorld = {
    width,
    height,
    dpr,
    safeTop: 12,
    safeBottom: 12,
    safeLeft: 8,
    safeRight: 8,
    cx: width / 2,
    cy: height / 2,
    radius: 120,
    laneGap: 28,
    ringCount: track.ringCount,
    playerAngle: -Math.PI / 2,
    playerLane: 0,
    direction: 1,
    angularSpeed: angularSpeedFor(track),
    ringYaw: 0,
    ringPitch: 0,
    ringRoll: 0,
    spikes: makeSpikes(),
    particles: makeParticles(),
    elapsedMs: 0,
    durationMs: trackDurationMs(track),
    bpm: track.bpm,
    subdivision: track.subdivision,
    difficulty: track.difficulty,
    stepSec: stepDurationSec(track),
    stepIndex: 0,
    stepAccSec: 0,
    performIndex: 0,
    score: 0,
    scoreMultiplier: 1,
    feverMs: 0,
    combo: 0,
    maxCombo: 0,
    comboTimerMs: 0,
    hp: track.difficulty === "hard" ? 6 : track.difficulty === "medium" ? 7 : 8,
    healGauge: 0,
    maxHp: track.difficulty === "hard" ? 6 : track.difficulty === "medium" ? 7 : 8,
    invulnMs: 900,
    dead: false,
    cleared: false,
    beatPulse: 0,
    shakeMs: 0,
    trackId: track.id,
    trackName: track.name,
    lessonTitle: track.lessonTitle,
    lessonHint: track.lessonHint,
    lastSound: null,
    nextSound: firstSound,
    timingHint: 0,
    judgeText: "",
    judgeSub: "",
    judgeMs: 0,
    judgeCounts: { perfect: 0, great: 0, good: 0, miss: 0 },
    totalNotes: 0,
    stageIndex,
    stageBannerMs: 1600,
    stageBannerText: track.lessonTitle,
    zoomPulse: 0,
    clearFxMs: 0,
    cosmetics,
    chart: [],
    loopCounts: {
      breath: 0,
      firebeat: 0,
      trumpet: 0,
      boots: 0,
      cats: 0,
      throat: 0,
      click: 0,
      rim: 0,
    },
    lastOffsetMs: 0,
    holdLane: -1,
    holdEndStep: -1,
    holdLane2: -1,
    holdEndStep2: -1,
    holdStartStep: -1,
    holdStartStep2: -1,
    holdFx: [],
    loopCompletion: 0,
    laneFlashMs: [0, 0, 0, 0],
    hitSteps: new Set<number>(),
    hitSteps2: new Set<number>(),
    completedNotes: [],
    beatPosition: 0,
  };
  layout(world);
  return world;
}

export function resizeBeatWorld(
  world: BeatWorld,
  width: number,
  height: number,
  dpr: number,
): void {
  world.width = width;
  world.height = height;
  world.dpr = dpr;
  layout(world);
}

export function applyBeatInsets(
  world: BeatWorld,
  insets: { top: number; right: number; bottom: number; left: number },
): void {
  world.safeTop = insets.top;
  world.safeRight = insets.right;
  world.safeBottom = insets.bottom;
  world.safeLeft = insets.left;
  layout(world);
}

export type BeatSession = {
  world: BeatWorld;
  chart: BeatChartStep[];
  track: BeatTrackDef;
  box: BeatboxPlayer;
  ctx: AudioContext | null;
  master: GainNode | null;
  backingAudio: HTMLAudioElement | null;
  enabled: boolean;
  skills: BeatSkills;
  isSpar: boolean;
  /** Perfect-ish locks this run (for RPG fame). */
  lockHits: number;
  taps: number;
  hitSteps: Set<number>;
  evaluatedStep: number;
  /** 기기 싱크 보정(초) — 양수면 유저가 늦게 누르는 기기. 판정 위치에서 뺀다 */
  calibrationSec: number;
  /** 출격 강화 판정 창 보너스(초) */
  judgeWindowBonusSec?: number;
  /** 출격 강화 점수 배율 */
  scoreMul?: number;
  /** 출격 강화 피버 중 점수 배율 */
  feverScoreMul?: number;
  /** 남은 콤보 보호 횟수(MISS 1회 방어) */
  comboShieldLeft?: number;
  /** 누르고 있는 롱노트 — 레인과 꼬리 스텝. -1이면 없음 */
  holdLane: number;
  holdEndStep: number;
  holdLane2: number;
  holdEndStep2: number;
};

export const BEAT_CALIBRATION_KEY = "dodgebullets:beat:calibrationMs";
/** 시작 체력 상한 — 숙련(hpBonusFromSkills) · 출격 강화(extraHp)는 이 위에 더한다 */
export const BEAT_BASE_HP = 5;
/** 박자 보정 범위(ms) */
export const BEAT_CALIBRATION_MAX_MS = 150;

export function loadBeatCalibrationMs(): number {
  if (typeof localStorage === "undefined") return 0;
  try {
    const raw = localStorage.getItem(BEAT_CALIBRATION_KEY);
    if (raw === null) return 0;
    const n = Number(raw);
    return Number.isFinite(n) ? Math.max(-BEAT_CALIBRATION_MAX_MS, Math.min(BEAT_CALIBRATION_MAX_MS, Math.round(n))) : 0;
  } catch {
    return 0;
  }
}

export function saveBeatCalibrationMs(ms: number): number {
  const clamped = Number.isFinite(ms) ? Math.max(-BEAT_CALIBRATION_MAX_MS, Math.min(BEAT_CALIBRATION_MAX_MS, Math.round(ms))) : 0;
  if (typeof localStorage !== "undefined") {
    try { localStorage.setItem(BEAT_CALIBRATION_KEY, String(clamped)); } catch { /* ignore */ }
  }
  return clamped;
}

export function countChartNotes(chart: BeatChartStep[]): number {
  let n = 0;
  for (const st of chart) {
    if (!st || !st.spike) continue;
    n += st.jumpSound ? 2 : 1;
  }
  return n;
}

/** 가중 정확도 (빈 탭 무관 · 놓친 노트 반영) — 끝까지 간 판은 곡 전체 노트, 쓰러진 판은 지나간 노트로 나눈다(초반에 쓰러지면 7% 로 나오던 것) */
export function beatRunAccuracy(world: BeatWorld, cleared = true): number {
  const c = world.judgeCounts;
  const judged = c.perfect + c.great + c.good + c.miss;
  const total = cleared ? Math.max(world.totalNotes, judged) : judged;
  if (total <= 0) return 0;
  const weighted = c.perfect + c.great * 0.78 + c.good * 0.45;
  return Math.max(0, Math.min(1, weighted / total));
}

export async function createBeatSession(
  width: number,
  height: number,
  dpr: number,
  trackId: string,
  soundEnabled: boolean,
  stageIndex = 0,
  cosmetics: BeatCosmetics = emptyBeatCosmetics(),
  skills: BeatSkills = emptySkills(),
  isSpar = false,
  difficultyProfile?: { bpmMultiplier: number; difficulty: "easy" | "medium" | "hard"; force16?: boolean },
  /** 누른 순간 미리 만든 곡 · 오디오 (2026-10-28, 사용자: "비트모드 선택한 음악으로 게임진행되게") — 시도권 저장 등 await 뒤에 만들면
   *  iOS(카카오톡 인앱)가 사용자 동작 밖으로 보고 곡을 막아, 고른 곡이 안 나왔다. BeatGame.startSlot 첫 줄에서 만들어 넘긴다 */
  primed?: { audio: HTMLAudioElement | null; ctx: AudioContext | null },
): Promise<BeatSession> {
  const baseTrack = getTrack(trackId);
  const track = difficultyProfile ? {
    ...baseTrack,
    // The licensed backing track has a fixed tempo. Difficulty changes chart
    // density and judgement, never playback BPM, otherwise notes drift away.
    bpm: baseTrack.bpm,
    difficulty: difficultyProfile.difficulty,
    subdivision: difficultyProfile.force16
      ? 16 as const
      : difficultyProfile.difficulty === "easy"
        ? 4 as const
        : difficultyProfile.difficulty === "medium"
          ? 8 as const
          : 16 as const,
    ringCount: difficultyProfile.difficulty === "easy" ? 1 as const : 2 as const,
  } : baseTrack;
  const chart = buildChart(track);
  const world = createBeatWorld(
    width,
    height,
    dpr,
    track,
    chart[0]?.sound ?? "boots",
    stageIndex,
    cosmetics,
  );
  world.chart = chart;
  world.totalNotes = countChartNotes(chart);

  const bonusHp = hpBonusFromSkills(skills);
  // 기본 체력은 예전처럼 5 (난도별 8/7/6 은 예전부터 5 로 잘렸다) — 숙련 보너스만 그 위에 얹는다. 예전엔 보너스까지 5 에 잘려 무효였다
  world.hp = Math.min(BEAT_BASE_HP, world.hp) + bonusHp;
  world.maxHp = world.hp;
  if (isSpar) {
    world.stageBannerText = `SPAR · ${track.lessonTitle}`;
    world.lessonHint = "박자에 탭해 BGM 가이드 위에 리드를 겹치세요";
  }

  let ctx: AudioContext | null = null;
  let master: GainNode | null = null;
  let backingAudio: HTMLAudioElement | null = null;
  if (soundEnabled) {
    const url = assetUrl(`audio/${track.audioFile}`);
    backingAudio = primed?.audio ?? new Audio(url);
    backingAudio.dataset.claimed = "1";   // 누른 순간 깨운 오디오의 늦은 '깨우고 멈추기'가 연주를 멈추지 않게(BeatGame startSlot)
    if (!primed?.audio) backingAudio.preload = "metadata";
    // 곡마다 음량을 맞춘 배율 × 설정의 배경 음악(2026-11-03). Web Audio 가 있으면 아래에서 게인으로 옮긴다 — 아이폰은 audio.volume 을 무시한다
    const musicLevel = trackGainFor(track.audioFile) * loadVolume("bgm");
    backingAudio.volume = Math.min(1, musicLevel);
    backingAudio.setAttribute("playsinline", "true");
    // Called inside the stage CTA handler so iOS/Android treat this element as
    // user-initiated. The transport below resets it to the exact chart origin.
    void backingAudio.play().catch(() => {});
    const AC =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    // Web Audio 가 없는 브라우저에서도 연주 화면은 뜨게(소리 없이) — 2026-10-16 WebKit 검사
    if (primed?.ctx) ctx = primed.ctx;
    else { try { ctx = AC ? new AC() : null; } catch { ctx = null; } }
    if (ctx) {
      master = createAudioChain(ctx);
      if (ctx.state === "suspended") await ctx.resume().catch(() => {});
      // 곡은 게인으로 — 컨텍스트가 돌 때만(멈춘 컨텍스트에 물리면 소리가 끊긴다). 실패하면 위 audio.volume 그대로
      if (ctx.state === "running") {
        try {
          const source = ctx.createMediaElementSource(backingAudio);
          const gain = ctx.createGain();
          gain.gain.value = musicLevel;
          source.connect(gain);
          gain.connect(ctx.destination);
          backingAudio.volume = 1;
        } catch { /* audio.volume 그대로 */ }
      }
    }
  }

  const box = createBeatboxPlayer(
    () => ctx,
    () => master,
    () => soundEnabled && !!ctx,
    () => world.loopCompletion,
    backingAudio,
  );

  const session: BeatSession = {
    world,
    chart,
    track,
    box,
    ctx,
    master,
    backingAudio,
    enabled: soundEnabled,
    skills,
    isSpar,
    lockHits: 0,
    taps: 0,
    hitSteps: new Set<number>(),
    evaluatedStep: 0,
    calibrationSec: 0,
    holdLane: -1,
    holdEndStep: -1,
    holdLane2: -1,
    holdEndStep2: -1,
  };

  // Audio-clock lesson BGM — same syllables the player will layer on tap.
  // This fires up to LOOKAHEAD ahead of the sound, so it must never touch the
  // playhead (stepIndex / beatPosition) or the note stream would jump forward.
  box.startLessonTransport(track.bpm, world.stepSec, chart, (stepIndex, sound) => {
    world.nextSound =
      chart[Math.min(stepIndex + 1, chart.length - 1)]?.sound ?? sound;
  }, (track.beatStartMs ?? 0) / 1000);

  return session;
}

export function disposeBeatSession(session: BeatSession): void {
  session.box.dispose();
  session.backingAudio?.pause();
  session.backingAudio = null;
  void session.ctx?.close();
  session.ctx = null;
  session.master = null;
}

function bumpCombo(world: BeatWorld, amount = 1): void {
  world.combo += amount;
  if (world.combo > world.maxCombo) world.maxCombo = world.combo;
  world.comboTimerMs = 1800;
}

/**
 * Hit the pad matching the lane of the note arriving at the MIX LINE.
 * The lead is scheduled on that note's own grid time so it stacks with the guide.
 */
/** 판정 창 하한(초) — 스텝이 아무리 짧아도 이보다 좁아지지 않는다 */
export const JUDGE_WINDOW_FLOOR_SEC = 0.11;
/** 회복 게이지 상한 — PERFECT 4번(=8) 마다 HP 1 */
export const HEAL_GAUGE_MAX = 8;
/** GREAT/PERFECT·롱노트 완주가 게이지를 채워 HP 를 돌려준다 — 잘 치는 동안은 게임 오버가 늦춰진다 */
export function gainHeal(world: BeatWorld, amount: number): boolean {
  if (amount <= 0) return false;
  world.healGauge += amount;
  if (world.healGauge < HEAL_GAUGE_MAX) return false;
  world.healGauge -= HEAL_GAUGE_MAX;
  if (world.hp >= world.maxHp) return false;
  world.hp += 1;
  return true;
}

/** 탭 결과 — hit: 노트를 침 · empty: 노트가 없는 스텝(판정·콤보·피해 없음, 소리만) · held: 롱노트 유지 중이라 무시 */
/** hit = 노트 완성(탭 노트 · 점프의 두 번째 레인) · hold-start = 롱노트 머리(꼬리까지 유지해야 완성) · jump-half = 점프의 한 레인만 */
export type BeatTapResult = "hit" | "hold-start" | "jump-half" | "empty" | "held";
export function performBeatLane(session: BeatSession, lane: NoteLane): BeatTapResult {
  // 롱노트를 누르고 있는 레인의 추가 입력(키 반복·홀드 연타)은 무시 — 유지 중에 MISS 로 끊기지 않게
  if ((session.holdLane === lane && session.holdEndStep >= 0) || (session.holdLane2 === lane && session.holdEndStep2 >= 0)) return "held";
  const world = session.world;
  if (world.dead || world.cleared) return "held";

  if (session.backingAudio?.paused) {
    void session.backingAudio.play().catch(() => {});
  }

  session.taps += 1;
  world.laneFlashMs[lane] = PAD_FLASH_MS;
  world.performIndex += 1;

  const stepSec = world.stepSec;
  // Judge against the same playhead the notes are drawn from.
  // 싱크 보정: 기기 오디오 지연만큼 판정 위치를 되돌린다 (늦게 누르는 기기 = 양수)
  const position =
    (session.enabled && session.box.isTransportRunning()
      ? Math.max(world.beatPosition, session.box.getTransportPosition())
      : world.beatPosition) - session.calibrationSec / stepSec;

  // 판정 창: 기본 190ms(스킬 보너스 +), 스텝의 62% 까지 좁히되 110ms 아래로는 안 내려간다.
  // 예전엔 170BPM 16분(88ms)에서 55ms 가 되어 지터 80ms 인 사람은 거의 못 맞혔다(봇 시뮬 novice 전멸).
  // 이웃 가로채기는 창 폭이 아니라 선택 규칙으로 막는다: 창 안의 "가장 이른 미타 노트"를 잡는다 (리듬게임 관례).
  const bonusWin = session.judgeWindowBonusSec ?? 0;
  const windowSec = Math.min(
    0.19 + timingBonusFromSkills(session.skills) * 0.2 + bonusWin,
    Math.max(stepSec * 0.62, JUDGE_WINDOW_FLOOR_SEC) + bonusWin,
  );

  let bestIndex = -1;
  let bestDistSec = Infinity;
  let bestSlot: 1 | 2 = 1; // 1 = 첫 레인(sound) · 2 = 점프의 두 번째 레인(jumpSound)
  const from = Math.max(0, Math.floor(position) - 2);
  const to = Math.min(session.chart.length - 1, Math.floor(position) + 3);
  for (let i = from; i <= to; i++) {
    const step = session.chart[i];
    if (!step || !step.spike) continue;
    const slot: 0 | 1 | 2 = laneOfSound(step.sound) === lane && !world.hitSteps.has(i) ? 1 : step.jumpSound && laneOfSound(step.jumpSound) === lane && !world.hitSteps2.has(i) ? 2 : 0;
    if (!slot) continue;
    const distSec = Math.abs(i - position) * stepSec;
    if (distSec <= windowSec) { bestIndex = i; bestDistSec = distSec; bestSlot = slot; break; } // 창 안의 가장 이른 노트
    if (distSec < bestDistSec) { bestDistSec = distSec; bestIndex = i; bestSlot = slot; }
  }

  const onTime = bestIndex >= 0 && bestDistSec <= windowSec;
  let result: BeatTapResult = "hit";
  const lock = onTime ? Math.max(0, 1 - bestDistSec / windowSec) : 0;
  const sound = onTime
    ? (bestSlot === 2 ? session.chart[bestIndex].jumpSound ?? session.chart[bestIndex].sound : session.chart[bestIndex].sound)
    : LANE_FALLBACK_SOUND[lane];

  if (onTime) {
    const offsetSec = (position - bestIndex) * stepSec;
    const offsetMs = Math.round(offsetSec * 1000);
    world.lastOffsetMs = offsetMs;
    (bestSlot === 2 ? world.hitSteps2 : world.hitSteps).add(bestIndex);
    session.hitSteps.add(bestIndex);
    // 점프: 두 레인을 모두 쳤으면 보너스 — "JUMP" 문구는 두 번째 타격에 붙는다
    const jumpDone = !!session.chart[bestIndex].jumpSound && world.hitSteps.has(bestIndex) && world.hitSteps2.has(bestIndex);
    if (lock > 0.55) session.lockHits += 1;
    world.loopCounts[sound] += 1;
    const distinct = Object.values(world.loopCounts).filter((count) => count > 0).length;
    const required = new Set(session.chart.map((step) => step.sound)).size;
    world.loopCompletion = Math.min(1, distinct / Math.max(1, required));

    // Schedule on the note's own grid time so guide and lead share one attack.
    const gridWhen = session.box.isTransportRunning()
      ? session.box.getTransportStepTime(bestIndex)
      : 0;
    session.box.playLead(sound, gridWhen, lock);

    bumpCombo(world, 1);
    const perkMul = (session.scoreMul ?? 1) * (world.feverMs > 0 ? (session.feverScoreMul ?? 1) : 1);
    world.score += Math.round((18 + Math.floor(lock * 16)) * world.scoreMultiplier * perkMul);
    const [perfectAt, greatAt] = JUDGE_THRESHOLDS[world.difficulty];
    const tier = lock > perfectAt ? "PERFECT" : lock > greatAt ? "GREAT" : "GOOD";
    if (tier === "PERFECT") world.judgeCounts.perfect += 1;
    else if (tier === "GREAT") world.judgeCounts.great += 1;
    else world.judgeCounts.good += 1;
    world.judgeText = tier;
    world.judgeSub = tier === "PERFECT" && Math.abs(offsetMs) <= 22 ? "" : offsetMs < 0 ? "EARLY" : "LATE";
    if (gainHeal(world, tier === "PERFECT" ? 2 : tier === "GREAT" ? 1 : 0)) world.judgeText += " ♥";
    // 롱노트 머리: 꼬리 스텝까지 누르고 있어야 한다 (performBeatRelease가 판정)
    const holdLen = session.chart[bestIndex].hold ?? 0;
    if (holdLen > 0) {
      if (bestSlot === 2) {
        session.holdLane2 = lane; session.holdEndStep2 = bestIndex + holdLen;
        world.holdLane2 = lane; world.holdEndStep2 = session.holdEndStep2; world.holdStartStep2 = bestIndex;
      } else {
        session.holdLane = lane; session.holdEndStep = bestIndex + holdLen;
        world.holdLane = lane; world.holdEndStep = session.holdEndStep; world.holdStartStep = bestIndex;
      }
    }
    if (jumpDone) { world.score += Math.round(12 * world.scoreMultiplier * perkMul); world.judgeText = ("JUMP " + world.judgeText) as `JUMP ${string}`; }
    // 노트 종류별 완성 — 롱노트 머리·점프 한쪽은 아직 성공이 아니다 (보상은 completedNotes 에 쌓일 때만)
    const isJump = !!session.chart[bestIndex].jumpSound;
    if (holdLen > 0) {
      world.judgeText = "HOLD ▸ 유지";
      result = "hold-start";
    } else if (isJump && !jumpDone) {
      world.judgeText = "JUMP 1/2";
      result = "jump-half";
    } else {
      world.completedNotes.push({ lane, judge: String(world.judgeText) });
    }
  } else {
    // 노트가 없는 스텝의 탭 — 리듬 게임 관례대로 벌점 없음 (예전엔 MISS + 콤보 초기화라 홀드 중 반복 입력이 콤보를 끊었다)
    world.lastOffsetMs = 0;
    session.box.playLead(sound, 0, 0);
    world.lastSound = sound;
    world.timingHint = 0.25;
    return "empty";
  }

  world.lastSound = sound;
  if (result !== "hit") { world.timingHint = 1; world.judgeMs = 380; spawnMoveParticles(world, 12, LANE_HUE[lane], lane); return result; }
  // Deliberately no beatPulse/zoom/shake here: the note stream and the
  // BGM-driven stage must keep a steady tempo no matter how the player taps.
  world.timingHint = onTime ? 1 : 0.25;
  world.judgeMs = 380;
  spawnMoveParticles(world, onTime ? 26 : 8, onTime ? LANE_HUE[lane] : 0, lane);
  return "hit";
}

/** Center pad — kept so pointer taps without a lane still play. */
export function performBeatTap(session: BeatSession, lane: NoteLane = 1): void {
  performBeatLane(session, lane);
}

/**
 * 롱노트 릴리즈 판정 (점검표 #8) — 꼬리 스텝 근처에서 떼면 보너스, 너무 일찍 떼면 콤보가 끊긴다.
 * 릴리즈 시점의 진동(navigator.vibrate)은 호출부(BeatGame)가 담당한다.
 */
/** tracks.effectiveLevel 과 같은 규칙 — 순환 import 를 피해 여기서 계산 */
function effectiveLevelOf(track: { level?: number; difficulty: string }): number {
  const shift = track.difficulty === "easy" ? -2 : track.difficulty === "hard" ? 2 : 0;
  return Math.max(1, Math.min(10, (track.level ?? 5) + shift));
}

export function performBeatRelease(session: BeatSession, lane: NoteLane): "release-good" | "release-early" | null {
  const world = session.world;
  const slot = session.holdLane === lane && session.holdEndStep >= 0 ? 1 : session.holdLane2 === lane && session.holdEndStep2 >= 0 ? 2 : 0;
  if (!slot) return null;
  const stepSec = world.stepSec;
  const position =
    (session.enabled && session.box.isTransportRunning()
      ? Math.max(world.beatPosition, session.box.getTransportPosition())
      : world.beatPosition) - session.calibrationSec / stepSec;
  const endStep = slot === 2 ? session.holdEndStep2 : session.holdEndStep;
  const distSec = (endStep - position) * stepSec;
  const startStep = slot === 2 ? world.holdStartStep2 : world.holdStartStep;
  const heldProgress = startStep >= 0 && endStep > startStep ? Math.max(0, Math.min(1, (position - startStep) / (endStep - startStep))) : 0;
  // 릴리즈 허용 창: 빠른 곡 0.22초, 느린 곡(4분음 채보)은 0.35초까지 — 꼬리 한 박 앞에서 떼는 초보의 손이 MISS 로 찍히지 않게 (2026-09-14)
  const windowSec = Math.max(0.22, Math.min(0.35, stepSec * 0.6));
  if (slot === 2) { session.holdLane2 = -1; session.holdEndStep2 = -1; world.holdLane2 = -1; world.holdEndStep2 = -1; world.holdStartStep2 = -1; }
  else { session.holdLane = -1; session.holdEndStep = -1; world.holdLane = -1; world.holdEndStep = -1; world.holdStartStep = -1; }
  if (distSec <= windowSec) {
    bumpCombo(world, 1);
    const perkMul = (session.scoreMul ?? 1) * (world.feverMs > 0 ? (session.feverScoreMul ?? 1) : 1);
    world.score += Math.round(24 * world.scoreMultiplier * perkMul);
    world.judgeText = "HOLD 완료!";
    world.judgeSub = "";
    world.judgeMs = 520;
    world.holdFx.push({ lane, kind: "done", ms: 650, progress: 1 });
    spawnMoveParticles(world, 18, LANE_HUE[lane], lane);
    world.completedNotes.push({ lane, judge: "PERFECT" });
    return "release-good";
  }
  if ((session.comboShieldLeft ?? 0) > 0) {
    session.comboShieldLeft = (session.comboShieldLeft ?? 1) - 1;
    world.judgeText = "SHIELD";
    world.judgeSub = "";
    world.judgeMs = 520;
    world.holdFx.push({ lane, kind: "done", ms: 480, progress: heldProgress });
    return "release-early";
  }
  world.combo = 0;
  world.comboTimerMs = 0;
  world.judgeText = "HOLD 끊김";
  world.judgeSub = "EARLY";
  world.judgeMs = 620;
  world.holdFx.push({ lane, kind: "break", ms: 750, progress: heldProgress });
  // 일찍 뗀 롱노트는 놓친 노트와 같다 — 유지해야 유효하다. 단 저레벨(유효 레벨 ≤ 3)은 콤보만 끊고 체력은 지킨다 (입문 채보에 롱노트를 섞으면서 초보 보호, 2026-09-14)
  const lenient = effectiveLevelOf(session.track) <= 3;
  if (world.invulnMs <= 0 && !lenient) { world.hp -= 1; world.invulnMs = 450; world.shakeMs = 120; }
  return "release-early";
}

/** 롱노트를 끝까지 누른 채 꼬리를 지나치면 자동 성공 처리 (틱에서 호출) */
export function settleHoldIfPassed(session: BeatSession): void {
  const world = session.world;
  const position = world.beatPosition - session.calibrationSec / world.stepSec;
  const perkMul = (session.scoreMul ?? 1) * (world.feverMs > 0 ? (session.feverScoreMul ?? 1) : 1);
  // 홀드 점프의 두 번째 슬롯도 같은 규칙
  if (session.holdEndStep2 >= 0 && position > session.holdEndStep2 + 0.9) {
    const lane2 = session.holdLane2 as NoteLane;
    session.holdLane2 = -1; session.holdEndStep2 = -1; world.holdLane2 = -1; world.holdEndStep2 = -1; world.holdStartStep2 = -1;
    bumpCombo(world, 1); world.score += Math.round(16 * world.scoreMultiplier * perkMul);
    world.judgeSub = "";
    world.holdFx.push({ lane: lane2, kind: "done", ms: 650, progress: 1 });
    world.completedNotes.push({ lane: lane2, judge: "HOLD" });
  }
  if (session.holdEndStep < 0) return;
  if (position > session.holdEndStep + 0.9) {
    const lane1 = session.holdLane as NoteLane;
    session.holdLane = -1;
    session.holdEndStep = -1;
    world.holdLane = -1;
    world.holdEndStep = -1;
    world.holdStartStep = -1;
    bumpCombo(world, 1);
    world.score += Math.round(16 * world.scoreMultiplier * perkMul);
    world.judgeText = gainHeal(world, 2) ? "HOLD 완료 ♥" : "HOLD 완료!";
    world.judgeSub = "";
    world.judgeMs = 520;
    world.holdFx.push({ lane: lane1, kind: "done", ms: 650, progress: 1 });
    world.completedNotes.push({ lane: lane1, judge: "HOLD" });
  }
}

const LANE_FALLBACK_SOUND: Record<NoteLane, BeatSound> = {
  0: "boots",
  1: "rim",
  2: "cats",
  3: "throat",
};

/** Matches LANE_ACCENT in draw.ts. */
const LANE_HUE: Record<NoteLane, number> = { 0: 38, 1: 140, 2: 200, 3: 330 };   // 도토리·잎·물방울·음표 (2026-10-07)

function spawnMoveParticles(
  world: BeatWorld,
  count: number,
  hue: number,
  lane: NoteLane = 1,
): void {
  const { hitY } = railGeometry(world);
  const x = laneXAt(world, lane, 1);
  const y = hitY;
  let made = 0;
  for (let i = 0; i < world.particles.length && made < count; i++) {
    const p = world.particles[i];
    if (p.active) continue;
    const a = Math.random() * Math.PI * 2;
    const speed = 80 + Math.random() * 220;
    p.active = true;
    p.x = x;
    p.y = y;
    p.vx = Math.cos(a) * speed;
    p.vy = Math.sin(a) * speed;
    p.maxLifeMs = 220 + Math.random() * 320;
    p.lifeMs = p.maxLifeMs;
    p.size = 2 + Math.random() * 5;
    p.hue = hue + Math.random() * 40;
    made += 1;
  }
}

export type BeatEvent =
  | { type: "none" }
  | { type: "hit"; hp: number }
  | { type: "dead" }
  | { type: "clear" }
  | { type: "beat" };

export function updateBeatWorld(
  session: BeatSession,
  dtSec: number,
  running: boolean,
): BeatEvent {
  const world = session.world;
  if (!running || world.dead) return { type: "none" };

  if (world.cleared) {
    if (world.clearFxMs > 0) {
      world.clearFxMs = Math.max(0, world.clearFxMs - dtSec * 1000);
      world.beatPulse = Math.max(world.beatPulse, 0.6);
      world.zoomPulse = Math.max(world.zoomPulse, 0.35);
      world.ringYaw += dtSec * 1.2;
      if (world.clearFxMs <= 0) return { type: "clear" };
    }
    return { type: "none" };
  }

  // One playhead for everything. On the audio clock it is read straight from
  // AudioContext time, so visuals can never drift from what you hear.
  const stepMs = world.stepSec * 1000;
  const onAudioClock = session.enabled && session.box.isTransportRunning();
  let position = onAudioClock
    ? session.box.getTransportPosition()
    : (world.elapsedMs + dtSec * 1000) / stepMs;
  if (onAudioClock && world.beatPosition > 0) {
    // A throttled render loop lets audio time run away while no frame is drawn.
    // Pull the transport back so the note stream stays continuous.
    const jumpSec = (position - world.beatPosition) * world.stepSec;
    if (jumpSec > MAX_JUMP_SEC) {
      session.box.rebaseTransport(Math.floor(world.beatPosition));
      position = world.beatPosition;
    }
  }
  world.beatPosition = position;
  world.elapsedMs = position * stepMs;

  if (world.invulnMs > 0) world.invulnMs = Math.max(0, world.invulnMs - dtSec * 1000);
  if (world.feverMs > 0) {
    world.feverMs = Math.max(0, world.feverMs - dtSec * 1000);
    if (world.feverMs <= 0) world.scoreMultiplier = 1;
  }
  if (world.shakeMs > 0) world.shakeMs = Math.max(0, world.shakeMs - dtSec * 1000);
  if (world.comboTimerMs > 0) {
    // 노트 공백이 길어도 미스를 내지 않은 이상 콤보는 끊기지 않는다
    world.comboTimerMs = Math.max(0, world.comboTimerMs - dtSec * 1000);
  }
  for (let lane = 0; lane < world.laneFlashMs.length; lane++) {
    if (world.laneFlashMs[lane] > 0) {
      world.laneFlashMs[lane] = Math.max(0, world.laneFlashMs[lane] - dtSec * 1000);
    }
  }
  world.beatPulse = Math.max(0, world.beatPulse - dtSec * 2.8);
  world.timingHint = Math.max(0, world.timingHint - dtSec * 2.2);
  world.judgeMs = Math.max(0, world.judgeMs - dtSec * 1000);
  if (world.judgeMs <= 0) {
    world.judgeText = "";
    world.judgeSub = "";
  }
  if (world.holdFx.length) {
    for (const fx of world.holdFx) fx.ms -= dtSec * 1000;
    world.holdFx = world.holdFx.filter((fx) => fx.ms > 0);
  }
  world.stageBannerMs = Math.max(0, world.stageBannerMs - dtSec * 1000);
  world.zoomPulse = Math.max(0, world.zoomPulse - dtSec * 1.8);

  // Slow 3D tumble — more dramatic on dual-ring stages
  const tumble = world.ringCount === 2 ? 1.15 : 0.75;
  world.ringYaw += dtSec * 0.35 * tumble;
  world.ringPitch = Math.sin(world.elapsedMs * 0.00055) * (0.18 + world.ringCount * 0.06);
  world.ringRoll = Math.sin(world.elapsedMs * 0.0004) * 0.08;

  for (const p of world.particles) {
    if (!p.active) continue;
    p.lifeMs -= dtSec * 1000;
    if (p.lifeMs <= 0) {
      p.active = false;
      continue;
    }
    p.x += p.vx * dtSec;
    p.y += p.vy * dtSec;
    p.vx *= Math.pow(0.92, dtSec * 60);
    p.vy *= Math.pow(0.92, dtSec * 60);
  }

  let event: BeatEvent = { type: "none" };

  const currentStep = Math.floor(position);
  world.stepAccSec = (position - currentStep) * world.stepSec;
  if (currentStep > world.stepIndex) {
    world.stepIndex = currentStep;
    const upcoming =
      session.chart[Math.min(world.stepIndex + 1, session.chart.length - 1)];
    if (upcoming) world.nextSound = upcoming.sound;
    if (world.stepIndex > 0 && world.stepIndex % world.subdivision === 0) {
      event = { type: "beat" };
      world.beatPulse = Math.max(world.beatPulse, 0.4);
    }
  }

  if (world.stepIndex >= session.chart.length || world.elapsedMs >= world.durationMs) {
    return beginClear(session);
  }

  // Notes are judged only after the late half of their window closes,
  // so a slightly late pad hit still counts.
  const lateGrace = 0.62;
  // 박자 보정은 놓침 판정에도 — 탭 판정은 보정한 위치를 쓰는데 여기만 그대로 두면, 늦게 들리는 기기(+보정)에서 제때 친 노트가 MISS 로 먼저 닫혔다
  const judgePos = position - session.calibrationSec / world.stepSec;
  let missedCount = 0;
  while (session.evaluatedStep < judgePos - lateGrace) {
    const index = session.evaluatedStep;
    const step = session.chart[index];
    if (step?.spike) {
      if (!world.hitSteps.has(index)) missedCount += 1;
      if (step.jumpSound && !world.hitSteps2.has(index)) missedCount += 1;
    }
    session.evaluatedStep += 1;
  }

  world.score = Math.max(
    world.score,
    Math.floor(world.elapsedMs / 40) +
      world.combo * 6 +
      world.maxCombo * 10 +
      world.performIndex * 4 +
      world.stageIndex * 80,
  );

  if (world.hp <= 0 && !world.dead) {
    world.dead = true;
    session.box.stopLessonTransport();
    return { type: "dead" };
  }
  if (missedCount > 0) {
    if ((session.comboShieldLeft ?? 0) > 0) {
      session.comboShieldLeft = (session.comboShieldLeft ?? 1) - 1;
      world.judgeText = "SHIELD";
      world.judgeSub = "";
      world.judgeMs = 520;
    } else {
      world.judgeCounts.miss += missedCount;
      world.combo = 0;
      world.comboTimerMs = 0;
      world.judgeText = "MISS";
      world.judgeSub = "LATE";
      world.judgeMs = 520;
      if (world.invulnMs <= 0) {
        world.hp -= 1;
        world.invulnMs = 450;
        world.shakeMs = 140;
        spawnMoveParticles(world, 32, 345);
        if (world.hp <= 0) {
          world.dead = true;
          session.box.stopLessonTransport();
          return { type: "dead" };
        }
        return { type: "hit", hp: world.hp };
      }
    }
  }

  return event;
}

function beginClear(session: BeatSession): BeatEvent {
  const world = session.world;
  if (world.cleared) return { type: "none" };
  world.cleared = true;
  world.clearFxMs = CLEAR_FX_MS;
  world.judgeText = "PERFECT";
  world.judgeSub = "";
  world.judgeMs = CLEAR_FX_MS;
  world.stageBannerText = "STAGE CLEAR";
  world.stageBannerMs = CLEAR_FX_MS;
  world.beatPulse = 1;
  world.zoomPulse = 0.7;
  session.box.stopLessonTransport();
  // Fanfare = last lesson sound loud
  const last = session.chart[Math.max(0, session.chart.length - 1)];
  if (last) session.box.playSound(last.sound, 1);
  for (const s of world.spikes) s.active = false;
  return { type: "none" };
}
