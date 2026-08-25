import type {
  BattleActionSelection,
  BattleCombatantState,
  BattleCombatantViewModel,
  BattleMoveViewModel,
  BattleState,
  BattleViewModel,
  MoveDefinition,
} from "@/features/battle/types";
import { createBattleLogViewModelEntries } from "@/features/battle/logic/createBattleLogViewModelEntries";
import { normalizeMoveEffects } from "@/features/battle/logic/moveEffects";
import {
  getMoveRuntimeState,
  getMoveUnavailableReason,
  getUsageScaledDamageMultiplier,
} from "@/features/battle/logic/moveRuntime";
import type { MoveId } from "@/features/game/types/ids";

const toRatio = (current: number, max: number) => {
  if (max <= 0) return 0;

  return Math.min(1, Math.max(0, current / max));
};

const toPowerLabel = (moveDefinition: MoveDefinition) => {
  if (moveDefinition.role === "attack") {
    const effects = normalizeMoveEffects(moveDefinition);
    const damageEffect = effects.find((effect) => effect.type === "damage");
    if (damageEffect?.type === "damage") return `威力 ${damageEffect.multiplier}`;
    const multiHitEffect = effects.find((effect) => effect.type === "multiHit");
    if (multiHitEffect?.type === "multiHit") {
      return `威力 ${multiHitEffect.damage.multiplier} x${multiHitEffect.maxHits ?? multiHitEffect.minHits}`;
    }
    return undefined;
  }
  if (moveDefinition.role === "heal") return "回復";
  return undefined;
};

const toMoveViewModel = (
  moveDefinition: MoveDefinition,
  combatant: BattleCombatantState,
): BattleMoveViewModel => {
  const unavailableReason = getMoveUnavailableReason(combatant, moveDefinition);
  const runtime = getMoveRuntimeState(combatant, moveDefinition.id);
  const damageEffect = normalizeMoveEffects(moveDefinition).find((effect) => effect.type === "damage");
  const powerLabel =
    damageEffect?.type === "damage" && moveDefinition.usageScaling
      ? `威力 ${getUsageScaledDamageMultiplier(combatant, moveDefinition, damageEffect.multiplier)}`
      : toPowerLabel(moveDefinition);

  return {
    id: moveDefinition.id,
    name: moveDefinition.name,
    attribute: moveDefinition.attribute,
    role: moveDefinition.role,
    target: moveDefinition.target,
    spCost: moveDefinition.spCost,
    accuracy: moveDefinition.accuracy,
    powerLabel,
    isUsable: unavailableReason === null,
    disabledReason: unavailableReason ?? undefined,
    cooldownRemainingTurns: runtime.cooldownRemainingTurns,
    visualEffectId: moveDefinition.visualEffectId,
    visualEffects: moveDefinition.visualEffects?.map((binding) => ({ ...binding })),
  };
};

const toKnownMoves = (
  combatant: BattleCombatantState,
  knownMoveIds: readonly MoveId[],
  moveDefinitionsById: ReadonlyMap<MoveId, MoveDefinition>,
) =>
  knownMoveIds
    .map((moveId) => moveDefinitionsById.get(moveId))
    .filter((moveDefinition): moveDefinition is MoveDefinition => Boolean(moveDefinition))
    .map((moveDefinition) => toMoveViewModel(moveDefinition, combatant));

const isPlayerAction = (state: BattleState, action: BattleActionSelection) =>
  state.playerCombatants.some((combatant) => combatant.instanceId === action.actorId);

const getActionLabel = (
  action: BattleActionSelection,
  moveDefinitionsById: ReadonlyMap<MoveId, MoveDefinition>,
) => {
  if (action.command === "attack") return "こうげき";
  if (action.command === "guard") return "ぼうぎょ";
  if (action.command === "surrender") return "こうさん";

  return moveDefinitionsById.get(action.moveId)?.name ?? "わざ";
};

const getPlayerActionReservations = (
  state: BattleState,
  moveDefinitionsById: ReadonlyMap<MoveId, MoveDefinition>,
) =>
  state.selectedActions.filter((action) => isPlayerAction(state, action)).map((action) => ({
    actorId: action.actorId,
    label: getActionLabel(action, moveDefinitionsById),
  }));

const getCurrentCommandActorId = (state: BattleState) => {
  const selectedActorIds = new Set(
    state.selectedActions.filter((action) => isPlayerAction(state, action)).map((action) => action.actorId),
  );

  return (
    state.playerCombatants.find(
      (combatant) => !combatant.rest.isResting && !selectedActorIds.has(combatant.instanceId),
    )?.instanceId ?? null
  );
};

const toCombatantViewModel = (
  combatant: BattleCombatantState,
  moveDefinitionsById: ReadonlyMap<MoveId, MoveDefinition>,
  reservedActionLabel: string | null,
  currentCommandActorId: BattleCombatantState["instanceId"] | null,
): BattleCombatantViewModel => ({
  instanceId: combatant.instanceId,
  foodId: combatant.foodId,
  side: combatant.side,
  partyIndex: combatant.partyIndex,
  name: combatant.name,
  spritePath: combatant.spritePath,
  level: combatant.level,
  hp: {
    current: combatant.currentHp,
    max: combatant.maxHp,
    ratio: toRatio(combatant.currentHp, combatant.maxHp),
  },
  sp: {
    current: combatant.currentSp,
    max: combatant.maxSp,
    ratio: toRatio(combatant.currentSp, combatant.maxSp),
  },
  isResting: combatant.rest.isResting,
  remainingRestTurns: combatant.rest.remainingTurns,
  isGuarding: combatant.guard.isActive,
  attackStage: combatant.statStages.attack.stage,
  defenseStage: combatant.statStages.defense.stage,
  attackStageRemainingTurns: combatant.statStages.attack.remainingTurns,
  defenseStageRemainingTurns: combatant.statStages.defense.remainingTurns,
  hasEvasionUp: combatant.evasionUp.isActive,
  evasionUpRemainingTurns: combatant.evasionUp.remainingTurns,
  knownMoves: toKnownMoves(combatant, combatant.knownMoveIds, moveDefinitionsById),
  reservedActionLabel,
  isCurrentCommandActor: currentCommandActorId === combatant.instanceId,
});

export const getBattleViewModel = (
  state: BattleState,
  moveDefinitions: readonly MoveDefinition[] = [],
): BattleViewModel => {
  const moveDefinitionsById = new Map(moveDefinitions.map((moveDefinition) => [moveDefinition.id, moveDefinition]));
  const playerActionReservations = getPlayerActionReservations(state, moveDefinitionsById);
  const reservationLabelsByActorId = new Map(
    playerActionReservations.map((reservation) => [reservation.actorId, reservation.label]),
  );
  const currentCommandActorId = getCurrentCommandActorId(state);

  return {
    phase: state.phase,
    turnNumber: state.turnNumber,
    currentSide: state.currentSide,
    playerCombatants: state.playerCombatants.map((combatant) =>
      toCombatantViewModel(
        combatant,
        moveDefinitionsById,
        reservationLabelsByActorId.get(combatant.instanceId) ?? null,
        currentCommandActorId,
      ),
    ),
    enemyCombatants: state.enemyCombatants.map((combatant) =>
      toCombatantViewModel(combatant, moveDefinitionsById, null, currentCommandActorId),
    ),
    playerActionReservations,
    canSurrender: state.battleType === "normal",
    logs: createBattleLogViewModelEntries({
      entries: state.logs,
      combatants: [...state.playerCombatants, ...state.enemyCombatants],
      moveDefinitions,
    }),
    result: { ...state.result },
    isResolving: state.phase === "action-resolution" || state.phase === "turn-end",
  };
};
