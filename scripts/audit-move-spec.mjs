import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import vm from "node:vm";
import ts from "typescript";

const root = process.cwd();

const read = (path) => readFileSync(resolve(root, path), "utf8");

const loadTypeScriptModule = (relativePath) => {
  const source = read(relativePath).replace(/import[\s\S]*?from\s+"[^"]+";\r?\n/g, "");
  const output = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText;
  const commonJsModule = { exports: {} };
  vm.runInNewContext(
    output,
    {
      exports: commonJsModule.exports,
      Math,
      module: commonJsModule,
      Number,
      Object,
      RangeError,
      String,
    },
    { filename: relativePath },
  );
  return commonJsModule.exports;
};

const specFiles = [
  "docs/battle/moves/COMMON_MOVE_SPEC.md",
  "docs/battle/moves/UNIQUE_MOVE_SPEC.md",
];

for (const file of specFiles) {
  if (!existsSync(resolve(root, file))) {
    throw new Error(`Missing move spec: ${file}`);
  }
}

const commonSpec = read(specFiles[0]);
const uniqueSpec = read(specFiles[1]);
const combinedSpec = `${commonSpec}\n${uniqueSpec}`;
const battleTypesSource = read("features/battle/types.ts");
const resolveMoveEffectsSource = read("features/battle/logic/resolveMoveEffects.ts");
const resolveNextBattleActionSource = read("features/battle/logic/resolveNextBattleAction.ts");
const calculateMoveDamageSource = read("features/battle/logic/calculateMoveDamage.ts");
const calculateNormalAttackSource = read("features/battle/logic/calculateNormalAttack.ts");
const battleStatusesSource = read("features/battle/logic/battleStatuses.ts");

const countMatches = (source, pattern) => {
  const flags = pattern.flags.includes("g") ? pattern.flags : `${pattern.flags}g`;
  return [...source.matchAll(new RegExp(pattern.source, flags))].length;
};
const uniqueFoodCount = countMatches(uniqueSpec, /^##\s+\d{3}\s+/gmu);
const lv1UniqueMoveCount = countMatches(uniqueSpec, /^###\s+Lv1固有技/mu);
const highLevelUniqueMoveCount = countMatches(uniqueSpec, /^###\s+高Lv固有技/mu);
const normalUniqueMoveCount = uniqueFoodCount - lv1UniqueMoveCount;
const uniqueMoveCount = normalUniqueMoveCount + lv1UniqueMoveCount + highLevelUniqueMoveCount;
const commonMoveCount = countMatches(commonSpec, /^\*\s+.+【[A-Z]】/gmu);
const totalMoveCount = uniqueMoveCount + commonMoveCount;

const codeCapabilities = {
  effects: [...battleTypesSource.matchAll(/type:\s*"([^"]+)"/g)].map((match) => match[1]),
  targets: [...battleTypesSource.matchAll(/\|\s+"([^"]+)"/g)].map((match) => match[1]),
  conditions: [...battleTypesSource.matchAll(/type:\s+"(selfHpAtMost|targetHpAtMost|actedBeforeTarget|targetAttribute|selfRankLowerThanTarget|notHitThisTurn)"/g)].map((match) => match[1]),
  triggers: [...battleTypesSource.matchAll(/MoveEffectTrigger\s*=\s*([^;]+)/g)].map((match) => match[1]).join(" "),
  runtimeFields: [...battleTypesSource.matchAll(/(useCount|cooldownRemainingTurns|cooldownStartedThisTurn|usedThisBattle|moveRuntime)/g)].map((match) => match[1]),
  specialFields: [...battleTypesSource.matchAll(/(priority|oncePerBattle|cooldownTurns|usageScaling|guaranteedHit)\??:/g)].map((match) => match[1]),
  statuses: [...battleTypesSource.matchAll(/type:\s*"(barrier|damageReduction|regeneration|nextAttackBoost|reactiveMoveEffect|attributeChange)"/g)].map((match) => match[1]),
};

const mechanicDefinitions = [
  {
    id: "basic-damage",
    label: "damage / allEnemies damage",
    patterns: [/倍/, /damage/i],
    status: "supported",
    evidence: 'MoveEffect "damage" and target override/allEnemies resolver.',
  },
  {
    id: "heal-hp-sp",
    label: "HP/SP recovery including allAllies",
    patterns: [/HP.*回復/, /SP.*回復/],
    status: "supported",
    evidence: 'MoveEffect "healHp" / "healSp" with allAllies target resolution.',
  },
  {
    id: "stat-stage-fixed",
    label: "fixed stat stage buff/debuff",
    patterns: [/攻撃.*[＋+↑]/, /防御.*[＋+↑]/, /攻撃.*[↓]/, /防御.*[↓]/],
    status: "supported",
    evidence: 'MoveEffect "statStage" supports attack/defense +/- fixed stages.',
  },
  {
    id: "evasion-modifier",
    label: "evasion modifier",
    patterns: [/回避率/, /回避/],
    status: "supported",
    evidence: 'MoveEffect "evasionModifier" and normalAttackEvasion legacy alias.',
  },
  {
    id: "barrier-damage-reduction",
    label: "barrier / damage reduction",
    patterns: [/バリア/, /軽減/],
    status: "supported",
    evidence: 'BattleStatus barrier/damageReduction and mitigation pipeline.',
  },
  {
    id: "defense-ignore-percent",
    label: "percentage defense ignore",
    patterns: [/防御.*(?:20|25|30|50|100|完全).*無視/, /防御.*完全無視/],
    status: "supported",
    evidence: "damage.defenseIgnoreRatio feeds calculateMoveDamage.",
  },
  {
    id: "defense-buff-ignore-stage",
    label: "ignore enemy defense-up status only",
    patterns: [/防御上昇.*無視/, /防御上昇効果を無視/],
    status: "supported",
    evidence: "damage.ignorePositiveDefenseStages / ignoreAllPositiveDefenseStages adjust only positive defense stages during damage calculation.",
  },
  {
    id: "drain-recoil",
    label: "drain / recoil",
    patterns: [/吸収/, /反動/, /与えた.*HP/],
    status: "supported",
    evidence: 'MoveEffect "drain" and "recoil".',
  },
  {
    id: "cleanse-ally-debuff",
    label: "cleanse ally debuffs one/all",
    patterns: [/弱体.*1つ解除/, /弱体.*すべて解除/, /弱体効果解除/],
    status: "supported",
    evidence: 'MoveEffect "cleanse" supports one/all against ally targets.',
  },
  {
    id: "remove-enemy-buff",
    label: "remove enemy buff one/all",
    patterns: [/敵の強化.*解除/],
    status: "supported",
    evidence: 'MoveEffect "removeBuff" removes positive enemy stat stages separately from ally cleanse.',
  },
  {
    id: "regeneration",
    label: "turn-end regeneration",
    patterns: [/継続回復/, /毎ターン.*回復/],
    status: "supported",
    evidence: 'BattleStatus "regeneration" is processed at turn end.',
  },
  {
    id: "next-attack-boost",
    label: "next attack boost",
    patterns: [/次.*攻撃.*倍/, /次攻撃/],
    status: "supported",
    evidence: 'BattleStatus "nextAttackBoost" consumed by damage calculation.',
  },
  {
    id: "revive",
    label: "single/all ally revive",
    patterns: [/戦闘不能.*復帰/, /全員.*復活/, /味方全員.*復帰/],
    status: "supported",
    evidence: 'MoveEffect "revive" supports target override including allAllies.',
  },
  {
    id: "priority",
    label: "priority / always first",
    patterns: [/先制/, /先に/],
    status: "supported",
    evidence: "MoveDefinition.priority is sorted in round action queue.",
  },
  {
    id: "multi-hit",
    label: "multi-hit consecutive damage",
    patterns: [/連続/, /連撃/],
    status: "supported",
    evidence: 'MoveEffect "multiHit" repeats damage hits.',
  },
  {
    id: "additional-attack",
    label: "additional full attack with no SP cost",
    patterns: [/もう一度同じ攻撃/, /追加攻撃.*SP/],
    status: "supported",
    evidence: 'MoveEffect "repeatMove" reruns the non-repeat effect bundle without extra SP.',
  },
  {
    id: "conditional",
    label: "conditional effect / conditional multiplier",
    patterns: [/場合/, /以下/, /草属性への攻撃時/],
    status: "supported",
    evidence: 'MoveEffect "conditional" with hp/order/attribute/rank/not-hit conditions.',
  },
  {
    id: "random-choice-pick",
    label: "random one / random pick N",
    patterns: [/ランダムで1つ/, /ランダムで3つ/, /ランダム付与/, /ランダム効果/],
    status: "supported",
    evidence: 'MoveEffect "randomChoice" and "randomPick".',
  },
  {
    id: "once-per-battle",
    label: "once per battle",
    patterns: [/1戦1回/, /1回だけ/],
    status: "supported",
    evidence: "Move runtime tracks usedThisBattle per combatant/move.",
  },
  {
    id: "cooldown-runtime",
    label: "cooldown",
    patterns: [/再使用\d*ターン/, /再使用/],
    status: "supported",
    evidence: "Move runtime skips decrement on the use turn via cooldownStartedThisTurn.",
  },
  {
    id: "usage-scaling",
    label: "same-battle usage scaling",
    patterns: [/使用するたび/, /累積/],
    status: "supported",
    evidence: "MoveDefinition.usageScaling uses moveRuntime.useCount.",
  },
  {
    id: "after-evade",
    label: "after evade reactive trigger",
    patterns: [/回避成功時/],
    status: "supported",
    evidence: "Reactive status fires from normal attack evasion and move attack evasion; accuracy miss is distinct.",
  },
  {
    id: "copy-buffs",
    label: "copy positive buffs",
    patterns: [/能力上昇.*コピー/, /強化.*コピー/],
    status: "supported",
    evidence: 'MoveEffect "copyBuffs" copies positive attack/defense stages.',
  },
  {
    id: "change-attribute",
    label: "temporary attribute change",
    patterns: [/属性を任意変更/, /属性変化/],
    status: "partially-supported",
    evidence: "Fixed attribute status exists; runtime attribute choice UI is not implemented.",
  },
  {
    id: "guaranteed-hit",
    label: "guaranteed hit distinct from 100% accuracy",
    patterns: [/必中/],
    status: "supported",
    evidence: "MoveDefinition.guaranteedHit bypasses accuracy miss and evasion.",
  },
  {
    id: "max-stage-set",
    label: "set stat to maximum stage",
    patterns: [/最大段階まで上昇/, /最大.*stage/i],
    status: "supported",
    evidence: 'statStage mode "setToMax" sets attack/defense to the current maximum stage.',
  },
  {
    id: "flavor-random-attribute",
    label: "random flavor/attribute at use time",
    patterns: [/味付けが決まる/],
    status: "supported",
    evidence: "The specified flavor battle can be represented as randomChoice over effect groups.",
  },
];

const mechanics = mechanicDefinitions.map((definition) => {
  const occurrenceCount = definition.patterns.reduce(
    (count, pattern) => count + countMatches(combinedSpec, pattern),
    0,
  );
  return {
    ...definition,
    occurrenceCount,
    presentInSpec: occurrenceCount > 0,
  };
});

const presentMechanics = mechanics.filter((mechanic) => mechanic.presentInSpec);
const statusCounts = {
  supported: presentMechanics.filter((mechanic) => mechanic.status === "supported").length,
  "partially-supported": presentMechanics.filter((mechanic) => mechanic.status === "partially-supported").length,
  unsupported: presentMechanics.filter((mechanic) => mechanic.status === "unsupported").length,
  ambiguous: presentMechanics.filter((mechanic) => mechanic.status === "ambiguous").length,
};

const {
  decrementMoveCooldowns,
  getMoveRuntimeState,
  getUsageScaledDamageMultiplier,
  recordMoveUse,
} = loadTypeScriptModule("features/battle/logic/moveRuntime.ts");

const combatant = {
  instanceId: "audit_actor",
  currentSp: 99,
  moveRuntime: {},
};
const cooldownMove = {
  id: "audit_cooldown",
  spCost: 0,
  cooldownTurns: 3,
};
const usageScalingMove = {
  id: "audit_usage_scaling",
  spCost: 0,
  usageScaling: {
    property: "damageMultiplier",
    perUse: 0.5,
    max: 4.5,
  },
};

let cooldownActor = recordMoveUse(combatant, cooldownMove);
const cooldownTrace = [
  {
    step: "after-use",
    cooldownRemainingTurns: getMoveRuntimeState(cooldownActor, cooldownMove.id).cooldownRemainingTurns,
  },
];
for (let turn = 1; turn <= 4; turn += 1) {
  cooldownActor = decrementMoveCooldowns(cooldownActor);
  cooldownTrace.push({
    step: `after-turn-${turn}-end`,
    cooldownRemainingTurns: getMoveRuntimeState(cooldownActor, cooldownMove.id).cooldownRemainingTurns,
  });
}

let scalingActor = { ...combatant, moveRuntime: {} };
const usageScalingTrace = [];
for (let use = 1; use <= 6; use += 1) {
  usageScalingTrace.push({
    use,
    multiplier: getUsageScaledDamageMultiplier(scalingActor, usageScalingMove, 2.5),
  });
  scalingActor = recordMoveUse(scalingActor, usageScalingMove);
}

const implementationChecks = {
  effectTypes: [...new Set(codeCapabilities.effects)].sort(),
  moveDefinitionSpecialFields: [...new Set(codeCapabilities.specialFields)].sort(),
  runtimeFields: [...new Set(codeCapabilities.runtimeFields)].sort(),
  battleStatuses: [...new Set(codeCapabilities.statuses)].sort(),
  hasMoveNameBranchInInterpreter: /move\.name\s*={2,3}/.test(resolveMoveEffectsSource),
  hasMoveIdBranchInInterpreter: /move\.id\s*={2,3}/.test(resolveMoveEffectsSource),
  hasGuaranteedHit: battleTypesSource.includes("guaranteedHit?: boolean") &&
    calculateMoveDamageSource.includes("move.guaranteedHit"),
  moveDamageUsesEffectiveAttributes: resolveMoveEffectsSource.includes("getEffectiveAttributes(currentTarget)"),
  conditionTargetAttributeUsesEffectiveAttributes: resolveMoveEffectsSource.includes("getEffectiveAttributes(target).includes"),
  normalAttackUsesEffectiveAttributes: resolveNextBattleActionSource.includes("getEffectiveAttributes(actor)") &&
    resolveNextBattleActionSource.includes("getEffectiveAttributes(defender)"),
  calculateMoveDamageOriginalAttributeReference: /\.attributes\b/.test(calculateMoveDamageSource),
  calculateNormalAttackOriginalAttributeReference: /\.attributes\b/.test(calculateNormalAttackSource),
  afterEvadeWiredForNormalAttack: resolveNextBattleActionSource.includes('getReactiveStatuses(updatedDefender, "afterEvade")'),
  afterEvadeWiredForMoveMiss: resolveMoveEffectsSource.includes('getReactiveStatuses') &&
    resolveMoveEffectsSource.includes('"afterEvade"'),
  reviveClearsRest: battleStatusesSource.includes("rest: {") && battleStatusesSource.includes("turnsRemaining: 0"),
};

const audit = {
  specFiles,
  counts: {
    commonMoveCount,
    uniqueFoodCount,
    normalUniqueMoveCount,
    lv1UniqueMoveCount,
    highLevelUniqueMoveCount,
    uniqueMoveCount,
    totalMoveCount,
    mechanicCount: presentMechanics.length,
    ...statusCounts,
  },
  cooldownTrace,
  usageScalingTrace,
  mechanics: presentMechanics.map((mechanic) => ({
    id: mechanic.id,
    label: mechanic.label,
    status: mechanic.status,
    occurrenceCount: mechanic.occurrenceCount,
    evidence: mechanic.evidence,
  })),
  implementationChecks,
};

const outJson = "docs/battle/moves/MOVE_IMPLEMENTATION_AUDIT.json";
const outMd = "docs/battle/moves/MOVE_IMPLEMENTATION_AUDIT.md";
mkdirSync(dirname(resolve(root, outJson)), { recursive: true });
writeFileSync(resolve(root, outJson), `${JSON.stringify(audit, null, 2)}\n`);

const mechanicsByStatus = (status) => audit.mechanics.filter((mechanic) => mechanic.status === status);
const markdown = `# Move Implementation Audit

Generated by \`npm run audit:moves\` / \`node scripts/audit-move-spec.mjs\`.

## Counts

- Common moves: ${commonMoveCount}
- Unique foods: ${uniqueFoodCount}
- Normal unique moves: ${normalUniqueMoveCount}
- Lv1 unique moves: ${lv1UniqueMoveCount}
- High-level unique moves: ${highLevelUniqueMoveCount}
- Unique moves: ${uniqueMoveCount}
- Total moves: ${totalMoveCount}
- Supported mechanics: ${statusCounts.supported}
- Partially supported mechanics: ${statusCounts["partially-supported"]}
- Unsupported mechanics: ${statusCounts.unsupported}
- Ambiguous mechanics: ${statusCounts.ambiguous}

## Partially Supported

${mechanicsByStatus("partially-supported").map((mechanic) => `- ${mechanic.label}: ${mechanic.evidence}`).join("\n") || "- None"}

## Unsupported

${mechanicsByStatus("unsupported").map((mechanic) => `- ${mechanic.label}: ${mechanic.evidence}`).join("\n") || "- None"}

## Ambiguous

${mechanicsByStatus("ambiguous").map((mechanic) => `- ${mechanic.label}: ${mechanic.evidence}`).join("\n") || "- None"}

## Runtime Checks

- Cooldown trace: ${cooldownTrace.map((entry) => `${entry.step}=${entry.cooldownRemainingTurns}`).join(", ")}
- Usage scaling trace: ${usageScalingTrace.map((entry) => `${entry.use}:${entry.multiplier}`).join(", ")}
- Move interpreter name/id branches: name=${implementationChecks.hasMoveNameBranchInInterpreter}, id=${implementationChecks.hasMoveIdBranchInInterpreter}
- guaranteedHit implemented: ${implementationChecks.hasGuaranteedHit}
- afterEvade wired for normal attacks: ${implementationChecks.afterEvadeWiredForNormalAttack}
- afterEvade wired for move evasion: ${implementationChecks.afterEvadeWiredForMoveMiss}
- Effective attributes: normalAttack=${implementationChecks.normalAttackUsesEffectiveAttributes}, moveDamage=${implementationChecks.moveDamageUsesEffectiveAttributes}, targetAttributeCondition=${implementationChecks.conditionTargetAttributeUsesEffectiveAttributes}
`;

writeFileSync(resolve(root, outMd), markdown);

console.log(`Move spec audit report`);
console.log(`Common moves: ${commonMoveCount}`);
console.log(`Unique foods: ${uniqueFoodCount}`);
console.log(`Normal unique moves: ${normalUniqueMoveCount}`);
console.log(`Lv1 unique moves: ${lv1UniqueMoveCount}`);
console.log(`High-level unique moves: ${highLevelUniqueMoveCount}`);
console.log(`Unique moves: ${uniqueMoveCount}`);
console.log(`Total moves: ${totalMoveCount}`);
console.log(`Mechanics: supported=${statusCounts.supported}, partial=${statusCounts["partially-supported"]}, unsupported=${statusCounts.unsupported}, ambiguous=${statusCounts.ambiguous}`);
console.log(`Cooldown trace: ${cooldownTrace.map((entry) => `${entry.step}:${entry.cooldownRemainingTurns}`).join(" -> ")}`);
console.log(`Usage scaling trace: ${usageScalingTrace.map((entry) => `${entry.use}:${entry.multiplier}`).join(", ")}`);
console.log(`Wrote ${outMd}`);
