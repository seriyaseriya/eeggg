import type {
  BattleCombatantState,
  BattleState,
} from "@/features/battle/types";
import type {
  RealtimeBattleState,
  RealtimeCombatantState,
  RealtimeRng,
  RealtimeSkillDefinition,
} from "@/features/battle-realtime/types";
import { applyBattleStartBenefits } from "@/features/battle-realtime/logic/realtimeBenefits";
import { createInitialRealtimeBuildRuntime } from "@/features/battle-realtime/logic/realtimeBuildRuntime";
import type { FoodSystem } from "@/features/food/types";
import type { FoodId, FoodInstanceId, SkillId } from "@/features/game/types/ids";

export type RealtimeBattleCombatantInput = Omit<
  RealtimeCombatantState,
  | "normalAttackGauge"
  | "moveGauge"
  | "knockedOut"
  | "moveRuntime"
  | "buildRuntime"
  | "statuses"
  | "appliedBenefitSkillIds"
  | "temperature"
  | "seeds"
  | "controlDurationMultiplier"
> & {
  currentHp?: number;
  currentSp?: number;
  controlDurationMultiplier?: number;
};

const clampInitialGauge = (value: number) => {
  if (!Number.isFinite(value)) {
    throw new RangeError("Realtime battle RNG must return a finite number.");
  }
  return Math.min(Math.max(value, 0), 0.999999);
};

export const createRealtimeBattleState = ({
  combatants,
  rng,
}: {
  combatants: readonly RealtimeBattleCombatantInput[];
  rng: RealtimeRng;
}): RealtimeBattleState => startRealtimeBattle({
  state: prepareRealtimeBattle({ combatants }),
  rng,
});

export const prepareRealtimeBattle = ({
  battleType = "normal",
  combatants,
}: {
  battleType?: RealtimeBattleState["battleType"];
  combatants: readonly RealtimeBattleCombatantInput[];
}): RealtimeBattleState => {
  if (combatants.length < 2) {
    throw new RangeError("Realtime battle requires at least two combatants.");
  }

  const playerCount = combatants.filter((combatant) => combatant.side === "player").length;
  const enemyCount = combatants.filter((combatant) => combatant.side === "enemy").length;
  if (playerCount < 1 || enemyCount < 1) {
    throw new RangeError("Realtime battle requires player and enemy combatants.");
  }

  return {
    phase: "ready",
    battleType,
    elapsedMs: 0,
    overtimeStartMs: battleType === "boss" ? 300000 : 150000,
    overtimeStacks: 0,
    combatants: combatants.map((combatant) => {
      const controlDurationMultiplier = combatant.controlDurationMultiplier ??
        (battleType === "boss" && combatant.side === "enemy" ? 0.5 : 1);
      return {
        ...combatant,
        currentHp: combatant.currentHp ?? combatant.maxHp,
        currentSp: combatant.currentSp ?? combatant.maxSp,
        normalAttackGauge: 0,
        moveGauge: 0,
        knockedOut: (combatant.currentHp ?? combatant.maxHp) <= 0,
        moveRuntime: {},
        buildRuntime: createInitialRealtimeBuildRuntime(),
        statuses: [],
        appliedBenefitSkillIds: [],
        temperature: {
          value: 0,
          heatTickAccumulatorMs: 0,
          freezeRemainingMs: 0,
          freezeControlDurationMultiplier: controlDurationMultiplier,
          pendingFreezeOnThaw: false,
        },
        seeds: {
          stacks: [],
          nextAppliedOrder: 0,
        },
        controlDurationMultiplier,
      };
    }),
    result: { status: "ongoing" },
    battleLogs: [{ type: "battle-start" }],
    actionEvents: [],
    events: [],
    passiveRuntime: {
      instances: [],
      internalCooldowns: {},
      counters: {},
      periodicLastTriggeredAtMs: {},
      secondaryEventsThisRootAction: {},
      blockedTriggerCount: 0,
    },
  };
};

export const startRealtimeBattle = ({
  state,
  rng,
}: {
  state: RealtimeBattleState;
  rng: RealtimeRng;
}): RealtimeBattleState => {
  if (state.phase !== "ready") {
    throw new RangeError("Realtime battle can only start from ready phase.");
  }

  return {
    ...state,
    phase: "running",
    combatants: state.combatants.map((combatant) => ({
      ...combatant,
      normalAttackGauge: clampInitialGauge(rng()),
      moveGauge: clampInitialGauge(rng()),
    })),
  };
};

export const prepareAndStartRealtimeBattle = ({
  combatants,
  skillDefinitions,
  rng,
}: {
  combatants: readonly RealtimeBattleCombatantInput[];
  skillDefinitions: readonly RealtimeSkillDefinition[];
  rng: RealtimeRng;
}) => startRealtimeBattle({
  state: applyBattleStartBenefits({
    state: prepareRealtimeBattle({ combatants }),
    skillDefinitions,
  }),
  rng,
});

export const toLegacyBattleCombatantState = (
  combatant: RealtimeCombatantState,
): BattleCombatantState => ({
  instanceId: combatant.instanceId,
  foodId: combatant.foodId,
  attributes: combatant.attributes,
  side: combatant.side,
  partyIndex: combatant.partyIndex,
  name: combatant.name,
  spritePath: combatant.spritePath,
  level: combatant.level,
  maxHp: combatant.maxHp,
  currentHp: combatant.currentHp,
  maxSp: combatant.maxSp,
  currentSp: combatant.currentSp,
  attack: combatant.attack,
  defense: combatant.defense,
  knownMoveIds: combatant.equippedSkillIds,
  rest: {
    isResting: combatant.knockedOut,
    remainingTurns: combatant.knockedOut ? 1 : 0,
  },
  statStages: {
    attack: {
      stage: combatant.statStages.attack.stage,
      remainingTurns: 0,
    },
    defense: {
      stage: combatant.statStages.defense.stage,
      remainingTurns: 0,
    },
  },
  guard: {
    isActive: false,
  },
  evasionUp: {
    isActive: false,
    remainingTurns: 0,
  },
  statuses: [],
  moveRuntime: {},
});

export const toLegacyBattleState = ({
  state,
}: {
  state: RealtimeBattleState;
}): BattleState => {
  const playerCombatants = state.combatants
    .filter((combatant) => combatant.side === "player")
    .map(toLegacyBattleCombatantState);
  const enemyCombatants = state.combatants
    .filter((combatant) => combatant.side === "enemy")
    .map(toLegacyBattleCombatantState);

  return {
    battleId: "realtime-adapter",
    battleType: "normal",
    phase: "action-resolution",
    turnNumber: Math.max(1, Math.floor(state.elapsedMs / 1000) + 1),
    firstSide: "player",
    currentSide: "player",
    playerCombatants,
    enemyCombatants,
    selectedActions: [],
    logs: state.battleLogs,
    result: state.result,
  };
};

export const createRealtimeCombatantFixture = ({
  instanceId,
  foodId,
  foodSystem = "none",
  side,
  partyIndex,
  name,
  equippedSkillIds = [],
  currentHp,
  currentSp,
  maxHp = 100,
  maxSp = 20,
  attack = 30,
  defense = 10,
  controlDurationMultiplier = 1,
}: {
  instanceId: FoodInstanceId;
  foodId: FoodId;
  foodSystem?: FoodSystem;
  side: "player" | "enemy";
  partyIndex: 0 | 1 | 2;
  name: string;
  equippedSkillIds?: SkillId[];
  currentHp?: number;
  currentSp?: number;
  maxHp?: number;
  maxSp?: number;
  attack?: number;
  defense?: number;
  controlDurationMultiplier?: number;
}): RealtimeBattleCombatantInput => ({
  instanceId,
  foodId,
  foodSystem,
  attributes: [],
  side,
  partyIndex,
  name,
  spritePath: "/images/characters/foods/tamagou.png",
  level: 1,
  maxHp,
  currentHp: currentHp ?? maxHp,
  maxSp,
  currentSp: currentSp ?? maxSp,
  attack,
  defense,
  controlDurationMultiplier,
  equippedSkillIds,
  statStages: {
    attack: { stage: 0 },
    defense: { stage: 0 },
  },
});
