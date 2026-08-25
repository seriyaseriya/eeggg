"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { createBattleState } from "@/features/battle/logic/createBattleState";
import { beginPlayerCommandSelection } from "@/features/battle/logic/battleActionSelection";
import { endBattleTurn } from "@/features/battle/logic/endBattleTurn";
import { getBattleViewModel } from "@/features/battle/logic/getBattleViewModel";
import { getSelectableTargets } from "@/features/battle/logic/getSelectableTargets";
import { resolveNextBattleAction } from "@/features/battle/logic/resolveNextBattleAction";
import { createBattleLogViewModelEntries } from "@/features/battle/logic/createBattleLogViewModelEntries";
import { getEffectiveAttributes } from "@/features/battle/logic/battleStatuses";
import { getMoveRuntimeState } from "@/features/battle/logic/moveRuntime";
import { sampleMoveDefinitions } from "@/features/battle/data/moves";
import type {
  BattleActionQueue,
  BattleActionSelection,
  BattleCombatantState,
  BattleLogViewModelEntry,
  BattleState,
  MoveDefinition,
  MoveTarget,
  MoveVisualEffectTrigger,
} from "@/features/battle/types";
import { BattleVfxPlayer, preloadBattleVfxFrames } from "@/features/battle-vfx/components/BattleVfxPlayer";
import { getBattleVfxDefinition } from "@/features/battle-vfx/data/battleVfxDefinitions";
import { moveVfxAssignments } from "@/features/battle-vfx/data/moveVfxAssignments";
import { getMoveVisualEffectBindings } from "@/features/battle-vfx/logic/moveVisualEffects";
import { foodCatalog } from "@/features/food/data/foods";
import { sampleExperienceTables } from "@/features/food/data/experienceTables";
import { sampleGrowthCurves } from "@/features/food/data/growthCurves";
import type { FoodInstance, FoodMasterSkeleton, FoodStats } from "@/features/food/types";
import type { FoodId, FoodInstanceId } from "@/features/game/types/ids";

type LabSide = "player" | "enemy";
type EnemyMode = "skip" | "attack" | "ai";

type PartySlotSetup = {
  foodId: FoodId;
  level: number;
};

type ActiveLabVfx = {
  key: string;
  vfxId: string;
  anchor: "user" | "target" | "screen";
};

type LastResultSummary = {
  actorId: string;
  moveId?: string;
  targetIds: string[];
  spBefore: number;
  spAfter: number;
  hpBeforeById: Record<string, number>;
  hpAfterById: Record<string, number>;
  logs: BattleLogViewModelEntry[];
};

const zeroStats = (): FoodStats => ({ hp: 0, attack: 0, defense: 0, sp: 0 });
const officialMoveIds = new Set(Object.keys(moveVfxAssignments));
const officialMoveDefinitions = sampleMoveDefinitions.filter((move) => officialMoveIds.has(move.id));

const inputClass =
  "min-h-9 rounded border border-slate-300 bg-white px-2 text-sm text-slate-900 outline-none focus:border-sky-500";

const defaultPlayerSlots: PartySlotSetup[] = [
  { foodId: "food_tamagou" as FoodId, level: 12 },
  { foodId: "food_bread" as FoodId, level: 10 },
  { foodId: "food_curry" as FoodId, level: 10 },
];
const defaultEnemySlots: PartySlotSetup[] = [
  { foodId: "food_toast" as FoodId, level: 10 },
  { foodId: "food_egg_sandwich" as FoodId, level: 10 },
  { foodId: "food_pudding" as FoodId, level: 10 },
];

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

const getExperienceForLevel = (food: FoodMasterSkeleton, level: number) => {
  const table = sampleExperienceTables.find((candidate) => candidate.id === food.experienceTableId);
  return table?.cumulativeExperienceByLevel[clamp(level, 1, 30) - 1] ?? 0;
};

const createFoodInstance = (slot: PartySlotSetup, side: LabSide, index: number): FoodInstance => {
  const food = foodCatalog.find((candidate) => candidate.id === slot.foodId) ?? foodCatalog[0];
  return {
    instanceId: `${side}-${index + 1}` as FoodInstanceId,
    foodId: food.id,
    level: slot.level,
    experience: getExperienceForLevel(food, slot.level),
    stats: { ...food.baseStats },
    progressionStatBonuses: zeroStats(),
    inheritedStatBonuses: zeroStats(),
    foodSystemStatBonuses: zeroStats(),
    knownMoveIds: getLearnedMoveIds(food, slot.level),
    knownBenefitIds: [],
    equippedSkillIds: [],
    modifierIds: [],
    miracleCookingCount: 0,
    parentInstanceIds: [],
    createdAt: "battle-lab",
  };
};

const getLearnedMoveIds = (food: FoodMasterSkeleton, level: number) => {
  const learned = food.levelRewards
    .flatMap((reward) => reward.kind === "move" && reward.level <= level ? [reward.moveId] : [])
    .filter((moveId) => officialMoveIds.has(moveId));
  if (learned.length > 0) return learned;
  return officialMoveDefinitions
    .filter((move) => move.system === food.system || move.system === "none")
    .slice(0, 4)
    .map((move) => move.id);
};

const findCombatant = (state: BattleState, instanceId: string) =>
  [...state.playerCombatants, ...state.enemyCombatants].find((combatant) => combatant.instanceId === instanceId);

const findMove = (moveId: string | undefined) =>
  moveId ? officialMoveDefinitions.find((move) => move.id === moveId) : undefined;

const getAllies = (state: BattleState, actor: BattleCombatantState) =>
  actor.side === "player" ? state.playerCombatants : state.enemyCombatants;

const getEnemies = (state: BattleState, actor: BattleCombatantState) =>
  actor.side === "player" ? state.enemyCombatants : state.playerCombatants;

const isActive = (combatant: BattleCombatantState) => !combatant.rest.isResting;

const getTargetIdsForMove = (state: BattleState, actor: BattleCombatantState, target: MoveTarget, requestedTargetId?: string) => {
  switch (target) {
    case "selectedEnemy":
    case "singleEnemy":
      return [requestedTargetId ?? getEnemies(state, actor).find(isActive)?.instanceId].filter(Boolean) as FoodInstanceId[];
    case "allEnemies":
      return getEnemies(state, actor).filter(isActive).map((combatant) => combatant.instanceId);
    case "selectedAlly":
    case "singleAlly":
      return [requestedTargetId ?? getAllies(state, actor).find(isActive)?.instanceId].filter(Boolean) as FoodInstanceId[];
    case "allAllies":
      return getAllies(state, actor).map((combatant) => combatant.instanceId);
    case "self":
      return [actor.instanceId];
  }
};

const collectEffects = (value: unknown, output: { type?: string }[] = []) => {
  if (!value || typeof value !== "object") return output;
  if (Array.isArray(value)) {
    value.forEach((item) => collectEffects(item, output));
    return output;
  }
  const record = value as Record<string, unknown>;
  if (typeof record.type === "string") output.push(record);
  ["effects", "choices", "pool", "thenEffects", "elseEffects"].forEach((key) => collectEffects(record[key], output));
  return output;
};

const hasReviveEffect = (move: MoveDefinition) => collectEffects(move.effects).some((effect) => effect.type === "revive");

const getSelectableTargetIdsForLab = (state: BattleState, actor: BattleCombatantState, move: MoveDefinition) => {
  if (!hasReviveEffect(move)) return getTargetIdsForMove(state, actor, move.target);
  if (move.target === "singleAlly" || move.target === "selectedAlly") return getAllies(state, actor).map((combatant) => combatant.instanceId);
  if (move.target === "allAllies") return getAllies(state, actor).map((combatant) => combatant.instanceId);
  return getTargetIdsForMove(state, actor, move.target);
};

const getVisualEffectTriggerForLog = (log: BattleLogViewModelEntry | undefined): MoveVisualEffectTrigger | null => {
  switch (log?.entry.type) {
    case "move-used":
      return "moveUsed";
    case "damage":
      return "hit";
    case "heal":
    case "hp-drained":
    case "regeneration-heal":
      return "heal";
    case "barrier-started":
      return "barrier";
    case "revived":
      return "revive";
    case "stat-stage-changed":
      return log.entry.nextStage > log.entry.previousStage ? "buff" : "debuff";
    case "stat-stage-duration-refreshed":
    case "evasion-up-started":
    case "evasion-up-duration-refreshed":
    case "guard-started":
    case "cleansed":
      return "buff";
    default:
      return null;
  }
};

const findMoveUsedContext = (
  currentLog: BattleLogViewModelEntry | undefined,
  logs: readonly BattleLogViewModelEntry[],
) => {
  if (!currentLog) return null;
  const currentIndex = logs.findIndex((log) => log.key === currentLog.key);
  for (let index = currentIndex; index >= 0; index -= 1) {
    const entry = logs[index]?.entry;
    if (entry?.type === "move-used") return entry;
    if (entry?.type === "attack-started" || entry?.type === "turn-start" || entry?.type === "battle-start") return null;
  }
  return null;
};

const getLogTargetIds = (
  log: BattleLogViewModelEntry,
  moveContext: Extract<BattleLogViewModelEntry["entry"], { type: "move-used" }>,
) => {
  switch (log.entry.type) {
    case "move-used":
      return [...log.entry.targetIds];
    case "damage":
    case "heal":
    case "barrier-started":
    case "cleansed":
    case "regeneration-heal":
    case "revived":
    case "stat-stage-changed":
    case "stat-stage-duration-refreshed":
    case "miss":
    case "evaded":
      return [log.entry.targetId];
    case "hp-drained":
      return [log.entry.actorId];
    default:
      return [...moveContext.targetIds];
  }
};

const createLabVfx = (logs: readonly BattleLogViewModelEntry[], allLogs: readonly BattleLogViewModelEntry[]) => {
  const active: ActiveLabVfx[] = [];
  for (const log of logs) {
    const trigger = getVisualEffectTriggerForLog(log);
    if (!trigger) continue;
    const context = findMoveUsedContext(log, allLogs);
    if (!context) continue;
    const move = findMove(context.moveId);
    if (!move) continue;
    const targetIds = getLogTargetIds(log, context);
    for (const [index, binding] of getMoveVisualEffectBindings(move).entries()) {
      if (binding.trigger !== trigger) continue;
      const definition = getBattleVfxDefinition(binding.visualEffectId);
      if (!definition) continue;
      active.push({
        key: `${log.key}:${index}:${binding.visualEffectId}:${Date.now()}`,
        vfxId: binding.visualEffectId,
        anchor: binding.anchor ?? definition.defaultAnchor,
      });
      preloadBattleVfxFrames(definition);
      void targetIds;
    }
  }
  return active;
};

const actorPosition = {
  user: { x: 170, y: 180 },
  target: { x: 430, y: 120 },
  screen: { x: 300, y: 150 },
};

const randomRoll = () => Math.min(0.999, Math.max(0, Math.random()));
const createRolls = () => ({
  hitRoll: randomRoll(),
  damageRoll: randomRoll(),
  damageRolls: Array.from({ length: 12 }, randomRoll),
  effectChanceRolls: Array.from({ length: 24 }, randomRoll),
  randomRolls: Array.from({ length: 24 }, randomRoll),
});

export const BattleLab = () => {
  const [playerSlots, setPlayerSlots] = useState(defaultPlayerSlots.slice(0, 1));
  const [enemySlots, setEnemySlots] = useState(defaultEnemySlots.slice(0, 1));
  const [battleState, setBattleState] = useState<BattleState | null>(null);
  const [initialBattleState, setInitialBattleState] = useState<BattleState | null>(null);
  const [actorId, setActorId] = useState<string>("");
  const [selectedMoveId, setSelectedMoveId] = useState<string>("");
  const [selectedTargetId, setSelectedTargetId] = useState<string>("");
  const [allMoves, setAllMoves] = useState(false);
  const [enemyMode, setEnemyMode] = useState<EnemyMode>("skip");
  const [status, setStatus] = useState("Set up a sandbox battle.");
  const [lastResult, setLastResult] = useState<LastResultSummary | null>(null);
  const [activeVfx, setActiveVfx] = useState<ActiveLabVfx[]>([]);
  const [showRaw, setShowRaw] = useState(false);

  const viewModel = useMemo(
    () => battleState ? getBattleViewModel(battleState, officialMoveDefinitions) : null,
    [battleState],
  );
  const actor = battleState && actorId ? findCombatant(battleState, actorId) : undefined;
  const actorView = viewModel && actorId ? [...viewModel.playerCombatants, ...viewModel.enemyCombatants].find((combatant) => combatant.instanceId === actorId) : undefined;
  const availableMoves = useMemo(() => {
    if (!actor) return [];
    if (allMoves) return officialMoveDefinitions;
    return actor.knownMoveIds
      .map((moveId) => officialMoveDefinitions.find((move) => move.id === moveId))
      .filter((move): move is MoveDefinition => Boolean(move));
  }, [actor, allMoves]);
  const selectedMove = findMove(selectedMoveId) ?? availableMoves[0];
  const selectableTargets = useMemo(() => {
    if (!viewModel || !actorView || !selectedMove) return [];
    if (battleState && actor && hasReviveEffect(selectedMove)) return getSelectableTargetIdsForLab(battleState, actor, selectedMove);
    try {
      return getSelectableTargets(viewModel, {
        command: "move",
        actorId: actorView.instanceId,
        moveId: selectedMove.id,
      }).targetIds;
    } catch {
      if (!battleState || !actor) return [];
      return getSelectableTargetIdsForLab(battleState, actor, selectedMove);
    }
  }, [actor, actorView, battleState, selectedMove, viewModel]);

  const startBattle = () => {
    try {
      const playerParty = playerSlots.map((slot, index) => createFoodInstance(slot, "player", index));
      const enemyParty = enemySlots.map((slot, index) => createFoodInstance(slot, "enemy", index));
      const created = beginPlayerCommandSelection(createBattleState({
        battleId: `battle-lab-${Date.now()}`,
        battleType: "normal",
        firstSide: "player",
        playerParty,
        enemyParty,
        foodDefinitions: foodCatalog,
        moveDefinitions: officialMoveDefinitions,
        experienceTables: sampleExperienceTables,
        growthCurves: sampleGrowthCurves,
      }));
      setBattleState(created);
      setInitialBattleState(created);
      setActorId(created.playerCombatants[0]?.instanceId ?? "");
      setSelectedMoveId(created.playerCombatants[0]?.knownMoveIds[0] ?? officialMoveDefinitions[0]?.id ?? "");
      setSelectedTargetId(created.enemyCombatants[0]?.instanceId ?? "");
      setLastResult(null);
      setActiveVfx([]);
      setStatus("Battle started.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Failed to start battle.");
    }
  };

  const applyStatePatch = (combatantId: string, patch: Partial<Pick<BattleCombatantState, "currentHp" | "currentSp">>) => {
    setBattleState((current) => {
      if (!current) return current;
      const update = (combatants: BattleCombatantState[]) =>
        combatants.map((combatant) => {
          if (combatant.instanceId !== combatantId) return combatant;
          return {
            ...combatant,
            currentHp: patch.currentHp === undefined ? combatant.currentHp : clamp(patch.currentHp, 0, combatant.maxHp),
            currentSp: patch.currentSp === undefined ? combatant.currentSp : clamp(patch.currentSp, 0, combatant.maxSp),
          };
        });
      return {
        ...current,
        playerCombatants: update(current.playerCombatants),
        enemyCombatants: update(current.enemyCombatants),
      };
    });
  };

  const setRest = (combatantId: string, enabled: boolean) => {
    setBattleState((current) => {
      if (!current) return current;
      const update = (combatants: BattleCombatantState[]) =>
        combatants.map((combatant) =>
          combatant.instanceId === combatantId
            ? {
                ...combatant,
                currentHp: enabled ? 0 : Math.max(1, combatant.currentHp),
                rest: {
                  isResting: enabled,
                  remainingTurns: enabled ? 3 : 0,
                },
              }
            : combatant,
        );
      return {
        ...current,
        playerCombatants: update(current.playerCombatants),
        enemyCombatants: update(current.enemyCombatants),
      };
    });
  };

  const executeAction = (repeat = false) => {
    if (!battleState || !actor || !selectedMove) return;
    try {
      const targetIds = getTargetIdsForMove(battleState, actor, selectedMove.target, selectedTargetId);
      if (targetIds.length < 1) throw new Error("No selectable target.");
      const action: BattleActionSelection = {
        command: "move",
        actorId: actor.instanceId,
        moveId: selectedMove.id,
        targetIds,
      };
      const actorBefore = findCombatant(battleState, actor.instanceId);
      const hpBeforeById = Object.fromEntries(
        [...battleState.playerCombatants, ...battleState.enemyCombatants].map((combatant) => [combatant.instanceId, combatant.currentHp]),
      );
      const stateForResolution: BattleState = {
        ...battleState,
        phase: "action-resolution",
        selectedActions: [],
      };
      const queue: BattleActionQueue = [{ actorId: actor.instanceId, action }];
      if (actor.side === "player" && enemyMode !== "skip") {
        const enemyActor = battleState.enemyCombatants.find(isActive);
        const enemyTarget = battleState.playerCombatants.find(isActive);
        if (enemyActor && enemyTarget) {
          if (enemyMode === "attack") {
            queue.push({
              actorId: enemyActor.instanceId,
              action: {
                command: "attack",
                actorId: enemyActor.instanceId,
                targetId: enemyTarget.instanceId,
              },
            });
          } else {
            const enemyMove = enemyActor.knownMoveIds
              .map((moveId) => officialMoveDefinitions.find((move) => move.id === moveId))
              .find((move): move is MoveDefinition => Boolean(move));
            if (enemyMove) {
              queue.push({
                actorId: enemyActor.instanceId,
                action: {
                  command: "move",
                  actorId: enemyActor.instanceId,
                  moveId: enemyMove.id,
                  targetIds: getTargetIdsForMove(battleState, enemyActor, enemyMove.target, enemyTarget.instanceId),
                },
              });
            }
          }
        }
      }
      let currentState = stateForResolution;
      let currentQueue = queue;
      while (currentQueue.length > 0) {
        const resolved = resolveNextBattleAction({
          state: currentState,
          queue: currentQueue,
          moveDefinitions: officialMoveDefinitions,
          ...createRolls(),
        });
        currentState = resolved.state;
        currentQueue = resolved.remainingQueue;
      }
      const nextState = currentState;
      const nextViewLogs = createBattleLogViewModelEntries({
        entries: nextState.logs,
        combatants: [...nextState.playerCombatants, ...nextState.enemyCombatants],
        moveDefinitions: officialMoveDefinitions,
      });
      const newLogs = nextViewLogs.slice(battleState.logs.length);
      setBattleState(nextState);
      setLastResult({
        actorId: actor.instanceId,
        moveId: selectedMove.id,
        targetIds,
        spBefore: actorBefore?.currentSp ?? 0,
        spAfter: findCombatant(nextState, actor.instanceId)?.currentSp ?? 0,
        hpBeforeById,
        hpAfterById: Object.fromEntries(
          [...nextState.playerCombatants, ...nextState.enemyCombatants].map((combatant) => [combatant.instanceId, combatant.currentHp]),
        ),
        logs: newLogs,
      });
      setActiveVfx(createLabVfx(newLogs, nextViewLogs));
      setStatus(repeat ? "Executed again." : "Executed move.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Action failed.");
    }
  };

  const executeAttack = () => {
    if (!battleState || !actor) return;
    const targetId = selectedTargetId || getEnemies(battleState, actor).find(isActive)?.instanceId;
    if (!targetId) return;
    try {
      const action: BattleActionSelection = { command: "attack", actorId: actor.instanceId, targetId: targetId as FoodInstanceId };
      const stateForResolution: BattleState = { ...battleState, phase: "action-resolution", selectedActions: [] };
      const resolved = resolveNextBattleAction({
        state: stateForResolution,
        queue: [{ actorId: actor.instanceId, action }],
        ...createRolls(),
      });
      setBattleState(resolved.state);
      setStatus("Executed normal attack.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Attack failed.");
    }
  };

  const advanceTurn = () => {
    if (!battleState) return;
    try {
      const advanced = endBattleTurn({
        state: { ...battleState, phase: "action-resolution" },
      });
      setBattleState(advanced);
      setStatus("Advanced turn.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Turn advance failed.");
    }
  };

  const resetBattle = () => {
    if (!initialBattleState) return;
    setBattleState(initialBattleState);
    setActorId(initialBattleState.playerCombatants[0]?.instanceId ?? "");
    setActiveVfx([]);
    setLastResult(null);
    setStatus("Reset to initial BattleState.");
  };

  const updateSlot = (side: LabSide, index: number, patch: Partial<PartySlotSetup>) => {
    const setter = side === "player" ? setPlayerSlots : setEnemySlots;
    setter((current) => current.map((slot, slotIndex) => slotIndex === index ? { ...slot, ...patch } : slot));
  };

  const setPartySize = (side: LabSide, size: number) => {
    const defaults = side === "player" ? defaultPlayerSlots : defaultEnemySlots;
    const setter = side === "player" ? setPlayerSlots : setEnemySlots;
    setter((current) => Array.from({ length: size }, (_, index) => current[index] ?? defaults[index] ?? defaults[0]));
  };

  const allCombatants = battleState ? [...battleState.playerCombatants, ...battleState.enemyCombatants] : [];
  const logs = viewModel?.logs ?? [];

  return (
    <main className="min-h-screen bg-slate-100 p-4 text-slate-900">
      <div className="mx-auto grid max-w-[1600px] gap-4">
        <header className="grid gap-1">
          <h1 className="text-2xl font-bold">Battle Lab</h1>
          <p className="text-sm text-slate-600">Sandbox battle runner using the real Battle Engine, Move Master, Runtime State, BattleLog, and VFX presentation.</p>
          <div className="text-xs font-semibold text-slate-500">{status}</div>
        </header>
        <section className="grid gap-4 xl:grid-cols-[360px_1fr_420px]">
          <aside className="grid content-start gap-3 rounded border border-slate-200 bg-white p-4">
            <h2 className="text-lg font-bold">Battle Setup</h2>
            <div className="grid grid-cols-2 gap-2">
              <button className="rounded bg-sky-600 px-3 py-2 text-sm font-bold text-white" onClick={startBattle} type="button">Start Battle</button>
              <button className="rounded bg-slate-700 px-3 py-2 text-sm font-bold text-white disabled:opacity-40" disabled={!initialBattleState} onClick={resetBattle} type="button">Reset Battle</button>
            </div>
            {(["player", "enemy"] as const).map((side) => {
              const slots = side === "player" ? playerSlots : enemySlots;
              return (
                <div className="grid gap-2 rounded border border-slate-200 p-3" key={side}>
                  <div className="flex items-center justify-between">
                    <strong>{side === "player" ? "Player Side" : "Enemy Side"}</strong>
                    <select className={inputClass} value={slots.length} onChange={(event) => setPartySize(side, Number(event.target.value))}>
                      {[1, 2, 3].map((count) => <option key={count} value={count}>{count}</option>)}
                    </select>
                  </div>
                  {slots.map((slot, index) => (
                    <div className="grid gap-2" key={`${side}-${index}`}>
                      <select className={inputClass} value={slot.foodId} onChange={(event) => updateSlot(side, index, { foodId: event.target.value as FoodId })}>
                        {foodCatalog.map((food) => <option key={food.id} value={food.id}>{food.name} ({food.id})</option>)}
                      </select>
                      <input className={inputClass} min="1" max="30" type="number" value={slot.level} onChange={(event) => updateSlot(side, index, { level: clamp(Number(event.target.value), 1, 30) })} />
                    </div>
                  ))}
                </div>
              );
            })}
            <div className="grid gap-2 rounded border border-slate-200 p-3">
              <label className="flex items-center gap-2 text-sm font-semibold">
                <input checked={allMoves} onChange={(event) => setAllMoves(event.target.checked)} type="checkbox" />
                All Moves
              </label>
              <label className="grid gap-1 text-xs font-semibold text-slate-600">
                Enemy Action
                <select className={inputClass} value={enemyMode} onChange={(event) => setEnemyMode(event.target.value as EnemyMode)}>
                  <option value="skip">None / Skip</option>
                  <option value="attack">Normal Attack</option>
                  <option value="ai">AI</option>
                </select>
              </label>
            </div>
          </aside>

          <section className="grid content-start gap-4">
            <div className="relative h-[340px] overflow-hidden rounded border border-slate-800 bg-gradient-to-b from-slate-800 to-slate-950">
              <div className="absolute left-[90px] top-[180px] grid gap-2">
                {(viewModel?.playerCombatants ?? []).map((combatant) => (
                  <button className={`rounded px-3 py-2 text-left text-xs font-bold ${combatant.instanceId === actorId ? "bg-amber-200" : "bg-white/85"}`} key={combatant.instanceId} onClick={() => setActorId(combatant.instanceId)} type="button">
                    {combatant.name} Lv{combatant.level}<br />HP {combatant.hp.current}/{combatant.hp.max} SP {combatant.sp.current}/{combatant.sp.max}
                  </button>
                ))}
              </div>
              <div className="absolute right-[90px] top-[90px] grid gap-2">
                {(viewModel?.enemyCombatants ?? []).map((combatant) => (
                  <button className={`rounded px-3 py-2 text-left text-xs font-bold ${combatant.instanceId === selectedTargetId ? "bg-rose-200" : "bg-white/85"}`} key={combatant.instanceId} onClick={() => setSelectedTargetId(combatant.instanceId)} type="button">
                    {combatant.name} Lv{combatant.level}<br />HP {combatant.hp.current}/{combatant.hp.max} SP {combatant.sp.current}/{combatant.sp.max}
                  </button>
                ))}
              </div>
              {activeVfx.map((vfx) => {
                const definition = getBattleVfxDefinition(vfx.vfxId);
                return definition ? (
                  <BattleVfxPlayer
                    anchorPoint={actorPosition[vfx.anchor]}
                    definition={definition}
                    key={vfx.key}
                    playKey={vfx.key}
                  />
                ) : null;
              })}
            </div>

            <div className="grid gap-3 rounded border border-slate-200 bg-white p-4">
              <h2 className="text-lg font-bold">Action</h2>
              <div className="grid gap-2 md:grid-cols-3">
                <label className="grid gap-1 text-xs font-semibold text-slate-600">
                  Actor
                  <select className={inputClass} value={actorId} onChange={(event) => setActorId(event.target.value)}>
                    {allCombatants.map((combatant) => <option key={combatant.instanceId} value={combatant.instanceId}>{combatant.name} ({combatant.side})</option>)}
                  </select>
                </label>
                <label className="grid gap-1 text-xs font-semibold text-slate-600">
                  Move
                  <select className={inputClass} value={selectedMove?.id ?? ""} onChange={(event) => setSelectedMoveId(event.target.value)}>
                    {availableMoves.map((move) => <option key={move.id} value={move.id}>{move.name} / SP {move.spCost} / {move.isExclusive ? "Unique" : "Common"}</option>)}
                  </select>
                </label>
                <label className="grid gap-1 text-xs font-semibold text-slate-600">
                  Target
                  <select className={inputClass} value={selectedTargetId} onChange={(event) => setSelectedTargetId(event.target.value)}>
                    {selectableTargets.map((targetId) => {
                      const target = allCombatants.find((combatant) => combatant.instanceId === targetId);
                      return <option key={targetId} value={targetId}>{target?.name ?? targetId}</option>;
                    })}
                  </select>
                </label>
              </div>
              <div className="flex flex-wrap gap-2">
                <button className="rounded bg-emerald-600 px-3 py-2 text-sm font-bold text-white disabled:opacity-40" disabled={!battleState || !selectedMove} onClick={() => executeAction()} type="button">Execute Move</button>
                <button className="rounded bg-emerald-700 px-3 py-2 text-sm font-bold text-white disabled:opacity-40" disabled={!battleState || !selectedMove} onClick={() => executeAction(true)} type="button">Execute Again</button>
                <button className="rounded bg-slate-700 px-3 py-2 text-sm font-bold text-white disabled:opacity-40" disabled={!battleState} onClick={executeAttack} type="button">Normal Attack</button>
                <button className="rounded bg-indigo-600 px-3 py-2 text-sm font-bold text-white disabled:opacity-40" disabled={!battleState} onClick={advanceTurn} type="button">Advance Turn</button>
              </div>
              {selectedMove ? (
                <div className="grid gap-2 rounded bg-slate-50 p-3 text-xs">
                  <div><strong>Effective Move:</strong> {selectedMove.name} / {selectedMove.id}</div>
                  <div>role {selectedMove.role} / target {selectedMove.target} / accuracy {selectedMove.accuracy} / SP {selectedMove.spCost}</div>
                  <div>VFX: {(selectedMove.visualEffects ?? []).map((binding) => `${binding.visualEffectId}:${binding.trigger}:${binding.anchor ?? "default"}`).join(", ") || "none"}</div>
                  <div className="flex gap-2">
                    <Link className="font-bold text-sky-700" href={`/dev/move-editor?moveId=${selectedMove.id}`}>Open in Move Editor</Link>
                    {(selectedMove.visualEffects ?? [])[0]?.visualEffectId ? (
                      <Link className="font-bold text-sky-700" href={`/dev/vfx-editor?vfxId=${selectedMove.visualEffects?.[0]?.visualEffectId}`}>Open in VFX Editor</Link>
                    ) : null}
                  </div>
                </div>
              ) : null}
            </div>
          </section>

          <aside className="grid content-start gap-4">
            <section className="grid gap-2 rounded border border-slate-200 bg-white p-4">
              <h2 className="text-lg font-bold">Inspector</h2>
              {allCombatants.map((combatant) => (
                <div className="grid gap-2 rounded border border-slate-200 p-3 text-xs" key={combatant.instanceId}>
                  <div className="flex justify-between"><strong>{combatant.name}</strong><span>{combatant.side}</span></div>
                  <div>Attributes: {getEffectiveAttributes(combatant).join(", ") || "none"}</div>
                  <div>Stages: ATK {combatant.statStages.attack.stage} / DEF {combatant.statStages.defense.stage}</div>
                  <div>Rest: {combatant.rest.isResting ? `yes (${combatant.rest.remainingTurns})` : "no"}</div>
                  <div className="grid grid-cols-2 gap-2">
                    <label>HP <input className={inputClass} type="number" value={combatant.currentHp} onChange={(event) => applyStatePatch(combatant.instanceId, { currentHp: Number(event.target.value) })} /></label>
                    <label>SP <input className={inputClass} type="number" value={combatant.currentSp} onChange={(event) => applyStatePatch(combatant.instanceId, { currentSp: Number(event.target.value) })} /></label>
                  </div>
                  <div className="flex gap-2">
                    <button className="rounded bg-rose-600 px-2 py-1 font-bold text-white" onClick={() => setRest(combatant.instanceId, true)} type="button">Force Rest</button>
                    <button className="rounded bg-slate-700 px-2 py-1 font-bold text-white" onClick={() => setRest(combatant.instanceId, false)} type="button">Clear Rest</button>
                  </div>
                  <div>Status: {(combatant.statuses ?? []).length > 0 ? (combatant.statuses ?? []).map((statusValue) => `${statusValue.type}:${"remainingTurns" in statusValue ? statusValue.remainingTurns : ""}`).join(", ") : "none"}</div>
                </div>
              ))}
            </section>

            <section className="grid gap-2 rounded border border-slate-200 bg-white p-4">
              <h2 className="text-lg font-bold">Move Runtime</h2>
              {actor && selectedMove ? (
                <div className="rounded bg-slate-50 p-3 text-xs">
                  {(() => {
                    const runtime = getMoveRuntimeState(actor, selectedMove.id);
                    return (
                      <>
                        <div>Actor: {actor.name}</div>
                        <div>Move: {selectedMove.name}</div>
                        <div>useCount: {runtime.useCount}</div>
                        <div>cooldownRemainingTurns: {runtime.cooldownRemainingTurns}</div>
                        <div>usedThisBattle: {runtime.usedThisBattle ? "true" : "false"}</div>
                      </>
                    );
                  })()}
                </div>
              ) : null}
            </section>

            <section className="grid gap-2 rounded border border-slate-200 bg-white p-4">
              <h2 className="text-lg font-bold">Last Result</h2>
              {lastResult ? (
                <div className="grid gap-1 text-xs">
                  <div>Actor: {lastResult.actorId}</div>
                  <div>Move: {lastResult.moveId}</div>
                  <div>Targets: {lastResult.targetIds.join(", ")}</div>
                  <div>SP: {lastResult.spBefore} {"->"} {lastResult.spAfter}</div>
                  <div>Logs: {lastResult.logs.map((log) => log.type).join(", ")}</div>
                </div>
              ) : <div className="text-xs text-slate-500">No action yet.</div>}
            </section>

            <section className="grid gap-2 rounded border border-slate-200 bg-white p-4">
              <h2 className="text-lg font-bold">Battle Log</h2>
              <div className="max-h-80 overflow-auto text-xs">
                {logs.slice().reverse().map((log) => (
                  <div className="border-b border-slate-100 py-1" key={log.key}>
                    <strong>{log.type}</strong> / {log.plainText}
                  </div>
                ))}
              </div>
            </section>
            <section className="grid gap-2 rounded border border-slate-200 bg-white p-4">
              <button className="rounded border border-slate-300 px-3 py-2 text-sm font-bold" onClick={() => setShowRaw((value) => !value)} type="button">Raw State</button>
              {showRaw && battleState ? <pre className="max-h-80 overflow-auto text-[10px]">{JSON.stringify(battleState, null, 2)}</pre> : null}
            </section>
          </aside>
        </section>
      </div>
    </main>
  );
};
