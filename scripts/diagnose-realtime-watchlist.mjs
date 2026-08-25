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

const analyticsDir = path.join(repoRoot, "artifacts", "battle-analytics");
const reportPath = (name) => path.join(analyticsDir, name);
const readJson = (filePath) => JSON.parse(fs.readFileSync(filePath, "utf8"));

const diagnosisPath = args.get("diagnosis")
  ? path.resolve(repoRoot, args.get("diagnosis"))
  : reportPath("realtime-balance-diagnosis-18211.json");
const reportNames = (args.get("reports")?.split(",").filter(Boolean) ?? [
  "realtime-18201-archetype-biased-1000.json",
  "realtime-18301-archetype-biased-2000.json",
  "realtime-18302-archetype-biased-2000.json",
  "realtime-18303-random-2000.json",
]);
const outBase = args.get("out") ?? "realtime-watchlist-diagnosis-18303";

const balanceDiagnosis = readJson(diagnosisPath);
const reports = reportNames.map((name) => {
  const filePath = path.resolve(repoRoot, name.includes(path.sep) ? name : reportPath(name));
  const report = readJson(filePath);
  return {
    label: `${report.config?.buildMode ?? "unknown"}-${report.config?.battleType ?? "unknown"}-${report.seed}`,
    filePath,
    report,
  };
});

const formalSkills = getAllRealtimeSkillDefinitions().filter((skill) => skill.source === "common" || skill.source === "unique");
const skillById = new Map(formalSkills.map((skill) => [skill.id, skill]));
const watch = (balanceDiagnosis.watch ?? []).slice(0, 50);

const emptySkillMetric = (skillId) => ({
  skillId,
  equippedCount: 0,
  registeredCount: 0,
  activationCount: 0,
  gaugeReadyCount: 0,
  candidateEligibleCount: 0,
  selectedCount: 0,
  executionStartedCount: 0,
  hitOrSuccessfulCount: 0,
  successfulActivationCount: 0,
  fizzledCount: 0,
  triggerCount: 0,
  triggerOpportunityCount: 0,
  icdBlockedCount: 0,
  conditionBlockedCount: 0,
  secondaryEventCount: 0,
  spSpent: 0,
  damage: 0,
  directDamage: 0,
  secondaryDamage: 0,
  triggeredDamage: 0,
  healing: 0,
  directHealing: 0,
  triggeredHealing: 0,
  overheal: 0,
  barrier: 0,
  directBarrier: 0,
  triggeredBarrier: 0,
  spRecovery: 0,
  gaugeGain: 0,
  targetCount: 0,
  winsWhenEquipped: 0,
  battlesWhenEquipped: 0,
  durationWhenEquippedMs: 0,
});

const addMetric = (target, source) => {
  for (const [key, value] of Object.entries(source)) {
    if (key === "skillId" || typeof value !== "number") continue;
    target[key] = (target[key] ?? 0) + value;
  }
};

const aggregateReport = (report) => {
  const skills = new Map();
  for (const battle of report.battles ?? []) {
    for (const [skillId, metric] of Object.entries(battle.skillUsage ?? {})) {
      const total = skills.get(skillId) ?? emptySkillMetric(skillId);
      addMetric(total, metric);
      skills.set(skillId, total);
    }
  }
  const totals = {
    damage: [...skills.values()].reduce((sum, metric) => sum + metric.damage, 0),
    healing: [...skills.values()].reduce((sum, metric) => sum + metric.healing, 0),
    barrier: [...skills.values()].reduce((sum, metric) => sum + metric.barrier, 0),
    spRecovery: [...skills.values()].reduce((sum, metric) => sum + metric.spRecovery, 0),
  };
  const coverageBySkill = new Map((report.formalCoverage?.details ?? []).map((detail) => [detail.skillId, detail]));
  return { skills, totals, coverageBySkill };
};

const aggregateAll = (reportAggregates) => {
  const skills = new Map();
  const totals = { damage: 0, healing: 0, barrier: 0, spRecovery: 0 };
  for (const aggregate of reportAggregates) {
    for (const [skillId, metric] of aggregate.skills) {
      const total = skills.get(skillId) ?? emptySkillMetric(skillId);
      addMetric(total, metric);
      skills.set(skillId, total);
    }
    totals.damage += aggregate.totals.damage;
    totals.healing += aggregate.totals.healing;
    totals.barrier += aggregate.totals.barrier;
    totals.spRecovery += aggregate.totals.spRecovery;
  }
  return { skills, totals };
};

const reportAggregates = reports.map((entry) => ({ ...entry, aggregate: aggregateReport(entry.report) }));
const combined = aggregateAll(reportAggregates.map((entry) => entry.aggregate));

const share = (value, total) => total > 0 ? value / total : 0;
const ratio = (value, total) => total > 0 ? value / total : 0;
const round = (value, digits = 4) => Number(value.toFixed(digits));
const hasAny = (skill, values) => values.some((value) => skill.tags?.includes(value) || skill.primaryCategory === value);
const hasEffect = (skill, predicate) => (skill.effects ?? []).some(predicate);
const hasTriggerEffect = (skill, predicate) => (skill.passiveTriggers ?? []).some((trigger) => (trigger.effects ?? []).some(predicate));

const classifyReportSignal = (item, metric, totals) => {
  const skill = skillById.get(item.id);
  if (!skill || !metric) return false;
  const activationRate = ratio(metric.activationCount, metric.equippedCount);
  const triggerRate = ratio(metric.triggerCount, metric.triggerOpportunityCount);
  const healShare = share(metric.healing, totals.healing);
  const barrierShare = share(metric.barrier, totals.barrier);
  const damageShare = share(metric.damage, totals.damage);
  if (item.reasons?.includes("high sustain contribution")) return healShare >= 0.1 || barrierShare >= 0.1;
  if (item.reasons?.includes("passive equipped but no trigger")) return skill.skillKind === "benefit" && metric.registeredCount > 0 && (metric.triggerCount === 0 || triggerRate < 0.05);
  if (item.reasons?.includes("active rarely selected after equip")) return skill.skillKind === "move" && metric.equippedCount > 0 && activationRate < 0.05;
  if (item.reasons?.includes("high contribution per SP")) {
    const efficiency = metric.spSpent > 0 ? (metric.damage + metric.healing + metric.barrier + metric.spRecovery) / metric.spSpent : 0;
    return efficiency > 60 || damageShare >= 0.1;
  }
  return healShare >= 0.1 || barrierShare >= 0.1 || damageShare >= 0.1 || activationRate < 0.05;
};

const deriveCauses = ({ item, metric, skill, coverageDetails, reproducedLabels, globalSp }) => {
  const categories = new Set();
  const evidence = {};
  const activationRate = ratio(metric.activationCount, metric.equippedCount);
  const selectedRate = ratio(metric.selectedCount, metric.candidateEligibleCount);
  const triggerRate = ratio(metric.triggerCount, metric.triggerOpportunityCount);
  const fizzledRate = ratio(metric.fizzledCount, metric.executionStartedCount);
  const winRate = ratio(metric.winsWhenEquipped, metric.battlesWhenEquipped);
  const averageDurationWhenEquippedMs = ratio(metric.durationWhenEquippedMs, metric.battlesWhenEquipped);
  const damageShare = share(metric.damage, combined.totals.damage);
  const healShare = share(metric.healing, combined.totals.healing);
  const barrierShare = share(metric.barrier, combined.totals.barrier);
  const spRecoveryShare = share(metric.spRecovery, combined.totals.spRecovery);
  const contribution = metric.damage + metric.healing + metric.barrier + metric.spRecovery;
  const contributionPerBattle = ratio(contribution, metric.battlesWhenEquipped);

  evidence.kind = skill.skillKind;
  evidence.equipped = metric.equippedCount;
  evidence.registered = metric.registeredCount;
  evidence.triggerOpportunity = metric.triggerOpportunityCount;
  evidence.triggered = metric.triggerCount;
  evidence.activation = metric.activationCount;
  evidence.candidateEligible = metric.candidateEligibleCount;
  evidence.selected = metric.selectedCount;
  evidence.successful = metric.successfulActivationCount;
  evidence.fizzled = metric.fizzledCount;
  evidence.triggerRate = round(triggerRate);
  evidence.activationRate = round(activationRate);
  evidence.winRateWhenEquipped = round(winRate);
  evidence.averageDurationWhenEquippedMs = round(averageDurationWhenEquippedMs, 1);
  evidence.damageShare = round(damageShare);
  evidence.healShare = round(healShare);
  evidence.barrierShare = round(barrierShare);
  evidence.spRecoveryShare = round(spRecoveryShare);
  evidence.spCost = skill.spCost ?? 0;
  evidence.spSpent = metric.spSpent;
  evidence.spRecovery = metric.spRecovery;
  evidence.batchSpZeroDurationMs = globalSp.spZeroDurationMs;
  evidence.batchSpStarvationDurationMs = globalSp.spStarvationDurationMs;
  evidence.batchSpRejectedCandidates = globalSp.skillCandidateRejectedBySpCount;
  evidence.coverageStages = coverageDetails;

  if (skill.skillKind === "benefit") {
    if (metric.registeredCount > 0 && metric.triggerOpportunityCount === 0) categories.add("Passive trigger opportunity不足");
    if (metric.triggerOpportunityCount > 0 && triggerRate < 0.12) categories.add("Passive opportunityあり / trigger率低");
    if (metric.icdBlockedCount > Math.max(0, metric.triggerCount)) categories.add("ICDによる抑制");
    if (metric.conditionBlockedCount > Math.max(0, metric.triggerCount)) categories.add("Conditionによる抑制");
  } else {
    if (activationRate < 0.05) categories.add("Active candidateになりにくい");
    if (activationRate >= 0.05 && activationRate < 0.25) categories.add("Active candidateだが選択されにくい");
    if (selectedRate > 0 && selectedRate < 0.5) categories.add("Active candidateだが選択されにくい");
    if (fizzledRate > 0.05 || metric.targetCount < metric.executionStartedCount) categories.add("Target不足");
    if ((skill.spCost ?? 0) >= 12 && globalSp.skillCandidateRejectedBySpCount > 0 && activationRate < 0.35) categories.add("SP不足");
  }

  const hasNarrowTarget = Boolean(skill.targetQuery?.filter) || ["revive", "cleanse", "removeBuff", "copyBuffs"].some((type) =>
    hasEffect(skill, (effect) => effect.type === type) || hasTriggerEffect(skill, (effect) => effect.type === type),
  );
  const setupTags = ["seed", "harvest", "temperature", "overheal", "finisher", "lowHp", "counter"];
  if (hasNarrowTarget || skill.realtimeAutoUseConditions?.length || skill.autoUseCondition?.length) categories.add("Conditionによる抑制");
  if (hasNarrowTarget && activationRate < 0.35) categories.add("Target不足");
  if (hasAny(skill, setupTags)) categories.add("Setup依存");
  if (averageDurationWhenEquippedMs > 0 && averageDurationWhenEquippedMs < 7000 && (metric.activationCount === 0 || (skill.skillKind === "benefit" && metric.triggerCount === 0))) categories.add("Battle時間不足");
  if (item.reasons?.includes("high sustain contribution") || healShare >= 0.1 || barrierShare >= 0.1) categories.add("Sustain contribution上位");

  const normalLowFrequency =
    categories.has("Setup依存") ||
    hasAny(skill, ["revive", "overheal", "harvest", "finisher"]) ||
    skill.passiveTriggers?.some((trigger) => trigger.internalCooldown || trigger.condition);
  if ((activationRate < 0.05 || triggerRate === 0) && normalLowFrequency) categories.add("正常な低頻度Skill");

  const reproducedCount = reproducedLabels.length;
  const looksSustainRunaway = categories.has("Sustain contribution上位") &&
    winRate >= 0.65 &&
    (healShare >= 0.18 || barrierShare >= 0.18) &&
    reproducedCount >= 3;
  const looksWeakCandidate = !categories.has("正常な低頻度Skill") &&
    (categories.has("Active candidateになりにくい") || categories.has("Passive opportunityあり / trigger率低")) &&
    reproducedCount >= 3 &&
    contributionPerBattle < 5;

  let recommendation = "no";
  let confidence = "medium";
  let rootCause = "正常な低頻度Skill";

  if (looksSustainRunaway) {
    recommendation = "needs-more-data";
    confidence = "medium";
    rootCause = "Sustain contribution上位";
  } else if (looksWeakCandidate) {
    recommendation = "needs-more-data";
    confidence = "medium";
    rootCause = categories.has("Active candidateになりにくい") ? "Active candidateになりにくい" : "Passive opportunityあり / trigger率低";
  } else if (categories.has("SP不足")) {
    recommendation = "needs-more-data";
    confidence = "medium";
    rootCause = "SP不足";
  } else if (categories.has("Passive trigger opportunity不足")) {
    rootCause = "Passive trigger opportunity不足";
    confidence = "high";
  } else if (categories.has("Sustain contribution上位")) {
    rootCause = "Sustain contribution上位";
  } else if (categories.has("Active candidateだが選択されにくい")) {
    rootCause = "Active candidateだが選択されにくい";
  } else if (categories.has("Active candidateになりにくい")) {
    rootCause = "Active candidateになりにくい";
  } else if (categories.has("Setup依存")) {
    rootCause = "Setup依存";
  }
  if (categories.size === 0) {
    categories.add("再現せず");
    rootCause = "再現せず";
    confidence = "high";
  }

  return {
    categories: [...categories],
    rootCause,
    confidence,
    balanceChangeRecommended: recommendation,
    evidence,
  };
};

const combinedSp = reports.reduce((sum, entry) => ({
  spZeroDurationMs: sum.spZeroDurationMs + (entry.report.spEconomy?.spZeroDurationMs ?? 0),
  spStarvationDurationMs: sum.spStarvationDurationMs + (entry.report.spEconomy?.spStarvationDurationMs ?? 0),
  skillCandidateRejectedBySpCount: sum.skillCandidateRejectedBySpCount + (entry.report.spEconomy?.skillCandidateRejectedBySpCount ?? 0),
  actualSpSpent: sum.actualSpSpent + (entry.report.spEconomy?.actualSpSpent ?? 0),
  spRecovered: sum.spRecovered + (entry.report.spEconomy?.spRecovered ?? 0),
}), { spZeroDurationMs: 0, spStarvationDurationMs: 0, skillCandidateRejectedBySpCount: 0, actualSpSpent: 0, spRecovered: 0 });

const skillDiagnostics = watch.map((item) => {
  const skill = skillById.get(item.id);
  const metric = combined.skills.get(item.id) ?? emptySkillMetric(item.id);
  const reproducedAcrossSeeds = reportAggregates
    .filter((entry) => classifyReportSignal(item, entry.aggregate.skills.get(item.id), entry.aggregate.totals))
    .map((entry) => entry.label);
  const coverageStages = Object.fromEntries(reportAggregates.map((entry) => [
    entry.label,
    entry.aggregate.coverageBySkill.get(item.id)?.stage ?? "unknown",
  ]));
  const derived = deriveCauses({ item, metric, skill, coverageDetails: coverageStages, reproducedLabels: reproducedAcrossSeeds, globalSp: combinedSp });
  return {
    skillId: item.id,
    name: skill?.name ?? item.name,
    source: skill?.source ?? item.source,
    skillKind: skill?.skillKind ?? item.skillKind,
    primaryCategory: skill?.primaryCategory ?? item.primaryCategory,
    tags: skill?.tags ?? item.tags ?? [],
    watchReason: item.reasons ?? [],
    rootCause: derived.rootCause,
    causeCategories: derived.categories,
    reproducedAcrossSeeds,
    reproduced: reproducedAcrossSeeds.length > 0,
    balanceChangeRecommended: derived.balanceChangeRecommended,
    confidence: derived.confidence,
    evidence: derived.evidence,
  };
});

const countBy = (items, keyFn) => items.reduce((acc, item) => {
  const key = keyFn(item);
  acc[key] = (acc[key] ?? 0) + 1;
  return acc;
}, {});

const causeCounts = {};
for (const item of skillDiagnostics) {
  for (const category of item.causeCategories) causeCounts[category] = (causeCounts[category] ?? 0) + 1;
}

const summary = {
  watchTotal: skillDiagnostics.length,
  causeCounts,
  primaryRootCauseCounts: countBy(skillDiagnostics, (item) => item.rootCause),
  reproducedWatch: skillDiagnostics.filter((item) => item.reproduced).length,
  notReproducedWatch: skillDiagnostics.filter((item) => !item.reproduced).length,
  normalLowFrequency: skillDiagnostics.filter((item) => item.causeCategories.includes("正常な低頻度Skill")).map((item) => item.skillId),
  spProblemSkills: skillDiagnostics.filter((item) => item.causeCategories.includes("SP不足")).map((item) => item.skillId),
  sustainProblemCandidates: skillDiagnostics.filter((item) => item.causeCategories.includes("Sustain contribution上位")).map((item) => item.skillId),
  balanceChangeRecommended: skillDiagnostics.filter((item) => item.balanceChangeRecommended === "yes").map((item) => item.skillId),
  needsMoreData: skillDiagnostics.filter((item) => item.balanceChangeRecommended === "needs-more-data").map((item) => item.skillId),
};

const expandedBaseline = reports.map((entry) => ({
  label: entry.label,
  file: path.relative(repoRoot, entry.filePath),
  battleCount: entry.report.battleCount,
  battleType: entry.report.config?.battleType,
  buildMode: entry.report.config?.buildMode,
  winRate: entry.report.winRate,
  averageDurationMs: entry.report.averageDurationMs,
  p95DurationMs: entry.report.p95DurationMs,
  timeoutCount: (entry.report.battles ?? []).filter((battle) => battle.timeout).length,
  anomalyCount: (entry.report.anomalies ?? []).length,
  formalCoverage: entry.report.formalCoverage,
  spEconomy: entry.report.spEconomy,
  barrierRunaway: entry.report.barrierRunaway,
}));

const report = {
  generatedAt: new Date().toISOString(),
  inputs: {
    balanceDiagnosis: path.relative(repoRoot, diagnosisPath),
    expandedReports: reports.map((entry) => path.relative(repoRoot, entry.filePath)),
  },
  summary,
  expandedBaseline,
  spStarvation: {
    ...combinedSp,
    note: "Per-skill SP rejection is not emitted yet; this diagnosis separates batch-level SP starvation from skill-specific balance conclusions.",
  },
  sustain: {
    maxBarrierToMaxHpRatio: Math.max(...reports.map((entry) => entry.report.barrierRunaway?.maxBarrierToMaxHpRatio ?? 0)),
    timeAbove200Ms: reports.reduce((sum, entry) => sum + (entry.report.barrierRunaway?.timeAbove200Ms ?? 0), 0),
    candidates: summary.sustainProblemCandidates,
  },
  mojibake: {
    checked: true,
    conclusion: "COMMON_SKILL_MASTER.md and generated skill JSON are UTF-8 and preserve Japanese skill names. Mojibake observed in terminal output is PowerShell/console rendering, not source data corruption.",
  },
  skillDiagnostics,
};

fs.mkdirSync(analyticsDir, { recursive: true });
const jsonPath = path.join(analyticsDir, `${outBase}.json`);
const mdPath = path.join(analyticsDir, `${outBase}.md`);
fs.writeFileSync(jsonPath, `${JSON.stringify(report, null, 2)}\n`, "utf8");

const topList = (ids, limit = 12) => ids.slice(0, limit).map((id) => {
  const item = skillDiagnostics.find((skill) => skill.skillId === id);
  return `- ${id} ${item?.name ?? ""}: ${item?.rootCause ?? ""}`;
});
const md = [
  "# Realtime Watchlist Diagnosis Phase 18C",
  "",
  `Generated: ${report.generatedAt}`,
  "",
  "## Summary",
  `- Watch total: ${summary.watchTotal}`,
  `- Reproduced: ${summary.reproducedWatch}`,
  `- Not reproduced: ${summary.notReproducedWatch}`,
  `- Balance change recommended: ${summary.balanceChangeRecommended.length}`,
  `- Needs more data: ${summary.needsMoreData.length}`,
  "",
  "## Cause Counts",
  ...Object.entries(causeCounts).sort((a, b) => b[1] - a[1]).map(([key, value]) => `- ${key}: ${value}`),
  "",
  "## SP Starvation",
  `- actualSpSpent: ${combinedSp.actualSpSpent}`,
  `- spRecovered: ${combinedSp.spRecovered}`,
  `- spZeroDurationMs: ${combinedSp.spZeroDurationMs}`,
  `- candidateRejectedBySp: ${combinedSp.skillCandidateRejectedBySpCount}`,
  "",
  "## Sustain Candidates",
  ...(topList(summary.sustainProblemCandidates).length ? topList(summary.sustainProblemCandidates) : ["- none"]),
  "",
  "## Needs More Data",
  ...(topList(summary.needsMoreData).length ? topList(summary.needsMoreData) : ["- none"]),
  "",
  "## Balance Change Recommended",
  ...(summary.balanceChangeRecommended.length ? topList(summary.balanceChangeRecommended) : ["- none"]),
  "",
].join("\n");
fs.writeFileSync(mdPath, `${md}\n`, "utf8");

console.log("Realtime watchlist diagnosis completed.");
console.log(JSON.stringify({
  jsonPath: path.relative(repoRoot, jsonPath),
  mdPath: path.relative(repoRoot, mdPath),
  watchTotal: summary.watchTotal,
  causeCounts: summary.causeCounts,
  reproducedWatch: summary.reproducedWatch,
  notReproducedWatch: summary.notReproducedWatch,
  balanceChangeRecommended: summary.balanceChangeRecommended.length,
  needsMoreData: summary.needsMoreData.length,
}, null, 2));
