import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const masterPath = path.join(repoRoot, "docs/battle/UNIQUE_SKILL_MASTER.md");
const oldUniquePath = path.join(repoRoot, "features/battle/data/generated/uniqueMoves.json");
const outPath = path.join(repoRoot, "features/skills/data/generated/uniqueSkills.json");

const rankByHeading = new Map([
  ["## 3.1 基本", { rank: "basic", label: "基本", expected: 31 }],
  ["## 3.2 人気", { rank: "popular", label: "人気", expected: 53 }],
  ["## 3.3 高級", { rank: "premium", label: "高級", expected: 27 }],
  ["## 3.4 黄金", { rank: "golden", label: "黄金", expected: 18 }],
  ["## 3.5 黄金上層", { rank: "goldenUpper", label: "黄金上層", expected: 6 }],
]);

const foodGroups = new Map([
  ["パン", "bread"],
  ["ご飯", "rice"],
  ["麺", "noodle"],
  ["肉", "meat"],
  ["魚介", "seafood"],
  ["野菜", "vegetable"],
  ["乳製品", "dairy"],
  ["タマゴ", "egg"],
  ["スイーツ", "sweet"],
  ["なし", "none"],
  ["系統なし", "none"],
]);

const categoryTags = [
  ["通常攻撃", "normalAttack"],
  ["Heavy", "heavy"],
  ["Finisher", "finisher"],
  ["回復", "heal"],
  ["Heal", "heal"],
  ["Revive", "heal"],
  ["Barrier", "barrier"],
  ["防御", "barrier"],
  ["Buff", "buff"],
  ["Debuff", "debuff"],
  ["Heat", "temperature"],
  ["Cold", "temperature"],
  ["Freeze", "temperature"],
  ["Shock", "temperature"],
  ["Seed", "seed"],
  ["Harvest", "seed"],
  ["MultiHit", "multiHit"],
  ["7Hit", "multiHit"],
  ["Risk", "risk"],
  ["HP cost", "risk"],
];

const clean = (value) => value
  .replace(/`/g, "")
  .replace(/\*\*/g, "")
  .replace(/<br\s*\/?>/gi, " ")
  .trim();

const normalizeNameKey = (value) => clean(value)
  .normalize("NFKC")
  .replace(/[ー－―‐-]/g, "ー");

const splitMarkdownCells = (line) =>
  line
    .replace(/\\\|/g, "%%UNIQUE_SKILL_ESCAPED_PIPE%%")
    .split("|")
    .slice(1, -1)
    .map((cell) => clean(cell).replace(/%%UNIQUE_SKILL_ESCAPED_PIPE%%/g, "|"));

const parseNumber = (value) => {
  const match = `${value ?? ""}`.match(/-?\d+(?:\.\d+)?/);
  return match ? Number(match[0]) : undefined;
};

const normalizeSpCost = (spText) => {
  if (/allCurrent/i.test(spText)) return { spCostMode: "allCurrent" };
  const spCost = parseNumber(spText);
  return { spCostMode: "fixed", spCost: spCost ?? 0 };
};

const getRank = (line) => {
  for (const [heading, rank] of rankByHeading) {
    if (line.startsWith(heading)) return { ...rank };
  }
  return undefined;
};

const getTags = (category, effect) => {
  const haystack = `${category} ${effect}`;
  const tags = new Set();
  for (const [needle, tag] of categoryTags) {
    if (haystack.includes(needle)) tags.add(tag);
  }
  if (tags.size < 1) tags.add("normalAttack");
  return { primaryCategory: [...tags][0], tags: [...tags] };
};

const getTargetQuery = (targetText, effectText) => {
  const text = `${targetText} ${effectText}`;
  if (targetText.includes("敵全体")) return { rule: "allEnemies" };
  if (targetText.includes("味方全体")) return { rule: "allAllies" };
  if (targetText.includes("自身")) return { rule: "self" };
  if (targetText.includes("気絶")) return { rule: "randomKnockedOutAlly", filter: { knockedOut: true } };
  if (targetText.includes("自身以外") || targetText.includes("他の味方")) return { rule: "randomOtherAlly", filter: { living: true, excludeSelf: true } };
  if (targetText.includes("HP割合が最も低い味方") || targetText.includes("HP割合最低の生存味方") || targetText.includes("HP最低味方")) {
    return { rule: "randomAlly", filter: { living: true }, priority: "lowestHpRatio" };
  }
  if (targetText.includes("HP割合が最も高い敵") || targetText.includes("HP割合最高の敵")) {
    return { rule: "randomEnemy", filter: { living: true }, priority: "highestHpRatio" };
  }
  if (targetText.includes("Barrier") && targetText.includes("低い味方")) {
    return { rule: "randomAlly", filter: { living: true }, priority: "lowestBarrierRatio" };
  }
  if (targetText.includes("Barrierを持つ敵")) return { rule: "randomEnemy", filter: { living: true, hasBarrier: true } };
  if (targetText.includes("Heatが最も高い") || targetText.includes("Heat最大")) {
    return { rule: "randomEnemy", filter: { living: true, minHeatLevel: 1 }, priority: "highestHeatLevel" };
  }
  if (targetText.includes("Temperature") || targetText.includes("Coldが最も深い")) {
    return { rule: "randomEnemy", filter: { living: true }, priority: "highestAbsTemperature" };
  }
  if (targetText.includes("Debuff")) return { rule: "randomEnemy", filter: { living: true, hasDebuff: true }, priority: "highestDebuffCount" };
  if (targetText.includes("Freeze中")) return { rule: "randomEnemy", filter: { living: true, frozen: true } };
  if (targetText.includes("Seed")) return { rule: "randomEnemy", filter: { living: true, minSeedCount: parseNumber(targetText) ?? 1 } };
  if (text.includes("味方")) return { rule: "randomAlly", filter: { living: true } };
  return { rule: "randomEnemy", filter: { living: true } };
};

const getAutoUseCondition = (targetText, effectText) => {
  const text = `${targetText} ${effectText}`;
  const conditions = [];
  const hpMatch = text.match(/HP(\d+)%以下/);
  if (hpMatch && text.includes("自身")) conditions.push({ type: "selfHpRatioAtMost", ratio: Number(hpMatch[1]) / 100 });
  const spMatch = text.match(/SP(\d+)%以下/);
  if (spMatch && text.includes("自身")) conditions.push({ type: "selfSpRatioAtMost", ratio: Number(spMatch[1]) / 100 });
  if (text.includes("負傷") || text.includes("HP回復") || text.includes("Heal")) {
    conditions.push({ type: "woundedAllyCountAtLeast", count: 1 });
  }
  if (text.includes("気絶味方") || text.includes("気絶している味方")) {
    conditions.push({ type: "validTargetCountAtLeast", count: 1 });
  }
  if (text.includes("Seed 3") || text.includes("Seed3") || text.includes("Seedを")) {
    conditions.push({ type: "validTargetCountAtLeast", count: 1 });
  }
  if (text.includes("Heat 3以上") || text.includes("Heat3以上")) {
    conditions.push({ type: "validTargetCountAtLeast", count: 1 });
  }
  return conditions;
};

const effectRuntimeText = (text) => ({ type: "runtimeText", text });

const parseEffects = (text, category) => {
  const effects = [];
  const multi = text.match(/(\d+(?:\.\d+)?)倍.*?(\d+)Hit|(\d+)皿(\d+)Hit/);
  const damage = text.match(/(\d+(?:\.\d+)?)倍Damage/);
  if (multi) {
    effects.push({
      type: "multiHitDamage",
      multiplier: Number(multi[1] ?? 1),
      hitCount: Number(multi[2] ?? multi[4]),
    });
  } else if (damage) {
    effects.push({ type: "damage", multiplier: Number(damage[1]) });
  }

  for (const heat of text.matchAll(/Heat\s*\+?(\d+)/g)) effects.push({ type: "temperature", delta: Number(heat[1]) });
  for (const cold of text.matchAll(/Cold\s*\+?(\d+)/g)) effects.push({ type: "temperature", delta: -Number(cold[1]) });
  if (text.includes("Heat+3→Cold+3") || text.includes("Heat+3→Cold+3を連続")) {
    effects.push({ type: "temperature", delta: 3 });
    effects.push({ type: "temperature", delta: -3 });
  }
  const seed = text.match(/Seed\s*\+?(\d+)/);
  if (seed) effects.push({ type: "seed", count: Number(seed[1]) });

  const hpHeal = text.match(/(?:最大HP)?(\d+(?:\.\d+)?)%回復|HP(\d+(?:\.\d+)?)%回復/);
  if (hpHeal) effects.push({ type: "healHp", hpRatio: Number(hpHeal[1] ?? hpHeal[2]) / 100 });
  const spHeal = text.match(/SP(?:を)?(?:最大SP)?(\d+(?:\.\d+)?)%回復|SP\+(\d+(?:\.\d+)?)/);
  if (spHeal) effects.push({ type: "healSp", spRatio: spHeal[1] ? Number(spHeal[1]) / 100 : undefined, flat: spHeal[2] ? Number(spHeal[2]) : undefined });
  const barrier = text.match(/最大HP(\d+(?:\.\d+)?)%Barrier|最大HPの?(\d+(?:\.\d+)?)%Barrier/);
  if (barrier) effects.push({ type: "barrier", hpRatio: Number(barrier[1] ?? barrier[2]) / 100 });
  const overhealBarrier = text.match(/Overheal(?:は|を|量)?(?:の)?(\d+(?:\.\d+)?)%Barrier|Overheal(\d+(?:\.\d+)?)%Barrier/);
  if (overhealBarrier) effects.push({ type: "barrier", overhealRatio: Number(overhealBarrier[1] ?? overhealBarrier[2]) / 100 });
  const reduction = text.match(/Damage Reduction\+?(\d+(?:\.\d+)?)%|Damage Taken-(\d+(?:\.\d+)?)%/);
  if (reduction) effects.push({ type: "damageReduction", ratio: Number(reduction[1] ?? reduction[2]) / 100, durationSeconds: parseNumber(text.match(/(\d+)秒/)?.[1] ?? "") });
  const regen = text.match(/(\d+)秒Regen.*?最大HP(\d+(?:\.\d+)?)%\/秒|(\d+)秒.*?最大HP(\d+(?:\.\d+)?)%回復/);
  if (regen) effects.push({ type: "regen", durationSeconds: Number(regen[1] ?? regen[3]), hpRatio: Number(regen[2] ?? regen[4]) / 100 });
  const drain = text.match(/(\d+(?:\.\d+)?)%Drain/);
  if (drain) effects.push({ type: "drain", ratio: Number(drain[1]) / 100 });
  const gauge = text.match(/技Gauge\+(\d+(?:\.\d+)?)%|通常攻撃Gauge\+(\d+(?:\.\d+)?)%/);
  if (gauge) effects.push({ type: "gauge", gauge: gauge[1] ? "move" : "normalAttack", amount: Number(gauge[1] ?? gauge[2]) / 100 });
  if (text.includes("Debuffすべて解除") || text.includes("Debuff全解除")) effects.push({ type: "cleanse", mode: "all" });
  const revive = text.match(/HP(\d+(?:\.\d+)?)%で復活|HP(\d+(?:\.\d+)?)%.*復活/);
  if (revive) effects.push({ type: "revive", hpRatio: Number(revive[1] ?? revive[2]) / 100 });
  const recoil = text.match(/最大HP(\d+(?:\.\d+)?)%を失う|HP cost\s*(\d+(?:\.\d+)?)%/i);
  if (recoil) effects.push({ type: "recoil", valueType: "maxHpRatio", ratio: Number(recoil[1] ?? recoil[2]) / 100 });
  if (/必中/.test(text)) effects.push({ type: "guaranteedHit" });
  if (category.includes("Counter") || text.includes("Counter")) effects.push({ type: "counter", counterId: "uniqueCounter", operation: "increment", amount: 1 });
  effects.push(effectRuntimeText(text));
  return effects;
};

const toMoveTarget = (query) => {
  if (query.rule === "self") return "self";
  if (query.rule === "allEnemies") return "allEnemies";
  if (query.rule === "allAllies") return "allAllies";
  if (query.rule === "randomAlly" || query.rule === "randomOtherAlly" || query.rule === "randomKnockedOutAlly") return "selectedAlly";
  return "singleEnemy";
};

const toMoveEffects = (runtimeEffects, oldMoveEffects) => {
  const converted = runtimeEffects.flatMap((effect) => {
    if (effect.type === "damage") return [{ type: "damage", multiplier: effect.multiplier }];
    if (effect.type === "multiHitDamage") return [{ type: "multiHit", minHits: effect.hitCount, maxHits: effect.hitCount, damage: { type: "damage", multiplier: effect.multiplier } }];
    if (effect.type === "healHp") return [{ type: "healHp", heal: { valueType: "maxHpRatio", amount: effect.hpRatio } }];
    if (effect.type === "healSp") return [{ type: "healSp", valueType: effect.spRatio === undefined ? "flat" : "maxSpRatio", amount: effect.spRatio ?? effect.flat ?? 0 }];
    if (effect.type === "barrier" && effect.hpRatio !== undefined) return [{ type: "barrier", hpRatio: effect.hpRatio }];
    if (effect.type === "damageReduction") return [{ type: "damageReduction", ratio: effect.ratio, durationSeconds: effect.durationSeconds ?? 10 }];
    if (effect.type === "drain") return [{ type: "drain", ratio: effect.ratio }];
    if (effect.type === "regen") return [{ type: "regeneration", hpRatio: effect.hpRatio, durationSeconds: effect.durationSeconds }];
    if (effect.type === "cleanse") return [{ type: "cleanse", mode: effect.mode }];
    if (effect.type === "temperature") return [{ type: "temperature", delta: effect.delta }];
    if (effect.type === "seed") return [{ type: "seed", count: effect.count }];
    if (effect.type === "gauge") return [{ type: "gauge", gauge: effect.gauge, amount: effect.amount }];
    if (effect.type === "revive") return [{ type: "revive", hpRatio: effect.hpRatio }];
    if (effect.type === "recoil") return [{ type: "recoil", valueType: effect.valueType, ratio: effect.ratio }];
    return [];
  });
  return converted.length > 0 ? converted : oldMoveEffects;
};

const buildModifier = ({ skillId, kind, valueType, value, scope }) => ({
  id: `${skillId}:${kind}:${scope?.type ?? "all"}:${scope?.tag ?? "all"}`,
  kind,
  sourceSkillId: skillId,
  valueType,
  value,
  scope,
});

const getPassiveModifiers = ({ skillId, text, category }) => {
  const modifiers = [];
  const addRatio = (kind, ratio, scope) => modifiers.push(buildModifier({ skillId, kind, valueType: "ratio", value: ratio, scope }));
  const addFlat = (kind, value, scope) => modifiers.push(buildModifier({ skillId, kind, valueType: "flat", value, scope }));
  const damage = text.match(/Damage\+(\d+(?:\.\d+)?)%/);
  if (damage) addRatio("damage", Number(damage[1]) / 100);
  const normalDamage = text.match(/通常攻撃Damage\+(\d+(?:\.\d+)?)%/);
  if (normalDamage) addRatio("normalAttackDamage", Number(normalDamage[1]) / 100);
  const moveDamage = text.match(/技Damage\+(\d+(?:\.\d+)?)%/);
  if (moveDamage) addRatio("moveDamage", Number(moveDamage[1]) / 100);
  const heal = text.match(/Heal量\+(\d+(?:\.\d+)?)%|HP回復量\+(\d+(?:\.\d+)?)%/);
  if (heal) addRatio("healAmount", Number(heal[1] ?? heal[2]) / 100);
  const barrier = text.match(/Barrier獲得量\+(\d+(?:\.\d+)?)%/);
  if (barrier) addRatio("barrierGain", Number(barrier[1]) / 100);
  const normalCt = text.match(/通常攻撃CT(-\d+(?:\.\d+)?)秒/);
  if (normalCt) addFlat("normalAttackCooldown", Number(normalCt[1]));
  const moveCt = text.match(/技CT(-\d+(?:\.\d+)?)秒/);
  if (moveCt) addFlat("moveCooldown", Number(moveCt[1]));
  const spCost = text.match(/SP Cost-(\d+(?:\.\d+)?)%/);
  if (spCost) addRatio("spCost", -Number(spCost[1]) / 100);
  if (category.includes("Heavy")) addRatio("tagDamage", 0.1, { type: "tag", tag: "heavy" });
  return modifiers;
};

const getPassiveTriggers = ({ text }) => {
  const triggers = [];
  const gauge = text.match(/技Gauge\+(\d+(?:\.\d+)?)%/);
  const normalGauge = text.match(/通常攻撃Gauge\+(\d+(?:\.\d+)?)%/);
  if (text.includes("Overheal")) {
    triggers.push({ trigger: "onOverheal", condition: { sourceIsOwner: true, overhealGreaterThan: 0 }, effects: [{ type: "barrier", target: "self", valueType: "overhealRatio", amount: 1 }] });
  }
  if (text.includes("SP回復") || text.includes("SPを")) {
    triggers.push({ trigger: "onSpRecovered", condition: { sourceIsOwner: true, actualSpRecoveredGreaterThan: 0 }, effects: [{ type: "gauge", target: "self", gauge: "move", amount: gauge ? Number(gauge[1]) / 100 : 0.05 }] });
  }
  if (text.includes("Skillを") || text.includes("技を") || text.includes("Skill使用時")) {
    triggers.push({ trigger: "onSkillUsed", effects: [{ type: "gauge", target: "self", gauge: "move", amount: gauge ? Number(gauge[1]) / 100 : 0.05 }] });
  }
  if (text.includes("通常攻撃")) {
    triggers.push({ trigger: "onNormalAttack", effects: [{ type: "gauge", target: "self", gauge: "normalAttack", amount: normalGauge ? Number(normalGauge[1]) / 100 : 0.02 }] });
  }
  if (text.includes("Damageを受ける") || text.includes("Damageを受けた")) {
    triggers.push({ trigger: "onDamageTaken", effects: [{ type: "gauge", target: "self", gauge: "move", amount: 0.02 }] });
  }
  if (text.includes("回避成功")) {
    triggers.push({ trigger: "onEvade", effects: [{ type: "healSp", target: "self", valueType: "flat", amount: 1 }] });
  }
  if (text.includes("Temperature")) {
    triggers.push({ trigger: "onTemperatureChanged", condition: { actualTemperatureChangeNonZero: true }, effects: [{ type: "gauge", target: "self", gauge: "move", amount: 0.03 }] });
  }
  if (text.includes("Seed") && text.includes("消費")) {
    triggers.push({ trigger: "onSeedConsumed", condition: { actualSeedConsumedGreaterThan: 0 }, effects: [{ type: "seed", target: "self", count: text.includes("再Seed") ? 1 : 0 }] });
  }
  if (text.includes("Barrier") && (text.includes("Break") || text.includes("破壊"))) {
    triggers.push({ trigger: "onBarrierBroken", effects: [{ type: "gauge", target: "self", gauge: "move", amount: 0.02 }] });
  }
  if (text.includes("6Actionごと") || text.includes("15Actionごと")) {
    triggers.push({ trigger: "everyNEvents", eventType: "onNormalAttack", eventCount: parseNumber(text.match(/(\d+)Actionごと/)?.[1] ?? "") ?? 6, effects: [{ type: "healHp", target: "allAllies", valueType: "maxHpRatio", amount: 0.05 }] });
  }
  return triggers.map((trigger) => Object.fromEntries(Object.entries(trigger).filter(([, value]) => value !== undefined)));
};

const getPassiveNodes = ({ text, skillId, modifiers, passiveTriggers }) => {
  const nodes = [];
  if (text.includes("partyAura")) nodes.push({ type: "partyAura", modifiers, stacking: "sameSkillOnce" });
  if (text.includes("Shock閾値") || text.includes("Shock threshold") || text.includes("Shock判定") || text.includes("必要相殺量")) {
    nodes.push({ type: "ruleOverride", rule: "temperatureShockThreshold", value: text.includes("2") ? 2 : 3, stacking: "strongestOnly" });
  }
  if (text.includes("Seed最大") || text.includes("Seed max")) {
    const arrowValue = parseNumber(text.match(/Seed(?:最大|max).*?→\s*(\d+)/i)?.[1] ?? "");
    nodes.push({ type: "ruleOverride", rule: "seedMaxStacks", value: arrowValue ?? parseNumber(text.match(/Seed(?:最大|max).*?(\d+)/i)?.[1] ?? "") ?? 7, stacking: "strongestOnly" });
  }
  if (passiveTriggers.length > 0) nodes.push({ type: "ownerTrigger", triggers: passiveTriggers });
  if (nodes.length < 1 || modifiers.length > 0) nodes.push({ type: "ownerEffect", modifiers });
  return nodes.map((node, index) => ({ ...node, id: `${skillId}:node:${index}` }));
};

const getSpecialFlags = ({ spCostMode, targetText, effectText, category, foodGroup }) => {
  const text = `${targetText} ${effectText} ${category}`;
  const flags = new Set();
  if (foodGroup === "none") flags.add("foodGroupNone");
  if (spCostMode === "allCurrent") {
    flags.add("actualSpSpent");
    flags.add("allCurrentSp");
  }
  if (text.includes("Barrier") && (text.includes("Break") || text.includes("破壊") || text.includes("焼却"))) flags.add("barrierBreak");
  if (text.includes("Barrier") && text.includes("消費")) flags.add("barrierSpend");
  if (text.includes("Barrierをすべて破壊") || text.includes("Barrierを直接破壊")) flags.add("barrierDestroy");
  if (text.includes("奪取")) flags.add("barrierSteal");
  if (text.includes("Overheal")) flags.add("overhealEvent");
  if (text.includes("Drain")) flags.add("drainActualHealSplit");
  if (text.includes("Seed") && (text.includes("消費") || text.includes("Harvest"))) flags.add("harvestSnapshot");
  if (text.includes("敗北判定を阻止") || text.includes("敗北")) flags.add("defeatInterception");
  if (text.includes("復活")) flags.add("revivePipeline");
  if (text.includes("delay") || text.includes("秒後")) flags.add("scheduledEffect");
  if (text.includes("Gauge停止") || text.includes("行動不能")) flags.add("gaugeStop");
  if (text.includes("Repeat")) flags.add("repeatSecondaryExecution");
  if (text.includes("Assist") || text.includes("追撃")) flags.add("assistSecondary");
  if (text.includes("partyAura")) flags.add("partyAura");
  if (text.includes("ruleOverride") || text.includes("Shock閾値") || text.includes("必要相殺量") || text.includes("Seed最大")) flags.add("ruleOverride");
  if (text.includes("Buffをすべて解除") || text.includes("一時Buff")) flags.add("removeBuff");
  if (text.includes("actualSpSpent")) flags.add("actualSpSpent");
  return [...flags];
};

const getResourceConsumption = ({ spCostMode, effectText }) => {
  if (spCostMode === "allCurrent") return { resource: "sp", mode: "allCurrent" };
  if (effectText.includes("Barrier") && effectText.includes("消費")) return { resource: "barrier", mode: "snapshot" };
  if (effectText.includes("Seed") && (effectText.includes("消費") || effectText.includes("Harvest"))) return { resource: "seed", mode: "snapshot" };
  return undefined;
};

const getRepeatRule = (text) => {
  if (!text.includes("Repeat")) return undefined;
  return {
    secondaryExecution: true,
    consumeAdditionalSp: false,
    consumeAdditionalGauge: false,
    countAsSkillUse: false,
    triggerSourcePassive: false,
  };
};

const source = fs.readFileSync(masterPath, "utf8");
const oldUnique = JSON.parse(fs.readFileSync(oldUniquePath, "utf8"));
const oldMoves = oldUnique.moves;
const oldMovesByName = new Map(oldMoves.map((move) => [normalizeNameKey(move.name), move]));
const rows = [];
let currentRank;
for (const line of source.split(/\r?\n/)) {
  const rank = getRank(line);
  if (rank) currentRank = rank;
  if (!currentRank || !line.startsWith("|")) continue;
  if (!/^\|\s*\d+\s*\|/.test(line)) continue;
  const cells = splitMarkdownCells(line);
  if (cells.length < 11) continue;
  const [foodRowIdText, foodName, foodGroupLabel, learnTimingText, name, typeLabel, category, spText, accuracyText, targetText, effectText] = cells;
  const oldMove = oldMovesByName.get(normalizeNameKey(name));
  if (!oldMove) throw new Error(`No old unique move for skill: ${name}`);
  const skillType = typeLabel === "恩恵" ? "passive" : "active";
  const skillId = oldMove.id;
  const foodGroup = foodGroups.get(foodGroupLabel);
  if (!foodGroup) throw new Error(`${skillId}: unknown food group ${foodGroupLabel}`);
  const targetQuery = getTargetQuery(targetText, effectText);
  const autoUseCondition = getAutoUseCondition(targetText, effectText);
  const tagData = getTags(category, effectText);
  const runtimeEffects = parseEffects(effectText, category);
  const { spCost, spCostMode } = normalizeSpCost(spText);
  const passiveModifiers = skillType === "passive"
    ? getPassiveModifiers({ skillId, text: effectText, category })
    : [];
  const passiveTriggers = skillType === "passive"
    ? getPassiveTriggers({ text: effectText })
    : [];
  const passiveNodes = skillType === "passive"
    ? getPassiveNodes({ text: effectText, skillId, modifiers: passiveModifiers, passiveTriggers })
    : [];
  const resourceConsumption = getResourceConsumption({ spCostMode, effectText });
  const specialFlags = getSpecialFlags({ spCostMode, targetText, effectText, category, foodGroup });
  rows.push({
    id: skillId,
    source: "unique",
    skillKind: skillType === "active" ? "move" : "benefit",
    skillType,
    name,
    foodId: oldMove.uniqueFoodId,
    foodName,
    learnTiming: learnTimingText === "Lv1" ? "lv1" : "highLevel",
    rank: currentRank.rank,
    rankLabel: currentRank.label,
    foodGroup,
    foodGroupLabel,
    primaryCategory: tagData.primaryCategory,
    tags: tagData.tags,
    spCost: skillType === "active" && spCostMode === "fixed" ? spCost : undefined,
    spCostMode: skillType === "active" ? spCostMode : undefined,
    accuracy: skillType === "active" ? parseNumber(accuracyText) ?? 100 : undefined,
    targetQuery,
    autoUseCondition,
    effects: runtimeEffects,
    passiveNodes,
    passiveTriggers,
    modifiers: passiveModifiers,
    individualCooldownSeconds: parseNumber(effectText.match(/individual CD(\d+(?:\.\d+)?)秒|individual CD\s*(\d+(?:\.\d+)?)秒/i)?.[1] ?? effectText.match(/individual CD(\d+(?:\.\d+)?)秒|individual CD\s*(\d+(?:\.\d+)?)秒/i)?.[2] ?? ""),
    repeatRule: getRepeatRule(effectText),
    resourceConsumption,
    specialFlags,
    raw: {
      foodRowId: Number(foodRowIdText),
      category,
      target: targetText,
      effect: effectText,
    },
    supported: true,
    unsupportedMechanics: [],
    target: skillType === "active" ? toMoveTarget(targetQuery) : undefined,
    system: foodGroup,
    attribute: "none",
    role: tagData.tags.includes("heal") ? "heal" : tagData.tags.includes("buff") ? "buff" : tagData.tags.includes("debuff") ? "debuff" : "attack",
    isExclusive: true,
    uniqueFoodId: oldMove.uniqueFoodId,
    uniqueFoodName: oldMove.uniqueFoodName,
    uniqueTier: oldMove.uniqueTier,
    description: effectText,
    moveEffects: skillType === "active" ? toMoveEffects(runtimeEffects, oldMove.effects ?? []) : undefined,
  });
}

const summary = {
  total: rows.length,
  active: rows.filter((row) => row.skillType === "active").length,
  passive: rows.filter((row) => row.skillType === "passive").length,
  foods: new Set(rows.map((row) => row.foodId)).size,
  ranks: Object.fromEntries([...rankByHeading.values()].map((rank) => [rank.rank, rows.filter((row) => row.rank === rank.rank).length])),
  foodGroups: Object.fromEntries([...foodGroups.values()].map((group) => [group, rows.filter((row) => row.foodGroup === group).length])),
  unsupported: rows.filter((row) => !row.supported).length,
  unreachable: 0,
};

fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, `${JSON.stringify({
  generatedFrom: "docs/battle/UNIQUE_SKILL_MASTER.md",
  generatedAt: "AUTO-GENERATED - DO NOT EDIT",
  sourceUniqueMoveMaster: "features/battle/data/generated/uniqueMoves.json",
  summary,
  skills: rows,
}, null, 2)}\n`);
console.log(`Generated ${rows.length} unique skills -> ${path.relative(repoRoot, outPath)}`);
