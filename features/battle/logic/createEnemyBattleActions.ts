import type {
  BattleActionSelection,
  BattleCombatantState,
  BattleState,
  MoveDefinition,
} from "@/features/battle/types";
import { getMoveEffectCategory } from "@/features/battle/logic/getMoveEffectCategory";
import { canUseMove } from "@/features/battle/logic/moveRuntime";
import type { MoveId } from "@/features/game/types/ids";

export type CreateEnemyBattleActionsInput = {
  state: BattleState;
  moveDefinitions: readonly MoveDefinition[];
  moveRolls: readonly number[];
  targetRolls: readonly number[];
};

const assertRoll = (value: number, label: string) => {
  if (!Number.isFinite(value) || value < 0 || value >= 1) {
    throw new RangeError(`${label} must be 0 or greater and less than 1.`);
  }
};

const requireRoll = (rolls: readonly number[], index: number, label: string) => {
  const value = rolls[index];
  if (value === undefined) {
    throw new RangeError(`${label}[${index}] is required for enemy action selection.`);
  }

  assertRoll(value, `${label}[${index}]`);
  return value;
};

const isActionableCombatant = (combatant: BattleCombatantState) =>
  combatant.currentHp >= 1 && !combatant.rest.isResting;

const pickByRoll = <T>(items: readonly T[], roll: number, label: string) => {
  if (items.length < 1) {
    throw new RangeError(`${label} must include at least one candidate.`);
  }

  return items[Math.floor(roll * items.length)];
};

const createMoveDefinitionMap = (moveDefinitions: readonly MoveDefinition[]) =>
  new Map<MoveId, MoveDefinition>(moveDefinitions.map((moveDefinition) => [moveDefinition.id, moveDefinition]));

const requireKnownMoveDefinition = (
  moveDefinitionsById: ReadonlyMap<MoveId, MoveDefinition>,
  moveId: MoveId,
) => {
  const move = moveDefinitionsById.get(moveId);
  if (!move) {
    throw new RangeError(`MoveDefinition not found for enemy known move: ${String(moveId)}.`);
  }

  return move;
};

const getUsableDamageMoves = (
  actor: BattleCombatantState,
  moveDefinitionsById: ReadonlyMap<MoveId, MoveDefinition>,
) =>
  actor.knownMoveIds
    .map((moveId) => requireKnownMoveDefinition(moveDefinitionsById, moveId))
    .filter((move) => {
      if (getMoveEffectCategory(move) !== "damage") return false;
      if (move.role !== "attack") return false;
      if (move.target !== "singleEnemy") return false;
      if (!Number.isInteger(move.spCost) || move.spCost < 0) {
        throw new RangeError("MoveDefinition.spCost must be a non-negative integer.");
      }

      return canUseMove(actor, move);
    });

export const createEnemyBattleActions = ({
  state,
  moveDefinitions,
  moveRolls,
  targetRolls,
}: CreateEnemyBattleActionsInput): BattleActionSelection[] => {
  if (state.result.status !== "ongoing") {
    throw new RangeError("Enemy actions can only be created for an ongoing battle.");
  }

  const activeEnemies = state.enemyCombatants.filter(isActionableCombatant);
  const activePlayers = state.playerCombatants.filter(isActionableCombatant);
  if (activePlayers.length < 1) {
    throw new RangeError("Enemy action selection requires at least one actionable player target.");
  }

  const moveDefinitionsById = createMoveDefinitionMap(moveDefinitions);
  const actions: BattleActionSelection[] = [];
  let moveRollIndex = 0;
  let targetRollIndex = 0;

  for (const enemy of activeEnemies) {
    const target = pickByRoll(
      activePlayers,
      requireRoll(targetRolls, targetRollIndex, "targetRolls"),
      "Enemy action targets",
    );
    targetRollIndex += 1;

    const usableDamageMoves = getUsableDamageMoves(enemy, moveDefinitionsById);
    if (usableDamageMoves.length > 0) {
      const move = pickByRoll(
        usableDamageMoves,
        requireRoll(moveRolls, moveRollIndex, "moveRolls"),
        "Enemy damage moves",
      );
      moveRollIndex += 1;

      actions.push({
        command: "move",
        actorId: enemy.instanceId,
        moveId: move.id,
        targetIds: [target.instanceId],
      });
      continue;
    }

    actions.push({
      command: "attack",
      actorId: enemy.instanceId,
      targetId: target.instanceId,
    });
  }

  return actions;
};
