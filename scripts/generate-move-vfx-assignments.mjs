import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const outputPath = "features/battle-vfx/data/generated/moveVfxAssignments.json";

const commonMoves = JSON.parse(readFileSync(join(root, "features/battle/data/generated/commonMoves.json"), "utf8")).moves ?? [];
const uniqueMoves = JSON.parse(readFileSync(join(root, "features/battle/data/generated/uniqueMoves.json"), "utf8")).moves ?? [];
const vfxRegistry = JSON.parse(readFileSync(join(root, "features/battle-vfx/data/generated/battleVfxRegistry.json"), "utf8"));
const vfxDefinitions = vfxRegistry.definitions ?? [];

const byCategory = new Map();
for (const definition of vfxDefinitions) {
  const definitions = byCategory.get(definition.category) ?? [];
  definitions.push(definition);
  byCategory.set(definition.category, definitions);
}

for (const definitions of byCategory.values()) {
  definitions.sort((left, right) => left.id.localeCompare(right.id, undefined, { numeric: true, sensitivity: "base" }));
}

const firstByCategory = (...categories) => {
  for (const category of categories) {
    const definition = byCategory.get(category)?.[0];
    if (definition) return definition;
  }
  return undefined;
};

const findByIdPart = (...parts) =>
  vfxDefinitions.find((definition) => parts.every((part) => definition.id.includes(part)));

const catalog = {
  smallHit: findByIdPart("smallhit") ?? firstByCategory("hit"),
  mediumHit: findByIdPart("impact") ?? firstByCategory("hit"),
  strongHit: findByIdPart("bighit") ?? firstByCategory("explosion", "hit"),
  explosion: firstByCategory("explosion", "magic", "hit"),
  fire: findByIdPart("juice_box_fire") ?? firstByCategory("fire", "explosion"),
  water: findByIdPart("juice_box_water") ?? firstByCategory("water", "magic"),
  earth: findByIdPart("juice_box_earth") ?? firstByCategory("earth", "magic"),
  wind: findByIdPart("juice_box_wind") ?? firstByCategory("wind", "magic"),
  heal: findByIdPart("juice_box_heart") ?? firstByCategory("heal", "buff", "magic"),
  buff: findByIdPart("charged") ?? firstByCategory("buff", "magic"),
  debuff: firstByCategory("debuff", "magic", "other"),
  barrier: firstByCategory("barrier", "buff", "magic"),
  magic: firstByCategory("magic", "other"),
};

const targetAnchor = (move, fallback = "target") => {
  if (move.target === "allEnemies" || move.target === "allAllies") return "screen";
  if (move.target === "self") return "user";
  return fallback;
};

const flattenEffects = (effects) => {
  const flattened = [];
  for (const effect of effects ?? []) {
    flattened.push(effect);
    if (effect.effects) flattened.push(...flattenEffects(effect.effects));
    if (effect.whenTrue) flattened.push(...flattenEffects(effect.whenTrue));
    if (effect.whenFalse) flattened.push(...flattenEffects(effect.whenFalse));
    if (effect.choices) {
      for (const choice of effect.choices) flattened.push(...flattenEffects(choice));
    }
    if (effect.pool) {
      for (const choice of effect.pool) flattened.push(...flattenEffects(choice));
    }
    if (effect.damage) flattened.push(effect.damage);
  }
  return flattened;
};

const maxDamageMultiplier = (move) => {
  const damageEffects = flattenEffects(move.effects).filter((effect) => effect.type === "damage");
  return damageEffects.reduce((max, effect) => Math.max(max, Number(effect.multiplier) || 0), 0);
};

const pickDamageVfx = (move) => {
  if (move.attribute === "heat") return catalog.fire;
  if (move.attribute === "cold") return catalog.water;
  if (move.attribute === "grass") return move.system === "vegetable" ? catalog.earth : catalog.wind ?? catalog.earth;
  const multiplier = maxDamageMultiplier(move);
  if (move.target === "allEnemies" || multiplier >= 3.5) return catalog.explosion ?? catalog.strongHit;
  if (multiplier >= 2) return catalog.strongHit ?? catalog.mediumHit;
  return catalog.mediumHit ?? catalog.smallHit;
};

const addBinding = (bindings, definition, trigger, anchor) => {
  if (!definition) return;
  const next = {
    visualEffectId: definition.id,
    trigger,
    anchor,
  };
  if (
    bindings.some(
      (binding) =>
        binding.visualEffectId === next.visualEffectId &&
        binding.trigger === next.trigger &&
        binding.anchor === next.anchor,
    )
  ) {
    return;
  }
  bindings.push(next);
};

const createBindings = (move) => {
  const effects = flattenEffects(move.effects);
  const bindings = [];
  const hasDamage = effects.some((effect) => effect.type === "damage" || effect.type === "multiHit");
  const hasHeal = effects.some((effect) =>
    ["healHp", "healSp", "regeneration", "drain", "hpRecovery", "spRecovery"].includes(effect.type),
  );
  const hasBarrier = effects.some((effect) => effect.type === "barrier");
  const hasRevive = effects.some((effect) => effect.type === "revive");
  const hasBuff = effects.some((effect) => {
    if (effect.type === "statStage") return effect.stages > 0 || effect.mode === "setToMax";
    if (effect.type === "evasionModifier") return effect.evasionChance > 0;
    return ["nextAttackBoost", "nextAccuracyBoost", "copyBuffs", "changeAttribute"].includes(effect.type);
  });
  const hasDebuff = effects.some((effect) => {
    if (effect.type === "statStage") return effect.stages < 0;
    if (effect.type === "accuracyModifier" || effect.type === "removeBuff") return true;
    return effect.type === "evasionModifier" && effect.evasionChance < 0;
  });

  if (hasDamage) addBinding(bindings, pickDamageVfx(move), "hit", targetAnchor(move, "target"));
  if (hasHeal) addBinding(bindings, catalog.heal, "heal", move.target === "allAllies" ? "screen" : "user");
  if (hasBarrier) addBinding(bindings, catalog.barrier, "barrier", move.target === "allAllies" ? "screen" : "user");
  if (hasRevive) addBinding(bindings, catalog.heal ?? catalog.magic, "revive", targetAnchor(move, "target"));
  if (hasBuff) addBinding(bindings, catalog.buff, "buff", move.target === "allAllies" ? "screen" : "user");
  if (hasDebuff) addBinding(bindings, catalog.debuff, "debuff", move.target === "allEnemies" ? "screen" : "target");

  if (bindings.length < 1 && move.role === "support") addBinding(bindings, catalog.magic, "moveUsed", "user");
  return bindings;
};

const assignments = {};
const stats = {
  total: 0,
  common: { total: commonMoves.length, assigned: 0, unassigned: 0, multipleBindings: 0 },
  unique: { total: uniqueMoves.length, assigned: 0, unassigned: 0, multipleBindings: 0 },
};

const processMoves = (moves, group) => {
  for (const move of moves) {
    const bindings = createBindings(move);
    assignments[move.id] = bindings;
    stats.total += 1;
    if (bindings.length > 0) stats[group].assigned += 1;
    else stats[group].unassigned += 1;
    if (bindings.length > 1) stats[group].multipleBindings += 1;
  }
};

processMoves(commonMoves, "common");
processMoves(uniqueMoves, "unique");

const assignedCount = stats.common.assigned + stats.unique.assigned;
const unassignedCount = stats.common.unassigned + stats.unique.unassigned;
const multipleBindingsCount = stats.common.multipleBindings + stats.unique.multipleBindings;

const output = {
  notice: "AUTO-GENERATED - DO NOT EDIT. Run npm run generate:move-vfx.",
  source: {
    commonMoves: "features/battle/data/generated/commonMoves.json",
    uniqueMoves: "features/battle/data/generated/uniqueMoves.json",
    battleVfxRegistry: "features/battle-vfx/data/generated/battleVfxRegistry.json",
  },
  totalMoveCount: stats.total,
  assignedCount,
  unassignedCount,
  multipleBindingsCount,
  common: stats.common,
  unique: stats.unique,
  assignments,
};

writeFileSync(join(root, outputPath), `${JSON.stringify(output, null, 2)}\n`, "utf8");
console.log(
  `Generated VFX assignments for ${stats.total} moves: ${assignedCount} assigned, ${unassignedCount} unassigned, ${multipleBindingsCount} multiple-binding.`,
);
