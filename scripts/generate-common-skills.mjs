import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const masterPath = path.join(repoRoot, "docs/battle/COMMON_SKILL_MASTER.md");
const outPath = path.join(repoRoot, "features/skills/data/generated/commonSkills.json");

const tierByHeading = new Map([
  ["基本級", { tier: "basic", expected: 61 }],
  ["人気級", { tier: "popular", expected: 102 }],
  ["高級級", { tier: "premium", expected: 52 }],
  ["黄金級", { tier: "golden", expected: 16 }],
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
]);

const categoryTags = [
  ["通常攻撃", "normalAttack"],
  ["Heavy", "heavy"],
  ["Finisher", "finisher"],
  ["回復", "heal"],
  ["Barrier", "barrier"],
  ["防御", "barrier"],
  ["Buff", "buff"],
  ["Debuff", "debuff"],
  ["状態", "temperature"],
  ["属性", "temperature"],
  ["Harvest", "seed"],
  ["Seed", "seed"],
  ["MultiHit", "multiHit"],
  ["Risk", "risk"],
];

const clean = (value) => value
  .replace(/`/g, "")
  .replace(/\*\*/g, "")
  .replace(/<br\s*\/?>/gi, " ")
  .trim();

const splitMarkdownCells = (line) =>
  line
    .replace(/\\\|/g, "%%COMMON_SKILL_ESCAPED_PIPE%%")
    .split("|")
    .slice(1, -1)
    .map((cell) => clean(cell).replace(/%%COMMON_SKILL_ESCAPED_PIPE%%/g, "|"));

const parseNumber = (value) => {
  const match = value.match(/-?\d+(?:\.\d+)?/);
  return match ? Number(match[0]) : undefined;
};

const getTier = (line) => {
  for (const [label, tier] of tierByHeading) {
    if (line.includes(label)) return { ...tier, label };
  }
  return undefined;
};

const getTags = (category, effect) => {
  const tags = new Set();
  for (const [needle, tag] of categoryTags) {
    if (category.includes(needle) || effect.includes(needle)) tags.add(tag);
  }
  if (effect.includes("吸収") || effect.includes("Drain") || effect.includes("Overheal")) tags.add("heal");
  if (tags.size < 1) tags.add("normalAttack");
  const first = [...tags][0];
  return { primaryCategory: first, tags: [...tags] };
};

const getTargetQuery = (targetText) => {
  if (targetText.includes("敵全体")) return { rule: "allEnemies" };
  if (targetText.includes("味方全体")) return { rule: "allAllies" };
  if (targetText.includes("自身")) return { rule: "self" };
  if (targetText.includes("HP割合最低") || targetText.includes("HP割合が最も低")) {
    return targetText.includes("敵")
      ? { rule: "randomEnemy", priority: "lowestHpRatio" }
      : { rule: "randomAlly", priority: "lowestHpRatio" };
  }
  if (targetText.includes("HP割合が最も高")) return { rule: "randomEnemy", priority: "highestHpRatio" };
  if (targetText.includes("Barrier/最大HP比が最も低")) return { rule: "randomAlly", priority: "lowestBarrierRatio" };
  if (targetText.includes("Heat最大") || targetText.includes("Heat状態")) return { rule: "randomEnemy", filter: { minHeatLevel: 1 }, priority: "highestHeatLevel" };
  if (targetText.includes("|Temperature|")) return { rule: "randomEnemy", priority: "highestAbsTemperature" };
  if (targetText.includes("Freeze中")) return { rule: "randomEnemy", filter: { frozen: true } };
  if (targetText.includes("Seed 3以上")) return { rule: "randomEnemy", filter: { minSeedCount: 3 } };
  if (targetText.includes("負傷味方")) return { rule: "randomAlly", filter: { maxHpRatio: 0.999 } };
  if (targetText.includes("生存味方")) return { rule: "randomAlly", filter: { living: true } };
  return { rule: "randomEnemy", filter: { living: true } };
};

const getAutoUseCondition = (targetText) => {
  const conditions = [];
  const hpMatch = targetText.match(/HP(\d+)%以下/);
  if (hpMatch && targetText.includes("自身")) conditions.push({ type: "selfHpRatioAtMost", ratio: Number(hpMatch[1]) / 100 });
  const spMatch = targetText.match(/SP(\d+)%以下/);
  if (spMatch && targetText.includes("自身")) conditions.push({ type: "selfSpRatioAtMost", ratio: Number(spMatch[1]) / 100 });
  if (targetText.includes("負傷味方") || targetText.includes("HP70%未満") || targetText.includes("HP80%未満")) {
    conditions.push({ type: "woundedAllyCountAtLeast", count: 1 });
  }
  if (targetText.includes("Seed 3以上")) conditions.push({ type: "validTargetCountAtLeast", count: 1 });
  return conditions;
};

const effectRuntimeText = (text) => ({ type: "runtimeText", text });

const parseEffects = (text, category) => {
  const effects = [];
  const damageMatches = [...text.matchAll(/(\d+(?:\.\d+)?)倍(?:Damage)?/g)];
  if (damageMatches.length > 0) {
    const multiplier = Number(damageMatches[0][1]);
    const hitMatch = text.match(/×(\d+)Hit/);
    effects.push(hitMatch
      ? { type: "multiHitDamage", multiplier, hitCount: Number(hitMatch[1]) }
      : { type: "damage", multiplier });
  }
  const hpHeal = text.match(/(?:最大)?HP(?:の)?(\d+(?:\.\d+)?)%回復/);
  if (hpHeal) effects.push({ type: "healHp", hpRatio: Number(hpHeal[1]) / 100 });
  const spHealRatio = text.match(/最大SP(\d+(?:\.\d+)?)%回復/);
  if (spHealRatio) effects.push({ type: "healSp", spRatio: Number(spHealRatio[1]) / 100 });
  const spFlat = text.match(/SP\+(\d+(?:\.\d+)?)/);
  if (spFlat) effects.push({ type: "healSp", flat: Number(spFlat[1]) });
  const barrier = text.match(/最大HP(?:の)?(\d+(?:\.\d+)?)%.*Barrier/);
  if (barrier) {
    effects.push({
      type: "barrier",
      hpRatio: Number(barrier[1]) / 100,
      ...(text.includes("付与後の現在Barrier") ? { bonusWhenBarrierRatioAtLeast: 0.5, bonusCurrentBarrierRatio: 0.1 } : {}),
    });
  }
  const overhealBarrier = text.match(/Overheal量(\d+(?:\.\d+)?)%.*Barrier/);
  if (overhealBarrier) effects.push({ type: "barrier", source: "overheal", ratio: Number(overhealBarrier[1]) / 100 });
  const reduction = text.match(/Damage Taken\s*-(\d+(?:\.\d+)?)%|Damage Reduction[ +]?(\d+(?:\.\d+)?)%/);
  if (reduction) effects.push({ type: "damageReduction", ratio: Number(reduction[1] ?? reduction[2]) / 100 });
  const heat = text.match(/Heat ([+-]?\d+)/);
  if (heat) effects.push({ type: "temperature", delta: Number(heat[1]) });
  const cold = text.match(/Cold ([+-]?\d+)/);
  if (cold) effects.push({ type: "temperature", delta: -Number(cold[1]) });
  const seed = text.match(/Seed \+?(\d+)/);
  if (seed) effects.push({ type: "seed", count: Number(seed[1]) });
  const drain = text.match(/(?:与Damage|Damage|HP吸収|Drain).*?(\d+(?:\.\d+)?)%/);
  if (drain && (text.includes("吸収") || text.includes("Drain"))) effects.push({ type: "drain", ratio: Number(drain[1]) / 100 });
  const normalGauge = text.match(/通常攻撃Gauge\+(\d+(?:\.\d+)?)%/);
  if (normalGauge) effects.push({ type: "gauge", gauge: "normalAttack", amount: Number(normalGauge[1]) / 100 });
  const moveGauge = text.match(/技Gauge\+(\d+(?:\.\d+)?)%|技Gaugeを(\d+(?:\.\d+)?)%/);
  if (moveGauge) effects.push({ type: "gauge", gauge: "move", amount: Number(moveGauge[1] ?? moveGauge[2]) / 100 });
  const regen = text.match(/(\d+)秒Regen.*最大HP(\d+(?:\.\d+)?)%/);
  if (regen) effects.push({ type: "regen", durationSeconds: Number(regen[1]), hpRatio: Number(regen[2]) / 100 });
  const attackBuff = text.match(/Attack ([+-]\d+(?:\.\d+)?)%/);
  if (attackBuff) effects.push({ type: "statModifier", stat: "attack", ratio: Number(attackBuff[1]) / 100, durationSeconds: parseNumber(text.match(/(\d+)秒間/)?.[1] ?? "") });
  const defenseBuff = text.match(/Defense ([+-]\d+(?:\.\d+)?)%/);
  if (defenseBuff) effects.push({ type: "statModifier", stat: "defense", ratio: Number(defenseBuff[1]) / 100, durationSeconds: parseNumber(text.match(/(\d+)秒間/)?.[1] ?? "") });
  const damageBuff = text.match(/(?:^|[^a-zA-Z])Damage\+(\d+(?:\.\d+)?)%/);
  if (damageBuff) effects.push({ type: "statModifier", stat: "damage", ratio: Number(damageBuff[1]) / 100, durationSeconds: parseNumber(text.match(/(\d+)秒間/)?.[1] ?? "") });
  const normalDamageBuff = text.match(/通常攻撃Damage\+(\d+(?:\.\d+)?)%/);
  if (normalDamageBuff) effects.push({ type: "statModifier", stat: "normalAttackDamage", ratio: Number(normalDamageBuff[1]) / 100, durationSeconds: parseNumber(text.match(/(\d+)秒間/)?.[1] ?? "") });
  const evasionBuff = text.match(/Evasion ([+-]?\d+(?:\.\d+)?)%|Evasion \+(\d+(?:\.\d+)?)%/);
  if (evasionBuff) effects.push({ type: "evasionModifier", evasionChance: Number(evasionBuff[1] ?? evasionBuff[2]), durationSeconds: parseNumber(text.match(/(\d+)秒間/)?.[1] ?? "") });
  const moveCt = text.match(/技CT\s*([+-]\d+(?:\.\d+)?)秒/);
  if (moveCt) effects.push({ type: "cooldownModifier", cooldown: "move", amountSeconds: Number(moveCt[1]), durationSeconds: parseNumber(text.match(/(\d+)秒間/)?.[1] ?? "") });
  const normalCt = text.match(/通常攻撃CT\s*([+-]\d+(?:\.\d+)?)秒/);
  if (normalCt) effects.push({ type: "cooldownModifier", cooldown: "normalAttack", amountSeconds: Number(normalCt[1]), durationSeconds: parseNumber(text.match(/(\d+)秒間/)?.[1] ?? "") });
  const revive = text.match(/HP(\d+(?:\.\d+)?)%で即時復活|HP(\d+(?:\.\d+)?)%.*復活/);
  if (revive) effects.push({ type: "revive", hpRatio: Number(revive[1] ?? revive[2]) / 100 });
  const recoil = text.match(/自身HP(\d+(?:\.\d+)?)%消費|HP cost\s*(\d+(?:\.\d+)?)%/i);
  if (recoil) effects.push({ type: "recoil", valueType: "maxHpRatio", ratio: Number(recoil[1] ?? recoil[2]) / 100 });
  if (text.includes("回避成功時")) {
    const counterDamage = text.match(/(\d+(?:\.\d+)?)倍反撃/);
    const sp = text.match(/SP(\d+)回復/);
    const reactiveEffects = [];
    if (counterDamage) reactiveEffects.push({ type: "damage", multiplier: Number(counterDamage[1]) });
    if (sp) reactiveEffects.push({ type: "healSp", valueType: "flat", amount: Number(sp[1]) });
    effects.push({ type: "reactive", reactiveTrigger: "afterEvade", durationSeconds: parseNumber(text.match(/(\d+)秒間/)?.[1] ?? "") ?? 8, effects: reactiveEffects });
  }
  if (/Guaranteed Hit|必中/.test(text)) effects.push({ type: "guaranteedHit" });
  if (text.includes("Debuff1つ解除")) effects.push({ type: "cleanse", mode: "one" });
  if (category.includes("Snowball")) effects.push({ type: "counter", counterId: "snowball", operation: "increment", amount: 1 });
  effects.push(effectRuntimeText(text));
  return effects;
};

const toMoveTarget = (query) => {
  if (query.rule === "self") return "self";
  if (query.rule === "allEnemies") return "allEnemies";
  if (query.rule === "allAllies") return "allAllies";
  if (query.rule === "randomAlly" || query.rule === "lowestHpRatioAlly") return "selectedAlly";
  return "singleEnemy";
};

const toMoveEffects = (runtimeEffects) => runtimeEffects.flatMap((effect) => {
  if (effect.type === "damage") return [{ type: "damage", multiplier: effect.multiplier }];
  if (effect.type === "multiHitDamage") return [{ type: "multiHit", minHits: effect.hitCount, maxHits: effect.hitCount, damage: { type: "damage", multiplier: effect.multiplier } }];
  if (effect.type === "healHp") return [{ type: "healHp", heal: { valueType: "maxHpRatio", amount: effect.hpRatio } }];
  if (effect.type === "healSp") return [{ type: "healSp", valueType: effect.spRatio === undefined ? "flat" : "maxSpRatio", amount: effect.spRatio ?? effect.flat ?? 0 }];
  if (effect.type === "barrier" && effect.hpRatio !== undefined) return [{
    type: "barrier",
    hpRatio: effect.hpRatio,
    ...(effect.bonusWhenBarrierRatioAtLeast !== undefined ? { bonusWhenBarrierRatioAtLeast: effect.bonusWhenBarrierRatioAtLeast } : {}),
    ...(effect.bonusCurrentBarrierRatio !== undefined ? { bonusCurrentBarrierRatio: effect.bonusCurrentBarrierRatio } : {}),
  }];
  if (effect.type === "damageReduction") return [{ type: "damageReduction", ratio: effect.ratio, durationSeconds: effect.durationSeconds ?? 10 }];
  if (effect.type === "drain") return [{ type: "drain", ratio: effect.ratio }];
  if (effect.type === "regen") return [{ type: "regeneration", hpRatio: effect.hpRatio, durationSeconds: effect.durationSeconds }];
  if (effect.type === "cleanse") return [{ type: "cleanse", mode: effect.mode }];
  if (effect.type === "temperature") return [{ type: "temperature", delta: effect.delta }];
  if (effect.type === "seed") return [{ type: "seed", count: effect.count }];
  if (effect.type === "gauge") return [{ type: "gauge", gauge: effect.gauge, amount: effect.amount }];
  if (effect.type === "statModifier") return [{ type: "statModifier", stat: effect.stat, ratio: effect.ratio, durationSeconds: effect.durationSeconds }];
  if (effect.type === "evasionModifier") return [{ type: "evasionModifier", evasionChance: effect.evasionChance, durationSeconds: effect.durationSeconds ?? 10 }];
  if (effect.type === "cooldownModifier") return [{ type: "cooldownModifier", cooldown: effect.cooldown, amountSeconds: effect.amountSeconds, durationSeconds: effect.durationSeconds }];
  if (effect.type === "revive") return [{ type: "revive", hpRatio: effect.hpRatio }];
  if (effect.type === "recoil") return [{ type: "recoil", valueType: effect.valueType, ratio: effect.ratio }];
  if (effect.type === "reactive") return [{ type: "reactive", reactiveTrigger: effect.reactiveTrigger, durationTurns: 3, durationSeconds: effect.durationSeconds, effects: effect.effects }];
  return [];
});

const buildModifier = ({ skillId, kind, valueType, value, scope }) => ({
  id: `${skillId}:${kind}:${scope?.type ?? "all"}:${scope?.tag ?? "all"}`,
  kind,
  sourceSkillId: skillId,
  valueType,
  value,
  scope,
});

const getPassiveModifiers = ({ skillId, text, category, tags }) => {
  const modifiers = [];
  const addRatio = (kind, ratio, scope) => modifiers.push(buildModifier({ skillId, kind, valueType: "ratio", value: ratio, scope }));
  const addFlat = (kind, value, scope) => modifiers.push(buildModifier({ skillId, kind, valueType: "flat", value, scope }));
  const normalDamage = text.match(/通常攻撃Damage\+(\d+(?:\.\d+)?)%/);
  if (normalDamage) addRatio("normalAttackDamage", Number(normalDamage[1]) / 100);
  const normalCt = text.match(/通常攻撃CT\s*([+-]\d+(?:\.\d+)?)秒/);
  if (normalCt) addFlat("normalAttackCooldown", Number(normalCt[1]));
  const moveCt = text.match(/技CT\s*([+-]\d+(?:\.\d+)?)秒/);
  if (moveCt) addFlat("moveCooldown", Number(moveCt[1]));
  const damage = text.match(/(?:^|[^a-zA-Z])Damage\+(\d+(?:\.\d+)?)%/);
  if (damage) addRatio("damage", Number(damage[1]) / 100);
  const heal = text.match(/HP回復量\+(\d+(?:\.\d+)?)%|Heal量\+(\d+(?:\.\d+)?)%/);
  if (heal) addRatio("healAmount", Number(heal[1] ?? heal[2]) / 100);
  const barrierGain = text.match(/Barrier獲得量\+(\d+(?:\.\d+)?)%/);
  if (barrierGain) addRatio("barrierGain", Number(barrierGain[1]) / 100);
  const buffDuration = text.match(/Buff duration\+(\d+(?:\.\d+)?)%|Buffの基本duration\+(\d+(?:\.\d+)?)%/);
  if (buffDuration) addRatio("buffDuration", Number(buffDuration[1] ?? buffDuration[2]) / 100);
  const buffAmount = text.match(/Buff効果量\+(\d+(?:\.\d+)?)%|効果量\+(\d+(?:\.\d+)?)%/);
  if (buffAmount) addRatio("buffEffectAmount", Number(buffAmount[1] ?? buffAmount[2]) / 100);
  const debuffDuration = text.match(/Debuff duration\+(\d+(?:\.\d+)?)%/);
  if (debuffDuration) addRatio("debuffDuration", Number(debuffDuration[1]) / 100);
  const regenAmount = text.match(/Regen回復量\+(\d+(?:\.\d+)?)%/);
  if (regenAmount) addRatio("healAmount", Number(regenAmount[1]) / 100);
  const damageTaken = text.match(/Damage Taken\s*-(\d+(?:\.\d+)?)%/);
  if (damageTaken) addRatio("defenseModifier", Number(damageTaken[1]) / 100);
  const stateApply = text.match(/状態付与量\+(\d+)/);
  if (stateApply || text.includes("Heat / Cold / Seedから1種類をランダム選択")) addFlat("temperatureApplyAmount", Number(stateApply?.[1] ?? 1));
  if (category.includes("Heavy") || tags.includes("heavy")) {
    const heavyDamage = text.match(/Heavy\s*\/\s*Finisher Damage\+(\d+(?:\.\d+)?)%|Heavy.*Damage\+(\d+(?:\.\d+)?)%/);
    if (heavyDamage) {
      addRatio("tagDamage", Number(heavyDamage[1] ?? heavyDamage[2]) / 100, { type: "tag", tag: "heavy" });
      addRatio("tagDamage", Number(heavyDamage[1] ?? heavyDamage[2]) / 100, { type: "tag", tag: "finisher" });
    }
  }
  if (category.includes("報酬") || text.includes("獲得FE") || text.includes("経験値") || text.includes("ドロップ")) {
    modifiers.push(buildModifier({ skillId, kind: "reward", valueType: "ratio", value: parseNumber(text) ? (parseNumber(text) ?? 0) / 100 : 0.1 }));
  }
  return modifiers;
};

const getPassiveTriggers = ({ text }) => {
  const triggers = [];
  const gauge = text.match(/技Gauge\+(\d+(?:\.\d+)?)%/);
  const normalGauge = text.match(/通常攻撃Gauge\+(\d+(?:\.\d+)?)%/);
  const barrier = text.match(/Overheal量(?:の)?(\d+(?:\.\d+)?)%.*Barrier|Overheal量(\d+(?:\.\d+)?)%をBarrier/);
  if (text.includes("Overheal")) {
    const effects = [];
    if (barrier) effects.push({ type: "barrier", target: "self", valueType: "overhealRatio", amount: Number(barrier[1] ?? barrier[2]) / 100 });
    if (gauge) effects.push({ type: "gauge", target: "self", gauge: "move", amount: Number(gauge[1]) / 100 });
    if (normalGauge) effects.push({ type: "gauge", target: "self", gauge: "normalAttack", amount: Number(normalGauge[1]) / 100 });
    triggers.push({ trigger: "onOverheal", condition: { sourceIsOwner: true, overhealGreaterThan: 0 }, effects: effects.length > 0 ? effects : [{ type: "barrier", target: "self", valueType: "overhealRatio", amount: 1 }] });
  }
  if (text.includes("SPを1以上回復するたび") || text.includes("SP回復")) {
    triggers.push({ trigger: "onSpRecovered", condition: { sourceIsOwner: true, actualSpRecoveredGreaterThan: 0 }, internalCooldown: text.includes("ICD") ? { scope: "passive", seconds: parseNumber(text.match(/ICD (\d+(?:\.\d+)?)秒/)?.[1] ?? "") ?? 0.5 } : undefined, effects: [{ type: "gauge", target: "self", gauge: "move", amount: gauge ? Number(gauge[1]) / 100 : 0.1 }] });
  }
  if (text.includes("技使用時")) {
    triggers.push({ trigger: "onSkillUsed", effects: [{ type: "gauge", target: "self", gauge: "move", amount: gauge ? Number(gauge[1]) / 100 : 0.08 }] });
  }
  if (text.includes("通常攻撃命中時")) {
    triggers.push({ trigger: "onNormalAttackHit", effects: [{ type: "gauge", target: "self", gauge: "move", amount: 0.02 }] });
  }
  if (text.includes("通常攻撃") && text.includes("Actionごと")) {
    triggers.push({ trigger: "everyNEvents", eventType: "onNormalAttack", eventCount: parseNumber(text.match(/通常攻撃(\d+)Actionごと/)?.[1] ?? "") ?? 10, effects: [{ type: "gauge", target: "self", gauge: "move", amount: gauge ? Number(gauge[1]) / 100 : 0.05 }] });
  }
  if (text.includes("Seedを消費するたび") || text.includes("Seedが誰かに消費されるたび")) {
    triggers.push({ trigger: "onSeedConsumed", condition: { actualSeedConsumedGreaterThan: 0 }, effects: [{ type: "seed", target: "self", count: text.includes("再付与") ? 1 : 0 }] });
  }
  if (text.includes("Damageを受けるたび")) {
    triggers.push({ trigger: "onDamageTaken", effects: [{ type: "gauge", target: "self", gauge: "move", amount: 0.02 }] });
  }
  if (text.includes("回避成功時")) {
    triggers.push({ trigger: "onEvade", internalCooldown: text.includes("ICD") ? { scope: "passive", seconds: parseNumber(text.match(/ICD (\d+(?:\.\d+)?)秒/)?.[1] ?? "") ?? 1 } : undefined, effects: [{ type: "healSp", target: "self", valueType: "flat", amount: parseNumber(text.match(/SP(\d+)回復/)?.[1] ?? "") ?? 1 }] });
  }
  if (text.includes("Temperatureを実際に変化させるたび")) {
    triggers.push({ trigger: "onTemperatureChanged", condition: { sourceIsOwner: true, actualTemperatureChangeNonZero: true }, effects: [{ type: "gauge", target: "self", gauge: "move", amount: gauge ? Number(gauge[1]) / 100 : 0.04 }] });
  }
  if (text.includes("Buffを受けるたび") || text.includes("Buffを得た時") || text.includes("Buffを付与")) {
    triggers.push({ trigger: "onBuffApplied", effects: [{ type: "gauge", target: "self", gauge: "move", amount: 0.02 }] });
  }
  if (text.includes("Debuff") && text.includes("付与")) {
    triggers.push({ trigger: "onDebuffApplied", effects: [{ type: "gauge", target: "self", gauge: "move", amount: 0.01 }] });
  }
  if (text.includes("回復した時")) {
    triggers.push({ trigger: "onHeal", condition: { sourceIsOwner: true, actualHealGreaterThan: 0 }, effects: [{ type: "gauge", target: "self", gauge: "move", amount: 0.02 }] });
  }
  if (text.includes("Barrierを") && text.includes("たび")) {
    triggers.push({ trigger: "onBarrierGained", effects: [{ type: "gauge", target: "self", gauge: "move", amount: 0.02 }] });
  }
  if (text.includes("秒ごと")) {
    triggers.push({ trigger: "periodic", intervalSeconds: parseNumber(text.match(/(\d+)秒ごと/)?.[1] ?? "") ?? 12, effects: [{ type: "healHp", target: "allAllies", valueType: "maxHpRatio", amount: 0.01 }] });
  }
  return triggers.map((trigger) => Object.fromEntries(Object.entries(trigger).filter(([, value]) => value !== undefined)));
};

const source = fs.readFileSync(masterPath, "utf8");
const rows = [];
let currentTier;
for (const line of source.split(/\r?\n/)) {
  const tier = getTier(line);
  if (tier) currentTier = tier;
  if (!currentTier || !line.startsWith("|")) continue;
  if (!/`common_\d{3}`/.test(line)) continue;
  const cells = splitMarkdownCells(line);
  if (cells.length < 10) continue;
  const [rowIdText, skillId, foodLabel, name, typeLabel, category, spText, accuracyText, targetText, effectText] = cells;
  const skillType = typeLabel === "恩恵" ? "passive" : "active";
  const targetQuery = getTargetQuery(targetText);
  const autoUseCondition = getAutoUseCondition(targetText);
  const runtimeEffects = parseEffects(effectText, category);
  const tagData = getTags(category, effectText);
  const passiveModifiers = skillType === "passive"
    ? getPassiveModifiers({ skillId, text: effectText, category, tags: tagData.tags })
    : [];
  const passiveTriggers = skillType === "passive"
    ? getPassiveTriggers({ text: effectText })
    : [];
  const individualCooldownSeconds = /individual CD/i.test(effectText)
    ? parseNumber(effectText.match(/individual CD (\d+(?:\.\d+)?)秒/i)?.[1] ?? "")
    : undefined;
  rows.push({
    id: skillId,
    source: "common",
    skillKind: skillType === "active" ? "move" : "benefit",
    skillType,
    name,
    tier: currentTier.tier,
    tierLabel: currentTier.label,
    foodGroup: foodGroups.get(foodLabel),
    foodGroupLabel: foodLabel,
    primaryCategory: tagData.primaryCategory,
    tags: tagData.tags,
    spCost: skillType === "active" ? Number(spText) : undefined,
    accuracy: skillType === "active" ? parseNumber(accuracyText) ?? 100 : undefined,
    targetQuery,
    autoUseCondition,
    effects: runtimeEffects,
    individualCooldownSeconds,
    modifiers: passiveModifiers,
    passiveTriggers,
    raw: {
      rowId: Number(rowIdText),
      category,
      target: targetText,
      effect: effectText,
    },
    supported: true,
    unsupportedMechanics: [],
    target: skillType === "active" ? toMoveTarget(targetQuery) : undefined,
    system: "none",
    attribute: "none",
    role: tagData.tags.includes("heal") ? "heal" : tagData.tags.includes("buff") ? "buff" : tagData.tags.includes("debuff") ? "debuff" : "attack",
    isExclusive: false,
    description: effectText,
    moveEffects: skillType === "active" ? toMoveEffects(runtimeEffects) : undefined,
  });
}

fs.mkdirSync(path.dirname(outPath), { recursive: true });
const output = {
  generatedFrom: "docs/battle/COMMON_SKILL_MASTER.md",
  generatedAt: "AUTO-GENERATED - DO NOT EDIT",
  summary: {
    total: rows.length,
    active: rows.filter((row) => row.skillType === "active").length,
    passive: rows.filter((row) => row.skillType === "passive").length,
    tiers: Object.fromEntries([...tierByHeading.values()].map((tier) => [tier.tier, rows.filter((row) => row.tier === tier.tier).length])),
    foodGroups: Object.fromEntries([...foodGroups.values()].map((group) => [group, rows.filter((row) => row.foodGroup === group).length])),
    unsupported: rows.filter((row) => !row.supported).length,
  },
  skills: rows,
};
fs.writeFileSync(outPath, `${JSON.stringify(output, null, 2)}\n`);
console.log(`Generated ${rows.length} common skills -> ${path.relative(repoRoot, outPath)}`);
