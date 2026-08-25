import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";

const root = process.cwd();
const sourcePath = resolve(root, "docs/battle/moves/COMMON_MOVE_SPEC.md");
const outputPath = resolve(root, "features/battle/data/generated/commonMoves.json");

const systemMap = new Map([
  ["肉系統", "meat"],
  ["魚介系統", "seafood"],
  ["パン系統", "bread"],
  ["ご飯系統", "rice"],
  ["麺系統", "noodle"],
  ["野菜系統", "vegetable"],
  ["乳製品系統", "dairy"],
  ["タマゴ系統", "egg"],
  ["スイーツ系統", "sweet"],
]);

const systemLabels = {
  meat: "肉",
  seafood: "魚介",
  bread: "パン",
  rice: "ご飯",
  noodle: "麺",
  vegetable: "野菜",
  dairy: "乳製品",
  egg: "タマゴ",
  sweet: "スイーツ",
};

const validRanks = new Set(["D", "C", "B", "A", "S"]);
const rankLine = /^\*\s+(.+?)【([DCBAS])】(.+)$/u;

const unsupported = [];
const ambiguous = [];
const parsed = [];
const systemIndexes = Object.fromEntries([...systemMap.values()].map((system) => [system, 0]));

const toRatio = (numerator, denominator) => Number(numerator) / Number(denominator);
const roundPercentChance = (value) => Number(value) / 100;
const moveIdFor = (system) => {
  systemIndexes[system] += 1;
  return `move_common_${system}_${String(systemIndexes[system]).padStart(2, "0")}`;
};

const removeUndefined = (value) => {
  if (Array.isArray(value)) return value.map(removeUndefined);
  if (!value || typeof value !== "object") return value;
  return Object.fromEntries(
    Object.entries(value)
      .filter(([, entryValue]) => entryValue !== undefined)
      .map(([key, entryValue]) => [key, removeUndefined(entryValue)]),
  );
};

const inferTarget = ({ section, body, hasDamage }) => {
  if (section === "全体") return "allEnemies";
  if (section === "全体回復" || body.includes("味方全体")) return "allAllies";
  if (body.includes("味方1体") || body.includes("味方HP")) return "singleAlly";
  if (body.includes("敵")) return hasDamage ? "singleEnemy" : "singleEnemy";
  if (hasDamage) return "singleEnemy";
  return "self";
};

const inferStatTarget = ({ section, body, hasDamage, direction }) => {
  if (body.includes("味方全体")) return "allAllies";
  if (body.includes("使用者") || body.includes("自身")) return "self";
  if (body.includes("敵")) return section === "全体" ? "allEnemies" : "singleEnemy";
  if (direction === "down" && hasDamage) return section === "全体" ? "allEnemies" : "singleEnemy";
  return "self";
};

const addEffect = (effects, effect) => {
  effects.push(removeUndefined(effect));
};

const parseHpHeal = (body, effects, { target, hasDamage }) => {
  const healTarget = body.includes("味方全体")
    ? "allAllies"
    : body.includes("味方1体") || body.includes("味方HP")
      ? "singleAlly"
      : "self";
  const explicitTarget = hasDamage || healTarget !== target ? healTarget : undefined;

  if (/HP全回復/u.test(body)) {
    addEffect(effects, {
      type: "healHp",
      target: explicitTarget,
      trigger: hasDamage ? "afterDamage" : undefined,
      heal: { valueType: "maxHpRatio", amount: 1 },
    });
    return;
  }

  const hpFraction = body.match(/HP(?:を)?(\d+)\/(\d+)/u);
  if (hpFraction) {
    addEffect(effects, {
      type: "healHp",
      target: explicitTarget,
      trigger: hasDamage ? "afterDamage" : undefined,
      heal: {
        valueType: "maxHpRatio",
        amount: toRatio(hpFraction[1], hpFraction[2]),
      },
    });
  }
};

const parseSpHeal = (body, effects, { target }) => {
  const healTarget = body.includes("味方全体") ? "allAllies" : target;
  const explicitTarget = healTarget !== target ? healTarget : undefined;
  const spFraction = body.match(/SP(?:を最大SPの)?(\d+)\/(\d+)/u);
  if (spFraction) {
    addEffect(effects, {
      type: "healSp",
      target: explicitTarget,
      valueType: "maxSpRatio",
      amount: toRatio(spFraction[1], spFraction[2]),
    });
    return;
  }
  if (body.includes("SP少量回復")) {
    addEffect(effects, {
      type: "healSp",
      target: explicitTarget,
      valueType: "flat",
      amount: 3,
    });
  }
};

const parseCleanse = (body, effects, { target }) => {
  if (!body.includes("弱体")) return;
  const cleanseTarget = body.includes("味方全体") ? "allAllies" : target;
  addEffect(effects, {
    type: "cleanse",
    target: cleanseTarget !== target ? cleanseTarget : undefined,
    mode: body.includes("すべて") || body.includes("弱体解除") ? "all" : "one",
  });
};

const addStatStage = (body, effects, context) => {
  let consumed = body;
  const stats = [
    ["attack", "攻撃"],
    ["defense", "防御"],
  ];

  for (const [stat, label] of stats) {
    for (const [direction, arrow, sign] of [["up", "↑", 1], ["down", "↓", -1]]) {
      const leadingChance = new RegExp(`(\\d+)%で(?:敵(?:の)?)?${label}${arrow}([12])`, "gu");
      consumed = consumed.replace(leadingChance, (_match, chance, stages) => {
        addEffect(effects, {
          type: "statStage",
          target: inferStatTarget({ ...context, body, direction }),
          stat,
          stages: Number(stages) * sign,
          durationTurns: 3,
          chance: roundPercentChance(chance),
        });
        return "";
      });

      const trailingChance = new RegExp(`(?:敵(?:の)?)?${label}${arrow}([12])（(\\d+)%）`, "gu");
      consumed = consumed.replace(trailingChance, (_match, stages, chance) => {
        addEffect(effects, {
          type: "statStage",
          target: inferStatTarget({ ...context, body, direction }),
          stat,
          stages: Number(stages) * sign,
          durationTurns: 3,
          chance: roundPercentChance(chance),
        });
        return "";
      });

      const noChance = new RegExp(`(?:敵(?:の)?|使用者(?:の)?)?${label}${arrow}([12])`, "gu");
      consumed = consumed.replace(noChance, (_match, stages) => {
        addEffect(effects, {
          type: "statStage",
          target: inferStatTarget({ ...context, body, direction }),
          stat,
          stages: Number(stages) * sign,
          durationTurns: 3,
        });
        return "";
      });
    }
  }
};

const createDamageEffects = (body, target, baseMultiplier) => {
  if (body.includes("2連撃")) {
    return [{ type: "multiHit", minHits: 2, damage: { type: "damage", multiplier: baseMultiplier } }];
  }
  const selfLowHp = body.match(/自分のHPが半分以下なら(\d+(?:\.\d+)?)倍/u);
  if (selfLowHp) {
    return [{
      type: "conditional",
      condition: { type: "selfHpAtMost", ratio: 0.5 },
      whenTrue: [{ type: "damage", multiplier: Number(selfLowHp[1]) }],
      whenFalse: [{ type: "damage", multiplier: baseMultiplier }],
    }];
  }
  const targetLowHp = body.match(/HP半分以下の敵には(\d+(?:\.\d+)?)倍/u);
  if (targetLowHp) {
    return [{
      type: "conditional",
      condition: { type: "targetHpAtMost", ratio: 0.5 },
      whenTrue: [{ type: "damage", multiplier: Number(targetLowHp[1]) }],
      whenFalse: [{ type: "damage", multiplier: baseMultiplier }],
    }];
  }
  const variablePower = body.match(/威力が(\d+(?:\.\d+)?)～(\d+(?:\.\d+)?)倍で変動/u);
  if (variablePower) {
    const min = Number(variablePower[1]);
    const max = Number(variablePower[2]);
    const mid = Number(((min + max) / 2).toFixed(2));
    return [{
      type: "randomChoice",
      choices: [min, mid, max].map((multiplier) => [{ type: "damage", multiplier }]),
    }];
  }
  return [{ type: "damage", multiplier: baseMultiplier, target: target === "singleEnemy" ? undefined : target }];
};

const parseSpecialEffects = (body, effects, context) => {
  if (body.includes("被ダメージ50%") || body.includes("受けるダメージ50%")) {
    addEffect(effects, {
      type: "damageReduction",
      target: "self",
      ratio: 0.5,
      durationTurns: body.includes("1ターン") ? 1 : undefined,
      hitCount: body.includes("次に") ? 1 : undefined,
    });
  }

  const nextPower = body.match(/次の攻撃威力(\d+(?:\.\d+)?)倍/u);
  if (nextPower) {
    addEffect(effects, {
      type: "nextAttackBoost",
      target: "self",
      multiplier: Number(nextPower[1]),
      untilUsed: true,
    });
  }

  if (body.includes("次の攻撃命中100%")) {
    addEffect(effects, {
      type: "nextAccuracyBoost",
      target: "self",
      accuracy: 100,
      untilUsed: true,
    });
  }

  if (body.includes("命中率上昇")) {
    addEffect(effects, {
      type: "accuracyModifier",
      target: "self",
      accuracyDelta: 20,
      durationTurns: 3,
    });
  }

  const accuracyDown = body.match(/命中率低下効果（(\d+)%）/u);
  if (accuracyDown) {
    addEffect(effects, {
      type: "accuracyModifier",
      target: context.target,
      accuracyDelta: -20,
      durationTurns: 3,
      chance: roundPercentChance(accuracyDown[1]),
    });
  }

  if (body.includes("回避率大アップ")) {
    addEffect(effects, { type: "evasionModifier", target: "self", evasionChance: 70, durationTurns: 3 });
  } else if (body.includes("回避率アップ")) {
    addEffect(effects, { type: "evasionModifier", target: "self", evasionChance: 50, durationTurns: 3 });
  }

  const evasionDownPrefix = body.match(/(\d+)%で回避↓/u);
  const evasionDownAmount = body.match(/回避率低下（(\d+)%）/u);
  if (evasionDownPrefix || evasionDownAmount) {
    addEffect(effects, {
      type: "evasionModifier",
      target: context.target,
      evasionChance: -Number((evasionDownAmount ?? evasionDownPrefix)[1]),
      durationTurns: 3,
      chance: evasionDownPrefix ? roundPercentChance(evasionDownPrefix[1]) : undefined,
    });
  }

  const explicitRegeneration = body.match(/(\d+)ターン、各ターン最大HPの(\d+)\/(\d+)回復/u);
  if (explicitRegeneration) {
    addEffect(effects, {
      type: "regeneration",
      target: "self",
      hpRatio: toRatio(explicitRegeneration[2], explicitRegeneration[3]),
      durationTurns: Number(explicitRegeneration[1]),
    });
  } else if (body.includes("3ターン継続回復")) {
    addEffect(effects, { type: "regeneration", target: "self", hpRatio: 0.1, durationTurns: 3 });
  }

  if (body.includes("与ダメージの10%回復")) {
    addEffect(effects, { type: "drain", ratio: 0.1, trigger: "afterDamage" });
  }

  if (body.includes("敵の能力上昇をコピー")) {
    addEffect(effects, { type: "copyBuffs", target: "singleEnemy", stats: ["attack", "defense"] });
  }

  if (body.includes("自身の属性を任意変更")) {
    addEffect(effects, { type: "changeAttribute", target: "self", selection: "runtimeChoice", durationTurns: 3 });
  }

  if (body.includes("攻撃または防御がランダムで↑2")) {
    addEffect(effects, {
      type: "randomChoice",
      target: "self",
      choices: [
        [{ type: "statStage", stat: "attack", stages: 2, durationTurns: 3 }],
        [{ type: "statStage", stat: "defense", stages: 2, durationTurns: 3 }],
      ],
    });
  }
};

const inferRole = (effects) => {
  const hasDamage = effects.some((effect) =>
    effect.type === "damage" ||
    effect.type === "multiHit" ||
    effect.type === "conditional" ||
    effect.type === "randomChoice" && effect.choices.some((choice) => choice.some((nested) => nested.type === "damage")),
  );
  if (hasDamage) return "attack";
  if (effects.some((effect) => effect.type === "healHp")) return "heal";
  if (effects.some((effect) => ["statStage", "accuracyModifier", "evasionModifier", "removeBuff"].includes(effect.type) && (effect.target === "singleEnemy" || effect.target === "allEnemies"))) return "debuff";
  if (effects.some((effect) => effect.type === "statStage")) return "buff";
  return "support";
};

const parseMove = ({ lineNumber, name, rank, body, system, section }) => {
  if (!validRanks.has(rank)) {
    ambiguous.push({ lineNumber, name, reason: `unknown rank ${rank}` });
    return null;
  }

  const sp = body.match(/SP(\d+)/u);
  if (!sp) {
    unsupported.push({ lineNumber, name, reason: "SP cost not found" });
    return null;
  }

  const accuracy = body.match(/命中(\d+)%/u);
  const baseMultiplier = body.match(/^\s*(\d+(?:\.\d+)?)倍/u);
  const hasDamage = baseMultiplier !== null;
  const target = inferTarget({ section, body, hasDamage });
  const effects = [];

  if (hasDamage) {
    for (const effect of createDamageEffects(body, target, Number(baseMultiplier[1]))) addEffect(effects, effect);
  }

  addStatStage(body, effects, { section, body, hasDamage });
  parseHpHeal(body, effects, { target, hasDamage });
  parseSpHeal(body, effects, { target });
  parseCleanse(body, effects, { target });
  parseSpecialEffects(body, effects, { target, hasDamage });

  if (effects.length < 1) {
    unsupported.push({ lineNumber, name, reason: "no supported effect parsed", body });
    return null;
  }

  const cooldown = body.match(/再使用(\d+)ターン/u);
  const role = inferRole(effects);
  const move = {
    id: moveIdFor(system),
    name,
    system,
    rank,
    attribute: "none",
    target,
    role,
    spCost: Number(sp[1]),
    accuracy: accuracy ? Number(accuracy[1]) : 100,
    cooldownTurns: cooldown ? Number(cooldown[1]) : undefined,
    effects,
    isExclusive: false,
    description: body,
  };

  return removeUndefined(move);
};

const source = readFileSync(sourcePath, "utf8");
let currentSystem = "";
let currentSection = "";

for (const [index, line] of source.split(/\r?\n/).entries()) {
  const systemHeading = line.match(/^# \d+\. (.+)$/u);
  if (systemHeading && systemMap.has(systemHeading[1])) currentSystem = systemMap.get(systemHeading[1]);

  const sectionHeading = line.match(/^## (.+)$/u);
  if (sectionHeading) currentSection = sectionHeading[1];

  const match = line.match(rankLine);
  if (!match) continue;

  if (!currentSystem) {
    ambiguous.push({ lineNumber: index + 1, name: match[1], reason: "system heading not resolved" });
    continue;
  }

  const move = parseMove({
    lineNumber: index + 1,
    name: match[1].trim(),
    rank: match[2],
    body: match[3].trim(),
    system: currentSystem,
    section: currentSection,
  });
  if (move) parsed.push(move);
}

const duplicateIds = parsed
  .map((move) => move.id)
  .filter((id, index, ids) => ids.indexOf(id) !== index);
if (duplicateIds.length > 0) {
  ambiguous.push({ reason: `duplicate generated ids: ${[...new Set(duplicateIds)].join(", ")}` });
}

const master = {
  notice: "AUTO-GENERATED - DO NOT EDIT. Run npm run import:common-moves.",
  source: "docs/battle/moves/COMMON_MOVE_SPEC.md",
  parsedCount: parsed.length,
  unsupportedCount: unsupported.length,
  ambiguousCount: ambiguous.length,
  systems: Object.fromEntries(
    Object.entries(systemIndexes).map(([system, count]) => [system, { label: systemLabels[system], count }]),
  ),
  ranks: Object.fromEntries(["D", "C", "B", "A", "S"].map((rank) => [rank, parsed.filter((move) => move.rank === rank).length])),
  unsupported,
  ambiguous,
  moves: parsed,
};

mkdirSync(dirname(outputPath), { recursive: true });
writeFileSync(`${outputPath}.tmp`, `${JSON.stringify(master, null, 2)}\n`, "utf8");

if (unsupported.length > 0 || ambiguous.length > 0 || parsed.length !== 231) {
  console.error(`Common move import failed: parsed=${parsed.length} unsupported=${unsupported.length} ambiguous=${ambiguous.length}`);
  console.error(JSON.stringify({ unsupported, ambiguous }, null, 2));
  process.exit(1);
}

writeFileSync(outputPath, `${JSON.stringify(master, null, 2)}\n`, "utf8");
console.log(`Common move import passed: parsed=${parsed.length} unsupported=0 ambiguous=0`);
