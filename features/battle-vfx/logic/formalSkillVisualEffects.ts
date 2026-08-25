import { getMoveVisualEffectBindings } from "@/features/battle-vfx/logic/moveVisualEffects";
import type { BattleVfxAnchor } from "@/features/battle-vfx/types";
import type { MoveVisualEffectBinding, MoveVisualEffectTrigger } from "@/features/battle/types";
import type { SkillDefinition } from "@/features/skills/types";

type FormalSkillVfxSource = SkillDefinition & {
  source?: "common" | "unique";
  skillType?: "active" | "passive";
  tags?: readonly string[];
  primaryCategory?: string;
  targetQuery?: {
    rule?: string;
  };
  realtimeTargetRule?: string;
  effects?: readonly Record<string, unknown>[];
  visualEffectId?: string;
  visualEffects?: readonly MoveVisualEffectBinding[];
};

type CategoryBinding = {
  visualEffectId: string;
  trigger: MoveVisualEffectTrigger;
  anchor: BattleVfxAnchor;
};

const CATEGORY_BINDINGS = {
  physicalHit: { visualEffectId: "vfx_codemanu_vfx_effect_smallhit_1", trigger: "hit", anchor: "target" },
  heavyHit: { visualEffectId: "vfx_codemanu_vfx_effect_bighit_1", trigger: "hit", anchor: "target" },
  explosion: { visualEffectId: "vfx_codemanu_vfx_effect_explosion_1", trigger: "hit", anchor: "target" },
  fire: { visualEffectId: "vfx_juice_box_fire", trigger: "hit", anchor: "target" },
  cold: { visualEffectId: "vfx_juice_box_water", trigger: "hit", anchor: "target" },
  shock: { visualEffectId: "vfx_codemanu_vfx_effect_explosion2_1", trigger: "hit", anchor: "target" },
  heal: { visualEffectId: "vfx_juice_box_heart", trigger: "heal", anchor: "user" },
  barrier: { visualEffectId: "vfx_codemanu_vfx_effect_electricshield_1", trigger: "barrier", anchor: "user" },
  buff: { visualEffectId: "vfx_codemanu_vfx_effect_charged_1", trigger: "buff", anchor: "user" },
  debuff: { visualEffectId: "vfx_codemanu_vfx_effect_bloodimpact_1", trigger: "debuff", anchor: "target" },
  seed: { visualEffectId: "vfx_juice_box_earth", trigger: "buff", anchor: "target" },
  revive: { visualEffectId: "vfx_juice_box_heart", trigger: "revive", anchor: "target" },
} as const satisfies Record<string, CategoryBinding>;

const isFormalSkill = (skill: FormalSkillVfxSource) =>
  skill.source === "common" || skill.source === "unique";

const hasAnyTag = (skill: FormalSkillVfxSource, tags: readonly string[]) => {
  const skillTags = new Set([skill.primaryCategory, ...(skill.tags ?? [])].filter(Boolean));
  return tags.some((tag) => skillTags.has(tag));
};

const usesScreenAnchor = (skill: FormalSkillVfxSource) => {
  const rule = skill.targetQuery?.rule ?? skill.realtimeTargetRule ?? "";
  return rule === "allEnemies" || rule === "allAllies";
};

const getNumber = (value: unknown) => typeof value === "number" && Number.isFinite(value) ? value : undefined;
const hasEffectType = (effects: readonly Record<string, unknown>[], type: string) =>
  effects.some((effect) => effect.type === type);

const withAnchor = (binding: CategoryBinding, anchor: BattleVfxAnchor): MoveVisualEffectBinding => ({
  ...binding,
  anchor,
});

const pushUnique = (bindings: MoveVisualEffectBinding[], binding: MoveVisualEffectBinding) => {
  const key = `${binding.visualEffectId}:${binding.trigger}:${binding.anchor ?? ""}`;
  if (!bindings.some((candidate) => `${candidate.visualEffectId}:${candidate.trigger}:${candidate.anchor ?? ""}` === key)) {
    bindings.push(binding);
  }
};

const createFormalCommonBindings = (skill: FormalSkillVfxSource): MoveVisualEffectBinding[] => {
  if (skill.skillKind !== "move") return [];
  const bindings: MoveVisualEffectBinding[] = [];
  const targetAnchor: BattleVfxAnchor = usesScreenAnchor(skill) ? "screen" : "target";
  const supportAnchor: BattleVfxAnchor = usesScreenAnchor(skill) ? "screen" : "user";
  const effects = skill.effects ?? [];

  if (hasEffectType(effects, "damage") || hasEffectType(effects, "multiHitDamage") || hasEffectType(effects, "multiHit")) {
    const damageEffect = effects.find((effect) => effect.type === "damage");
    const multiplier = getNumber(damageEffect?.multiplier) ?? 1;
    const category =
      hasAnyTag(skill, ["heat", "fire"]) || effects.some((effect) => effect.type === "temperature" && (getNumber(effect.delta) ?? 0) > 0)
        ? CATEGORY_BINDINGS.fire
        : hasAnyTag(skill, ["cold", "freeze"]) || effects.some((effect) => effect.type === "temperature" && (getNumber(effect.delta) ?? 0) < 0)
          ? CATEGORY_BINDINGS.cold
          : hasEffectType(effects, "temperature")
            ? CATEGORY_BINDINGS.shock
            : hasAnyTag(skill, ["heavy", "finisher"]) || multiplier >= 3
              ? CATEGORY_BINDINGS.heavyHit
              : CATEGORY_BINDINGS.physicalHit;
    pushUnique(bindings, withAnchor(category, targetAnchor));
  }
  if (hasEffectType(effects, "healHp") || hasEffectType(effects, "drain") || hasEffectType(effects, "regen") || hasEffectType(effects, "regeneration")) {
    pushUnique(bindings, withAnchor(CATEGORY_BINDINGS.heal, supportAnchor));
  }
  if (hasEffectType(effects, "temperature") && !bindings.some((binding) => binding.trigger === "hit")) {
    const temperatureDeltaTotal = effects
      .filter((effect) => effect.type === "temperature")
      .reduce((total, effect) => total + (getNumber(effect.delta) ?? 0), 0);
    const category = temperatureDeltaTotal >= 0 ? CATEGORY_BINDINGS.fire : CATEGORY_BINDINGS.cold;
    pushUnique(bindings, withAnchor(category, targetAnchor));
  }
  if (hasEffectType(effects, "healSp") || hasEffectType(effects, "gauge") || hasEffectType(effects, "cooldownModifier")) {
    pushUnique(bindings, withAnchor(CATEGORY_BINDINGS.buff, supportAnchor));
  }
  if (hasEffectType(effects, "barrier") || hasEffectType(effects, "damageReduction")) {
    pushUnique(bindings, withAnchor(CATEGORY_BINDINGS.barrier, supportAnchor));
  }
  if (effects.some((effect) => (
    (effect.type === "statModifier" && (getNumber(effect.ratio) ?? 0) < 0) ||
    (effect.type === "statStage" && (getNumber(effect.stages) ?? 0) < 0) ||
    effect.type === "accuracyModifier"
  )) || hasEffectType(effects, "cleanse")) {
    pushUnique(bindings, withAnchor(CATEGORY_BINDINGS.debuff, targetAnchor));
  }
  if (effects.some((effect) => (
    (effect.type === "statModifier" && (getNumber(effect.ratio) ?? 0) > 0) ||
    (effect.type === "statStage" && (getNumber(effect.stages) ?? 0) > 0)
  )) || hasEffectType(effects, "evasionModifier")) {
    pushUnique(bindings, withAnchor(CATEGORY_BINDINGS.buff, supportAnchor));
  }
  if (hasEffectType(effects, "seed")) {
    pushUnique(bindings, withAnchor(CATEGORY_BINDINGS.seed, targetAnchor));
  }
  if (hasEffectType(effects, "revive")) {
    pushUnique(bindings, withAnchor(CATEGORY_BINDINGS.revive, usesScreenAnchor(skill) ? "screen" : "target"));
  }
  if (bindings.length === 0 && hasAnyTag(skill, ["buff", "support"])) {
    pushUnique(bindings, withAnchor(CATEGORY_BINDINGS.buff, supportAnchor));
  }

  return bindings.slice(0, 3);
};

const getExplicitVisualEffectBindings = (skill: FormalSkillVfxSource) =>
  getMoveVisualEffectBindings({
    visualEffectId: skill.visualEffectId,
    visualEffects: skill.visualEffects ? [...skill.visualEffects] : undefined,
  });

export const getFormalSkillVisualEffectBindings = (skill: SkillDefinition | undefined): MoveVisualEffectBinding[] => {
  if (!skill) return [];
  const source = skill as FormalSkillVfxSource;
  const explicitBindings = getExplicitVisualEffectBindings(source);
  if (explicitBindings.length > 0) return explicitBindings;
  if (!isFormalSkill(source)) return [];
  return createFormalCommonBindings(source);
};

export const getFormalSkillVisualEffectCoverageKind = (skill: SkillDefinition): "dedicated" | "common" | "unset" => {
  const source = skill as FormalSkillVfxSource;
  if (getExplicitVisualEffectBindings(source).length > 0) return "dedicated";
  return getFormalSkillVisualEffectBindings(skill).length > 0 ? "common" : "unset";
};
