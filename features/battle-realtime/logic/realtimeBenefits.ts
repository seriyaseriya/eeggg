import type {
  RealtimeBattleState,
  RealtimeBenefitEffect,
  RealtimeBuildModifier,
  RealtimeCombatantState,
  RealtimeSkillDefinition,
  RealtimeStatus,
} from "@/features/battle-realtime/types";
import {
  addRealtimePersistentModifiers,
  addRealtimeSpecialFlags,
  applyRealtimeRuleOverride,
} from "@/features/battle-realtime/logic/realtimeBuildRuntime";
import {
  createRealtimeStatusId,
  upsertRealtimeStatus,
} from "@/features/battle-realtime/logic/realtimeStatuses";
import { registerRealtimePassiveInstances } from "@/features/battle-realtime/logic/realtimePassiveTriggers";
import type { FoodInstanceId, SkillId } from "@/features/game/types/ids";

type RuntimePassiveNode =
  | { type: "partyAura"; modifiers: RealtimeBuildModifier[]; stacking: "sameSkillOnce" }
  | { type: "ownerEffect"; modifiers: RealtimeBuildModifier[] }
  | { type: "ownerTrigger"; triggers: unknown[] }
  | { type: "ruleOverride"; rule: "temperatureShockThreshold" | "seedMaxStacks"; value: number; stacking: "strongestOnly" };

const isBenefitSkill = (
  skill: RealtimeSkillDefinition,
): skill is Extract<RealtimeSkillDefinition, { skillKind: "benefit" }> =>
  "skillKind" in skill && skill.skillKind === "benefit";

const findCombatant = (state: RealtimeBattleState, instanceId: FoodInstanceId) =>
  state.combatants.find((combatant) => combatant.instanceId === instanceId);

const getBenefitTargets = (
  state: RealtimeBattleState,
  owner: RealtimeCombatantState,
  effect: RealtimeBenefitEffect,
) => {
  if (effect.target === "self") return [owner];
  return state.combatants.filter((combatant) => combatant.side === owner.side);
};

const applyHealHpBenefit = (
  target: RealtimeCombatantState,
  effect: Extract<RealtimeBenefitEffect, { type: "healHp" }>,
): RealtimeCombatantState => {
  const value = effect.valueType === "flat"
    ? effect.amount
    : Math.round(target.maxHp * effect.amount);
  return {
    ...target,
    currentHp: Math.min(target.maxHp, target.currentHp + Math.max(0, value)),
  };
};

const applyHealSpBenefit = (
  target: RealtimeCombatantState,
  effect: Extract<RealtimeBenefitEffect, { type: "healSp" }>,
): RealtimeCombatantState => {
  const value = effect.valueType === "flat"
    ? effect.amount
    : Math.round(target.maxSp * effect.amount);
  return {
    ...target,
    currentSp: Math.min(target.maxSp, target.currentSp + Math.max(0, value)),
  };
};

const materializeBenefitStatus = ({
  effect,
  sourceSkillId,
  sourceCombatantId,
  effectIndex,
}: {
  effect: Extract<RealtimeBenefitEffect, { type: "status" }>;
  sourceSkillId: SkillId;
  sourceCombatantId: FoodInstanceId;
  effectIndex: number;
}): RealtimeStatus => {
  const durationMode = effect.durationMode ?? "battlePersistent";
  if (durationMode === "temporary") {
    if (!Number.isFinite(effect.durationMs) || (effect.durationMs ?? 0) <= 0) {
      throw new RangeError("Temporary benefit status requires a positive durationMs.");
    }
  }

  return {
    id: createRealtimeStatusId({
      sourceSkillId,
      effectKind: effect.effectKind,
      effectIndex,
    }),
    effectKind: effect.effectKind,
    value: effect.value,
    sourceSkillId,
    sourceCombatantId,
    classification: effect.classification ?? "buff",
    durationMode,
    remainingMs: durationMode === "temporary" ? effect.durationMs : undefined,
    effectIndex,
  };
};

const updateCombatant = (
  state: RealtimeBattleState,
  instanceId: FoodInstanceId,
  update: (combatant: RealtimeCombatantState) => RealtimeCombatantState,
): RealtimeBattleState => ({
  ...state,
  combatants: state.combatants.map((combatant) =>
    combatant.instanceId === instanceId ? update(combatant) : combatant,
  ),
});

const getRuntimePassiveNodes = (skill: RealtimeSkillDefinition): readonly RuntimePassiveNode[] =>
  "passiveNodes" in skill && Array.isArray(skill.passiveNodes)
    ? skill.passiveNodes as readonly RuntimePassiveNode[]
    : [];

const applyRuntimePassiveNodes = ({
  owner,
  skill,
  state,
  usedPartyAuraKeys,
}: {
  owner: RealtimeCombatantState;
  skill: RealtimeSkillDefinition;
  state: RealtimeBattleState;
  usedPartyAuraKeys: Set<string>;
}) => {
  let nextState = state;
  const specialFlags = "specialFlags" in skill && Array.isArray(skill.specialFlags) ? skill.specialFlags as string[] : [];
  if (specialFlags.length > 0) {
    nextState = updateCombatant(nextState, owner.instanceId, (combatant) =>
      addRealtimeSpecialFlags(combatant, specialFlags),
    );
  }
  for (const node of getRuntimePassiveNodes(skill)) {
    if (node.type === "ownerEffect") {
      nextState = updateCombatant(nextState, owner.instanceId, (combatant) =>
        addRealtimePersistentModifiers(combatant, node.modifiers),
      );
      continue;
    }
    if (node.type === "partyAura") {
      const key = `${owner.side}:${skill.id}`;
      if (usedPartyAuraKeys.has(key)) continue;
      usedPartyAuraKeys.add(key);
      for (const ally of nextState.combatants.filter((combatant) => combatant.side === owner.side)) {
        nextState = updateCombatant(nextState, ally.instanceId, (combatant) =>
          addRealtimePersistentModifiers(combatant, node.modifiers),
        );
      }
      continue;
    }
    if (node.type === "ruleOverride") {
      for (const ally of nextState.combatants.filter((combatant) => combatant.side === owner.side)) {
        nextState = updateCombatant(nextState, ally.instanceId, (combatant) =>
          applyRealtimeRuleOverride(combatant, node.rule, node.value),
        );
      }
    }
  }
  return nextState;
};

export const applyBattleStartBenefits = ({
  state,
  skillDefinitions,
}: {
  state: RealtimeBattleState;
  skillDefinitions: readonly RealtimeSkillDefinition[];
}): RealtimeBattleState => {
  const benefitsById = new Map(
    skillDefinitions.filter(isBenefitSkill).map((skill) => [skill.id, skill]),
  );
  let nextState = state;
  const usedPartyAuraKeys = new Set<string>();

  for (const owner of state.combatants) {
    for (const skillId of owner.equippedSkillIds) {
      const benefit = benefitsById.get(skillId);
      if (!benefit) continue;
      const currentOwner = findCombatant(nextState, owner.instanceId);
      if (!currentOwner || currentOwner.appliedBenefitSkillIds.includes(skillId)) continue;
      nextState = applyRuntimePassiveNodes({
        owner: currentOwner,
        skill: benefit,
        state: nextState,
        usedPartyAuraKeys,
      });

      const touchedTargetIds = new Set<FoodInstanceId>();
      for (const [effectIndex, effect] of benefit.effects.entries()) {
        const targets = getBenefitTargets(nextState, currentOwner, effect);
        for (const target of targets) {
          touchedTargetIds.add(target.instanceId);
          if (effect.type === "healHp") {
            nextState = updateCombatant(nextState, target.instanceId, (combatant) =>
              applyHealHpBenefit(combatant, effect),
            );
            continue;
          }
          if (effect.type === "healSp") {
            nextState = updateCombatant(nextState, target.instanceId, (combatant) =>
              applyHealSpBenefit(combatant, effect),
            );
            continue;
          }

          const status = materializeBenefitStatus({
            effect,
            sourceSkillId: benefit.id,
            sourceCombatantId: currentOwner.instanceId,
            effectIndex,
          });
          const currentTarget = findCombatant(nextState, target.instanceId);
          if (!currentTarget) continue;
          const result = upsertRealtimeStatus({
            combatant: currentTarget,
            status,
          });
          nextState = updateCombatant(nextState, target.instanceId, () => result.combatant);
          const event = result.event.type === "applied"
            ? {
                type: "realtimeStatusApplied" as const,
                targetId: target.instanceId,
                statusId: result.event.statusId,
              }
            : {
                type: "realtimeStatusExtended" as const,
                targetId: target.instanceId,
                statusId: result.event.statusId,
                previousRemainingMs: result.event.previousRemainingMs,
                nextRemainingMs: result.event.nextRemainingMs,
              };
          nextState = {
            ...nextState,
            events: [...nextState.events, event],
            actionEvents: [...nextState.actionEvents, event],
          };
        }
      }

      nextState = updateCombatant(nextState, owner.instanceId, (combatant) => ({
        ...combatant,
        appliedBenefitSkillIds: [...combatant.appliedBenefitSkillIds, skillId],
      }));
      nextState = {
        ...nextState,
        events: [
          ...nextState.events,
          {
            type: "benefitApplied",
            sourceCombatantId: owner.instanceId,
            skillId,
            targetIds: [...touchedTargetIds],
          },
        ],
        actionEvents: [
          ...nextState.actionEvents,
          {
            type: "benefitApplied",
            sourceCombatantId: owner.instanceId,
            skillId,
            targetIds: [...touchedTargetIds],
          },
        ],
      };
    }
  }

  return registerRealtimePassiveInstances({
    state: nextState,
    skillDefinitions,
  });
};
