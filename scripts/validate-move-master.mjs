import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import vm from "node:vm";
import ts from "typescript";

const root = process.cwd();

const loadTypeScriptModule = (relativePath, prelude = "", contextValues = {}) => {
  const source = readFileSync(resolve(root, relativePath), "utf8").replace(
    /import[\s\S]*?from\s+"[^"]+";\r?\n/g,
    "",
  );
  const output = ts.transpileModule(`${prelude}\n${source}`, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText;
  const commonJsModule = { exports: {} };
  const context = {
    Array,
    console,
    exports: commonJsModule.exports,
    module: commonJsModule,
    Map,
    Number,
    Object,
    RangeError,
    Set,
    String,
    ...contextValues,
  };
  vm.runInNewContext(output, context, { filename: relativePath });
  return commonJsModule.exports;
};

const idPrelude = `
const foodId = (value) => value;
const recipeId = (value) => value;
const moveId = (value) => value;
const experienceTableId = (value) => value;
const growthCurveId = (value) => value;
`;

const foodSystemValues = new Set([
  "bread",
  "rice",
  "noodle",
  "meat",
  "seafood",
  "vegetable",
  "dairy",
  "egg",
  "sweet",
  "none",
]);
const moveAttributeValues = new Set(["heat", "cold", "grass", "none"]);
const statKeys = new Set(["hp", "attack", "defense", "sp"]);
const rewardLevels = [1, 5, 10, 15, 20, 25, 30];
const rewardLevelKey = rewardLevels.join(",");

const foodsModule = loadTypeScriptModule("features/food/data/foods.ts", idPrelude);
const foodCatalog = foodsModule.foodCatalog;
const generatedCommonMoves = JSON.parse(
  readFileSync(resolve(root, "features/battle/data/generated/commonMoves.json"), "utf8"),
);
const generatedUniqueMoves = JSON.parse(
  readFileSync(resolve(root, "features/battle/data/generated/uniqueMoves.json"), "utf8"),
);
const moveBalanceOverrides = JSON.parse(
  readFileSync(resolve(root, "features/battle/data/moveBalanceOverrides.json"), "utf8"),
);
const generatedBattleVfxRegistry = JSON.parse(
  readFileSync(resolve(root, "features/battle-vfx/data/generated/battleVfxRegistry.json"), "utf8"),
);
const battleVfxOverrides = JSON.parse(
  readFileSync(resolve(root, "features/battle-vfx/data/battleVfxOverrides.json"), "utf8"),
);
const generatedMoveVfxAssignments = JSON.parse(
  readFileSync(resolve(root, "features/battle-vfx/data/generated/moveVfxAssignments.json"), "utf8"),
);
const battleVfxDefinitionIds = (generatedBattleVfxRegistry.definitions ?? []).map((definition) => definition.id);
const applyBaseMoveVfxAssignments = (moves) =>
  moves.map((move) => ({
    ...move,
    visualEffects: (generatedMoveVfxAssignments.assignments?.[move.id] ?? []).map((binding) => ({ ...binding })),
  }));
const moveBalanceOverridesModule = loadTypeScriptModule("features/battle/logic/moveBalanceOverrides.ts", "", {
  battleVfxDefinitionIds,
});
const movesModule = loadTypeScriptModule("features/battle/data/moves.ts", idPrelude, {
  applyBaseMoveVfxAssignments,
  applyMoveBalanceOverrides: moveBalanceOverridesModule.applyMoveBalanceOverrides,
  foodCatalog,
  generatedCommonMoves,
  generatedUniqueMoves,
  moveBalanceOverrides,
});
const moveDefinitions = movesModule.sampleMoveDefinitions;

const errors = [];
const warnings = [];

const officialCommonSystems = new Set([
  "bread",
  "rice",
  "noodle",
  "meat",
  "seafood",
  "vegetable",
  "dairy",
  "egg",
  "sweet",
]);
const officialCommonRanks = new Set(["D", "C", "B", "A", "S"]);
const battleVfxCategories = new Set([
  "hit",
  "slash",
  "explosion",
  "fire",
  "water",
  "wind",
  "earth",
  "heal",
  "buff",
  "debuff",
  "barrier",
  "magic",
  "other",
]);
const battleVfxAnchors = new Set(["target", "user", "screen"]);
const battleVfxOverrideFields = new Set(["fps", "scale", "offsetX", "offsetY", "defaultAnchor", "category"]);

if (generatedCommonMoves.notice !== "AUTO-GENERATED - DO NOT EDIT. Run npm run import:common-moves.") {
  errors.push("Generated common move master should include the auto-generated notice.");
}
if (generatedCommonMoves.parsedCount !== 231 || generatedCommonMoves.moves?.length !== 231) {
  errors.push(`Generated common move count mismatch: ${generatedCommonMoves.moves?.length ?? "missing"}`);
}
if (generatedCommonMoves.unsupportedCount !== 0 || generatedCommonMoves.unsupported?.length !== 0) {
  errors.push("Generated common move master should have 0 unsupported moves.");
}
if (generatedCommonMoves.ambiguousCount !== 0 || generatedCommonMoves.ambiguous?.length !== 0) {
  errors.push("Generated common move master should have 0 ambiguous moves.");
}
if (generatedUniqueMoves.notice !== "AUTO-GENERATED - DO NOT EDIT. Run npm run import:unique-moves.") {
  errors.push("Generated unique move master should include the auto-generated notice.");
}
if (
  generatedUniqueMoves.uniqueFoodCount !== 123 ||
  generatedUniqueMoves.normalUniqueMoveCount !== 111 ||
  generatedUniqueMoves.lv1UniqueMoveCount !== 12 ||
  generatedUniqueMoves.highLevelUniqueMoveCount !== 12 ||
  generatedUniqueMoves.uniqueMoveCount !== 135 ||
  generatedUniqueMoves.moves?.length !== 135
) {
  errors.push("Generated unique move counts should be 123 foods, 111 normal, 12 lv1, 12 highLevel, 135 moves.");
}
if (generatedUniqueMoves.unsupportedCount !== 0 || generatedUniqueMoves.unsupported?.length !== 0) {
  errors.push("Generated unique move master should have 0 unsupported moves.");
}
if (generatedUniqueMoves.ambiguousCount !== 0 || generatedUniqueMoves.ambiguous?.length !== 0) {
  errors.push("Generated unique move master should have 0 ambiguous moves.");
}
if (generatedMoveVfxAssignments.notice !== "AUTO-GENERATED - DO NOT EDIT. Run npm run generate:move-vfx.") {
  errors.push("Generated move VFX assignment should include the auto-generated notice.");
}
if (generatedMoveVfxAssignments.totalMoveCount !== 366) {
  errors.push(`Generated move VFX assignment should cover 366 official moves, got ${generatedMoveVfxAssignments.totalMoveCount}.`);
}
const officialMoveIdsForVfx = new Set([
  ...(generatedCommonMoves.moves ?? []).map((move) => move.id),
  ...(generatedUniqueMoves.moves ?? []).map((move) => move.id),
]);
for (const moveId of Object.keys(generatedMoveVfxAssignments.assignments ?? {})) {
  if (!officialMoveIdsForVfx.has(moveId)) errors.push(`Generated move VFX assignment has non-official MoveId: ${moveId}`);
}
for (const [moveId, bindings] of Object.entries(generatedMoveVfxAssignments.assignments ?? {})) {
  if (!Array.isArray(bindings)) {
    errors.push(`Generated move VFX assignment must be an array: ${moveId}`);
    continue;
  }
  const duplicateBindingKeys = new Set();
  for (const binding of bindings) {
    if (!battleVfxDefinitionIds.includes(binding.visualEffectId)) {
      errors.push(`Generated move VFX assignment has unknown VFX id: ${moveId}:${binding.visualEffectId}`);
    }
    if (!["moveUsed", "hit", "heal", "buff", "debuff", "barrier", "revive"].includes(binding.trigger)) {
      errors.push(`Generated move VFX assignment has invalid trigger: ${moveId}:${binding.trigger}`);
    }
    if (binding.anchor !== undefined && !["target", "user", "screen"].includes(binding.anchor)) {
      errors.push(`Generated move VFX assignment has invalid anchor: ${moveId}:${binding.anchor}`);
    }
    const key = `${binding.visualEffectId}:${binding.trigger}:${binding.anchor ?? ""}`;
    if (duplicateBindingKeys.has(key)) errors.push(`Generated move VFX assignment has duplicate binding: ${moveId}:${key}`);
    duplicateBindingKeys.add(key);
  }
}
try {
  moveBalanceOverridesModule.parseMoveBalanceOverrides(
    moveBalanceOverrides,
    [...(generatedCommonMoves.moves ?? []), ...(generatedUniqueMoves.moves ?? [])],
  );
} catch (error) {
  errors.push(`Move balance overrides should be valid: ${error instanceof Error ? error.message : String(error)}`);
}
try {
  moveBalanceOverridesModule.parseMoveBalanceOverrides(
    { move_common_unknown: { spCost: 1 } },
    [...(generatedCommonMoves.moves ?? []), ...(generatedUniqueMoves.moves ?? [])],
  );
  errors.push("Move balance overrides should reject unknown MoveId.");
} catch {}
try {
  const baseMove = generatedCommonMoves.moves?.[0];
  if (!baseMove) throw new Error("missing base common move");
  moveBalanceOverridesModule.parseMoveBalanceOverride({ unknownField: 1 }, baseMove);
  errors.push("Move balance overrides should reject unknown fields.");
} catch {}
try {
  const baseMove = generatedCommonMoves.moves?.[0];
  if (!baseMove) throw new Error("missing base common move");
  moveBalanceOverridesModule.parseMoveBalanceOverride({ visualEffectId: "missing_vfx" }, baseMove);
  errors.push("Move balance overrides should reject unknown visualEffectId.");
} catch {}
try {
  if (generatedBattleVfxRegistry.notice !== "AUTO-GENERATED - DO NOT EDIT. Run npm run import:battle-vfx.") {
    errors.push("Generated battle VFX registry should include the auto-generated notice.");
  }
  if ((generatedBattleVfxRegistry.definitions ?? []).length !== generatedBattleVfxRegistry.registeredCount) {
    errors.push("Generated battle VFX registry count should match definitions length.");
  }
  if ((generatedBattleVfxRegistry.definitions ?? []).length < 1) {
    errors.push("Battle VFX registry should register at least one definition.");
  }
  const vfxIds = new Set();
  for (const definition of generatedBattleVfxRegistry.definitions ?? []) {
    if (vfxIds.has(definition.id)) errors.push(`Duplicate Battle VFX id: ${definition.id}`);
    vfxIds.add(definition.id);
    if (typeof definition.sourcePack !== "string" || definition.sourcePack.length < 1) {
      errors.push(`Battle VFX should include sourcePack: ${definition.id}`);
    }
    if (!Array.isArray(definition.frames) || definition.frames.length < 1) {
      errors.push(`Battle VFX should include frames: ${definition.id}`);
    }
    if (!battleVfxAnchors.has(definition.defaultAnchor)) {
      errors.push(`Battle VFX has invalid defaultAnchor: ${definition.id}:${definition.defaultAnchor}`);
    }
    if (!battleVfxCategories.has(definition.category)) {
      errors.push(`Battle VFX has invalid category: ${definition.id}:${definition.category}`);
    }
    if (!Number.isFinite(definition.fps) || definition.fps <= 0) {
      errors.push(`Battle VFX has invalid fps: ${definition.id}`);
    }
    if (!Number.isFinite(definition.scale) || definition.scale <= 0) {
      errors.push(`Battle VFX has invalid scale: ${definition.id}`);
    }
    for (const frame of definition.frames) {
      if (typeof frame !== "string" || !frame.startsWith("/images/") || !frame.endsWith(".png")) {
        errors.push(`Battle VFX frame should be a public image path: ${definition.id}`);
        break;
      }
    }
  }
  const firstVfxId = battleVfxDefinitionIds[0];
  const baseMove = generatedCommonMoves.moves?.[0];
  if (firstVfxId && baseMove) {
    moveBalanceOverridesModule.parseMoveBalanceOverride({ visualEffectId: firstVfxId }, baseMove);
    moveBalanceOverridesModule.parseMoveBalanceOverride(
      { visualEffects: [{ visualEffectId: firstVfxId, trigger: "hit", anchor: "target" }] },
      baseMove,
    );
    moveBalanceOverridesModule.parseMoveBalanceOverride(
      { visualEffects: [{ visualEffectId: firstVfxId, trigger: "moveUsed" }] },
      baseMove,
    );
  }
} catch (error) {
  errors.push(`Battle VFX registry validation failed: ${error instanceof Error ? error.message : String(error)}`);
}
try {
  const baseVfxById = new Map((generatedBattleVfxRegistry.definitions ?? []).map((definition) => [definition.id, definition]));
  if (!battleVfxOverrides || typeof battleVfxOverrides !== "object" || Array.isArray(battleVfxOverrides)) {
    errors.push("Battle VFX overrides must be an object.");
  } else {
    for (const [vfxId, override] of Object.entries(battleVfxOverrides)) {
      const baseDefinition = baseVfxById.get(vfxId);
      if (!baseDefinition) {
        errors.push(`Battle VFX override references unknown VFX id: ${vfxId}`);
        continue;
      }
      if (!override || typeof override !== "object" || Array.isArray(override)) {
        errors.push(`Battle VFX override must be an object: ${vfxId}`);
        continue;
      }
      for (const key of Object.keys(override)) {
        if (!battleVfxOverrideFields.has(key)) errors.push(`Battle VFX override has unknown field: ${vfxId}.${key}`);
      }
      if (override.fps !== undefined && (!Number.isFinite(override.fps) || override.fps <= 0)) {
        errors.push(`Battle VFX override has invalid fps: ${vfxId}`);
      }
      if (override.scale !== undefined && (!Number.isFinite(override.scale) || override.scale <= 0)) {
        errors.push(`Battle VFX override has invalid scale: ${vfxId}`);
      }
      if (override.offsetX !== undefined && !Number.isFinite(override.offsetX)) {
        errors.push(`Battle VFX override has invalid offsetX: ${vfxId}`);
      }
      if (override.offsetY !== undefined && !Number.isFinite(override.offsetY)) {
        errors.push(`Battle VFX override has invalid offsetY: ${vfxId}`);
      }
      if (override.defaultAnchor !== undefined && !battleVfxAnchors.has(override.defaultAnchor)) {
        errors.push(`Battle VFX override has invalid defaultAnchor: ${vfxId}`);
      }
      if (override.category !== undefined && !battleVfxCategories.has(override.category)) {
        errors.push(`Battle VFX override has invalid category: ${vfxId}`);
      }
      const effective = { ...baseDefinition, ...override };
      if (!Number.isFinite(effective.fps) || effective.fps <= 0 || !Number.isFinite(effective.scale) || effective.scale <= 0) {
        errors.push(`Battle VFX effective definition should be valid after override merge: ${vfxId}`);
      }
    }
  }
} catch (error) {
  errors.push(`Battle VFX override validation failed: ${error instanceof Error ? error.message : String(error)}`);
}
try {
  const firstVfxId = battleVfxDefinitionIds[0];
  const baseMove = generatedCommonMoves.moves?.[0];
  if (!firstVfxId || !baseMove) throw new Error("missing base common move or battle VFX");
  moveBalanceOverridesModule.parseMoveBalanceOverride(
    { visualEffects: [{ visualEffectId: firstVfxId, trigger: "unknown" }] },
    baseMove,
  );
  errors.push("Move visualEffects should reject unknown trigger.");
} catch {}
try {
  const firstVfxId = battleVfxDefinitionIds[0];
  const baseMove = generatedCommonMoves.moves?.[0];
  if (!firstVfxId || !baseMove) throw new Error("missing base common move or battle VFX");
  moveBalanceOverridesModule.parseMoveBalanceOverride(
    { visualEffects: [{ visualEffectId: firstVfxId, trigger: "hit", anchor: "allTargets" }] },
    baseMove,
  );
  errors.push("Move visualEffects should reject unknown anchor.");
} catch {}
try {
  const baseMove = generatedCommonMoves.moves?.[0];
  if (!baseMove) throw new Error("missing base common move");
  moveBalanceOverridesModule.parseMoveBalanceOverride(
    { visualEffects: [{ visualEffectId: "missing_vfx", trigger: "hit" }] },
    baseMove,
  );
  errors.push("Move visualEffects should reject unknown visualEffectId.");
} catch {}
try {
  const baseMove = generatedCommonMoves.moves?.find((move) => move.effects?.some((effect) => effect.type === "damage")) ??
    generatedCommonMoves.moves?.[0];
  if (!baseMove) throw new Error("missing base common move");
  const override = { spCost: baseMove.spCost + 1 };
  const effective = moveBalanceOverridesModule.resolveEffectiveMoveDefinition(baseMove, override);
  if (effective.spCost !== baseMove.spCost + 1 || baseMove.spCost === effective.spCost) {
    errors.push("Move balance override should affect effective move without mutating base.");
  }
  const reset = moveBalanceOverridesModule.resolveEffectiveMoveDefinition(baseMove, undefined);
  if (JSON.stringify(reset) !== JSON.stringify(baseMove)) {
    errors.push("Removing a move balance override should return the base move.");
  }
} catch (error) {
  errors.push(`Move balance effective resolution failed: ${error instanceof Error ? error.message : String(error)}`);
}
try {
  const baseMoveWithVfx = movesModule.baseSampleMoveDefinitions.find(
    (move) => officialMoveIdsForVfx.has(move.id) && Array.isArray(move.visualEffects) && move.visualEffects.length > 0,
  );
  if (!baseMoveWithVfx) throw new Error("missing official base move with generated VFX");
  const explicitNone = moveBalanceOverridesModule.resolveEffectiveMoveDefinition(baseMoveWithVfx, { visualEffects: [] });
  if (!Array.isArray(explicitNone.visualEffects) || explicitNone.visualEffects.length !== 0) {
    errors.push("Move VFX explicit None override should produce an empty visualEffects array.");
  }
  const reset = moveBalanceOverridesModule.resolveEffectiveMoveDefinition(baseMoveWithVfx, undefined);
  if (!Array.isArray(reset.visualEffects) || reset.visualEffects.length < 1) {
    errors.push("Removing explicit None VFX override should return generated base VFX.");
  }
} catch (error) {
  errors.push(`Move VFX explicit None validation failed: ${error instanceof Error ? error.message : String(error)}`);
}
for (const move of generatedCommonMoves.moves ?? []) {
  if (!officialCommonSystems.has(move.system)) {
    errors.push(`Generated common move has invalid system: ${move.id}:${move.system}`);
  }
  if (!officialCommonRanks.has(move.rank)) {
    errors.push(`Generated common move has invalid rank: ${move.id}:${move.rank}`);
  }
  if (move.isExclusive !== false) {
    errors.push(`Generated common move should not be exclusive: ${move.id}`);
  }
}

const duplicates = (items) => {
  const seen = new Set();
  const duplicated = new Set();
  for (const item of items) {
    if (seen.has(item)) duplicated.add(item);
    seen.add(item);
  }
  return [...duplicated];
};

const duplicateMoveIds = duplicates(moveDefinitions.map((move) => move.id));
for (const id of duplicateMoveIds) errors.push(`Duplicate MoveId: ${id}`);

const movesById = new Map(moveDefinitions.map((move) => [move.id, move]));
const foodById = new Map(foodCatalog.map((food) => [food.id, food]));
const generatedUniqueMoveIds = new Set((generatedUniqueMoves.moves ?? []).map((move) => move.id));
const generatedOfficialMoveIds = new Set([
  ...(generatedCommonMoves.moves ?? []).map((move) => move.id),
  ...(generatedUniqueMoves.moves ?? []).map((move) => move.id),
]);
if (generatedOfficialMoveIds.size !== 366) {
  errors.push(`Official generated move total should be 366, got ${generatedOfficialMoveIds.size}.`);
}
const generatedUniqueLinksByFoodId = new Map();
for (const link of generatedUniqueMoves.foodLinks ?? []) {
  if (!foodById.has(link.foodId)) errors.push(`Generated unique move link has unknown FoodId: ${link.foodId}`);
  if (!generatedUniqueMoveIds.has(link.moveId)) errors.push(`Generated unique move link has unknown MoveId: ${link.moveId}`);
  const links = generatedUniqueLinksByFoodId.get(link.foodId) ?? [];
  links.push(link);
  generatedUniqueLinksByFoodId.set(link.foodId, links);
}
if (generatedUniqueLinksByFoodId.size !== 123) {
  errors.push(`Generated unique links should cover 123 foods, got ${generatedUniqueLinksByFoodId.size}.`);
}
const moveRewardReferenceBreaks = [];
const foodsWithInvalidRewardCount = [];
const foodsWithInvalidLevels = [];
const foodsWithDuplicateLevels = [];
const foodsWithDuplicateRewardMoveIds = [];
const foodsWithExclusiveMismatch = [];
const foodsWithOnlyMoveRewards = [];
const foodsWithOnlyStatRewards = [];
const invalidStatBonusRewards = [];

let totalMoveRewards = 0;
let totalStatRewards = 0;

for (const food of foodCatalog) {
  const rewards = food.levelRewards ?? [];
  if (rewards.length !== 7) {
    foodsWithInvalidRewardCount.push(`${food.id}:${rewards.length}`);
  }

  const levels = rewards.map((reward) => reward.level).sort((a, b) => a - b);
  if (levels.join(",") !== rewardLevelKey) {
    foodsWithInvalidLevels.push(`${food.id}:${levels.join(",")}`);
  }

  const duplicatedLevels = duplicates(rewards.map((reward) => reward.level));
  if (duplicatedLevels.length > 0) {
    foodsWithDuplicateLevels.push(`${food.id}:${duplicatedLevels.join(",")}`);
  }

  const moveRewards = rewards.filter((reward) => reward.kind === "move");
  const statRewards = rewards.filter((reward) => reward.kind === "statBonus");
  totalMoveRewards += moveRewards.length;
  totalStatRewards += statRewards.length;

  if (moveRewards.length === 7) foodsWithOnlyMoveRewards.push(food.id);
  if (statRewards.length === 7) foodsWithOnlyStatRewards.push(food.id);

  const duplicatedRewardMoveIds = duplicates(moveRewards.map((reward) => reward.moveId));
  if (duplicatedRewardMoveIds.length > 0) {
    foodsWithDuplicateRewardMoveIds.push(`${food.id}:${duplicatedRewardMoveIds.join(",")}`);
  }

  const exclusiveMoveRewards = moveRewards.filter((reward) => reward.isExclusive);
  if (exclusiveMoveRewards.length !== food.exclusiveMoveCount) {
    foodsWithExclusiveMismatch.push(
      `${food.id}: expected ${food.exclusiveMoveCount}, got ${exclusiveMoveRewards.length}`,
    );
  }
  const generatedLinks = generatedUniqueLinksByFoodId.get(food.id) ?? [];
  if (generatedLinks.length !== food.exclusiveMoveCount) {
    errors.push(`Generated unique link count mismatch: ${food.id}: expected ${food.exclusiveMoveCount}, got ${generatedLinks.length}`);
  }
  const exclusiveRewardIds = exclusiveMoveRewards.map((reward) => reward.moveId).sort();
  const generatedLinkMoveIds = generatedLinks.map((link) => link.moveId).sort();
  if (exclusiveRewardIds.join(",") !== generatedLinkMoveIds.join(",")) {
    errors.push(`Food unique reward ids should match generated unique links: ${food.id}`);
  }

  for (const reward of moveRewards) {
    const move = movesById.get(reward.moveId);
    if (!move) {
      moveRewardReferenceBreaks.push(`${food.id}:${reward.moveId}`);
      continue;
    }
    if (reward.isExclusive && move.isExclusive !== true) {
      errors.push(`Exclusive reward move definition is not exclusive: ${food.id}:${reward.moveId}`);
    }
    if (!reward.isExclusive && move.isExclusive !== false) {
      errors.push(`Common reward move definition is exclusive: ${food.id}:${reward.moveId}`);
    }
  }

  for (const reward of statRewards) {
    const bonusEntries = Object.entries(reward.bonuses);
    if (bonusEntries.length === 0) {
      invalidStatBonusRewards.push(`${food.id}:Lv${reward.level}: empty bonuses`);
    }
    for (const [stat, value] of bonusEntries) {
      if (!statKeys.has(stat)) {
        invalidStatBonusRewards.push(`${food.id}:Lv${reward.level}: unknown stat ${stat}`);
      }
      if (typeof value !== "number" || value <= 0) {
        invalidStatBonusRewards.push(`${food.id}:Lv${reward.level}: ${stat} must be greater than 0`);
      }
    }
  }
}

for (const item of foodsWithInvalidRewardCount) errors.push(`Invalid levelRewards count: ${item}`);
for (const item of foodsWithInvalidLevels) errors.push(`Invalid levelReward levels: ${item}`);
for (const item of foodsWithDuplicateLevels) errors.push(`Duplicate levelReward level in food: ${item}`);
for (const item of foodsWithDuplicateRewardMoveIds) errors.push(`Duplicate reward MoveId in food: ${item}`);
for (const item of foodsWithExclusiveMismatch) errors.push(`exclusiveMoveCount mismatch: ${item}`);
for (const item of moveRewardReferenceBreaks) errors.push(`Reward MoveId not found: ${item}`);
for (const item of invalidStatBonusRewards) errors.push(`Invalid statBonus reward: ${item}`);
for (const foodId of foodsWithOnlyMoveRewards) warnings.push(`Food has only move rewards: ${foodId}`);
for (const foodId of foodsWithOnlyStatRewards) warnings.push(`Food has only statBonus rewards: ${foodId}`);

for (const move of moveDefinitions) {
  if (!foodSystemValues.has(move.system)) {
    errors.push(`Invalid FoodSystem in move ${move.id}: ${move.system}`);
  }
  if (!moveAttributeValues.has(move.attribute)) {
    errors.push(`Invalid attribute in move ${move.id}: ${move.attribute}`);
  }
  if (move.accuracy < 0 || move.accuracy > 100) {
    errors.push(`Move accuracy out of range: ${move.id}:${move.accuracy}`);
  }
  if (move.spCost < 0) {
    errors.push(`Move spCost below zero: ${move.id}:${move.spCost}`);
  }
  const effectProducesDamage = (effect) => {
    if (effect.type === "damage" || effect.type === "multiHit") return true;
    if (effect.type === "conditional") {
      return [effect.effects, effect.whenTrue, effect.whenFalse].some((effects) =>
        effects?.some(effectProducesDamage),
      );
    }
    if (effect.type === "randomChoice") return effect.choices.some((choice) => choice.some(effectProducesDamage));
    if (effect.type === "randomPick") return effect.pool.some((choice) => choice.some(effectProducesDamage));
    return false;
  };
  const effectProducesHealHp = (effect) => {
    if (effect.type === "healHp" || effect.type === "hpRecovery") return true;
    if (effect.type === "conditional") {
      return [effect.effects, effect.whenTrue, effect.whenFalse].some((effects) =>
        effects?.some(effectProducesHealHp),
      );
    }
    if (effect.type === "randomChoice") return effect.choices.some((choice) => choice.some(effectProducesHealHp));
    if (effect.type === "randomPick") return effect.pool.some((choice) => choice.some(effectProducesHealHp));
    return false;
  };
  const hasDamageEffect = move.effects.some(effectProducesDamage);
  const hasHealHpEffect = move.effects.some(effectProducesHealHp);
  if (move.role === "attack") {
    if (!("damageMultiplier" in move) && !hasDamageEffect) {
      errors.push(`Attack move without damage effect: ${move.id}`);
    }
    if ("heal" in move) errors.push(`Attack move must not have heal: ${move.id}`);
  } else {
    if ("damageMultiplier" in move) errors.push(`Non-attack move has damageMultiplier: ${move.id}`);
  }
  if (move.role === "heal") {
    if (!("heal" in move) && !hasHealHpEffect) errors.push(`Heal move without heal effect: ${move.id}`);
  } else if ("heal" in move) {
    errors.push(`Non-heal move has heal: ${move.id}`);
  }
  for (const effect of move.effects) {
    if ("durationTurns" in effect && effect.type !== "damageReduction" && (effect.durationTurns < 3 || effect.durationTurns > 6)) {
      errors.push(`Effect durationTurns out of range: ${move.id}:${effect.durationTurns}`);
    }
  }
  if (move.isExclusive) {
    if (!move.id.startsWith("move_exclusive_")) {
      errors.push(`Exclusive move id should use exclusive prefix: ${move.id}`);
    }
  } else if (move.id.startsWith("move_exclusive_")) {
    errors.push(`Common move id uses exclusive prefix: ${move.id}`);
  }
}

const commonMoveDefinitions = moveDefinitions.filter((move) => !move.isExclusive);
const exclusiveMoveDefinitions = moveDefinitions.filter((move) => move.isExclusive);
const commonMoveCountsBySystem = Object.fromEntries([...foodSystemValues].map((system) => [system, 0]));
for (const move of commonMoveDefinitions) {
  commonMoveCountsBySystem[move.system] += 1;
}

console.log("Move and level reward master validation report");
console.log("");
console.log(`Move definitions: ${moveDefinitions.length}`);
console.log(`Common moves: ${commonMoveDefinitions.length}`);
console.log(`Exclusive moves: ${exclusiveMoveDefinitions.length}`);
console.log(`Move rewards: ${totalMoveRewards}`);
console.log(`Stat bonus rewards: ${totalStatRewards}`);
console.log("");
for (const system of foodSystemValues) {
  console.log(`${system} common moves: ${commonMoveCountsBySystem[system]}`);
}
console.log("");
console.log(`Foods without 7 level rewards: ${foodsWithInvalidRewardCount.length}`);
console.log(`Foods with invalid reward levels: ${foodsWithInvalidLevels.length}`);
console.log(`Foods with duplicate reward levels: ${foodsWithDuplicateLevels.length}`);
console.log(`Foods with exclusive mismatch: ${foodsWithExclusiveMismatch.length}`);
console.log(`Reward MoveId reference breaks: ${moveRewardReferenceBreaks.length}`);
console.log(`Invalid statBonus rewards: ${invalidStatBonusRewards.length}`);
console.log(`Duplicate MoveId: ${duplicateMoveIds.length}`);
console.log(`Foods with only move rewards: ${foodsWithOnlyMoveRewards.length}`);
console.log(`Foods with only statBonus rewards: ${foodsWithOnlyStatRewards.length}`);

if (warnings.length > 0) {
  console.log("");
  console.log("Warnings:");
  for (const warning of warnings) console.log(`- ${warning}`);
}

if (errors.length > 0) {
  console.error("");
  console.error("Validation failed");
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}

console.log("");
console.log("Move and level reward master validation passed.");
