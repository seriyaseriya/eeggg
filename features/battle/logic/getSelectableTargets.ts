import type {
  BattleCombatantViewModel,
  BattleSelectableTargetsResult,
  BattleTargetSelectionIntent,
  BattleViewModel,
  MoveTarget,
} from "@/features/battle/types";

const isActiveCombatant = (combatant: BattleCombatantViewModel) => !combatant.isResting;

const findCombatant = (viewModel: BattleViewModel, instanceId: string) =>
  [...viewModel.playerCombatants, ...viewModel.enemyCombatants].find((combatant) => combatant.instanceId === instanceId);

const getAllies = (viewModel: BattleViewModel, actor: BattleCombatantViewModel) =>
  actor.side === "player" ? viewModel.playerCombatants : viewModel.enemyCombatants;

const getEnemies = (viewModel: BattleViewModel, actor: BattleCombatantViewModel) =>
  actor.side === "player" ? viewModel.enemyCombatants : viewModel.playerCombatants;

const targetResult = (
  combatants: readonly BattleCombatantViewModel[],
  mode: BattleSelectableTargetsResult["mode"],
  requiresTargetSelection: boolean,
): BattleSelectableTargetsResult => ({
  targetIds: combatants.map((combatant) => combatant.instanceId),
  mode: combatants.length > 0 ? mode : "none",
  requiresTargetSelection: combatants.length > 0 && requiresTargetSelection,
});

const getMoveTargets = (
  viewModel: BattleViewModel,
  actor: BattleCombatantViewModel,
  target: MoveTarget,
): BattleSelectableTargetsResult => {
  switch (target) {
    case "selectedEnemy":
    case "singleEnemy":
      return targetResult(getEnemies(viewModel, actor).filter(isActiveCombatant), "single", true);
    case "allEnemies":
      return targetResult(getEnemies(viewModel, actor).filter(isActiveCombatant), "all", false);
    case "selectedAlly":
    case "singleAlly":
      return targetResult(getAllies(viewModel, actor).filter(isActiveCombatant), "single", true);
    case "allAllies":
      return targetResult(getAllies(viewModel, actor).filter(isActiveCombatant), "all", false);
    case "self":
      return targetResult([actor], "self", false);
  }
};

export const getSelectableTargets = (
  viewModel: BattleViewModel,
  intent: BattleTargetSelectionIntent,
): BattleSelectableTargetsResult => {
  const actor = findCombatant(viewModel, intent.actorId);
  if (!actor) throw new RangeError(`Unknown battle actor id: ${String(intent.actorId)}`);

  if (intent.command === "attack") {
    return targetResult(getEnemies(viewModel, actor).filter(isActiveCombatant), "single", true);
  }

  const move = actor.knownMoves.find((knownMove) => knownMove.id === intent.moveId);
  if (!move) throw new RangeError(`Unknown move id for actor: ${String(intent.moveId)}`);

  return getMoveTargets(viewModel, actor, move.target);
};
