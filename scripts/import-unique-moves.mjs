import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";

const root = process.cwd();
const sourcePath = resolve(root, "docs/battle/moves/UNIQUE_MOVE_SPEC.md");
const foodSourcePath = resolve(root, "features/food/data/foods.ts");
const outputPath = resolve(root, "features/battle/data/generated/uniqueMoves.json");

const rankByFoodRank = {
  basic: "D",
  popular: "C",
  premium: "A",
  golden: "S",
};

const unsupported = [];
const ambiguous = [];

const toRatio = (numerator, denominator) => Number(numerator) / Number(denominator);
const toChance = (value) => Number(value) / 100;
const removeUndefined = (value) => {
  if (Array.isArray(value)) return value.map(removeUndefined);
  if (!value || typeof value !== "object") return value;
  return Object.fromEntries(
    Object.entries(value)
      .filter(([, entryValue]) => entryValue !== undefined)
      .map(([key, entryValue]) => [key, removeUndefined(entryValue)]),
  );
};

const parseFoods = () => {
  const source = readFileSync(foodSourcePath, "utf8");
  const matches = [...source.matchAll(
    /id: foodId\("([^"]+)"\), encyclopediaNo: (\d+), name: "([^"]+)", system: "([^"]+)", rank: "([^"]+)"/g,
  )];
  return new Map(matches.map((match) => [
    Number(match[2]),
    {
      id: match[1],
      encyclopediaNo: Number(match[2]),
      name: match[3],
      system: match[4],
      rank: match[5],
    },
  ]));
};

const splitFoodSections = (source) => {
  const headings = [...source.matchAll(/^##\s+(\d{3})\s+(.+)$/gm)];
  return headings.map((match, index) => ({
    lineNumber: source.slice(0, match.index).split(/\r?\n/).length,
    encyclopediaNo: Number(match[1]),
    foodName: match[2].trim(),
    body: source.slice(match.index, headings[index + 1]?.index ?? source.length),
  }));
};

const splitMoveBlocks = (section) => {
  const headings = [...section.body.matchAll(/^###\s+(.+)$/gm)];
  return headings.map((match, index) => {
    const rawTitle = match[1].trim();
    const tier = rawTitle.startsWith("Lv1固有技")
      ? "lv1"
      : rawTitle.startsWith("高Lv固有技")
        ? "highLevel"
        : "normal";
    return {
      tier,
      name: rawTitle.replace(/^Lv1固有技：/u, "").replace(/^高Lv固有技：/u, "").trim(),
      body: section.body.slice(match.index, headings[index + 1]?.index ?? section.body.length),
      lineNumber: section.lineNumber + section.body.slice(0, match.index).split(/\r?\n/).length - 1,
    };
  });
};

const addEffect = (effects, effect) => {
  effects.push(removeUndefined(effect));
};

const inferTarget = (body, hasDamage) => {
  if (body.includes("敵全体＋味方全体")) return hasDamage ? "allEnemies" : "allAllies";
  if (body.includes("敵全体")) return "allEnemies";
  if (body.includes("味方全体")) return "allAllies";
  if (body.includes("味方1体")) return "singleAlly";
  if (body.includes("自身")) return "self";
  if (body.includes("特殊")) return hasDamage ? "allEnemies" : "self";
  return hasDamage ? "singleEnemy" : "self";
};

const parseAttribute = (body) => {
  if (body.includes("属性：熱")) return "heat";
  if (body.includes("属性：冷")) return "cold";
  if (body.includes("属性：草")) return "grass";
  return "none";
};

const parseFractionOrPercent = (text, fullFallback = undefined) => {
  if (text.includes("全回復") || text.includes("満タン")) return 1;
  const percent = text.match(/(\d+)%/u);
  if (percent) return Number(percent[1]) / 100;
  const fraction = text.match(/(\d+)\/(\d+)/u);
  if (fraction) return toRatio(fraction[1], fraction[2]);
  return fullFallback;
};

const statTargetFor = (line, moveTarget, sign) => {
  if (line.includes("敵全体")) return "allEnemies";
  if (line.includes("敵")) return "singleEnemy";
  if (line.includes("味方全体")) return "allAllies";
  if (line.includes("味方1体")) return "singleAlly";
  if (line.includes("自身") || line.includes("使用者")) return "self";
  if (sign < 0) return moveTarget === "allEnemies" ? "allEnemies" : "singleEnemy";
  return moveTarget === "allAllies" ? "allAllies" : "self";
};

const parseStatLine = (line, effects, moveTarget, options = {}) => {
  const stats = [
    ["attack", "攻撃"],
    ["defense", "防御"],
  ];
  for (const [stat, label] of stats) {
    const maxPattern = new RegExp(`${label}を最大段階まで上昇`, "u");
    if (maxPattern.test(line)) {
      addEffect(effects, {
        type: "statStage",
        target: statTargetFor(line, moveTarget, 1),
        stat,
        mode: "setToMax",
        stages: 1,
        durationTurns: 3,
        trigger: options.trigger,
      });
      continue;
    }

    const pattern = new RegExp(`(?:(\\d+)%で)?(?:敵全体の|敵全体|敵の|自身の|使用後、自身の|攻撃前に自身の|味方全体の|味方全体)?${label}([+-])([123])`, "gu");
    for (const match of line.matchAll(pattern)) {
      const rawStages = Number(match[3]) * (match[2] === "-" ? -1 : 1);
      addEffect(effects, {
        type: "statStage",
        target: statTargetFor(line, moveTarget, rawStages),
        stat,
        mode: rawStages >= 3 ? "setToMax" : undefined,
        stages: rawStages >= 3 ? 1 : rawStages,
        durationTurns: 3,
        chance: match[1] ? toChance(match[1]) : undefined,
        trigger: options.trigger,
      });
    }
  }
};

const applyDamageOptions = (effect, mutator) => {
  if (effect.type === "damage") return mutator(effect);
  if (effect.type === "multiHit") return { ...effect, damage: mutator(effect.damage) };
  if (effect.type === "conditional") {
    return {
      ...effect,
      effects: effect.effects?.map((nested) => applyDamageOptions(nested, mutator)),
      whenTrue: effect.whenTrue?.map((nested) => applyDamageOptions(nested, mutator)),
      whenFalse: effect.whenFalse?.map((nested) => applyDamageOptions(nested, mutator)),
    };
  }
  if (effect.type === "randomChoice") {
    return { ...effect, choices: effect.choices.map((choice) => choice.map((nested) => applyDamageOptions(nested, mutator))) };
  }
  if (effect.type === "randomPick") {
    return { ...effect, pool: effect.pool.map((choice) => choice.map((nested) => applyDamageOptions(nested, mutator))) };
  }
  return effect;
};

const parseDamageEffects = (body, moveTarget, baseMultiplier) => {
  const target = moveTarget === "singleEnemy" ? undefined : moveTarget;
  let effects = [];

  const rangedHits = body.match(/(\d+)～(\d+)(?:回|連撃)/u);
  const fixedHits = body.match(/(\d+)連続攻撃|(\d+)回攻撃/u);
  if (rangedHits) {
    effects = [{
      type: "multiHit",
      minHits: Number(rangedHits[1]),
      maxHits: Number(rangedHits[2]),
      damage: { type: "damage", multiplier: baseMultiplier, target },
    }];
  } else if (fixedHits) {
    effects = [{
      type: "multiHit",
      minHits: Number(fixedHits[1] ?? fixedHits[2]),
      damage: { type: "damage", multiplier: baseMultiplier, target },
    }];
  } else {
    effects = [{ type: "damage", multiplier: baseMultiplier, target }];
  }

  const attributeConditional = body.match(/([熱冷草])属性への攻撃時は威力(\d+(?:\.\d+)?)倍/u);
  if (attributeConditional) {
    const attribute = attributeConditional[1] === "熱" ? "heat" : attributeConditional[1] === "冷" ? "cold" : "grass";
    effects = [{
      type: "conditional",
      condition: { type: "targetAttribute", attribute },
      whenTrue: [{ type: "damage", multiplier: Number(attributeConditional[2]), target }],
      whenFalse: [{ type: "damage", multiplier: baseMultiplier, target }],
    }];
  }

  const selfHpConditional = body.match(/自身のHPが50%以下なら.*?(\d+(?:\.\d+)?)倍/u);
  if (selfHpConditional) {
    effects = [{
      type: "conditional",
      condition: { type: "selfHpAtMost", ratio: 0.5 },
      whenTrue: [{ type: "damage", multiplier: Number(selfHpConditional[1]), target }],
      whenFalse: [{ type: "damage", multiplier: baseMultiplier, target }],
    }];
  }

  const targetHpConditional = body.match(/HP(?:が)?半分以下.*?(\d+(?:\.\d+)?)倍/u);
  if (targetHpConditional) {
    effects = [{
      type: "conditional",
      condition: { type: "targetHpAtMost", ratio: 0.5 },
      whenTrue: [{ type: "damage", multiplier: Number(targetHpConditional[1]), target }],
      whenFalse: [{ type: "damage", multiplier: baseMultiplier, target }],
    }];
  }

  return effects;
};

const parseHealLine = (line, effects, moveTarget, hasDamage) => {
  if (!/HP|SP/u.test(line)) return;
  const healHpMatch = /HP/u.test(line) && /回復|復帰/u.test(line);
  const healSpMatch = /SP/u.test(line) && /回復/u.test(line);

  if (line.includes("戦闘不能")) {
    addEffect(effects, {
      type: "revive",
      target: line.includes("全員") ? "allAllies" : "singleAlly",
      hpRatio: parseFractionOrPercent(line, 1),
    });
    return;
  }

  if (healHpMatch) {
    const target = line.includes("味方全体") ? "allAllies" : line.includes("味方1体") ? "singleAlly" : line.includes("自身") || line.includes("使用者") ? "self" : moveTarget;
    addEffect(effects, {
      type: "healHp",
      target: target !== moveTarget || hasDamage ? target : undefined,
      trigger: hasDamage ? "afterDamage" : undefined,
      heal: { valueType: "maxHpRatio", amount: parseFractionOrPercent(line, 1) },
    });
  }

  if (healSpMatch) {
    const target = line.includes("味方全体") ? "allAllies" : line.includes("使用者") || line.includes("自身") ? "self" : moveTarget;
    addEffect(effects, {
      type: "healSp",
      target: target !== moveTarget ? target : undefined,
      valueType: "maxSpRatio",
      amount: parseFractionOrPercent(line, line.includes("全回復") ? 1 : undefined) ?? 0.25,
    });
  }
};

const parseLineEffects = (line, moveTarget, hasDamage = false) => {
  const effects = [];
  parseStatLine(line, effects, moveTarget);
  parseHealLine(line, effects, moveTarget, hasDamage);

  if (line.includes("バリア")) {
    addEffect(effects, {
      type: "barrier",
      target: line.includes("味方全体") ? "allAllies" : "self",
      hpRatio: parseFractionOrPercent(line, 0.4),
    });
  }
  if (line.includes("弱体効果")) {
    addEffect(effects, {
      type: "cleanse",
      target: line.includes("味方全体") ? "allAllies" : "self",
      mode: line.includes("すべて") || line.includes("全体弱体解除") ? "all" : "one",
    });
  }
  if (line.includes("強化効果")) {
    addEffect(effects, { type: "removeBuff", target: "singleEnemy", mode: line.includes("すべて") ? "all" : "one" });
  }
  if (line.includes("命中率") && line.includes("低下")) {
    addEffect(effects, {
      type: "accuracyModifier",
      target: line.includes("敵全体") ? "allEnemies" : "singleEnemy",
      accuracyDelta: line.includes("大低下") ? -40 : -20,
      durationTurns: 3,
    });
  }
  if (line.includes("回避率") && line.includes("アップ")) {
    addEffect(effects, {
      type: "evasionModifier",
      target: line.includes("味方全体") ? "allAllies" : "self",
      evasionChance: line.includes("大アップ") ? 0.7 : 0.3,
      durationTurns: 3,
    });
  }
  return effects;
};

const parseBodyEffects = (body, target, baseMultiplier) => {
  const hasDamage = baseMultiplier !== undefined;
  let effects = [];
  if (hasDamage) effects = parseDamageEffects(body, target, baseMultiplier);
  const rawLines = body.split(/\r?\n/)
    .map((rawLine) => ({
      isSubBullet: /^\s+\*/u.test(rawLine),
      text: rawLine.replace(/^\s*\*\s*/u, "").trim(),
    }))
    .filter((line) => line.text.length > 0);
  for (const { text: line, isSubBullet } of rawLines) {
    if (isSubBullet) continue;
    if (/^(対象|属性|威力|SP|命中)：/u.test(line)) continue;
    if (line.startsWith("以下からランダムで")) continue;
    if (line.startsWith("使用後、自身に以下のどちらか")) continue;
    if (line.startsWith("追加攻撃はSP")) continue;
    if (/^\d+～\d+回|^\d+連続攻撃|^\d+回攻撃/u.test(line)) continue;
    parseStatLine(line, effects, target, { trigger: line.includes("攻撃前") ? "beforeDamage" : undefined });
    parseHealLine(line, effects, target, hasDamage);

    const drain = line.match(/(?:与えた|与|与ダメージ|与えた総ダメージ).*?(\d+)%.*?HP/u);
    if (drain) addEffect(effects, { type: "drain", ratio: toChance(drain[1]), trigger: "afterDamage" });

    const defenseIgnore = line.match(/防御(?:を)?(\d+)%?無視/u);
    if (defenseIgnore) {
      const ratio = Number(defenseIgnore[1]) > 1 ? Number(defenseIgnore[1]) / 100 : Number(defenseIgnore[1]);
      effects = effects.map((effect) => applyDamageOptions(effect, (damage) => ({ ...damage, defenseIgnoreRatio: ratio })));
    }
    if (line.includes("防御を完全無視")) {
      effects = effects.map((effect) => applyDamageOptions(effect, (damage) => ({ ...damage, defenseIgnoreRatio: 1 })));
    }
    const positiveDefenseIgnore = line.match(/防御上昇(?:効果)?を(\d+)段階無視/u);
    if (positiveDefenseIgnore) {
      effects = effects.map((effect) => applyDamageOptions(effect, (damage) => ({
        ...damage,
        ignorePositiveDefenseStages: Number(positiveDefenseIgnore[1]),
      })));
    }
    if (line.includes("防御上昇効果を無視")) {
      effects = effects.map((effect) => applyDamageOptions(effect, (damage) => ({
        ...damage,
        ignoreAllPositiveDefenseStages: true,
      })));
    }
    if (line.includes("軽減")) {
      addEffect(effects, {
        type: "damageReduction",
        target: "self",
        ratio: parseFractionOrPercent(line, 0.5),
        hitCount: line.includes("1回") ? 1 : undefined,
        durationTurns: line.includes("1ターン") ? 1 : line.includes("3ターン") ? 3 : undefined,
      });
    }
    if (line.includes("バリア")) {
      addEffect(effects, { type: "barrier", target: line.includes("味方全体") ? "allAllies" : "self", hpRatio: parseFractionOrPercent(line, 0.4) });
    }
    if (line.includes("弱体効果")) {
      addEffect(effects, { type: "cleanse", target: line.includes("味方全体") ? "allAllies" : "self", mode: line.includes("すべて") ? "all" : "one" });
    }
    if (line.includes("強化効果")) {
      addEffect(effects, { type: "removeBuff", target: "singleEnemy", mode: line.includes("すべて") ? "all" : "one" });
    }
    if (line.includes("命中率") && line.includes("低下")) {
      addEffect(effects, { type: "accuracyModifier", target: line.includes("敵全体") ? "allEnemies" : "singleEnemy", accuracyDelta: line.includes("大低下") ? -40 : -20, durationTurns: 3 });
    }
    if (line.includes("回避率") && line.includes("アップ")) {
      addEffect(effects, { type: "evasionModifier", target: line.includes("味方全体") ? "allAllies" : "self", evasionChance: line.includes("大アップ") ? 0.7 : 0.3, durationTurns: 3 });
    }
    const regeneration = line.match(/(\d+)ターン.*?毎ターンHP(\d+)\/(\d+)回復/u);
    if (regeneration || line.includes("3ターン継続回復")) {
      addEffect(effects, {
        type: "regeneration",
        target: "self",
        hpRatio: regeneration ? toRatio(regeneration[2], regeneration[3]) : 0.1,
        durationTurns: regeneration ? Number(regeneration[1]) : 3,
      });
    }
    if (line.includes("回復量25%低下")) {
      addEffect(effects, { type: "accuracyModifier", target: "singleEnemy", accuracyDelta: -10, durationTurns: 3 });
    }
    if (line.includes("使用するたび威力")) {
      continue;
    }
    if (line.includes("もう一度同じ攻撃")) {
      addEffect(effects, { type: "repeatMove", chance: 0.5, repeatCount: 1, consumeSp: false });
    }
    if (line.includes("回避成功時")) {
      addEffect(effects, {
        type: "reactive",
        target: "self",
        reactiveTrigger: "afterEvade",
        durationTurns: 3,
        effects: [{ type: "healSp", target: "self", valueType: "flat", amount: 3 }],
      });
    }
  }

  if (body.includes("ランダムで1つ")) {
    const choices = rawLines
      .filter((line) => line.isSubBullet)
      .map((line) => line.text)
      .filter((line) => /^攻撃|^防御|^命中|^追加/u.test(line))
      .map((line) => line.includes("追加")
        ? [{ type: "damage", multiplier: Number(line.match(/(\d+(?:\.\d+)?)倍/u)?.[1] ?? 1.5) }]
        : parseLineEffects(line, target, hasDamage))
      .filter((choice) => choice.length > 0);
    if (choices.length > 0) addEffect(effects, { type: "randomChoice", choices });
  }
  if (body.includes("どちらかをランダム付与")) {
    addEffect(effects, {
      type: "randomChoice",
      target: "self",
      choices: [
        [{ type: "statStage", target: "self", stat: "attack", stages: 1, durationTurns: 3 }],
        [{ type: "statStage", target: "self", stat: "defense", stages: 1, durationTurns: 3 }],
      ],
    });
  }
  if (body.includes("ランダムで3つ発動")) {
    const pool = rawLines
      .filter((line) => line.isSubBullet)
      .map((line) => line.text)
      .filter((line) => /HP|SP|攻撃|防御|バリア/u.test(line) && !/対象|以下/u.test(line))
      .map((line) => parseLineEffects(line, target, hasDamage))
      .filter((choice) => choice.length > 0);
    if (pool.length > 0) addEffect(effects, { type: "randomPick", count: 3, replacement: false, pool });
  }

  return effects;
};

const inferRole = (effects) => {
  const hasDamage = effects.some((effect) =>
    effect.type === "damage" ||
    effect.type === "multiHit" ||
    effect.type === "repeatMove" ||
    effect.type === "conditional" ||
    effect.type === "randomChoice" && effect.choices.some((choice) => choice.some((nested) => nested.type === "damage")) ||
    effect.type === "randomPick" && effect.pool.some((choice) => choice.some((nested) => nested.type === "damage")),
  );
  if (hasDamage) return "attack";
  if (effects.some((effect) => effect.type === "healHp")) return "heal";
  if (effects.some((effect) => ["statStage", "accuracyModifier", "evasionModifier", "removeBuff"].includes(effect.type) && (effect.target === "singleEnemy" || effect.target === "allEnemies"))) return "debuff";
  if (effects.some((effect) => effect.type === "statStage")) return "buff";
  return "support";
};

const createMove = ({ food, foodName, block, exclusiveMoveCount }) => {
  const body = block.body;
  const sp = body.match(/SP：?(\d+)/u);
  if (!sp) {
    unsupported.push({ foodName, tier: block.tier, name: block.name, lineNumber: block.lineNumber, reason: "SP cost not found" });
    return null;
  }
  const accuracy = body.match(/命中：?(\d+)%/u);
  const power = body.match(/(?:威力|合計期待威力)：?約?(\d+(?:\.\d+)?)倍/u);
  const target = inferTarget(body, power !== null);
  const effects = parseBodyEffects(body, target, power ? Number(power[1]) : undefined);
  const uniqueIndex = block.tier === "highLevel" ? 2 : 1;

  if (block.tier === "normal" && exclusiveMoveCount !== 1) {
    ambiguous.push({ foodName, tier: block.tier, reason: "normal unique move found for a 2-tier unique food" });
  }
  if (block.tier !== "normal" && exclusiveMoveCount !== 2) {
    ambiguous.push({ foodName, tier: block.tier, reason: "tiered unique move found for a 1-tier unique food" });
  }
  if (effects.length === 0) {
    unsupported.push({ foodName, tier: block.tier, name: block.name, lineNumber: block.lineNumber, reason: "no supported effects parsed", body });
    return null;
  }

  const baseDamage = effects.find((effect) => effect.type === "damage");
  const usageScaling = body.includes("使用するたび威力")
    ? { property: "damageMultiplier", perUse: 0.5, max: 4.5 }
    : undefined;

  return removeUndefined({
    id: `move_exclusive_${food.id}_${String(uniqueIndex).padStart(2, "0")}`,
    name: block.name,
    system: food.system,
    rank: rankByFoodRank[food.rank],
    attribute: parseAttribute(body),
    target,
    role: inferRole(effects),
    spCost: Number(sp[1]),
    accuracy: body.includes("必中") ? 100 : accuracy ? Number(accuracy[1]) : 100,
    guaranteedHit: body.includes("必中") ? true : undefined,
    priority: body.includes("必ず先制") || body.includes("先制") ? 1 : undefined,
    oncePerBattle: body.includes("1戦につき1回") || body.includes("1戦闘に1回") ? true : undefined,
    cooldownTurns: Number(body.match(/再使用(\d+)ターン/u)?.[1] ?? "") || undefined,
    usageScaling,
    effects,
    isExclusive: true,
    description: body.split(/\r?\n/).map((line) => line.trim()).filter(Boolean).join("\n"),
    uniqueFoodId: food.id,
    uniqueFoodName: foodName,
    uniqueTier: block.tier,
    baseDamageMultiplier: baseDamage?.multiplier,
  });
};

const source = readFileSync(sourcePath, "utf8");
const foodsByNo = parseFoods();
const sections = splitFoodSections(source);
const tieredFoodNumbers = new Set(
  sections
    .filter((section) => splitMoveBlocks(section).some((block) => block.tier === "lv1"))
    .map((section) => section.encyclopediaNo),
);
const parsed = [];
const links = [];

for (const section of sections) {
  const food = foodsByNo.get(section.encyclopediaNo);
  if (!food) {
    unsupported.push({ foodName: section.foodName, lineNumber: section.lineNumber, reason: "FoodId not found" });
    continue;
  }

  const exclusiveMoveCount = tieredFoodNumbers.has(section.encyclopediaNo) ? 2 : 1;
  const blocks = splitMoveBlocks(section);
  if (exclusiveMoveCount === 1 && blocks.length !== 1) ambiguous.push({ foodName: section.foodName, reason: `expected 1 move block, got ${blocks.length}` });
  if (exclusiveMoveCount === 2 && (blocks.filter((block) => block.tier === "lv1").length !== 1 || blocks.filter((block) => block.tier === "highLevel").length !== 1)) {
    ambiguous.push({ foodName: section.foodName, reason: "expected lv1 and highLevel move blocks" });
  }

  for (const block of blocks) {
    const move = createMove({ food, foodName: section.foodName, block, exclusiveMoveCount });
    if (move) {
      parsed.push(move);
      links.push({
        foodId: food.id,
        foodName: section.foodName,
        moveId: move.id,
        uniqueTier: move.uniqueTier,
      });
    }
  }
}

const duplicateIds = parsed
  .map((move) => move.id)
  .filter((id, index, ids) => ids.indexOf(id) !== index);
if (duplicateIds.length > 0) ambiguous.push({ reason: `duplicate generated ids: ${[...new Set(duplicateIds)].join(", ")}` });

const tierCounts = {
  normal: parsed.filter((move) => move.uniqueTier === "normal").length,
  lv1: parsed.filter((move) => move.uniqueTier === "lv1").length,
  highLevel: parsed.filter((move) => move.uniqueTier === "highLevel").length,
};
const master = {
  notice: "AUTO-GENERATED - DO NOT EDIT. Run npm run import:unique-moves.",
  source: "docs/battle/moves/UNIQUE_MOVE_SPEC.md",
  uniqueFoodCount: sections.length,
  normalUniqueMoveCount: tierCounts.normal,
  lv1UniqueMoveCount: tierCounts.lv1,
  highLevelUniqueMoveCount: tierCounts.highLevel,
  uniqueMoveCount: parsed.length,
  unsupportedCount: unsupported.length,
  ambiguousCount: ambiguous.length,
  unsupported,
  ambiguous,
  foodLinks: links,
  moves: parsed,
};

mkdirSync(dirname(outputPath), { recursive: true });
writeFileSync(`${outputPath}.tmp`, `${JSON.stringify(master, null, 2)}\n`, "utf8");

if (
  unsupported.length > 0 ||
  ambiguous.length > 0 ||
  sections.length !== 123 ||
  tierCounts.normal !== 111 ||
  tierCounts.lv1 !== 12 ||
  tierCounts.highLevel !== 12 ||
  parsed.length !== 135
) {
  console.error(`Unique move import failed: parsed=${parsed.length} unsupported=${unsupported.length} ambiguous=${ambiguous.length}`);
  console.error(JSON.stringify({
    uniqueFoodCount: sections.length,
    tierCounts,
    unsupported,
    ambiguous,
  }, null, 2));
  process.exit(1);
}

writeFileSync(outputPath, `${JSON.stringify(master, null, 2)}\n`, "utf8");
console.log("Unique move import passed: parsed=135 unsupported=0 ambiguous=0");
