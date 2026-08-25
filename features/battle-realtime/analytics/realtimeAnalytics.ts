import { advanceRealtimeBattle } from "@/features/battle-realtime/logic/advanceRealtimeBattle";
import {
  createRealtimeCombatantFixture,
  prepareAndStartRealtimeBattle,
} from "@/features/battle-realtime/logic/realtimeBattleState";
import type {
  RealtimeBattleEvent,
  RealtimeBattleState,
} from "@/features/battle-realtime/types";
import { getAllRealtimeSkillDefinitions } from "@/features/battle-realtime/data/realtimeMoves";
import type { FoodSystem } from "@/features/food/types";
import type { FoodId, FoodInstanceId, SkillId } from "@/features/game/types/ids";
import type { SkillDefinition } from "@/features/skills/types";

export type RealtimeAnalyticsBuildMode = "fixture" | "random" | "archetype-biased" | "mirror" | "coverage";
export type RealtimeAnalyticsBattleType = "normal" | "boss";

export type RealtimeAnalyticsConfig = {
  battleCount: number;
  seed: number;
  battleType: RealtimeAnalyticsBattleType;
  buildMode: RealtimeAnalyticsBuildMode;
  fixtureName?: string;
  maxDurationMs: number;
  stepMs: number;
  replayBattleSeed?: number;
};

export type RealtimeSkillCoverageStage =
  | "never equipped"
  | "equipped but condition never satisfied"
  | "condition satisfied but not selected"
  | "selected but fizzled"
  | "passive registered but event never occurred"
  | "runtime path reached";

export type RealtimeSkillCoverageDetail = {
  skillId: SkillId;
  skillKind: "move" | "benefit";
  equipped: boolean;
  registered: boolean;
  activationAttempted: boolean;
  triggerOpportunity: boolean;
  triggered: boolean;
  selectedButFizzled: boolean;
  effectOrTriggerExecuted: boolean;
  runtimePathVisited: boolean;
  stage: RealtimeSkillCoverageStage;
  cause: "coverage不足" | "Battle条件不足" | "fixture不足" | "実装上の到達不能疑い" | "到達済み";
};

export type RealtimeSkillAnalytics = {
  skillId: SkillId;
  equippedCount: number;
  registeredCount: number;
  activationCount: number;
  gaugeReadyCount: number;
  candidateEligibleCount: number;
  selectedCount: number;
  executionStartedCount: number;
  hitOrSuccessfulCount: number;
  successfulActivationCount: number;
  fizzledCount: number;
  triggerCount: number;
  triggerOpportunityCount: number;
  icdBlockedCount: number;
  conditionBlockedCount: number;
  secondaryEventCount: number;
  spSpent: number;
  damage: number;
  directDamage: number;
  secondaryDamage: number;
  triggeredDamage: number;
  healing: number;
  directHealing: number;
  triggeredHealing: number;
  overheal: number;
  barrier: number;
  directBarrier: number;
  triggeredBarrier: number;
  spRecovery: number;
  gaugeGain: number;
  targetCount: number;
  winsWhenEquipped: number;
  battlesWhenEquipped: number;
  durationWhenEquippedMs: number;
};

export type RealtimeCombatantAnalytics = {
  combatantId: FoodInstanceId;
  damageDealt: number;
  damageTaken: number;
  healing: number;
  overheal: number;
  drainHealing: number;
  barrierGained: number;
  barrierAbsorbed: number;
  barrierBroken: number;
  barrierDestroyed: number;
  spSpent: number;
  spRecovered: number;
  normalAttackActions: number;
  normalAttackHits: number;
  skillUses: number;
  counterDamage: number;
  secondaryDamage: number;
  revives: number;
  koCount: number;
};

export type RealtimeResourceAnalytics = {
  heatApplications: number;
  coldApplications: number;
  freezeCount: number;
  freezeTotalDurationMs: number;
  temperatureShockCount: number;
  shockDamage: number;
  maxAbsTemperature: number;
  seedAdded: number;
  seedConsumed: number;
  harvestCount: number;
  maxSeed: number;
  seedExpired: number;
  barrierGained: number;
  barrierSpent: number;
  barrierDestroyed: number;
  barrierBroken: number;
  barrierStolen: number;
  maxBarrierToMaxHpRatio: number;
  barrierRatioSampleSum: number;
  barrierRatioSampleCount: number;
  barrierTimeAbove50Ms: number;
  barrierTimeAbove100Ms: number;
  barrierTimeAbove200Ms: number;
  normalGaugeManipulation: number;
  moveGaugeManipulation: number;
  gaugeReReadyCount: number;
  minimumEffectiveNormalCt: number;
  minimumEffectiveMoveCt: number;
  normalCtSampleSum: number;
  normalCtSampleCount: number;
  moveCtSampleSum: number;
  moveCtSampleCount: number;
  normalCtFloorTimeMs: number;
  moveCtFloorTimeMs: number;
  persistentModifierStacks: number;
  persistentModifierFinalStacks: number;
  persistentModifierStackGains: number;
  persistentModifierFirstStackAtMs?: number;
  maxModifierValue: number;
  counterMaxValue: number;
  oneShotChargeGenerated: number;
  oneShotChargeConsumed: number;
};

export type RealtimeAttributionBucket = "damage" | "heal" | "barrier" | "sp" | "gauge";

export type RealtimeAttributionQuality = {
  total: number;
  attributed: number;
  system: number;
  unknown: number;
  unknownRatio: number;
  byKind: Record<RealtimeAttributionBucket, {
    total: number;
    attributed: number;
    system: number;
    unknown: number;
    unknownRatio: number;
  }>;
  systemBreakdown: Record<string, number>;
};

export type RealtimeSpEconomyAnalytics = {
  startingSp: number;
  actualSpSpent: number;
  spRecovered: number;
  endingSp: number;
  spZeroDurationMs: number;
  spStarvationDurationMs: number;
  skillCandidateRejectedBySpCount: number;
};

export type RealtimeCtGaugeAnalytics = {
  averageEffectiveNormalCt: number;
  minimumEffectiveNormalCt: number;
  averageEffectiveMoveCt: number;
  minimumEffectiveMoveCt: number;
  normalCtFloorTimeMs: number;
  moveCtFloorTimeMs: number;
  gaugeGainAmount: number;
  gaugeReReadyCount: number;
};

export type RealtimeBarrierRunawayAnalytics = {
  averageBarrierToMaxHpRatio: number;
  maxBarrierToMaxHpRatio: number;
  timeAbove50Ms: number;
  timeAbove100Ms: number;
  timeAbove200Ms: number;
  barrierGeneratedPerSecond: number;
  barrierAbsorbedPerSecond: number;
};

export type RealtimeSnowballAnalytics = {
  stackAcquisitionRatePerSecond: number;
  finalStacks: number;
  maxStacks: number;
  timeToFirstStackMs?: number;
  timeToMajorThresholdMs?: number;
};

export type RealtimeBattleAnalytics = {
  battleIndex: number;
  batchSeed: number;
  battleSeed: number;
  result: RealtimeBattleState["result"]["status"];
  winner: "player" | "enemy" | "none";
  durationMs: number;
  timeout: boolean;
  overtimeReached: boolean;
  overtimeMaxStack: number;
  remainingHp: Record<string, number>;
  remainingSp: Record<string, number>;
  koCount: number;
  reviveCount: number;
  deathPreventionCount: number;
  defeatInterceptionCount: number;
  anomalies: string[];
  combatants: Record<string, RealtimeCombatantAnalytics>;
  skillUsage: Record<string, RealtimeSkillAnalytics>;
  resources: RealtimeResourceAnalytics;
  attributionQuality: RealtimeAttributionQuality;
  spEconomy: RealtimeSpEconomyAnalytics;
  firstActionSide?: "player" | "enemy";
  firstKoSide?: "player" | "enemy";
  performance: {
    wallClockMs: number;
    simulationSteps: number;
    eventsGenerated: number;
    secondaryEventsGenerated: number;
    maxEffectChainDepth: number;
    peakQueuedScheduledEffects: number;
  };
  replay: {
    seed: number;
    battleIndex: number;
    battleSeed: number;
    battleType: RealtimeAnalyticsBattleType;
    buildMode: RealtimeAnalyticsBuildMode;
    fixtureName?: string;
    parties: {
      player: SkillId[][];
      enemy: SkillId[][];
    };
  };
};

export type RealtimeBatchAnalyticsReport = {
  config: RealtimeAnalyticsConfig;
  seed: number;
  battleCount: number;
  winRate: number;
  averageDurationMs: number;
  medianDurationMs: number;
  p90DurationMs: number;
  p95DurationMs: number;
  totals: {
    victories: number;
    defeats: number;
    timeouts: number;
    anomalies: number;
    damage: number;
    healing: number;
    spSpent: number;
    spRecovered: number;
  };
  formalCoverage: {
    total: number;
    equipped: number;
    activationAttempted: number;
    registered: number;
    triggerOpportunity: number;
    triggered: number;
    effectOrTriggerExecuted: number;
    runtimePathVisited: number;
    notEquipped: SkillId[];
    notVisited: SkillId[];
    details: RealtimeSkillCoverageDetail[];
    reasonCounts: Record<RealtimeSkillCoverageStage, number>;
    causeCounts: Record<RealtimeSkillCoverageDetail["cause"], number>;
  };
  performance: {
    wallClockMs: number;
    simulationSteps: number;
    eventsGenerated: number;
    secondaryEventsGenerated: number;
    maxEffectChainDepth: number;
    peakQueuedScheduledEffects: number;
  };
  skillRanking: {
    byDamage: RealtimeSkillAnalytics[];
    byHealing: RealtimeSkillAnalytics[];
    byActivation: RealtimeSkillAnalytics[];
    byEquippedWinRate: Array<RealtimeSkillAnalytics & { winRateWhenEquipped: number; averageDurationWhenEquippedMs: number }>;
  };
  resourceTotals: RealtimeResourceAnalytics;
  attributionQuality: RealtimeAttributionQuality;
  spEconomy: RealtimeSpEconomyAnalytics;
  ctGauge: RealtimeCtGaugeAnalytics;
  barrierRunaway: RealtimeBarrierRunawayAnalytics;
  snowball: RealtimeSnowballAnalytics;
  anomalies: Array<{ battleIndex: number; battleSeed: number; messages: string[]; replay: RealtimeBattleAnalytics["replay"] }>;
  fixtureQa: Array<{
    fixtureName: string;
    mainSkills: SkillId[];
    mainMechanics: string[];
    expectedTrigger: string;
    observedFireCount: number;
  }>;
  balanceWarningCandidates: string[];
  mirror?: {
    pairCount: number;
    aAsAllyWinRate: number;
    aAsEnemyWinRate: number;
    sideDelta: number;
    durationDeltaMs: number;
    firstActionSide: Record<"player" | "enemy" | "unknown", number>;
    firstKoSide: Record<"player" | "enemy" | "unknown", number>;
    leftWins: number;
    rightWins: number;
    averageDurationDeltaMs: number;
  };
  battles: RealtimeBattleAnalytics[];
};

const emptyResources = (): RealtimeResourceAnalytics => ({
  heatApplications: 0,
  coldApplications: 0,
  freezeCount: 0,
  freezeTotalDurationMs: 0,
  temperatureShockCount: 0,
  shockDamage: 0,
  maxAbsTemperature: 0,
  seedAdded: 0,
  seedConsumed: 0,
  harvestCount: 0,
  maxSeed: 0,
  seedExpired: 0,
  barrierGained: 0,
  barrierSpent: 0,
  barrierDestroyed: 0,
  barrierBroken: 0,
  barrierStolen: 0,
  maxBarrierToMaxHpRatio: 0,
  barrierRatioSampleSum: 0,
  barrierRatioSampleCount: 0,
  barrierTimeAbove50Ms: 0,
  barrierTimeAbove100Ms: 0,
  barrierTimeAbove200Ms: 0,
  normalGaugeManipulation: 0,
  moveGaugeManipulation: 0,
  gaugeReReadyCount: 0,
  minimumEffectiveNormalCt: 0,
  minimumEffectiveMoveCt: 0,
  normalCtSampleSum: 0,
  normalCtSampleCount: 0,
  moveCtSampleSum: 0,
  moveCtSampleCount: 0,
  normalCtFloorTimeMs: 0,
  moveCtFloorTimeMs: 0,
  persistentModifierStacks: 0,
  persistentModifierFinalStacks: 0,
  persistentModifierStackGains: 0,
  persistentModifierFirstStackAtMs: undefined,
  maxModifierValue: 0,
  counterMaxValue: 0,
  oneShotChargeGenerated: 0,
  oneShotChargeConsumed: 0,
});

const emptyAttributionQuality = (): RealtimeAttributionQuality => {
  const bucket = () => ({ total: 0, attributed: 0, system: 0, unknown: 0, unknownRatio: 0 });
  return {
    total: 0,
    attributed: 0,
    system: 0,
    unknown: 0,
    unknownRatio: 0,
    byKind: {
      damage: bucket(),
      heal: bucket(),
      barrier: bucket(),
      sp: bucket(),
      gauge: bucket(),
    },
    systemBreakdown: {},
  };
};

const emptySpEconomy = (): RealtimeSpEconomyAnalytics => ({
  startingSp: 0,
  actualSpSpent: 0,
  spRecovered: 0,
  endingSp: 0,
  spZeroDurationMs: 0,
  spStarvationDurationMs: 0,
  skillCandidateRejectedBySpCount: 0,
});

const createSeededRng = (seed: number) => {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0x100000000;
  };
};

const deriveBattleSeed = (seed: number, battleIndex: number) =>
  ((seed >>> 0) ^ Math.imul(battleIndex + 1, 0x9e3779b1)) >>> 0;

const nowMs = () => {
  if (typeof performance !== "undefined" && typeof performance.now === "function") return performance.now();
  return Date.now();
};

const percentile = (values: readonly number[], ratio: number) => {
  if (values.length < 1) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.floor((sorted.length - 1) * ratio))];
};

const finite = (value: number) => Number.isFinite(value) && !Number.isNaN(value);

const getSkillId = (skill: SkillDefinition) => skill.id as SkillId;

const getStatusFlatSum = (
  combatant: RealtimeBattleState["combatants"][number],
  effectKind: string,
) => combatant.statuses
  .filter((status) => status.effectKind === effectKind)
  .reduce((sum, status) => sum + (status.value?.value ?? 0), 0);

const getColdLevel = (combatant: RealtimeBattleState["combatants"][number]) =>
  combatant.temperature.value < 0 ? Math.abs(combatant.temperature.value) : 0;

const getSampledNormalCt = (combatant: RealtimeBattleState["combatants"][number]) =>
  Math.max(0.1, 1 + getColdLevel(combatant) * 0.05 + getStatusFlatSum(combatant, "normalAttackCooldownModifier"));

const getSampledMoveCt = (combatant: RealtimeBattleState["combatants"][number]) =>
  Math.max(0.1, 3 + getColdLevel(combatant) * 0.15 + getStatusFlatSum(combatant, "moveCooldownModifier"));

const getBarrierTotal = (combatant: RealtimeBattleState["combatants"][number]) =>
  combatant.statuses
    .filter((status) => status.effectKind === "barrier")
    .reduce((total, status) => total + Math.max(0, status.remainingValue ?? 0), 0);

const getFormalSkills = () =>
  getAllRealtimeSkillDefinitions().filter((skill) =>
    (skill as { source?: string }).source === "common" || (skill as { source?: string }).source === "unique",
  ) as SkillDefinition[];

const getFormalSkillById = () => new Map(getFormalSkills().map((skill) => [getSkillId(skill), skill]));

const getSkillTags = (skill: SkillDefinition) => {
  const tagged = skill as { tags?: string[]; primaryCategory?: string; effects?: Array<{ type: string }> };
  return new Set([
    tagged.primaryCategory,
    ...(tagged.tags ?? []),
    ...((tagged.effects ?? []).map((effect) => effect.type)),
  ].filter(Boolean));
};

const isString = (value: unknown): value is string => typeof value === "string";

const pickByTags = (
  skills: readonly SkillDefinition[],
  tags: readonly string[],
  count: number,
) => {
  const picked: SkillId[] = [];
  for (const tag of tags) {
    const skill = skills.find((candidate) => !picked.includes(getSkillId(candidate)) && getSkillTags(candidate).has(tag));
    if (skill) picked.push(getSkillId(skill));
    if (picked.length >= count) break;
  }
  for (const skill of skills) {
    if (picked.length >= count) break;
    if (!picked.includes(getSkillId(skill))) picked.push(getSkillId(skill));
  }
  return picked.slice(0, count);
};

export const createRealtimeAnalyticsBuildFixtures = () => {
  const formalSkills = getFormalSkills();
  const active = formalSkills.filter((skill) => skill.skillKind === "move");
  const passive = formalSkills.filter((skill) => skill.skillKind === "benefit");
  const build = (name: string, tags: string[]) => ({
    name,
    skills: [
      ...pickByTags(active, tags, 2),
      ...pickByTags(passive, tags, 2),
    ].slice(0, 4),
  });
  return [
    build("normalAttack", ["normalAttack", "damage"]),
    build("skillRush", ["gauge", "cooldownModifier"]),
    build("heavyFinisher", ["heavy", "finisher", "multiHitDamage"]),
    build("heat", ["temperature", "damage"]),
    build("coldFreeze", ["temperature", "evasionModifier"]),
    build("temperatureShock", ["temperature", "statModifier"]),
    build("seedHarvest", ["seed", "resourceConsume"]),
    build("heal", ["heal", "healHp"]),
    build("overheal", ["overheal", "barrier"]),
    build("regen", ["regen", "healHp"]),
    build("barrier", ["barrier", "damageReduction"]),
    build("drain", ["drain", "damage"]),
    build("spCirculation", ["healSp", "gauge"]),
    build("buff", ["buff", "statModifier"]),
    build("debuff", ["debuff", "statModifier"]),
    build("counterEvasion", ["counter", "evasionModifier"]),
    build("lowHp", ["risk", "recoil"]),
    build("mixedParty", ["damage", "healHp", "barrier", "temperature"]),
    build("sameFoodGroup", ["bread", "damage", "barrier"]),
  ];
};

const randomSkills = (
  rng: () => number,
  count: number,
  mode: "uniform" | "weighted" | "archetype-biased",
) => {
  const formalSkills = getFormalSkills();
  const active = formalSkills.filter((skill) => skill.skillKind === "move");
  const passive = formalSkills.filter((skill) => skill.skillKind === "benefit");
  const pool = mode === "weighted" ? [...active, ...active, ...passive] : mode === "archetype-biased" ? [...active, ...passive, ...createRealtimeAnalyticsBuildFixtures().flatMap((fixture) => fixture.skills.map((id) => formalSkills.find((skill) => getSkillId(skill) === id))).filter(Boolean) as SkillDefinition[]] : formalSkills;
  const picked: SkillId[] = [];
  let guard = 0;
  while (picked.length < count && guard < 200) {
    guard += 1;
    const skill = pool[Math.floor(rng() * pool.length)];
    if (skill && !picked.includes(getSkillId(skill))) picked.push(getSkillId(skill));
  }
  return picked;
};

const createParty = ({
  side,
  skillSets,
  symmetricStats = false,
}: {
  side: "player" | "enemy";
  skillSets: readonly SkillId[][];
  symmetricStats?: boolean;
}) =>
  skillSets.map((skills, index) => createRealtimeCombatantFixture({
    instanceId: `${side}-${index + 1}` as FoodInstanceId,
    foodId: (side === "player" ? `food_tamagou` : `food_curry`) as FoodId,
    foodSystem: (index === 0 ? "egg" : index === 1 ? "bread" : "meat") as FoodSystem,
    side,
    partyIndex: index as 0 | 1 | 2,
    name: `${side}-${index + 1}`,
    maxHp: symmetricStats ? 115 : side === "enemy" ? 120 : 110,
    maxSp: 40,
    attack: symmetricStats ? 35 : side === "enemy" ? 34 : 36,
    defense: 8,
    equippedSkillIds: skills,
  }));

const getParties = ({
  config,
  battleIndex,
  rng,
}: {
  config: RealtimeAnalyticsConfig;
  battleIndex: number;
  rng: () => number;
}) => {
  const fixtures = createRealtimeAnalyticsBuildFixtures();
  if (config.buildMode === "coverage") {
    const formalSkills = getFormalSkills().map(getSkillId);
    const offset = battleIndex * 6;
    const sets = Array.from({ length: 6 }, (_, index) => [formalSkills[(offset + index) % formalSkills.length]]);
    return {
      player: sets.slice(0, 3),
      enemy: sets.slice(3, 6),
      fixtureName: "coverage",
    };
  }
  if (config.buildMode === "fixture") {
    const baseIndex = Math.abs(battleIndex) % fixtures.length;
    return {
      player: [
        fixtures[baseIndex].skills,
        fixtures[(baseIndex + 1) % fixtures.length].skills,
        fixtures[(baseIndex + 2) % fixtures.length].skills,
      ],
      enemy: [
        fixtures[(baseIndex + 3) % fixtures.length].skills,
        fixtures[(baseIndex + 4) % fixtures.length].skills,
        fixtures[(baseIndex + 5) % fixtures.length].skills,
      ],
      fixtureName: fixtures[baseIndex].name,
    };
  }
  if (config.buildMode === "mirror") {
    const pairIndex = Math.floor(battleIndex / 2);
    const first = config.fixtureName
      ? fixtures.find((fixture) => fixture.name === config.fixtureName)?.skills ?? fixtures[0].skills
      : fixtures[pairIndex % fixtures.length].skills;
    const second = fixtures[(pairIndex + 7) % fixtures.length].skills;
    const player = battleIndex % 2 === 0 ? first : second;
    const enemy = battleIndex % 2 === 0 ? second : first;
    return { player: [player, player, player], enemy: [enemy, enemy, enemy], fixtureName: config.fixtureName ?? `mirror-${pairIndex}` };
  }
  const randomMode = config.buildMode === "archetype-biased" ? "archetype-biased" : "uniform";
  return {
    player: [
      randomSkills(rng, 4, randomMode),
      randomSkills(rng, 4, config.buildMode === "random" ? "weighted" : randomMode),
      randomSkills(rng, 4, "archetype-biased"),
    ],
    enemy: [
      randomSkills(rng, 4, randomMode),
      randomSkills(rng, 4, config.buildMode === "random" ? "weighted" : randomMode),
      randomSkills(rng, 4, "archetype-biased"),
    ],
    fixtureName: "random",
  };
};

const emptySkillMetrics = (skillId: SkillId): RealtimeSkillAnalytics => ({
  skillId,
  equippedCount: 0,
  registeredCount: 0,
  activationCount: 0,
  gaugeReadyCount: 0,
  candidateEligibleCount: 0,
  selectedCount: 0,
  executionStartedCount: 0,
  hitOrSuccessfulCount: 0,
  successfulActivationCount: 0,
  fizzledCount: 0,
  triggerCount: 0,
  triggerOpportunityCount: 0,
  icdBlockedCount: 0,
  conditionBlockedCount: 0,
  secondaryEventCount: 0,
  spSpent: 0,
  damage: 0,
  directDamage: 0,
  secondaryDamage: 0,
  triggeredDamage: 0,
  healing: 0,
  directHealing: 0,
  triggeredHealing: 0,
  overheal: 0,
  barrier: 0,
  directBarrier: 0,
  triggeredBarrier: 0,
  spRecovery: 0,
  gaugeGain: 0,
  targetCount: 0,
  winsWhenEquipped: 0,
  battlesWhenEquipped: 0,
  durationWhenEquippedMs: 0,
});

const emptyCombatantMetrics = (combatantId: FoodInstanceId): RealtimeCombatantAnalytics => ({
  combatantId,
  damageDealt: 0,
  damageTaken: 0,
  healing: 0,
  overheal: 0,
  drainHealing: 0,
  barrierGained: 0,
  barrierAbsorbed: 0,
  barrierBroken: 0,
  barrierDestroyed: 0,
  spSpent: 0,
  spRecovered: 0,
  normalAttackActions: 0,
  normalAttackHits: 0,
  skillUses: 0,
  counterDamage: 0,
  secondaryDamage: 0,
  revives: 0,
  koCount: 0,
});

const ensureSkill = (metrics: Record<string, RealtimeSkillAnalytics>, skillId?: SkillId) => {
  const id = skillId ?? ("unknown" as SkillId);
  metrics[id] ??= emptySkillMetrics(id);
  return metrics[id];
};

const ensureCombatant = (metrics: Record<string, RealtimeCombatantAnalytics>, combatantId: FoodInstanceId) => {
  metrics[combatantId] ??= emptyCombatantMetrics(combatantId);
  return metrics[combatantId];
};

type AttributionContext = {
  eventId?: string;
  parentEventId?: string;
  rootActionId?: string;
  effectChainId?: string;
  sourceCombatantId?: FoodInstanceId;
  targetCombatantId?: FoodInstanceId;
  sourceSkillId?: SkillId;
  originSkillId?: SkillId;
  sourcePassiveSkillId?: SkillId;
  systemSource?: "basic-normal-attack" | "system" | "overtime";
  contributionKind: "direct" | "secondary" | "triggered" | "system" | "unknown";
  effectKind: string;
};

const eventIdOf = (event: RealtimeBattleEvent) => event.chain?.eventId;

const eventSkillId = (event: RealtimeBattleEvent): SkillId | undefined => {
  if (event.type === "activeMove") return event.moveId as SkillId | undefined;
  if ("sourceSkillId" in event) return event.sourceSkillId;
  if (event.type === "realtimeOverheal") return event.event.sourceSkillId;
  if (event.type === "realtimePassiveTriggered" || event.type === "realtimePassiveBlocked") return event.skillId;
  return event.chain?.sourceSkillId;
};

const getSystemSource = (event: RealtimeBattleEvent): AttributionContext["systemSource"] | undefined => {
  if (event.type === "normalAttack") return "basic-normal-attack";
  if (event.type === "realtimeOvertimeChanged") return "overtime";
  if (event.type === "realtimeDamage" && !event.sourceSkillId) return "basic-normal-attack";
  return undefined;
};

const createAttributionContext = (
  event: RealtimeBattleEvent,
  contexts: Map<string, AttributionContext>,
): AttributionContext => {
  const parent = event.chain?.parentEventId ? contexts.get(event.chain.parentEventId) : undefined;
  const sourceSkillId = eventSkillId(event);
  const sourcePassiveSkillId =
    event.type === "realtimePassiveTriggered" || event.type === "realtimePassiveBlocked" || event.type === "realtimeSecondaryEffect"
      ? sourceSkillId
      : event.chain?.passiveInstanceId
        ? event.chain.sourceSkillId
        : parent?.sourcePassiveSkillId;
  const systemSource = getSystemSource(event);
  const isChainedSecondary = (event.chain?.depth ?? 0) > 0;
  const contributionKind: AttributionContext["contributionKind"] = systemSource
    ? "system"
    : event.type === "realtimeSecondaryEffect" || isChainedSecondary || event.type === "realtimeHeatTick"
      ? sourcePassiveSkillId && sourcePassiveSkillId === sourceSkillId
        ? "triggered"
        : "secondary"
      : sourceSkillId
        ? "direct"
        : "unknown";
  return {
    eventId: event.chain?.eventId,
    parentEventId: event.chain?.parentEventId,
    rootActionId: event.chain?.rootActionId,
    effectChainId: event.chain?.effectChainId,
    sourceCombatantId: "sourceCombatantId" in event ? event.sourceCombatantId : event.chain?.sourceCombatantId,
    targetCombatantId: "targetId" in event ? event.targetId : event.chain?.targetCombatantId,
    sourceSkillId,
    originSkillId: parent?.originSkillId ?? (contributionKind === "direct" ? sourceSkillId : event.chain?.sourceSkillId ?? sourceSkillId),
    sourcePassiveSkillId,
    systemSource,
    contributionKind,
    effectKind: event.type,
  };
};

const recordAttribution = (
  quality: RealtimeAttributionQuality,
  kind: RealtimeAttributionBucket,
  context: AttributionContext,
  amount: number,
) => {
  if (amount <= 0) return;
  const bucket = quality.byKind[kind];
  quality.total += amount;
  bucket.total += amount;
  if (context.systemSource) {
    quality.system += amount;
    bucket.system += amount;
    quality.systemBreakdown[context.systemSource] = (quality.systemBreakdown[context.systemSource] ?? 0) + amount;
  } else if (context.sourceSkillId || context.originSkillId || context.sourcePassiveSkillId) {
    quality.attributed += amount;
    bucket.attributed += amount;
  } else {
    quality.unknown += amount;
    bucket.unknown += amount;
  }
};

const finalizeAttributionQuality = (quality: RealtimeAttributionQuality): RealtimeAttributionQuality => {
  const finalizeBucket = (bucket: RealtimeAttributionQuality["byKind"][RealtimeAttributionBucket]) => ({
    ...bucket,
    unknownRatio: bucket.total > 0 ? bucket.unknown / bucket.total : 0,
  });
  return {
    ...quality,
    unknownRatio: quality.total > 0 ? quality.unknown / quality.total : 0,
    byKind: {
      damage: finalizeBucket(quality.byKind.damage),
      heal: finalizeBucket(quality.byKind.heal),
      barrier: finalizeBucket(quality.byKind.barrier),
      sp: finalizeBucket(quality.byKind.sp),
      gauge: finalizeBucket(quality.byKind.gauge),
    },
  };
};

const collectEventMetrics = ({
  event,
  combatants,
  resources,
  skillUsage,
  attributionQuality,
  attributionContexts,
}: {
  event: RealtimeBattleEvent;
  combatants: Record<string, RealtimeCombatantAnalytics>;
  resources: RealtimeResourceAnalytics;
  skillUsage: Record<string, RealtimeSkillAnalytics>;
  attributionQuality: RealtimeAttributionQuality;
  attributionContexts: Map<string, AttributionContext>;
}) => {
  const attribution = createAttributionContext(event, attributionContexts);
  const eventId = eventIdOf(event);
  if (eventId) attributionContexts.set(eventId, attribution);
  if (event.type === "normalAttack") {
    const actor = ensureCombatant(combatants, event.actorId);
    actor.normalAttackActions += 1;
    if (event.hit) actor.normalAttackHits += 1;
  }
  if (event.type === "activeMove") {
    const actor = ensureCombatant(combatants, event.actorId);
    if (!event.moveId) {
      for (const skill of Object.values(skillUsage)) skill.gaugeReadyCount += 0;
    }
    actor.skillUses += event.moveId ? 1 : 0;
    if (event.moveId) {
      const skill = ensureSkill(skillUsage, event.moveId as SkillId);
      skill.gaugeReadyCount += 1;
      skill.candidateEligibleCount += 1;
      skill.selectedCount += 1;
      skill.executionStartedCount += 1;
      skill.activationCount += 1;
      skill.targetCount += event.targetIds.length;
      if (event.skippedReason) skill.fizzledCount += 1;
      else {
        skill.successfulActivationCount += 1;
        skill.hitOrSuccessfulCount += 1;
      }
    }
  }
  if (event.type === "realtimeDamage") {
    if (event.sourceCombatantId) ensureCombatant(combatants, event.sourceCombatantId).damageDealt += event.hpDamage;
    ensureCombatant(combatants, event.targetId).damageTaken += event.hpDamage;
    ensureCombatant(combatants, event.targetId).barrierAbsorbed += event.barrierAbsorbedDamage;
    recordAttribution(attributionQuality, "damage", attribution, event.hpDamage);
    if (attribution.sourceSkillId) {
      const skill = ensureSkill(skillUsage, attribution.sourceSkillId);
      skill.damage += event.hpDamage;
      if (attribution.contributionKind === "direct") skill.directDamage += event.hpDamage;
      else if (attribution.contributionKind === "triggered") skill.triggeredDamage += event.hpDamage;
      else skill.secondaryDamage += event.hpDamage;
    }
    if (attribution.originSkillId && attribution.originSkillId !== attribution.sourceSkillId) {
      ensureSkill(skillUsage, attribution.originSkillId).secondaryDamage += event.hpDamage;
    }
    if (event.secondary) {
      ensureCombatant(combatants, event.sourceCombatantId).secondaryDamage += event.hpDamage;
    }
  }
  if (event.type === "realtimeBarrierEvent") {
    const target = ensureCombatant(combatants, event.targetId);
    if (event.eventKind === "break") {
      target.barrierBroken += 1;
      resources.barrierBroken += 1;
    }
    if (event.eventKind === "destroy") {
      target.barrierDestroyed += event.amount;
      resources.barrierDestroyed += event.amount;
    }
    if (event.eventKind === "spend") resources.barrierSpent += event.amount;
    if (event.eventKind === "steal") resources.barrierStolen += event.amount;
    recordAttribution(attributionQuality, "barrier", attribution, event.amount);
    if (attribution.sourceSkillId && (event.eventKind === "steal" || event.eventKind === "destroy")) {
      const skill = ensureSkill(skillUsage, attribution.sourceSkillId);
      skill.barrier += event.amount;
      if (attribution.contributionKind === "triggered") skill.triggeredBarrier += event.amount;
      else skill.directBarrier += event.amount;
    }
  }
  if (event.type === "realtimeSpSpent") {
    ensureCombatant(combatants, event.sourceCombatantId).spSpent += event.actualSpSpent;
    ensureSkill(skillUsage, event.sourceSkillId).spSpent += event.actualSpSpent;
    recordAttribution(attributionQuality, "sp", attribution, event.actualSpSpent);
  }
  if (event.type === "realtimeSpRecovered") {
    ensureCombatant(combatants, event.targetId).spRecovered += event.actualSpRecovered;
    recordAttribution(attributionQuality, "sp", attribution, event.actualSpRecovered);
    if (attribution.sourceSkillId) ensureSkill(skillUsage, attribution.sourceSkillId).spRecovery += event.actualSpRecovered;
  }
  if (event.type === "realtimeRegenerationTick") {
    ensureCombatant(combatants, event.targetId).healing += event.recoveredHp;
    const sourceSkillId = event.statusId.split(":")[0] as SkillId | undefined;
    if (sourceSkillId) {
      const skill = ensureSkill(skillUsage, sourceSkillId);
      skill.healing += event.recoveredHp;
      skill.triggeredHealing += event.recoveredHp;
    }
    recordAttribution(attributionQuality, "heal", { ...attribution, sourceSkillId, contributionKind: "triggered" }, event.recoveredHp + event.recoveredSp);
  }
  if (event.type === "realtimeTemperatureChanged") {
    if (event.requestedDelta > 0) resources.heatApplications += 1;
    if (event.requestedDelta < 0) resources.coldApplications += 1;
    if (event.freezeTriggered) resources.freezeCount += 1;
    if (event.shockTriggered) resources.temperatureShockCount += 1;
    resources.maxAbsTemperature = Math.max(resources.maxAbsTemperature, Math.abs(event.after));
  }
  if (event.type === "realtimeFreezeStarted") resources.freezeTotalDurationMs += event.durationMs;
  if (event.type === "realtimeHeatTick") {
    recordAttribution(attributionQuality, "damage", attribution, event.damage);
    ensureSkill(skillUsage, event.sourceSkillId).secondaryDamage += event.damage;
    ensureSkill(skillUsage, event.sourceSkillId).damage += event.damage;
    ensureCombatant(combatants, event.targetId).damageTaken += event.damage;
  }
  if (event.type === "realtimeSeedAdded") {
    resources.seedAdded += event.actualAdded;
    resources.maxSeed = Math.max(resources.maxSeed, event.afterCount);
  }
  if (event.type === "realtimeSeedConsumed") {
    resources.seedConsumed += event.actualConsumed;
    if (event.actualConsumed > 0) resources.harvestCount += 1;
  }
  if (event.type === "realtimeSeedExpired") resources.seedExpired += event.expiredCount;
  if (event.type === "realtimeOverheal") {
    ensureCombatant(combatants, event.event.targetCombatantId).overheal += event.event.overheal;
    ensureCombatant(combatants, event.event.targetCombatantId).healing += event.event.actualHeal;
    recordAttribution(attributionQuality, "heal", attribution, event.event.actualHeal + event.event.overheal);
    const skill = ensureSkill(skillUsage, event.event.sourceSkillId);
    skill.healing += event.event.actualHeal;
    skill.directHealing += event.event.actualHeal;
    skill.overheal += event.event.overheal;
  }
  if (event.type === "realtimeDefeatIntercepted") {
    ensureSkill(skillUsage, event.sourceSkillId).triggerCount += 1;
  }
  if (event.type === "realtimePassiveTriggered") {
    const skill = ensureSkill(skillUsage, event.skillId);
    skill.triggerOpportunityCount += 1;
    skill.triggerCount += 1;
  }
  if (event.type === "realtimePassiveBlocked") {
    const skill = ensureSkill(skillUsage, event.skillId);
    skill.triggerOpportunityCount += 1;
    if (event.reason === "internalCooldown") skill.icdBlockedCount += 1;
    if (event.reason === "condition") skill.conditionBlockedCount += 1;
  }
  if (event.type === "realtimeSecondaryEffect") {
    ensureSkill(skillUsage, event.sourceSkillId).secondaryEventCount += 1;
  }
  if (event.type === "realtimeStatusApplied") {
    const sourceSkillId = event.statusId.split(":")[0] as SkillId | undefined;
    if (sourceSkillId && event.statusId.includes("barrier")) ensureSkill(skillUsage, sourceSkillId).barrier += 0;
  }
};

const detectAnomalies = (state: RealtimeBattleState, stepCount: number) => {
  const anomalies: string[] = [];
  if (stepCount > 50000) anomalies.push("simulation step abnormal increase");
  for (const combatant of state.combatants) {
    const numbers = [
      combatant.currentHp,
      combatant.currentSp,
      combatant.normalAttackGauge,
      combatant.moveGauge,
      combatant.temperature.value,
    ];
    if (!numbers.every(finite)) anomalies.push(`${combatant.instanceId}: NaN/Infinity`);
    if (combatant.currentHp < 0) anomalies.push(`${combatant.instanceId}: negative HP`);
    if (combatant.currentSp < 0) anomalies.push(`${combatant.instanceId}: negative SP`);
    if (combatant.currentSp > combatant.maxSp) anomalies.push(`${combatant.instanceId}: SP > Max SP`);
    if (combatant.normalAttackGauge < 0 || combatant.moveGauge < 0 || combatant.normalAttackGauge > 8 || combatant.moveGauge > 8) {
      anomalies.push(`${combatant.instanceId}: invalid gauge`);
    }
    if (combatant.temperature.value < -5 || combatant.temperature.value > 5) anomalies.push(`${combatant.instanceId}: invalid Temperature`);
    const seedMax = combatant.buildRuntime.ruleOverrides?.seedMaxStacks ?? 5;
    if (combatant.seeds.stacks.length > seedMax) anomalies.push(`${combatant.instanceId}: invalid Seed`);
  }
  return anomalies;
};

export const simulateRealtimeBattle = ({
  config,
  battleIndex,
}: {
  config: RealtimeAnalyticsConfig;
  battleIndex: number;
}): RealtimeBattleAnalytics => {
  const wallClockStartMs = nowMs();
  const battleSeed = config.replayBattleSeed ?? deriveBattleSeed(config.seed, battleIndex);
  const rng = createSeededRng(battleSeed);
  const parties = getParties({ config, battleIndex, rng });
  const skillDefinitions = getAllRealtimeSkillDefinitions();
  let state = prepareAndStartRealtimeBattle({
    combatants: [
      ...createParty({ side: "player", skillSets: parties.player, symmetricStats: config.buildMode === "mirror" }),
      ...createParty({ side: "enemy", skillSets: parties.enemy, symmetricStats: config.buildMode === "mirror" }),
    ],
    skillDefinitions,
    rng,
  });
  state = { ...state, battleType: config.battleType, overtimeStartMs: config.battleType === "boss" ? 300000 : 150000 };

  const combatants = Object.fromEntries(state.combatants.map((combatant) => [combatant.instanceId, emptyCombatantMetrics(combatant.instanceId)]));
  const skillUsage: Record<string, RealtimeSkillAnalytics> = {};
  for (const skillId of [...parties.player.flat(), ...parties.enemy.flat()]) {
    ensureSkill(skillUsage, skillId).equippedCount += 1;
    const definition = skillDefinitions.find((skill) => skill.id === skillId);
    if (definition?.skillKind === "benefit") ensureSkill(skillUsage, skillId).registeredCount += 1;
  }
  const resources = emptyResources();
  const attributionQuality = emptyAttributionQuality();
  const attributionContexts = new Map<string, AttributionContext>();
  const spEconomy = emptySpEconomy();
  spEconomy.startingSp = state.combatants.reduce((sum, combatant) => sum + combatant.currentSp, 0);
  let seenEvents = 0;
  const previousKnockedOut = new Map(state.combatants.map((combatant) => [combatant.instanceId, combatant.knockedOut]));
  const previousBarrier = new Map(state.combatants.map((combatant) => [combatant.instanceId, getBarrierTotal(combatant)]));
  const previousPersistentStacks = new Map(state.combatants.map((combatant) => [combatant.instanceId, combatant.buildRuntime.persistentModifiers.length]));
  let stepCount = 0;
  let eventsGenerated = 0;
  let secondaryEventsGenerated = 0;
  let maxEffectChainDepth = 0;
  let firstActionSide: "player" | "enemy" | undefined;
  let firstKoSide: "player" | "enemy" | undefined;
  const anomalies: string[] = [];

  while (state.result.status === "ongoing" && state.elapsedMs < config.maxDurationMs) {
    stepCount += 1;
    state = advanceRealtimeBattle({
      state,
      deltaMs: config.stepMs,
      rng,
      skillDefinitions,
      options: { maxDeltaMs: config.stepMs },
    });
    const newEvents = state.actionEvents.slice(seenEvents);
    seenEvents = state.actionEvents.length;
    eventsGenerated += newEvents.length;
    for (const event of newEvents) {
      if (!firstActionSide && (event.type === "normalAttack" || event.type === "activeMove")) {
        const actorId = event.type === "normalAttack" ? event.actorId : event.actorId;
        firstActionSide = state.combatants.find((combatant) => combatant.instanceId === actorId)?.side;
      }
      collectEventMetrics({ event, combatants, resources, skillUsage, attributionQuality, attributionContexts });
    }
    secondaryEventsGenerated += newEvents.filter((event) => event.type === "realtimeSecondaryEffect").length;
    for (const event of newEvents) maxEffectChainDepth = Math.max(maxEffectChainDepth, event.chain?.depth ?? 0);
    for (const combatant of state.combatants) {
      if (!previousKnockedOut.get(combatant.instanceId) && combatant.knockedOut) {
        ensureCombatant(combatants, combatant.instanceId).koCount += 1;
        firstKoSide ??= combatant.side;
      }
      if (previousKnockedOut.get(combatant.instanceId) && !combatant.knockedOut) {
        ensureCombatant(combatants, combatant.instanceId).revives += 1;
      }
      previousKnockedOut.set(combatant.instanceId, combatant.knockedOut);
      if (combatant.currentSp <= 0) {
        spEconomy.spZeroDurationMs += config.stepMs;
        spEconomy.spStarvationDurationMs += config.stepMs;
      }
      const normalCt = getSampledNormalCt(combatant);
      const moveCt = getSampledMoveCt(combatant);
      resources.normalCtSampleSum += normalCt;
      resources.normalCtSampleCount += 1;
      resources.moveCtSampleSum += moveCt;
      resources.moveCtSampleCount += 1;
      resources.minimumEffectiveNormalCt = resources.minimumEffectiveNormalCt === 0
        ? normalCt
        : Math.min(resources.minimumEffectiveNormalCt, normalCt);
      resources.minimumEffectiveMoveCt = resources.minimumEffectiveMoveCt === 0
        ? moveCt
        : Math.min(resources.minimumEffectiveMoveCt, moveCt);
      if (normalCt <= 0.1) resources.normalCtFloorTimeMs += config.stepMs;
      if (moveCt <= 0.1) resources.moveCtFloorTimeMs += config.stepMs;
      const barrier = getBarrierTotal(combatant);
      const previous = previousBarrier.get(combatant.instanceId) ?? 0;
      if (barrier > previous) resources.barrierGained += barrier - previous;
      previousBarrier.set(combatant.instanceId, barrier);
      const barrierRatio = barrier / combatant.maxHp;
      resources.barrierRatioSampleSum += barrierRatio;
      resources.barrierRatioSampleCount += 1;
      if (barrierRatio > 0.5) resources.barrierTimeAbove50Ms += config.stepMs;
      if (barrierRatio > 1) resources.barrierTimeAbove100Ms += config.stepMs;
      if (barrierRatio > 2) resources.barrierTimeAbove200Ms += config.stepMs;
      resources.maxBarrierToMaxHpRatio = Math.max(resources.maxBarrierToMaxHpRatio, barrier / combatant.maxHp);
      resources.persistentModifierStacks = Math.max(resources.persistentModifierStacks, combatant.buildRuntime.persistentModifiers.length);
      resources.persistentModifierFinalStacks = Math.max(resources.persistentModifierFinalStacks, combatant.buildRuntime.persistentModifiers.length);
      const previousStacks = previousPersistentStacks.get(combatant.instanceId) ?? 0;
      if (combatant.buildRuntime.persistentModifiers.length > previousStacks) {
        resources.persistentModifierStackGains += combatant.buildRuntime.persistentModifiers.length - previousStacks;
        resources.persistentModifierFirstStackAtMs ??= state.elapsedMs;
      }
      previousPersistentStacks.set(combatant.instanceId, combatant.buildRuntime.persistentModifiers.length);
      for (const modifier of combatant.buildRuntime.persistentModifiers) {
        resources.maxModifierValue = Math.max(resources.maxModifierValue, Math.abs(modifier.value));
      }
      for (const counter of Object.values(combatant.buildRuntime.counters)) {
        resources.counterMaxValue = Math.max(resources.counterMaxValue, counter.value);
      }
    }
    anomalies.push(...detectAnomalies(state, stepCount));
    if (anomalies.length > 100) break;
  }

  const timeout = state.result.status === "ongoing";
  if (timeout) anomalies.push("Battle did not finish before analytics timeout");
  const playerAlive = state.combatants.some((combatant) => combatant.side === "player" && !combatant.knockedOut);
  const enemyAlive = state.combatants.some((combatant) => combatant.side === "enemy" && !combatant.knockedOut);
  const result = timeout ? "ongoing" : state.result.status;
  const winner = result === "victory" ? "player" : result === "defeat" ? "enemy" : playerAlive && !enemyAlive ? "player" : enemyAlive && !playerAlive ? "enemy" : "none";
  spEconomy.actualSpSpent = Object.values(skillUsage).reduce((sum, skill) => sum + skill.spSpent, 0);
  spEconomy.spRecovered = Object.values(skillUsage).reduce((sum, skill) => sum + skill.spRecovery, 0);
  spEconomy.endingSp = state.combatants.reduce((sum, combatant) => sum + combatant.currentSp, 0);
  spEconomy.skillCandidateRejectedBySpCount = state.actionEvents.filter((event) =>
    event.type === "activeMove" && event.skippedReason === "noCandidates",
  ).length;
  const playerEquipped = new Set(parties.player.flat());
  const enemyEquipped = new Set(parties.enemy.flat());
  for (const metric of Object.values(skillUsage)) {
    const equippedByWinner = winner === "player" ? playerEquipped.has(metric.skillId) : winner === "enemy" ? enemyEquipped.has(metric.skillId) : false;
    metric.battlesWhenEquipped += 1;
    metric.durationWhenEquippedMs += state.elapsedMs;
    if (equippedByWinner) metric.winsWhenEquipped += 1;
  }

  return {
    battleIndex,
    batchSeed: config.seed,
    battleSeed,
    result,
    winner,
    durationMs: state.elapsedMs,
    timeout,
    overtimeReached: state.elapsedMs >= state.overtimeStartMs,
    overtimeMaxStack: state.overtimeStacks,
    remainingHp: Object.fromEntries(state.combatants.map((combatant) => [combatant.instanceId, combatant.currentHp])),
    remainingSp: Object.fromEntries(state.combatants.map((combatant) => [combatant.instanceId, combatant.currentSp])),
    koCount: Object.values(combatants).reduce((sum, metric) => sum + metric.koCount, 0),
    reviveCount: Object.values(combatants).reduce((sum, metric) => sum + metric.revives, 0),
    deathPreventionCount: state.actionEvents.filter((event) => event.type === "realtimePassiveTriggered" && event.trigger === "deathPrevention").length,
    defeatInterceptionCount: state.actionEvents.filter((event) => event.type === "realtimeDefeatIntercepted").length,
    anomalies: [...new Set(anomalies)],
    combatants,
    skillUsage,
    resources,
    attributionQuality: finalizeAttributionQuality(attributionQuality),
    spEconomy,
    firstActionSide,
    firstKoSide,
    performance: {
      wallClockMs: nowMs() - wallClockStartMs,
      simulationSteps: stepCount,
      eventsGenerated,
      secondaryEventsGenerated,
      maxEffectChainDepth,
      peakQueuedScheduledEffects: 0,
    },
    replay: {
      seed: config.seed,
      battleIndex,
      battleSeed,
      battleType: config.battleType,
      buildMode: config.buildMode,
      fixtureName: parties.fixtureName,
      parties: {
        player: parties.player,
        enemy: parties.enemy,
      },
    },
  };
};

const mergeSkillMetrics = (target: Record<string, RealtimeSkillAnalytics>, source: Record<string, RealtimeSkillAnalytics>) => {
  for (const [skillId, metric] of Object.entries(source)) {
    const next = ensureSkill(target, skillId as SkillId);
    for (const key of Object.keys(metric) as Array<keyof RealtimeSkillAnalytics>) {
      if (key === "skillId") continue;
      next[key] = (next[key] as number) + (metric[key] as number);
    }
  }
};

const mergeResources = (target: RealtimeResourceAnalytics, source: RealtimeResourceAnalytics) => {
  for (const key of Object.keys(target) as Array<keyof RealtimeResourceAnalytics>) {
    const sourceValue = source[key] ?? 0;
    if (key.startsWith("minimum")) {
      const current = target[key] ?? 0;
      target[key] = (current === 0 ? sourceValue : sourceValue === 0 ? current : Math.min(current, sourceValue)) as never;
    } else if (key.startsWith("max")) {
      target[key] = Math.max(target[key] ?? 0, sourceValue) as never;
    } else if (key === "persistentModifierFirstStackAtMs") {
      if (source.persistentModifierFirstStackAtMs !== undefined) {
        target.persistentModifierFirstStackAtMs = target.persistentModifierFirstStackAtMs === undefined
          ? source.persistentModifierFirstStackAtMs
          : Math.min(target.persistentModifierFirstStackAtMs, source.persistentModifierFirstStackAtMs);
      }
    } else {
      target[key] = ((target[key] ?? 0) + sourceValue) as never;
    }
  }
};

const mergeAttributionQuality = (
  target: RealtimeAttributionQuality,
  source: RealtimeAttributionQuality,
) => {
  target.total += source.total;
  target.attributed += source.attributed;
  target.system += source.system;
  target.unknown += source.unknown;
  for (const kind of Object.keys(target.byKind) as RealtimeAttributionBucket[]) {
    target.byKind[kind].total += source.byKind[kind].total;
    target.byKind[kind].attributed += source.byKind[kind].attributed;
    target.byKind[kind].system += source.byKind[kind].system;
    target.byKind[kind].unknown += source.byKind[kind].unknown;
  }
  for (const [systemSource, amount] of Object.entries(source.systemBreakdown)) {
    target.systemBreakdown[systemSource] = (target.systemBreakdown[systemSource] ?? 0) + amount;
  }
};

const mergeSpEconomy = (
  target: RealtimeSpEconomyAnalytics,
  source: RealtimeSpEconomyAnalytics,
) => {
  target.startingSp += source.startingSp;
  target.actualSpSpent += source.actualSpSpent;
  target.spRecovered += source.spRecovered;
  target.endingSp += source.endingSp;
  target.spZeroDurationMs += source.spZeroDurationMs;
  target.spStarvationDurationMs += source.spStarvationDurationMs;
  target.skillCandidateRejectedBySpCount += source.skillCandidateRejectedBySpCount;
};

const createCoverageDetails = (
  battles: readonly RealtimeBattleAnalytics[],
  config: RealtimeAnalyticsConfig,
): RealtimeSkillCoverageDetail[] => {
  const formalById = getFormalSkillById();
  return [...formalById.values()].map((skill) => {
    const skillId = getSkillId(skill);
    const usage = battles.map((battle) => battle.skillUsage[skillId]).filter(Boolean);
    const equipped = usage.some((metric) => metric.equippedCount > 0);
    const registered = skill.skillKind === "benefit" && equipped;
    const activationAttempted = usage.some((metric) => metric.activationCount > 0);
    const triggered = usage.some((metric) => metric.triggerCount > 0 || metric.secondaryEventCount > 0);
    const selectedButFizzled = usage.some((metric) => metric.fizzledCount > 0);
    const effectOrTriggerExecuted = usage.some((metric) =>
      metric.damage > 0 ||
      metric.healing > 0 ||
      metric.overheal > 0 ||
      metric.barrier > 0 ||
      metric.spRecovery > 0 ||
      metric.triggerCount > 0 ||
      metric.secondaryEventCount > 0 ||
      metric.successfulActivationCount > 0,
    );
    const triggerOpportunity = registered && battles.some((battle) =>
      battle.resources.barrierBroken > 0 ||
      battle.resources.seedConsumed > 0 ||
      battle.resources.heatApplications > 0 ||
      battle.resources.coldApplications > 0 ||
      Object.values(battle.combatants).some((combatant) => combatant.damageTaken > 0 || combatant.healing > 0),
    );
    const runtimePathVisited = config.buildMode === "coverage"
      ? equipped
      : effectOrTriggerExecuted || activationAttempted || triggered;

    let stage: RealtimeSkillCoverageStage = "never equipped";
    if (runtimePathVisited) stage = "runtime path reached";
    else if (selectedButFizzled) stage = "selected but fizzled";
    else if (registered && triggerOpportunity && !triggered) stage = "passive registered but event never occurred";
    else if (equipped && skill.skillKind === "move" && !activationAttempted) stage = "condition satisfied but not selected";
    else if (equipped) stage = "equipped but condition never satisfied";

    const cause: RealtimeSkillCoverageDetail["cause"] =
      stage === "runtime path reached"
        ? "到達済み"
        : !equipped
          ? "coverage不足"
          : stage === "passive registered but event never occurred" || stage === "equipped but condition never satisfied"
            ? "Battle条件不足"
            : stage === "condition satisfied but not selected"
              ? "fixture不足"
              : "実装上の到達不能疑い";

    return {
      skillId,
      skillKind: skill.skillKind,
      equipped,
      registered,
      activationAttempted,
      triggerOpportunity,
      triggered,
      selectedButFizzled,
      effectOrTriggerExecuted,
      runtimePathVisited,
      stage,
      cause,
    };
  });
};

const countBy = <T extends string>(values: readonly T[]) =>
  values.reduce<Record<T, number>>((counts, value) => {
    counts[value] = (counts[value] ?? 0) + 1;
    return counts;
  }, {} as Record<T, number>);

const createFixtureQa = (
  battles: readonly RealtimeBattleAnalytics[],
) =>
  createRealtimeAnalyticsBuildFixtures().map((fixture) => {
    const related = battles.filter((battle) => battle.replay.fixtureName === fixture.name);
    const observedFireCount = related.reduce((sum, battle) =>
      sum + fixture.skills.reduce((skillSum, skillId) => {
        const metric = battle.skillUsage[skillId];
        return skillSum + (metric?.activationCount ?? 0) + (metric?.triggerCount ?? 0) + (metric?.secondaryEventCount ?? 0);
      }, 0), 0);
    const mainMechanics = [...new Set(fixture.skills.flatMap((skillId) => {
      const skill = getFormalSkillById().get(skillId);
      return skill ? [...getSkillTags(skill)].filter(isString).slice(0, 3) : [];
    }))].slice(0, 8);
    return {
      fixtureName: fixture.name,
      mainSkills: fixture.skills,
      mainMechanics,
      expectedTrigger: fixture.name,
      observedFireCount,
    };
  });

const createBalanceWarnings = (
  report: Pick<RealtimeBatchAnalyticsReport, "totals" | "averageDurationMs" | "p95DurationMs" | "resourceTotals" | "skillRanking" | "formalCoverage">,
) => {
  const warnings: string[] = [];
  if (report.totals.timeouts > 0) warnings.push(`Battle duration extreme: ${report.totals.timeouts} timeout battles`);
  if (report.p95DurationMs > report.averageDurationMs * 2 && report.p95DurationMs > 30000) warnings.push("Battle duration極端: p95 is much longer than average");
  if (report.resourceTotals.maxBarrierToMaxHpRatio > 3) warnings.push(`Barrier runaway candidate: max barrier ratio ${report.resourceTotals.maxBarrierToMaxHpRatio.toFixed(2)}`);
  if (report.resourceTotals.minimumEffectiveNormalCt > 0 && report.resourceTotals.minimumEffectiveNormalCt <= 0.1) warnings.push("CT floor常時到達 candidate: normal CT reached 0.1s");
  if (report.resourceTotals.minimumEffectiveMoveCt > 0 && report.resourceTotals.minimumEffectiveMoveCt <= 0.1) warnings.push("CT floor常時到達 candidate: move CT reached 0.1s");
  if (report.totals.spSpent === 0) warnings.push("SP starvation candidate: no SP spent in batch");
  if (report.formalCoverage.details.some((detail) => detail.equipped && !detail.activationAttempted && detail.skillKind === "move")) warnings.push("ほぼ発動しないSkill candidate exists");
  const topDamage = report.skillRanking.byDamage[0];
  if (topDamage && topDamage.damage > Math.max(1, report.totals.damage) * 0.35) warnings.push(`extreme damage contribution candidate: ${topDamage.skillId}`);
  const topHealing = report.skillRanking.byHealing[0];
  if (topHealing && topHealing.healing > Math.max(1, report.totals.healing) * 0.35) warnings.push(`extreme sustain candidate: ${topHealing.skillId}`);
  return warnings;
};

export const simulateRealtimeBatch = (config: RealtimeAnalyticsConfig): RealtimeBatchAnalyticsReport => {
  const batchWallClockStartMs = nowMs();
  const battles = Array.from({ length: config.battleCount }, (_, battleIndex) =>
    simulateRealtimeBattle({ config, battleIndex }),
  );
  const durations = battles.map((battle) => battle.durationMs);
  const skillTotals: Record<string, RealtimeSkillAnalytics> = {};
  const resourceTotals = emptyResources();
  const attributionQuality = emptyAttributionQuality();
  const spEconomy = emptySpEconomy();
  for (const battle of battles) {
    mergeSkillMetrics(skillTotals, battle.skillUsage);
    mergeResources(resourceTotals, battle.resources);
    mergeAttributionQuality(attributionQuality, battle.attributionQuality);
    mergeSpEconomy(spEconomy, battle.spEconomy);
  }
  const formalIds = getFormalSkills().map(getSkillId);
  const equipped = new Set<string>();
  for (const battle of battles) {
    for (const skill of Object.values(battle.skillUsage)) {
      if (skill.equippedCount > 0) equipped.add(skill.skillId);
    }
  }
  const victories = battles.filter((battle) => battle.result === "victory").length;
  const defeats = battles.filter((battle) => battle.result === "defeat").length;
  const totals = {
    victories,
    defeats,
    timeouts: battles.filter((battle) => battle.timeout).length,
    anomalies: battles.reduce((sum, battle) => sum + battle.anomalies.length, 0),
    damage: Object.values(skillTotals).reduce((sum, skill) => sum + skill.damage, 0),
    healing: Object.values(skillTotals).reduce((sum, skill) => sum + skill.healing, 0),
    spSpent: Object.values(skillTotals).reduce((sum, skill) => sum + skill.spSpent, 0),
    spRecovered: Object.values(skillTotals).reduce((sum, skill) => sum + skill.spRecovery, 0),
  };
  const rank = (selector: (skill: RealtimeSkillAnalytics) => number) =>
    Object.values(skillTotals).sort((a, b) => selector(b) - selector(a)).slice(0, 20);
  const coverageDetails = createCoverageDetails(battles, config);
  const reasonCounts = countBy(coverageDetails.map((detail) => detail.stage));
  const causeCounts = countBy(coverageDetails.map((detail) => detail.cause));
  const performance = {
    wallClockMs: nowMs() - batchWallClockStartMs,
    simulationSteps: battles.reduce((sum, battle) => sum + battle.performance.simulationSteps, 0),
    eventsGenerated: battles.reduce((sum, battle) => sum + battle.performance.eventsGenerated, 0),
    secondaryEventsGenerated: battles.reduce((sum, battle) => sum + battle.performance.secondaryEventsGenerated, 0),
    maxEffectChainDepth: Math.max(0, ...battles.map((battle) => battle.performance.maxEffectChainDepth)),
    peakQueuedScheduledEffects: Math.max(0, ...battles.map((battle) => battle.performance.peakQueuedScheduledEffects)),
  };
  const totalDurationSeconds = Math.max(0.001, battles.reduce((sum, battle) => sum + battle.durationMs, 0) / 1000);
  const ctGauge: RealtimeCtGaugeAnalytics = {
    averageEffectiveNormalCt: resourceTotals.normalCtSampleCount > 0 ? resourceTotals.normalCtSampleSum / resourceTotals.normalCtSampleCount : 0,
    minimumEffectiveNormalCt: resourceTotals.minimumEffectiveNormalCt,
    averageEffectiveMoveCt: resourceTotals.moveCtSampleCount > 0 ? resourceTotals.moveCtSampleSum / resourceTotals.moveCtSampleCount : 0,
    minimumEffectiveMoveCt: resourceTotals.minimumEffectiveMoveCt,
    normalCtFloorTimeMs: resourceTotals.normalCtFloorTimeMs,
    moveCtFloorTimeMs: resourceTotals.moveCtFloorTimeMs,
    gaugeGainAmount: resourceTotals.normalGaugeManipulation + resourceTotals.moveGaugeManipulation,
    gaugeReReadyCount: resourceTotals.gaugeReReadyCount,
  };
  const barrierRunaway: RealtimeBarrierRunawayAnalytics = {
    averageBarrierToMaxHpRatio: resourceTotals.barrierRatioSampleCount > 0 ? resourceTotals.barrierRatioSampleSum / resourceTotals.barrierRatioSampleCount : 0,
    maxBarrierToMaxHpRatio: resourceTotals.maxBarrierToMaxHpRatio,
    timeAbove50Ms: resourceTotals.barrierTimeAbove50Ms,
    timeAbove100Ms: resourceTotals.barrierTimeAbove100Ms,
    timeAbove200Ms: resourceTotals.barrierTimeAbove200Ms,
    barrierGeneratedPerSecond: resourceTotals.barrierGained / totalDurationSeconds,
    barrierAbsorbedPerSecond: Object.values(battles).reduce((sum, battle) =>
      sum + Object.values(battle.combatants).reduce((inner, combatant) => inner + combatant.barrierAbsorbed, 0), 0) / totalDurationSeconds,
  };
  const snowball: RealtimeSnowballAnalytics = {
    stackAcquisitionRatePerSecond: resourceTotals.persistentModifierStackGains / totalDurationSeconds,
    finalStacks: resourceTotals.persistentModifierFinalStacks,
    maxStacks: resourceTotals.persistentModifierStacks,
    timeToFirstStackMs: resourceTotals.persistentModifierFirstStackAtMs,
    timeToMajorThresholdMs: resourceTotals.persistentModifierStacks >= 10 ? resourceTotals.persistentModifierFirstStackAtMs : undefined,
  };
  const skillRanking = {
    byDamage: rank((skill) => skill.damage),
    byHealing: rank((skill) => skill.healing),
    byActivation: rank((skill) => skill.activationCount),
    byEquippedWinRate: Object.values(skillTotals)
      .filter((skill) => skill.battlesWhenEquipped > 0)
      .map((skill) => ({
        ...skill,
        winRateWhenEquipped: skill.winsWhenEquipped / skill.battlesWhenEquipped,
        averageDurationWhenEquippedMs: skill.durationWhenEquippedMs / skill.battlesWhenEquipped,
      }))
      .sort((a, b) => b.winRateWhenEquipped - a.winRateWhenEquipped)
      .slice(0, 20),
  };
  const formalCoverage = {
    total: formalIds.length,
    equipped: coverageDetails.filter((detail) => detail.equipped).length,
    activationAttempted: coverageDetails.filter((detail) => detail.activationAttempted).length,
    registered: coverageDetails.filter((detail) => detail.registered).length,
    triggerOpportunity: coverageDetails.filter((detail) => detail.triggerOpportunity).length,
    triggered: coverageDetails.filter((detail) => detail.triggered).length,
    effectOrTriggerExecuted: coverageDetails.filter((detail) => detail.effectOrTriggerExecuted).length,
    runtimePathVisited: coverageDetails.filter((detail) => detail.runtimePathVisited).length,
    notEquipped: formalIds.filter((id) => !equipped.has(id)),
    notVisited: formalIds.filter((id) => !coverageDetails.find((detail) => detail.skillId === id)?.runtimePathVisited),
    details: coverageDetails,
    reasonCounts,
    causeCounts,
  };
  const partialReportForWarnings = {
    totals,
    averageDurationMs: durations.reduce((sum, value) => sum + value, 0) / Math.max(1, durations.length),
    p95DurationMs: percentile(durations, 0.95),
    resourceTotals,
    skillRanking,
    formalCoverage,
  };

  return {
    config,
    seed: config.seed,
    battleCount: config.battleCount,
    winRate: config.battleCount > 0 ? victories / config.battleCount : 0,
    averageDurationMs: durations.reduce((sum, value) => sum + value, 0) / Math.max(1, durations.length),
    medianDurationMs: percentile(durations, 0.5),
    p90DurationMs: percentile(durations, 0.9),
    p95DurationMs: percentile(durations, 0.95),
    totals,
    formalCoverage,
    skillRanking,
    resourceTotals,
    attributionQuality: finalizeAttributionQuality(attributionQuality),
    spEconomy,
    ctGauge,
    barrierRunaway,
    snowball,
    performance,
    anomalies: battles
      .filter((battle) => battle.anomalies.length > 0)
      .map((battle) => ({
        battleIndex: battle.battleIndex,
        battleSeed: battle.battleSeed,
        messages: battle.anomalies,
        replay: battle.replay,
      })),
    fixtureQa: createFixtureQa(battles),
    balanceWarningCandidates: createBalanceWarnings(partialReportForWarnings),
    mirror: config.buildMode === "mirror"
      ? {
          pairCount: Math.floor(battles.length / 2),
          aAsAllyWinRate: (() => {
            const even = battles.filter((battle) => battle.battleIndex % 2 === 0);
            return even.length > 0 ? even.filter((battle) => battle.winner === "player").length / even.length : 0;
          })(),
          aAsEnemyWinRate: (() => {
            const odd = battles.filter((battle) => battle.battleIndex % 2 === 1);
            return odd.length > 0 ? odd.filter((battle) => battle.winner === "enemy").length / odd.length : 0;
          })(),
          sideDelta: (() => {
            const even = battles.filter((battle) => battle.battleIndex % 2 === 0);
            const odd = battles.filter((battle) => battle.battleIndex % 2 === 1);
            const aAsAlly = even.length > 0 ? even.filter((battle) => battle.winner === "player").length / even.length : 0;
            const aAsEnemy = odd.length > 0 ? odd.filter((battle) => battle.winner === "enemy").length / odd.length : 0;
            return aAsAlly - aAsEnemy;
          })(),
          durationDeltaMs: (() => {
            const deltas: number[] = [];
            for (let index = 0; index + 1 < battles.length; index += 2) deltas.push(battles[index].durationMs - battles[index + 1].durationMs);
            return deltas.reduce((sum, value) => sum + value, 0) / Math.max(1, deltas.length);
          })(),
          firstActionSide: {
            player: battles.filter((battle) => battle.firstActionSide === "player").length,
            enemy: battles.filter((battle) => battle.firstActionSide === "enemy").length,
            unknown: battles.filter((battle) => !battle.firstActionSide).length,
          },
          firstKoSide: {
            player: battles.filter((battle) => battle.firstKoSide === "player").length,
            enemy: battles.filter((battle) => battle.firstKoSide === "enemy").length,
            unknown: battles.filter((battle) => !battle.firstKoSide).length,
          },
          leftWins: battles.filter((battle) => battle.winner === "player").length,
          rightWins: battles.filter((battle) => battle.winner === "enemy").length,
          averageDurationDeltaMs: (() => {
            const deltas: number[] = [];
            for (let index = 0; index + 1 < battles.length; index += 2) deltas.push(battles[index].durationMs - battles[index + 1].durationMs);
            return deltas.reduce((sum, value) => sum + value, 0) / Math.max(1, deltas.length);
          })(),
        }
      : undefined,
    battles,
  };
};
