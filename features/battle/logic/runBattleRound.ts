import type { BattleState, MoveDefinition } from "@/features/battle/types";
import { createBattleActionQueue } from "@/features/battle/logic/createBattleActionQueue";
import { createEnemyBattleActions } from "@/features/battle/logic/createEnemyBattleActions";
import { createRoundActionQueue } from "@/features/battle/logic/createRoundActionQueue";
import { runBattleTurn } from "@/features/battle/logic/runBattleTurn";

export type RunBattleRoundInput = {
  state: BattleState;
  moveDefinitions: readonly MoveDefinition[];
  random: {
    hitRolls: readonly number[];
    damageRolls: readonly number[];
    effectChanceRolls?: readonly number[];
    randomRolls?: readonly number[];
    moveRolls: readonly number[];
    targetRolls: readonly number[];
  };
};

export const runBattleRound = ({
  state,
  moveDefinitions,
  random,
}: RunBattleRoundInput): BattleState => {
  const enemyActions = createEnemyBattleActions({
    state,
    moveDefinitions,
    moveRolls: random.moveRolls,
    targetRolls: random.targetRolls,
  });
  const queue = createRoundActionQueue({
    state,
    playerQueue: createBattleActionQueue(state),
    enemyActions,
    moveDefinitions,
  });

  return runBattleTurn({
    state,
    queue,
    moveDefinitions,
    random: {
      hitRolls: random.hitRolls,
      damageRolls: random.damageRolls,
      effectChanceRolls: random.effectChanceRolls,
      randomRolls: random.randomRolls,
    },
  }).state;
};
