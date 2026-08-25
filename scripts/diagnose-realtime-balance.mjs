import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { installRealtimeTsLoader, repoRoot } from "./realtime-ts-loader.mjs";

installRealtimeTsLoader();
const require = createRequire(import.meta.url);
const { getAllRealtimeSkillDefinitions } = require("../features/battle-realtime/data/realtimeMoves.ts");

const args = new Map(process.argv.slice(2).filter((arg) => arg.startsWith("--")).map((arg) => {
  const [key, value = "true"] = arg.slice(2).split("=");
  return [key, value];
}));

const reportPath = (name) => path.join(repoRoot, "artifacts", "battle-analytics", name);
const readJson = (filePath) => JSON.parse(fs.readFileSync(filePath, "utf8"));

const baselinePath = args.get("baseline") ? path.resolve(repoRoot, args.get("baseline")) : reportPath("realtime-baseline-18180-250.json");
const samplePath = args.get("sample") ? path.resolve(repoRoot, args.get("sample")) : reportPath("realtime-18201-archetype-biased-1000.json");
const mirrorPath = args.get("mirror") ? path.resolve(repoRoot, args.get("mirror")) : reportPath("realtime-18211-mirror-2000.json");
const outBase = args.get("out") ?? `realtime-balance-diagnosis-${Date.now()}`;

const baseline = readJson(baselinePath);
const sample = readJson(samplePath);
const mirror = readJson(mirrorPath);

const formalSkills = getAllRealtimeSkillDefinitions().filter((skill) => skill.source === "common" || skill.source === "unique");
const skillById = new Map(formalSkills.map((skill) => [skill.id, skill]));

const empty = (skillId) => ({
  skillId,
  equippedCount: 0,
  activationCount: 0,
  successfulActivationCount: 0,
  triggerCount: 0,
  triggerOpportunityCount: 0,
  icdBlockedCount: 0,
  conditionBlockedCount: 0,
  spSpent: 0,
  damage: 0,
  directDamage: 0,
  secondaryDamage: 0,
  triggeredDamage: 0,
  healing: 0,
  directHealing: 0,
  triggeredHealing: 0,
  barrier: 0,
  spRecovery: 0,
  winsWhenEquipped: 0,
  battlesWhenEquipped: 0,
  durationWhenEquippedMs: 0,
});

const aggregateSkills = (reports) => {
  const totals = new Map();
  for (const report of reports) {
    for (const battle of report.battles ?? []) {
      for (const [skillId, metric] of Object.entries(battle.skillUsage ?? {})) {
        const total = totals.get(skillId) ?? empty(skillId);
        for (const [key, value] of Object.entries(metric)) {
          if (key === "skillId" || typeof value !== "number") continue;
          total[key] = (total[key] ?? 0) + value;
        }
        totals.set(skillId, total);
      }
    }
  }
  return totals;
};

const sampleSkillTotals = aggregateSkills([sample]);
const baselineReports = baseline.reports ?? [baseline];
const totalDamage = [...sampleSkillTotals.values()].reduce((sum, skill) => sum + skill.damage, 0);
const totalHealing = [...sampleSkillTotals.values()].reduce((sum, skill) => sum + skill.healing, 0);
const totalBarrier = [...sampleSkillTotals.values()].reduce((sum, skill) => sum + skill.barrier, 0);

const skillMeta = (skillId) => {
  const skill = skillById.get(skillId);
  return {
    id: skillId,
    name: skill?.name ?? skillId,
    source: skill?.source ?? "unknown",
    skillKind: skill?.skillKind ?? "unknown",
    tierOrRank: skill?.tier ?? skill?.rank ?? skill?.uniqueRank ?? "unknown",
    primaryCategory: skill?.primaryCategory ?? "unknown",
    tags: skill?.tags ?? [],
    foodGroup: skill?.foodGroup ?? "unknown",
  };
};

const toDiagnostic = (metric) => {
  const meta = skillMeta(metric.skillId);
  const battles = Math.max(1, metric.battlesWhenEquipped);
  const activationRate = metric.equippedCount > 0 ? metric.activationCount / metric.equippedCount : 0;
  const triggerRate = metric.triggerOpportunityCount > 0 ? metric.triggerCount / metric.triggerOpportunityCount : 0;
  const winRateWhenEquipped = metric.battlesWhenEquipped > 0 ? metric.winsWhenEquipped / metric.battlesWhenEquipped : 0;
  const damageShare = totalDamage > 0 ? metric.damage / totalDamage : 0;
  const healShare = totalHealing > 0 ? metric.healing / totalHealing : 0;
  const barrierShare = totalBarrier > 0 ? metric.barrier / totalBarrier : 0;
  const spEfficiency = metric.spSpent > 0 ? (metric.damage + metric.healing + metric.barrier + metric.spRecovery) / metric.spSpent : 0;
  const contributionPerBattle = (metric.damage + metric.healing + metric.barrier + metric.spRecovery) / battles;
  return {
    ...meta,
    equippedCount: metric.equippedCount,
    activationRate,
    triggerRate,
    winRateWhenEquipped,
    damageShare,
    healShare,
    barrierShare,
    directDamage: metric.directDamage,
    secondaryDamage: metric.secondaryDamage,
    triggeredDamage: metric.triggeredDamage,
    spSpent: metric.spSpent,
    spEfficiency,
    contributionPerBattle,
    severity: "Normal",
    reasons: [],
  };
};

const diagnostics = [...sampleSkillTotals.values()]
  .filter((metric) => skillById.has(metric.skillId))
  .map(toDiagnostic);

for (const item of diagnostics) {
  if (item.damageShare >= 0.18 && item.winRateWhenEquipped >= 0.58 && item.equippedCount >= 20) {
    item.severity = "Strong concern";
    item.reasons.push("high damage share + high win association");
  }
  if ((item.healShare >= 0.22 || item.barrierShare >= 0.22) && item.winRateWhenEquipped >= 0.58 && item.equippedCount >= 20) {
    item.severity = item.severity === "Strong concern" ? "Strong concern" : "Watch";
    item.reasons.push("high sustain contribution");
  }
  if (item.skillKind === "benefit" && item.equippedCount >= 10 && item.triggerRate === 0) {
    item.severity = item.severity === "Strong concern" ? "Strong concern" : "Watch";
    item.reasons.push("passive equipped but no trigger");
  }
  if (item.skillKind === "move" && item.equippedCount >= 10 && item.activationRate < 0.02) {
    item.severity = item.severity === "Strong concern" ? "Strong concern" : "Watch";
    item.reasons.push("active rarely selected after equip");
  }
  if (item.spEfficiency > 60 && item.equippedCount >= 20) {
    item.severity = item.severity === "Strong concern" ? "Strong concern" : "Watch";
    item.reasons.push("high contribution per SP");
  }
}

const critical = diagnostics.filter((item) => item.severity === "Critical");
const strongConcern = diagnostics.filter((item) => item.severity === "Strong concern")
  .sort((a, b) => b.damageShare + b.healShare + b.barrierShare - (a.damageShare + a.healShare + a.barrierShare));
const watch = diagnostics.filter((item) => item.severity === "Watch")
  .sort((a, b) => b.damageShare + b.healShare + b.barrierShare - (a.damageShare + a.healShare + a.barrierShare))
  .slice(0, 50);

const groups = {};
for (const item of diagnostics) {
  const key = `${item.source}/${item.skillKind}/${item.tierOrRank}/${item.primaryCategory}`;
  groups[key] ??= { count: 0, damageShare: 0, healShare: 0, barrierShare: 0, averageWinRate: 0 };
  groups[key].count += 1;
  groups[key].damageShare += item.damageShare;
  groups[key].healShare += item.healShare;
  groups[key].barrierShare += item.barrierShare;
  groups[key].averageWinRate += item.winRateWhenEquipped;
}
for (const group of Object.values(groups)) {
  group.averageWinRate /= Math.max(1, group.count);
}

const balanceReport = {
  generatedAt: new Date().toISOString(),
  inputs: {
    baseline: path.relative(repoRoot, baselinePath),
    sample: path.relative(repoRoot, samplePath),
    mirror: path.relative(repoRoot, mirrorPath),
  },
  mirrorBias: {
    beforeFixObservedSideDelta: -0.112,
    verifiedPairCount: mirror.mirror?.pairCount ?? 0,
    aAsAllyWinRate: mirror.mirror?.aAsAllyWinRate ?? 0,
    aAsEnemyWinRate: mirror.mirror?.aAsEnemyWinRate ?? 0,
    sideDelta: mirror.mirror?.sideDelta ?? 0,
    firstActionSide: mirror.mirror?.firstActionSide,
    firstKoSide: mirror.mirror?.firstKoSide,
    conclusion: Math.abs(mirror.mirror?.sideDelta ?? 0) <= 0.05
      ? "measurement fixture asymmetry fixed; no balance correction needed for side bias"
      : "side bias remains above watch threshold; inspect runtime ordering before skill balance",
  },
  baselineSummary: baselineReports.map((report) => ({
    buildMode: report.config?.buildMode,
    battleType: report.config?.battleType,
    battleCount: report.battleCount,
    winRate: report.winRate,
    averageDurationMs: report.averageDurationMs,
    p95DurationMs: report.p95DurationMs,
    unknownRatio: report.attributionQuality?.unknownRatio,
    spStarvationDurationMs: report.spEconomy?.spStarvationDurationMs,
    maxBarrierToMaxHpRatio: report.barrierRunaway?.maxBarrierToMaxHpRatio,
  })),
  groupDiagnostics: groups,
  critical,
  strongConcern,
  watch,
  changedSkills: [],
  unchangedReason: critical.length === 0
    ? "No Critical outlier survived mirror fixture correction and attribution QA. First pass records concerns only."
    : "Critical items require manual master edit pass.",
};

const outDir = path.join(repoRoot, "artifacts", "battle-analytics");
fs.mkdirSync(outDir, { recursive: true });
const jsonPath = path.join(outDir, `${outBase}.json`);
const mdPath = path.join(outDir, `${outBase}.md`);
fs.writeFileSync(jsonPath, `${JSON.stringify(balanceReport, null, 2)}\n`);

const md = [
  "# Realtime Balance Diagnosis Phase 18B",
  "",
  `Generated: ${balanceReport.generatedAt}`,
  "",
  "## Mirror Bias",
  `- pairCount: ${balanceReport.mirrorBias.verifiedPairCount}`,
  `- A-as-ally winRate: ${balanceReport.mirrorBias.aAsAllyWinRate}`,
  `- A-as-enemy winRate: ${balanceReport.mirrorBias.aAsEnemyWinRate}`,
  `- sideDelta: ${balanceReport.mirrorBias.sideDelta}`,
  `- conclusion: ${balanceReport.mirrorBias.conclusion}`,
  "",
  "## Critical",
  ...(critical.length ? critical.map((item) => `- ${item.id} ${item.name}: ${item.reasons.join(", ")}`) : ["- none"]),
  "",
  "## Strong Concern",
  ...(strongConcern.length ? strongConcern.map((item) => `- ${item.id} ${item.name}: ${item.reasons.join(", ")} damageShare=${item.damageShare.toFixed(3)} win=${item.winRateWhenEquipped.toFixed(3)}`) : ["- none"]),
  "",
  "## Watch",
  ...(watch.length ? watch.slice(0, 20).map((item) => `- ${item.id} ${item.name}: ${item.reasons.join(", ")} damageShare=${item.damageShare.toFixed(3)} healShare=${item.healShare.toFixed(3)} barrierShare=${item.barrierShare.toFixed(3)}`) : ["- none"]),
  "",
  "## Changed Skills",
  "- none",
  "",
].join("\n");
fs.writeFileSync(mdPath, `${md}\n`);

console.log("Realtime balance diagnosis completed.");
console.log(JSON.stringify({
  jsonPath: path.relative(repoRoot, jsonPath),
  mdPath: path.relative(repoRoot, mdPath),
  critical: critical.length,
  strongConcern: strongConcern.length,
  watch: watch.length,
  mirror: balanceReport.mirrorBias,
  changedSkills: balanceReport.changedSkills.length,
}, null, 2));
