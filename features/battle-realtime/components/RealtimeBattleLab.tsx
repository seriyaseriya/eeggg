"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BattleVfxPlayer } from "@/features/battle-vfx/components/BattleVfxPlayer";
import { getMoveVisualEffectBindings } from "@/features/battle-vfx/logic/moveVisualEffects";
import type { MoveDefinition, MoveEffect } from "@/features/battle/types";
import { foodCatalog } from "@/features/food/data/foods";
import type { FoodId, FoodInstanceId, SkillId } from "@/features/game/types/ids";
import {
  getAllRealtimeBenefitSkillDefinitions,
  getAllRealtimeActiveMoveSkillDefinitions,
  getAllRealtimeSkillDefinitions,
  getRealtimeSkillDefinition,
  isActiveMoveSkillDefinition,
  isPassiveBenefitSkillDefinition,
} from "@/features/battle-realtime/data/realtimeMoves";
import { advanceRealtimeBattle, surrenderRealtimeBattle } from "@/features/battle-realtime/logic/advanceRealtimeBattle";
import { getEffectiveMoveCooldownSeconds, getEffectiveNormalAttackCooldownSeconds } from "@/features/battle-realtime/logic/realtimeCooldown";
import {
  prepareRealtimeBattle,
  prepareAndStartRealtimeBattle,
  type RealtimeBattleCombatantInput,
} from "@/features/battle-realtime/logic/realtimeBattleState";
import {
  getEffectiveAttack,
  getEffectiveDefense,
  getEffectiveSpCost,
  getMoveCooldownModifierSeconds,
  getNormalAttackCooldownModifierSeconds,
} from "@/features/battle-realtime/logic/realtimeStatuses";
import {
  addSeed,
  applyTemperatureChange,
  consumeSeeds,
  getColdLevel,
  getOvertimeDamageTakenMultiplier,
  isFrozen,
} from "@/features/battle-realtime/logic/realtimeResources";
import type {
  RealtimeBattleEvent,
  RealtimeBattleState,
  RealtimeCombatantState,
} from "@/features/battle-realtime/types";
import styles from "./RealtimeBattleLab.module.css";

type LabSide = "player" | "enemy";
type LabRunMode = "ready" | "running" | "paused";

type SlotConfig = {
  enabled: boolean;
  foodId: string;
  level: number;
  initialHp: number;
  initialSp: number;
  skillIds: string[];
};

type ActiveLabVfx = {
  key: string;
  vfxId: string;
  anchorPoint: { x: number; y: number };
};

const supportedRealtimeEffectTypes = new Set<MoveEffect["type"]>([
  "damage",
  "healHp",
  "healSp",
  "statStage",
  "evasionModifier",
  "accuracyModifier",
  "barrier",
  "damageReduction",
  "drain",
  "recoil",
  "cleanse",
  "removeBuff",
  "regeneration",
  "nextAttackBoost",
  "nextAccuracyBoost",
  "revive",
  "copyBuffs",
  "changeAttribute",
  "reactive",
  "repeatMove",
  "multiHit",
  "conditional",
  "randomChoice",
  "randomPick",
  "normalAttackEvasion",
  "hpRecovery",
  "spRecovery",
  "temperature",
  "seed",
  "gauge",
  "statModifier",
  "cooldownModifier",
]);

const moveDefinitions = getAllRealtimeActiveMoveSkillDefinitions();
const moveDefinitionsById = new Map(moveDefinitions.map((move) => [move.id, move]));
const foodById = new Map(foodCatalog.map((food) => [food.id, food]));

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

const createSeededRng = (seed: number) => {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0x100000000;
  };
};

const getUnsupportedEffects = (effects: readonly MoveEffect[]): string[] => {
  const unsupported = new Set<string>();
  const visit = (effect: MoveEffect) => {
    if (!supportedRealtimeEffectTypes.has(effect.type)) unsupported.add(effect.type);
    if (effect.type === "conditional") {
      for (const nested of [...(effect.effects ?? []), ...(effect.whenTrue ?? []), ...(effect.whenFalse ?? [])]) visit(nested);
    }
    if (effect.type === "randomChoice") {
      for (const choice of effect.choices) for (const nested of choice) visit(nested);
    }
    if (effect.type === "randomPick") {
      for (const choice of effect.pool) for (const nested of choice) visit(nested);
    }
  };
  for (const effect of effects) visit(effect);
  return [...unsupported];
};

const activeMoveOptions = moveDefinitions
  .map((move) => ({
    id: move.id,
    source: (move as { source?: string }).source === "common"
      ? "common"
      : (move as { source?: string }).source === "unique"
        ? "unique"
        : "legacy",
    kind: "active" as const,
    label: `${move.name} (${move.id})${(move as { source?: string; tierLabel?: string; rankLabel?: string; foodGroupLabel?: string; foodName?: string; learnTiming?: string }).source === "common" ? ` / ${(move as { tierLabel?: string }).tierLabel ?? "Common"} / ${(move as { foodGroupLabel?: string }).foodGroupLabel ?? ""}` : ""}${(move as { source?: string; rankLabel?: string; foodName?: string; learnTiming?: string }).source === "unique" ? ` / ${(move as { rankLabel?: string }).rankLabel ?? "Unique"} / ${(move as { foodName?: string }).foodName ?? ""} / ${(move as { learnTiming?: string }).learnTiming ?? ""}` : ""}`,
    unsupported: getUnsupportedEffects(move.effects),
  }))
  .sort((left, right) => left.label.localeCompare(right.label, "ja"));

const allSkillDefinitions = getAllRealtimeSkillDefinitions();
const allSkillOptionsBase = [
  ...activeMoveOptions.map((move) => ({
    id: move.id,
    source: move.source,
    kind: move.kind,
    label: `[Move] ${move.label}`,
    unsupported: move.unsupported,
  })),
  ...getAllRealtimeBenefitSkillDefinitions().map((benefit) => ({
    id: benefit.id,
    source: (benefit as { source?: string }).source === "common"
      ? "common"
      : (benefit as { source?: string }).source === "unique"
        ? "unique"
        : "legacy",
    kind: "passive" as const,
    label: `[Benefit] ${benefit.name}${(benefit as { source?: string; tierLabel?: string; foodGroupLabel?: string }).source === "common" ? ` (${benefit.id}) / ${(benefit as { tierLabel?: string }).tierLabel ?? "Common"} / ${(benefit as { foodGroupLabel?: string }).foodGroupLabel ?? ""}` : ""}${(benefit as { source?: string; rankLabel?: string; foodName?: string; learnTiming?: string }).source === "unique" ? ` (${benefit.id}) / ${(benefit as { rankLabel?: string }).rankLabel ?? "Unique"} / ${(benefit as { foodName?: string }).foodName ?? ""} / ${(benefit as { learnTiming?: string }).learnTiming ?? ""}` : ""}`,
    unsupported: [],
  })),
];

const defaultSlots = (side: LabSide): SlotConfig[] => {
  const base = side === "player"
    ? [
        { foodId: "food_tamagou", moveId: "move_common_egg_01", benefitId: "benefit_lab_attack_20" },
        { foodId: "food_bread", moveId: "move_common_bread_01", benefitId: "benefit_lab_all_allies_attack_10" },
        { foodId: "food_curry", moveId: "move_common_rice_01", benefitId: "" },
      ]
    : [
        { foodId: "food_toast", moveId: "move_common_bread_01", benefitId: "" },
        { foodId: "food_egg_sandwich", moveId: "move_common_egg_01", benefitId: "" },
        { foodId: "food_pudding", moveId: "move_common_sweet_01", benefitId: "" },
      ];

  return base.map((entry, index) => {
    const food = foodById.get(entry.foodId as FoodId) ?? foodCatalog[0];
    const hp = food.baseStats.hp + 30;
    const sp = food.baseStats.sp + 10;
    return {
      enabled: index === 0,
      foodId: entry.foodId,
      level: 10,
      initialHp: hp,
      initialSp: sp,
      skillIds: [entry.moveId, entry.benefitId, "", ""].filter((skillId, skillIndex) => skillIndex < 4),
    };
  });
};

const scaleStatsForLevel = (foodIdValue: string, level: number) => {
  const food = foodById.get(foodIdValue as FoodId) ?? foodCatalog[0];
  const ratio = (clamp(level, 1, 30) - 1) / 29;
  return {
    hp: Math.round(food.baseStats.hp + (food.maxStats.hp - food.baseStats.hp) * ratio),
    sp: Math.round(food.baseStats.sp + (food.maxStats.sp - food.baseStats.sp) * ratio),
    attack: Math.round(food.baseStats.attack + (food.maxStats.attack - food.baseStats.attack) * ratio),
    defense: Math.round(food.baseStats.defense + (food.maxStats.defense - food.baseStats.defense) * ratio),
  };
};

const createCombatants = (slots: readonly SlotConfig[], side: LabSide): RealtimeBattleCombatantInput[] =>
  slots
    .map((slot, index) => ({ slot, index }))
    .filter(({ slot }) => slot.enabled)
    .slice(0, 3)
    .map(({ slot, index }) => {
      const food = foodById.get(slot.foodId as FoodId) ?? foodCatalog[0];
      const stats = scaleStatsForLevel(slot.foodId, slot.level);
      return {
        instanceId: `${side}-${index + 1}` as FoodInstanceId,
        foodId: food.id,
        foodSystem: food.system,
        attributes: [],
        side,
        partyIndex: index as 0 | 1 | 2,
        name: food.name,
        spritePath: food.spritePath,
        level: clamp(slot.level, 1, 30),
        maxHp: Math.max(1, stats.hp),
        currentHp: clamp(slot.initialHp, 0, Math.max(1, stats.hp)),
        maxSp: Math.max(0, stats.sp),
        currentSp: clamp(slot.initialSp, 0, Math.max(0, stats.sp)),
        attack: Math.max(1, stats.attack),
        defense: Math.max(1, stats.defense),
        equippedSkillIds: slot.skillIds.filter(Boolean).slice(0, 4) as SkillId[],
        statStages: {
          attack: { stage: 0 },
          defense: { stage: 0 },
        },
      };
    });

const formatPct = (value: number) => `${Math.round(clamp(value, 0, 1) * 100)}%`;
const formatSeconds = (ms: number) => `${(ms / 1000).toFixed(2)} sec`;
const formatStatusValue = (value: RealtimeCombatantState["statuses"][number]["value"]) =>
  value === undefined
    ? "state"
    : `${value.value > 0 ? "+" : ""}${value.value}${value.valueType === "ratio" ? "x" : ""}`;

const describeEvent = (
  event: RealtimeBattleEvent,
  state: RealtimeBattleState,
) => {
  const nameById = new Map(state.combatants.map((combatant) => [combatant.instanceId, combatant.name]));
  if (event.type === "normalAttack") {
    return `${nameById.get(event.actorId) ?? event.actorId} -> 通常攻撁E-> ${event.targetId ? nameById.get(event.targetId) ?? event.targetId : "no target"}`;
  }
  if (event.type === "activeMove") {
    const move = event.moveId ? moveDefinitionsById.get(event.moveId) : undefined;
    const targets = event.targetIds.map((targetId) => nameById.get(targetId) ?? targetId).join(", ");
    return `${nameById.get(event.actorId) ?? event.actorId} -> ${move?.name ?? event.moveId ?? "Move"}${event.skippedReason ? ` (${event.skippedReason})` : ""}${targets ? ` -> ${targets}` : ""}`;
  }
  if (event.type === "realtimeDamage") return `${nameById.get(event.sourceCombatantId) ?? event.sourceCombatantId} damage -> ${nameById.get(event.targetId) ?? event.targetId}: ${event.hpDamage}/${event.requestedDamage}`;
  if (event.type === "realtimeBarrierEvent") return `Barrier ${event.eventKind}: ${nameById.get(event.targetId) ?? event.targetId} amount=${event.amount}`;
  if (event.type === "realtimeDefeatIntercepted") return `Defeat intercepted by ${nameById.get(event.sourceCombatantId) ?? event.sourceCombatantId}: ${event.targetIds.length} allies restored`;
  if (event.type === "realtimeSpSpent") return `${nameById.get(event.sourceCombatantId) ?? event.sourceCombatantId} spent SP ${event.actualSpSpent}/${event.requestedSp}`;
  if (event.type === "realtimeSpRecovered") return `${nameById.get(event.targetId) ?? event.targetId} recovered SP ${event.actualSpRecovered}/${event.requestedSp}`;
  if (event.type === "benefitApplied") {
    const skill = getRealtimeSkillDefinition(event.skillId);
    return `${nameById.get(event.sourceCombatantId) ?? event.sourceCombatantId} Benefit -> ${skill?.name ?? event.skillId}`;
  }
  if (event.type === "realtimeStatusApplied") return `${nameById.get(event.targetId) ?? event.targetId} status applied: ${event.statusId}`;
  if (event.type === "realtimeStatusExtended") return `${nameById.get(event.targetId) ?? event.targetId} status extended: ${event.statusId}`;
  if (event.type === "realtimeRegenerationTick") return `${nameById.get(event.targetId) ?? event.targetId} regen tick: ${event.statusId}`;
  if (event.type === "realtimeEvadeTriggered") return `${nameById.get(event.actorId) ?? event.actorId} afterEvade: ${event.sourceStatusId}`;
  if (event.type === "realtimeTriggerPhase") return `${nameById.get(event.actorId) ?? event.actorId} ${event.moveId}: ${event.phase}`;
  if (event.type === "realtimeTemperatureChanged") return `${nameById.get(event.targetId) ?? event.targetId} temp ${event.before}->${event.after} cancel ${event.canceledStacks}${event.freezeTriggered ? " / freeze" : ""}${event.shockTriggered ? " / shock" : ""}`;
  if (event.type === "realtimeTemperatureExpired") return `${nameById.get(event.targetId) ?? event.targetId} temperature expired`;
  if (event.type === "realtimeHeatTick") return `${nameById.get(event.targetId) ?? event.targetId} heat ${event.heatLevel}: ${event.damage} damage`;
  if (event.type === "realtimeFreezeStarted") return `${nameById.get(event.targetId) ?? event.targetId} freeze ${formatSeconds(event.durationMs)}`;
  if (event.type === "realtimeFreezeEnded") return `${nameById.get(event.targetId) ?? event.targetId} freeze ended`;
  if (event.type === "realtimeSeedAdded") return `${nameById.get(event.targetId) ?? event.targetId} seed +${event.actualAdded}/${event.requested}`;
  if (event.type === "realtimeSeedConsumed") return `${nameById.get(event.targetId) ?? event.targetId} seed -${event.actualConsumed}/${event.requested}`;
  if (event.type === "realtimeSeedExpired") return `${nameById.get(event.targetId) ?? event.targetId} seed expired ${event.expiredCount}`;
  if (event.type === "realtimeOverheal") return `${nameById.get(event.event.targetCombatantId) ?? event.event.targetCombatantId} overheal ${event.event.overheal}`;
  if (event.type === "realtimeOvertimeChanged") return `overtime stacks ${event.stacks} / damage x${event.damageTakenMultiplier.toFixed(2)}`;
  if (event.type === "realtimePassiveTriggered") return `passive ${event.passiveInstanceId} triggered ${event.trigger}${event.chain ? ` depth ${event.chain.depth}` : ""}`;
  if (event.type === "realtimePassiveBlocked") return `passive ${event.passiveInstanceId} blocked ${event.reason} on ${event.trigger}`;
  if (event.type === "realtimeSecondaryEffect") return `passive ${event.passiveInstanceId} secondary ${event.effectType} -> ${nameById.get(event.targetCombatantId) ?? event.targetCombatantId}`;
  if (event.type === "realtimeStatusExpired") return `${nameById.get(event.targetId) ?? event.targetId} status expired: ${event.statusId}`;
  return "unknown event";
};

const describeLog = (log: RealtimeBattleState["battleLogs"][number], state: RealtimeBattleState) => {
  const nameById = new Map(state.combatants.map((combatant) => [combatant.instanceId, combatant.name]));
  if (log.type === "damage") return `${nameById.get(log.targetId) ?? log.targetId}: ${log.value} damage`;
  if (log.type === "heal") return `${nameById.get(log.targetId) ?? log.targetId}: ${log.value} heal`;
  if (log.type === "sp-recovered") return `${nameById.get(log.targetId) ?? log.targetId}: SP ${log.value}`;
  if (log.type === "revived") return `${nameById.get(log.targetId) ?? log.targetId}: revived ${log.value} HP`;
  if (log.type === "victory" || log.type === "defeat" || log.type === "surrendered") return log.type;
  if (log.type === "move-used") return `${nameById.get(log.actorId) ?? log.actorId}: move ${log.moveId}`;
  if (log.type === "attack-started") return `${nameById.get(log.actorId) ?? log.actorId}: attack`;
  return log.type;
};

const getAnchorPoint = (anchor: "user" | "target" | "screen", side: LabSide) => {
  if (anchor === "screen") return { x: 430, y: 210 };
  if (anchor === "user") return side === "player" ? { x: 620, y: 220 } : { x: 240, y: 170 };
  return side === "player" ? { x: 240, y: 170 } : { x: 620, y: 220 };
};

const getStatusJson = (combatant: RealtimeCombatantState) =>
  JSON.stringify(
    {
      rawNormalGauge: combatant.normalAttackGauge,
      rawMoveGauge: combatant.moveGauge,
      foodSystem: combatant.foodSystem,
      attributes: combatant.attributes,
      effectiveAttack: getEffectiveAttack(combatant),
      effectiveDefense: getEffectiveDefense(combatant),
      effectiveNormalAttackCooldown: getEffectiveNormalAttackCooldownSeconds([
        getNormalAttackCooldownModifierSeconds(combatant),
      ]),
      effectiveMoveCooldown: getEffectiveMoveCooldownSeconds([
        getMoveCooldownModifierSeconds(combatant),
      ]),
      statuses: combatant.statuses,
      moveRuntime: combatant.moveRuntime,
      buildRuntime: combatant.buildRuntime,
      runtimeTags: combatant.equippedSkillIds.map((skillId) => {
        const skill = getRealtimeSkillDefinition(skillId);
        return {
          skillId,
          primaryCategory: skill ? (skill as { primaryCategory?: string }).primaryCategory : undefined,
          tags: skill ? (skill as { tags?: string[] }).tags ?? [] : [],
        };
      }),
      targetFilterDebug: {
        foodSystem: combatant.foodSystem,
        effectiveAttributes: combatant.attributes,
      },
      temperature: combatant.temperature,
      heatLevel: Math.max(0, combatant.temperature.value),
      coldLevel: getColdLevel(combatant),
      frozen: isFrozen(combatant),
      seedCount: combatant.seeds.stacks.length,
      seedOwnership: combatant.seeds.stacks.map((stack) => ({
        stackId: stack.stackId,
        sourceCombatantId: stack.sourceCombatantId,
        sourceSkillId: stack.sourceSkillId,
      })),
      knockedOut: combatant.knockedOut,
    },
    null,
    2,
  );

const CombatantCard = ({
  combatant,
}: {
  combatant: RealtimeCombatantState;
}) => {
  const skills = combatant.equippedSkillIds.map((skillId) => {
    const skill = getRealtimeSkillDefinition(skillId);
    const move = skill && isActiveMoveSkillDefinition(skill) ? skill : undefined;
    const benefit = skill && isPassiveBenefitSkillDefinition(skill) ? skill : undefined;
    return {
      id: skillId,
      label: benefit ? `[Benefit] ${benefit.name}` : `[Move] ${move?.name ?? skillId}`,
      unsupported: move ? getUnsupportedEffects(move.effects) : [],
      benefit: Boolean(benefit),
    };
  });
  const normalCt = getEffectiveNormalAttackCooldownSeconds([getNormalAttackCooldownModifierSeconds(combatant)]);
  const moveCt = getEffectiveMoveCooldownSeconds([getMoveCooldownModifierSeconds(combatant)]);

  return (
    <div className={`${styles.combatant} ${combatant.knockedOut ? styles.combatantKo : ""}`}>
      <div className={styles.combatantHeader}>
        <span>{combatant.name} Lv{combatant.level}</span>
        {combatant.knockedOut ? <span className={styles.koBadge}>KO</span> : <span>{combatant.side}</span>}
      </div>
      <div className={styles.statLine}><span>HP</span><span>{combatant.currentHp}/{combatant.maxHp}</span></div>
      <div className={styles.bar}><div className={styles.barFill} style={{ width: formatPct(combatant.currentHp / combatant.maxHp) }} /></div>
      <div className={styles.statLine}><span>SP</span><span>{combatant.currentSp}/{combatant.maxSp}</span></div>
      <div className={styles.bar}><div className={`${styles.barFill} ${styles.spFill}`} style={{ width: combatant.maxSp > 0 ? formatPct(combatant.currentSp / combatant.maxSp) : "0%" }} /></div>
      <div className={styles.statLine}><span>通常 Gauge / CT</span><span>{formatPct(combatant.normalAttackGauge)} / {normalCt.toFixed(2)}s</span></div>
      <div className={styles.bar}><div className={`${styles.barFill} ${styles.normalFill}`} style={{ width: formatPct(combatant.normalAttackGauge) }} /></div>
      <div className={styles.statLine}><span>技 Gauge / CT</span><span>{formatPct(combatant.moveGauge)} / {moveCt.toFixed(2)}s</span></div>
      <div className={styles.bar}><div className={`${styles.barFill} ${styles.moveFill}`} style={{ width: formatPct(combatant.moveGauge) }} /></div>
      <div className={styles.skillBadges}>
        {skills.map((skill) => {
          const className = `${styles.badge} ${skill.benefit ? styles.benefitBadge : ""} ${skill.unsupported.length > 0 ? styles.unsupportedBadge : ""}`;
          const label = `${skill.label}${skill.unsupported.length > 0 ? " / unsupported" : ""}`;
          return skill.benefit ? (
            <span key={skill.id} className={className}>{label}</span>
          ) : (
            <Link key={skill.id} className={className} href={`/dev/realtime-move-editor?moveId=${encodeURIComponent(skill.id)}`}>
              {label}
            </Link>
          );
        })}
      </div>
      <div className={styles.statusList}>
        {combatant.statuses.map((status) => (
          <span key={status.id} className={`${styles.badge} ${status.classification === "debuff" ? styles.unsupportedBadge : styles.benefitBadge}`}>
            {status.effectKind} {formatStatusValue(status.value)} {status.durationMode === "temporary" ? formatSeconds(status.remainingMs ?? 0) : "persistent"}
          </span>
        ))}
      </div>
    </div>
  );
};

export const RealtimeBattleLab = () => {
  const [playerSlots, setPlayerSlots] = useState(() => defaultSlots("player"));
  const [enemySlots, setEnemySlots] = useState(() => defaultSlots("enemy"));
  const [seed, setSeed] = useState(12345);
  const [speed, setSpeed] = useState(1);
  const [skillSourceFilter, setSkillSourceFilter] = useState<"all" | "common" | "unique" | "legacy">("all");
  const [skillKindFilter, setSkillKindFilter] = useState<"all" | "active" | "passive">("all");
  const [mode, setMode] = useState<LabRunMode>("ready");
  const [battleState, setBattleState] = useState<RealtimeBattleState>(() =>
    prepareRealtimeBattle({
      combatants: [
        ...createCombatants(defaultSlots("player"), "player"),
        ...createCombatants(defaultSlots("enemy"), "enemy"),
      ],
    }),
  );
  const [activeVfx, setActiveVfx] = useState<ActiveLabVfx[]>([]);
  const rngRef = useRef(createSeededRng(seed));

  const allSkillOptions = useMemo(() => allSkillOptionsBase.filter((skill) => {
    if (skillSourceFilter !== "all" && skill.source !== skillSourceFilter) return false;
    if (skillKindFilter !== "all" && skill.kind !== skillKindFilter) return false;
    return true;
  }), [skillKindFilter, skillSourceFilter]);
  const frameRef = useRef<number | null>(null);
  const previousTimeRef = useRef<number | null>(null);
  const handledEventCountRef = useRef(0);

  const reset = useCallback(() => {
    const combatants = [...createCombatants(playerSlots, "player"), ...createCombatants(enemySlots, "enemy")];
    rngRef.current = createSeededRng(seed);
    handledEventCountRef.current = 0;
    setActiveVfx([]);
    setBattleState(prepareRealtimeBattle({ combatants }));
    setMode("ready");
  }, [enemySlots, playerSlots, seed]);

  const start = useCallback(() => {
    rngRef.current = createSeededRng(seed);
    handledEventCountRef.current = 0;
    const combatants = [...createCombatants(playerSlots, "player"), ...createCombatants(enemySlots, "enemy")];
    setBattleState(
      prepareAndStartRealtimeBattle({
        combatants,
        skillDefinitions: allSkillDefinitions,
        rng: rngRef.current,
      }),
    );
    setMode("running");
  }, [enemySlots, playerSlots, seed]);

  const pause = () => setMode("paused");
  const resume = () => setMode((current) => battleState.result.status === "ongoing" && battleState.phase === "running" && current === "paused" ? "running" : current);
  const surrender = () => {
    setBattleState((current) => surrenderRealtimeBattle(current));
    setMode("paused");
  };

  const updateResourceTarget = (
    update: (state: RealtimeBattleState, actor: RealtimeCombatantState, target: RealtimeCombatantState) => RealtimeBattleState,
  ) => {
    setBattleState((current) => {
      const actor = current.combatants.find((combatant) => combatant.side === "player");
      const target = current.combatants.find((combatant) => combatant.side === "enemy") ?? actor;
      if (!actor || !target) return current;
      return update(current, actor, target);
    });
  };

  const applyDevTemperature = (delta: number) => updateResourceTarget((current, actor, target) => {
    const result = applyTemperatureChange({
      combatant: target,
      delta,
      nowMs: current.elapsedMs,
      sourceAttack: getEffectiveAttack(actor),
      sourceCombatantId: actor.instanceId,
      sourceSkillId: "move_realtime_lab_resource" as SkillId,
    });
    return {
      ...current,
      combatants: current.combatants.map((combatant) => combatant.instanceId === target.instanceId ? result.combatant : combatant),
      events: [...current.events, result.event],
      actionEvents: [...current.actionEvents, result.event],
    };
  });

  const addDevSeed = () => updateResourceTarget((current, actor, target) => {
    const result = addSeed({
      combatant: target,
      count: 1,
      nowMs: current.elapsedMs,
      sourceCombatantId: actor.instanceId,
      sourceSkillId: "move_realtime_lab_resource" as SkillId,
    });
    return {
      ...current,
      combatants: current.combatants.map((combatant) => combatant.instanceId === target.instanceId ? result.combatant : combatant),
      events: [...current.events, result.event],
      actionEvents: [...current.actionEvents, result.event],
    };
  });

  const consumeDevSeed = () => updateResourceTarget((current, actor, target) => {
    const result = consumeSeeds({
      combatant: target,
      count: 1,
      nowMs: current.elapsedMs,
      sourceCombatantId: actor.instanceId,
      sourceSkillId: "move_realtime_lab_resource" as SkillId,
    });
    return {
      ...current,
      combatants: current.combatants.map((combatant) => combatant.instanceId === target.instanceId ? result.combatant : combatant),
      events: [...current.events, result.event],
      actionEvents: [...current.actionEvents, result.event],
    };
  });

  useEffect(() => {
    if (mode !== "running") {
      previousTimeRef.current = null;
      return undefined;
    }

    const tick = (now: number) => {
      const previous = previousTimeRef.current ?? now;
      previousTimeRef.current = now;
      const deltaMs = (now - previous) * speed;
      setBattleState((current) => {
        const next = advanceRealtimeBattle({
          state: current,
          deltaMs,
          rng: rngRef.current,
          skillDefinitions: allSkillDefinitions,
        });
        if (next.result.status !== "ongoing") setMode("paused");
        return next;
      });
      frameRef.current = requestAnimationFrame(tick);
    };

    frameRef.current = requestAnimationFrame(tick);
    return () => {
      if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
      frameRef.current = null;
    };
  }, [mode, speed]);

  useEffect(() => {
    const newEvents = battleState.actionEvents.slice(handledEventCountRef.current);
    handledEventCountRef.current = battleState.actionEvents.length;
    for (const event of newEvents) {
      if (event.type !== "activeMove" || !event.moveId) continue;
      const move = moveDefinitionsById.get(event.moveId);
      if (!move) continue;
      const actor = battleState.combatants.find((combatant) => combatant.instanceId === event.actorId);
      const binding = getMoveVisualEffectBindings(move)[0];
      if (!binding || !actor) continue;
      setActiveVfx((current) => [
        ...current,
        {
          key: `${battleState.elapsedMs}-${event.actorId}-${event.moveId}-${current.length}`,
          vfxId: binding.visualEffectId,
          anchorPoint: getAnchorPoint(binding.anchor ?? "target", actor.side),
        },
      ]);
    }
  }, [battleState]);

  const updateSlot = (side: LabSide, index: number, update: (slot: SlotConfig) => SlotConfig) => {
    const setter = side === "player" ? setPlayerSlots : setEnemySlots;
    setter((current) => current.map((slot, slotIndex) => slotIndex === index ? update(slot) : slot));
  };

  const renderSlots = (side: LabSide, slots: readonly SlotConfig[]) => (
    <div>
      <h3 className={styles.sideTitle}>{side === "player" ? "味方" : "敵"}</h3>
      <div className={styles.stack}>
        {slots.map((slot, index) => {
          const food = foodById.get(slot.foodId as FoodId) ?? foodCatalog[0];
          const stats = scaleStatsForLevel(slot.foodId, slot.level);
          return (
            <div key={`${side}-${index}`} className={styles.slot}>
              <div className={styles.slotHeader}>
                <label>
                  <input
                    checked={slot.enabled}
                    onChange={(event) => updateSlot(side, index, (current) => ({ ...current, enabled: event.target.checked }))}
                    type="checkbox"
                  /> Slot {index + 1}
                </label>
                <span>{food.name}</span>
              </div>
              <label className={styles.field}>
                Food
                <select
                  className={styles.select}
                  value={slot.foodId}
                  onChange={(event) => updateSlot(side, index, (current) => {
                    const nextStats = scaleStatsForLevel(event.target.value, current.level);
                    return { ...current, foodId: event.target.value, initialHp: nextStats.hp, initialSp: nextStats.sp };
                  })}
                >
                  {foodCatalog.map((candidate) => (
                    <option key={candidate.id} value={candidate.id}>{candidate.name} ({candidate.id})</option>
                  ))}
                </select>
              </label>
              <div className={styles.fieldGrid}>
                <label className={styles.field}>
                  Level
                  <input className={styles.input} min={1} max={30} type="number" value={slot.level} onChange={(event) => updateSlot(side, index, (current) => ({ ...current, level: Number(event.target.value) }))} />
                </label>
                <label className={styles.field}>
                  HP / {stats.hp}
                  <input className={styles.input} min={0} max={stats.hp} type="number" value={slot.initialHp} onChange={(event) => updateSlot(side, index, (current) => ({ ...current, initialHp: Number(event.target.value) }))} />
                </label>
                <label className={styles.field}>
                  SP / {stats.sp}
                  <input className={styles.input} min={0} max={stats.sp} type="number" value={slot.initialSp} onChange={(event) => updateSlot(side, index, (current) => ({ ...current, initialSp: Number(event.target.value) }))} />
                </label>
              </div>
              <div className={styles.skillList}>
                {slot.skillIds.map((skillId, skillIndex) => (
                  <label key={`${side}-${index}-skill-${skillIndex}`} className={styles.skillRow}>
                    Skill {skillIndex + 1}
                    <select
                      className={styles.select}
                      value={skillId}
                      onChange={(event) => updateSlot(side, index, (current) => {
                        const nextSkillIds = [...current.skillIds];
                        const nextValue = event.target.value;
                        nextSkillIds[skillIndex] = nextValue && nextSkillIds.some((candidate, candidateIndex) => candidateIndex !== skillIndex && candidate === nextValue)
                          ? ""
                          : nextValue;
                        return { ...current, skillIds: nextSkillIds };
                      })}
                    >
                      <option value="">None</option>
                      {allSkillOptions.map((skill) => (
                        <option key={skill.id} value={skill.id}>
                          {skill.label}{skill.unsupported.length > 0 ? ` / unsupported: ${skill.unsupported.join(",")}` : ""}
                        </option>
                      ))}
                    </select>
                  </label>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );

  const elapsed = battleState.elapsedMs / 1000;
  const playerCombatants = battleState.combatants.filter((combatant) => combatant.side === "player");
  const enemyCombatants = battleState.combatants.filter((combatant) => combatant.side === "enemy");
  const latestEvents = battleState.actionEvents.slice(-80).reverse();
  const latestLogs = battleState.battleLogs.slice(-80).reverse();
  const firstMove = playerCombatants[0]?.equippedSkillIds.map((skillId) => moveDefinitionsById.get(skillId)).find(Boolean) as MoveDefinition | undefined;

  return (
    <main className={styles.root}>
      <header className={styles.header}>
        <div>
          <h1 className={styles.title}>Realtime Battle Lab</h1>
          <p className={styles.subtitle}>Phase 2-5 Realtime Core / Skill validation lab. This is not connected to the production BattleScreen.</p>
        </div>
        <Link className={styles.link} href="/dev/battle-lab">Turn Battle Lab</Link>
      </header>

      <div className={styles.layout}>
        <section className={`${styles.panel} ${styles.stack}`}>
          <h2 className={styles.panelTitle}>Setup</h2>
          <div className={styles.toolbar}>
            <label className={styles.field}>
              Seed
              <input className={styles.input} type="number" value={seed} onChange={(event) => setSeed(Number(event.target.value))} />
            </label>
            <label className={styles.field}>
              Speed
              <select className={styles.select} value={speed} onChange={(event) => setSpeed(Number(event.target.value))}>
                <option value={0.5}>0.5x</option>
                <option value={1}>1x</option>
                <option value={2}>2x</option>
              </select>
            </label>
            <label className={styles.field}>
              Skill Source
              <select className={styles.select} value={skillSourceFilter} onChange={(event) => setSkillSourceFilter(event.target.value as "all" | "common" | "unique" | "legacy")}>
                <option value="all">All</option>
                <option value="common">Common</option>
                <option value="unique">Unique</option>
                <option value="legacy">Legacy 366</option>
              </select>
            </label>
            <label className={styles.field}>
              Skill Type
              <select className={styles.select} value={skillKindFilter} onChange={(event) => setSkillKindFilter(event.target.value as "all" | "active" | "passive")}>
                <option value="all">All</option>
                <option value="active">Active</option>
                <option value="passive">Passive</option>
              </select>
            </label>
          </div>
          {renderSlots("player", playerSlots)}
          {renderSlots("enemy", enemySlots)}
        </section>

        <section className={styles.labGrid}>
          <section className={`${styles.panel} ${styles.toolbar}`}>
            <button className={`${styles.button} ${styles.buttonPrimary}`} disabled={mode === "running"} onClick={start}>Start</button>
            <button className={styles.button} disabled={mode !== "running"} onClick={pause}>Pause</button>
            <button className={styles.button} disabled={mode !== "paused" || battleState.result.status !== "ongoing"} onClick={resume}>Resume</button>
            <button className={styles.button} onClick={reset}>Reset</button>
            <button className={`${styles.button} ${styles.buttonDanger}`} disabled={battleState.result.status !== "ongoing" || battleState.phase !== "running"} onClick={surrender}>降参</button>
          </section>
          <section className={`${styles.panel} ${styles.toolbar}`}>
            <button className={styles.button} onClick={() => applyDevTemperature(1)}>Enemy Temp +1</button>
            <button className={styles.button} onClick={() => applyDevTemperature(-1)}>Enemy Temp -1</button>
            <button className={styles.button} onClick={addDevSeed}>Enemy Seed +1</button>
            <button className={styles.button} onClick={consumeDevSeed}>Enemy Seed -1</button>
          </section>

          <section className={styles.metaGrid}>
            <div className={styles.metric}><div className={styles.metricLabel}>Mode</div><div className={styles.metricValue}>{mode}</div></div>
            <div className={styles.metric}><div className={styles.metricLabel}>Result</div><div className={styles.metricValue}>{battleState.result.status}</div></div>
            <div className={styles.metric}><div className={styles.metricLabel}>Elapsed</div><div className={styles.metricValue}>{elapsed.toFixed(2)}s</div></div>
            <div className={styles.metric}><div className={styles.metricLabel}>Speed</div><div className={styles.metricValue}>{speed}x</div></div>
            <div className={styles.metric}><div className={styles.metricLabel}>Overtime</div><div className={styles.metricValue}>{battleState.overtimeStacks} / x{getOvertimeDamageTakenMultiplier(battleState).toFixed(2)}</div></div>
          </section>

          <section className={styles.battlefield}>
            <div className={`${styles.party} ${styles.partyEnemy}`}>
              {enemyCombatants.map((combatant) => <CombatantCard key={combatant.instanceId} combatant={combatant} />)}
            </div>
            <div className={`${styles.party} ${styles.partyPlayer}`}>
              {playerCombatants.map((combatant) => <CombatantCard key={combatant.instanceId} combatant={combatant} />)}
            </div>
            <div className={styles.vfxLayer}>
              {activeVfx.map((vfx) => (
                <BattleVfxPlayer
                  key={vfx.key}
                  anchorPoint={vfx.anchorPoint}
                  onComplete={() => setActiveVfx((current) => current.filter((candidate) => candidate.key !== vfx.key))}
                  playKey={vfx.key}
                  vfxId={vfx.vfxId}
                />
              ))}
            </div>
          </section>

          <section className={styles.bottomGrid}>
            <div className={styles.panel}>
              <h2 className={styles.panelTitle}>Action Events</h2>
              <div className={styles.log}>
                {latestEvents.map((event, index) => <div className={styles.logEntry} key={`${event.type}-${index}`}>{describeEvent(event, battleState)}</div>)}
              </div>
            </div>
            <div className={styles.panel}>
              <h2 className={styles.panelTitle}>Battle Logs</h2>
              <div className={styles.log}>
                {latestLogs.map((log, index) => <div className={styles.logEntry} key={`${log.type}-${index}`}>{describeLog(log, battleState)}</div>)}
              </div>
            </div>
          </section>

          <section className={styles.panel}>
            <h2 className={styles.panelTitle}>Debug Inspector</h2>
            <div className={styles.details}>
              {battleState.combatants.map((combatant) => (
                <details key={combatant.instanceId}>
                  <summary className={styles.summary}>{combatant.name} / {combatant.instanceId}</summary>
                  <pre className={styles.pre}>{getStatusJson(combatant)}</pre>
                </details>
              ))}
              <details>
                <summary className={styles.summary}>Passive Runtime</summary>
                <pre className={styles.pre}>
                  {JSON.stringify({
                    instances: battleState.passiveRuntime.instances,
                    internalCooldowns: battleState.passiveRuntime.internalCooldowns,
                    counters: battleState.passiveRuntime.counters,
                    periodicLastTriggeredAtMs: battleState.passiveRuntime.periodicLastTriggeredAtMs,
                    secondaryEventsThisRootAction: battleState.passiveRuntime.secondaryEventsThisRootAction,
                    blockedTriggerCount: battleState.passiveRuntime.blockedTriggerCount,
                  }, null, 2)}
                </pre>
              </details>
            </div>
            <p className={styles.subtitle}>
              First player move effective SP cost: {firstMove && playerCombatants[0] ? getEffectiveSpCost(playerCombatants[0], firstMove.spCost) : "n/a"}
            </p>
          </section>
        </section>
      </div>
    </main>
  );
};

