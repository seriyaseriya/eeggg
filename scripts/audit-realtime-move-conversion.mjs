import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const root = process.cwd();

const readJson = (relativePath) => JSON.parse(readFileSync(resolve(root, relativePath), "utf8"));

const generatedCommonMoves = readJson("features/battle/data/generated/commonMoves.json");
const generatedUniqueMoves = readJson("features/battle/data/generated/uniqueMoves.json");

const moves = [
  ...(generatedCommonMoves.moves ?? []).map((move) => ({ ...move, source: "common" })),
  ...(generatedUniqueMoves.moves ?? []).map((move) => ({ ...move, source: "unique" })),
];

const increment = (map, key, amount = 1) => {
  map.set(key, (map.get(key) ?? 0) + amount);
};

const sortRecord = (map) =>
  Object.fromEntries([...map.entries()].sort(([left], [right]) => String(left).localeCompare(String(right))));

const collectEffects = (effects, visitor, path = []) => {
  for (const [index, effect] of (effects ?? []).entries()) {
    visitor(effect, [...path, index]);
    if (effect.effects) collectEffects(effect.effects, visitor, [...path, index, "effects"]);
    if (effect.whenTrue) collectEffects(effect.whenTrue, visitor, [...path, index, "whenTrue"]);
    if (effect.whenFalse) collectEffects(effect.whenFalse, visitor, [...path, index, "whenFalse"]);
    if (effect.choices) {
      for (const [choiceIndex, choice] of effect.choices.entries()) {
        collectEffects(choice, visitor, [...path, index, "choices", choiceIndex]);
      }
    }
    if (effect.pool) {
      for (const [poolIndex, choice] of effect.pool.entries()) {
        collectEffects(choice, visitor, [...path, index, "pool", poolIndex]);
      }
    }
    if (effect.damage) visitor({ ...effect.damage, nestedIn: effect.type }, [...path, index, "damage"]);
  }
};

const effectTypeCounts = new Map();
const targetCounts = new Map();
const roleCounts = new Map();
const attributeCounts = new Map();
const triggerCounts = new Map();
const conditionCounts = new Map();
const durationTurnEffectCounts = new Map();
const durationTurnValueCounts = new Map();
const damageReductionValues = new Map();
const topLevelMechanicCounts = new Map();
const mechanicMoveIds = new Map();
const moveSourceById = new Map(moves.map((move) => [move.id, move.source]));

const markMoveMechanic = (move, mechanic) => {
  increment(topLevelMechanicCounts, mechanic);
  if (!mechanicMoveIds.has(mechanic)) mechanicMoveIds.set(mechanic, new Set());
  mechanicMoveIds.get(mechanic).add(move.id);
};

const spCosts = [];
const spCostBands = new Map([
  ["0", 0],
  ["1-3", 0],
  ["4-6", 0],
  ["7-9", 0],
  ["10-12", 0],
  ["13+", 0],
]);

const effectMoveIds = new Map();
const targetMoveIds = new Map();

const addMoveSet = (map, key, moveId) => {
  if (!map.has(key)) map.set(key, new Set());
  map.get(key).add(moveId);
};

for (const move of moves) {
  increment(roleCounts, move.role);
  increment(attributeCounts, move.attribute);
  increment(targetCounts, move.target);
  addMoveSet(targetMoveIds, move.target, move.id);

  spCosts.push(move.spCost);
  if (move.spCost === 0) increment(spCostBands, "0");
  else if (move.spCost <= 3) increment(spCostBands, "1-3");
  else if (move.spCost <= 6) increment(spCostBands, "4-6");
  else if (move.spCost <= 9) increment(spCostBands, "7-9");
  else if (move.spCost <= 12) increment(spCostBands, "10-12");
  else increment(spCostBands, "13+");

  if (move.guaranteedHit) markMoveMechanic(move, "guaranteedHit");
  if (move.oncePerBattle) markMoveMechanic(move, "oncePerBattle");
  if (move.cooldownTurns !== undefined) markMoveMechanic(move, "cooldownTurns");
  if (move.usageScaling !== undefined) markMoveMechanic(move, "usageScaling");
  if (move.priority !== undefined && move.priority !== 0) markMoveMechanic(move, "priority");
  if (move.damageMultiplier !== undefined) markMoveMechanic(move, "legacyDamageMultiplier");
  if (move.heal !== undefined) markMoveMechanic(move, "legacyHeal");

  collectEffects(move.effects, (effect) => {
    increment(effectTypeCounts, effect.type);
    addMoveSet(effectMoveIds, effect.type, move.id);
    if (effect.target !== undefined) {
      increment(targetCounts, `effect:${effect.target}`);
      addMoveSet(targetMoveIds, `effect:${effect.target}`, move.id);
    }
    if (effect.trigger !== undefined) {
      increment(triggerCounts, effect.trigger);
      markMoveMechanic(move, `trigger:${effect.trigger}`);
    }
    if (effect.chance !== undefined) markMoveMechanic(move, "chance");
    if (effect.durationTurns !== undefined) {
      increment(durationTurnEffectCounts, effect.type);
      increment(durationTurnValueCounts, String(effect.durationTurns));
      markMoveMechanic(move, "durationTurns");
    }
    if (effect.type === "damageReduction") {
      increment(damageReductionValues, String(effect.ratio));
    }
    if (effect.defenseIgnoreRatio !== undefined) markMoveMechanic(move, "defenseIgnoreRatio");
    if (effect.ignorePositiveDefenseStages !== undefined) markMoveMechanic(move, "ignorePositiveDefenseStages");
    if (effect.ignoreAllPositiveDefenseStages !== undefined) markMoveMechanic(move, "ignoreAllPositiveDefenseStages");
    if (effect.condition !== undefined) {
      increment(conditionCounts, effect.condition.type);
      markMoveMechanic(move, `condition:${effect.condition.type}`);
    }
    if (effect.reactiveTrigger !== undefined) markMoveMechanic(move, `reactive:${effect.reactiveTrigger}`);
    if (effect.mode === "setToMax") markMoveMechanic(move, "statStage:setToMax");
  });
}

const sortedSp = [...spCosts].sort((left, right) => left - right);
const meanSp = spCosts.reduce((total, cost) => total + cost, 0) / Math.max(1, spCosts.length);
const medianSp =
  sortedSp.length % 2 === 1
    ? sortedSp[(sortedSp.length - 1) / 2]
    : (sortedSp[sortedSp.length / 2 - 1] + sortedSp[sortedSp.length / 2]) / 2;

const countMovesWithAnyEffect = (effectTypes) => {
  const ids = new Set();
  for (const effectType of effectTypes) {
    for (const id of effectMoveIds.get(effectType) ?? []) ids.add(id);
  }
  return ids.size;
};

const countMovesWithAnyMechanic = (mechanics) => {
  const ids = new Set();
  for (const mechanic of mechanics) {
    for (const id of mechanicMoveIds.get(mechanic) ?? []) ids.add(id);
  }
  return ids.size;
};

const problematicMechanics = [
  "cooldownTurns",
  "priority",
  "condition:actedBeforeTarget",
  "condition:notHitThisTurn",
];
const secondsMechanics = [
  "durationTurns",
  "cooldownTurns",
  "priority",
];
const autoUseMechanics = [
  "healHp",
  "healSp",
  "spRecovery",
  "hpRecovery",
  "cleanse",
  "removeBuff",
  "revive",
  "barrier",
  "regeneration",
  "copyBuffs",
];

const summary = {
  totalMoves: moves.length,
  commonMoves: moves.filter((move) => move.source === "common").length,
  uniqueMoves: moves.filter((move) => move.source === "unique").length,
  metadataCounts: {
    generatedCommonParsedCount: generatedCommonMoves.parsedCount,
    generatedUniqueMoveCount: generatedUniqueMoves.uniqueMoveCount,
  },
  roles: sortRecord(roleCounts),
  attributes: sortRecord(attributeCounts),
  targets: sortRecord(targetCounts),
  effectTypes: sortRecord(effectTypeCounts),
  triggers: sortRecord(triggerCounts),
  conditions: sortRecord(conditionCounts),
  mechanicsByMoveCount: Object.fromEntries(
    [...mechanicMoveIds.entries()]
      .map(([mechanic, ids]) => [mechanic, ids.size])
      .sort(([left], [right]) => String(left).localeCompare(String(right))),
  ),
  durationTurns: {
    byEffectType: sortRecord(durationTurnEffectCounts),
    byValue: sortRecord(durationTurnValueCounts),
    unsupportedValues: [...durationTurnValueCounts.keys()]
      .filter((value) => value !== "1" && value !== "3")
      .sort((left, right) => Number(left) - Number(right)),
  },
  cooldownTurnsMoves: moves
    .filter((move) => move.cooldownTurns !== undefined)
    .map((move) => ({
      id: move.id,
      name: move.name,
      source: move.source,
      cooldownTurns: move.cooldownTurns,
      spCost: move.spCost,
      role: move.role,
      target: move.target,
      effects: [...new Set((move.effects ?? []).map((effect) => effect.type))],
    })),
  priorityMoves: moves
    .filter((move) => move.priority !== undefined && move.priority !== 0)
    .map((move) => ({
      id: move.id,
      name: move.name,
      source: move.source,
      priority: move.priority,
      spCost: move.spCost,
      role: move.role,
      target: move.target,
      effects: [...new Set((move.effects ?? []).map((effect) => effect.type))],
    })),
  damageReduction: {
    values: sortRecord(damageReductionValues),
  },
  spCost: {
    min: sortedSp[0],
    max: sortedSp.at(-1),
    mean: Number(meanSp.toFixed(2)),
    median: medianSp,
    bands: sortRecord(spCostBands),
  },
  healingCounts: {
    hpHealMoves: countMovesWithAnyEffect(["healHp", "hpRecovery"]),
    spHealMoves: countMovesWithAnyEffect(["healSp", "spRecovery"]),
    drainMoves: countMovesWithAnyEffect(["drain"]),
    reviveMoves: countMovesWithAnyEffect(["revive"]),
    regenerationMoves: countMovesWithAnyEffect(["regeneration"]),
  },
  conversionEstimate: {
    containsTurnDependentMechanic: countMovesWithAnyMechanic(problematicMechanics),
    containsSecondsConversionMechanic: countMovesWithAnyMechanic(secondsMechanics),
    containsAutoUseSensitiveMechanic: countMovesWithAnyEffect(autoUseMechanics),
    simpleInstantCandidate: moves.filter((move) => {
      let hasUnsupported = false;
      collectEffects(move.effects, (effect) => {
        if (
          ![
            "damage",
            "healHp",
            "healSp",
            "drain",
            "recoil",
            "revive",
          ].includes(effect.type)
        ) {
          hasUnsupported = true;
        }
        if (effect.durationTurns !== undefined || effect.condition !== undefined) hasUnsupported = true;
      });
      return !hasUnsupported && !move.cooldownTurns && !move.priority && !move.oncePerBattle && !move.usageScaling;
    }).length,
  },
  sourceBreakdownByMechanic: Object.fromEntries(
    [...mechanicMoveIds.entries()]
      .map(([mechanic, ids]) => {
        const common = [...ids].filter((id) => moveSourceById.get(id) === "common").length;
        const unique = ids.size - common;
        return [mechanic, { common, unique, total: ids.size }];
      })
      .sort(([left], [right]) => String(left).localeCompare(String(right))),
  ),
  targetMoveCounts: Object.fromEntries(
    [...targetMoveIds.entries()]
      .map(([target, ids]) => [target, ids.size])
      .sort(([left], [right]) => String(left).localeCompare(String(right))),
  ),
};

console.log(JSON.stringify(summary, null, 2));
