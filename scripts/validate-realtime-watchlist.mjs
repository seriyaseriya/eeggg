import fs from "node:fs";
import path from "node:path";
import { repoRoot } from "./realtime-ts-loader.mjs";

const reportPath = path.join(repoRoot, "artifacts", "battle-analytics", "realtime-watchlist-diagnosis-18303.json");
const report = JSON.parse(fs.readFileSync(reportPath, "utf8"));
const errors = [];

const check = (condition, message) => {
  if (!condition) errors.push(message);
};

check(report.summary?.watchTotal === 50, "Watch diagnosis should cover exactly 50 skills.");
check(Array.isArray(report.skillDiagnostics) && report.skillDiagnostics.length === 50, "Skill diagnostics should contain 50 entries.");
check(report.summary?.balanceChangeRecommended?.length === 0, "Phase 18C should not recommend immediate balance edits.");
check(report.summary?.causeCounts && Object.keys(report.summary.causeCounts).length > 0, "Cause counts should be present.");
check(report.summary?.primaryRootCauseCounts && Object.keys(report.summary.primaryRootCauseCounts).length > 0, "Primary root cause counts should be present.");
check(Array.isArray(report.expandedBaseline) && report.expandedBaseline.length >= 3, "Expanded baseline reports should be included.");
check(report.expandedBaseline.every((entry) => entry.battleCount >= 1000 && entry.anomalyCount === 0), "Expanded baseline should use large anomaly-free reports.");
check(report.expandedBaseline.every((entry) => entry.formalCoverage?.equipped === 366), "Expanded baseline should equip all formal skills.");
check(report.spStarvation?.skillCandidateRejectedBySpCount >= 0, "SP starvation counters should be present.");
check(report.sustain?.timeAbove200Ms === 0, "Sustain diagnosis should confirm no >200% barrier runaway in expanded baseline.");
check(report.mojibake?.checked === true, "Mojibake check should be recorded.");

for (const diagnostic of report.skillDiagnostics ?? []) {
  check(typeof diagnostic.skillId === "string" && diagnostic.skillId.length > 0, "Each diagnostic needs a skillId.");
  check(typeof diagnostic.name === "string" && diagnostic.name.length > 0, `${diagnostic.skillId} should have a name.`);
  check(!diagnostic.name.includes("�"), `${diagnostic.skillId} name should not contain replacement characters.`);
  check(Array.isArray(diagnostic.watchReason), `${diagnostic.skillId} should include watch reasons.`);
  check(typeof diagnostic.rootCause === "string" && diagnostic.rootCause.length > 0, `${diagnostic.skillId} should include a root cause.`);
  check(Array.isArray(diagnostic.causeCategories) && diagnostic.causeCategories.length > 0, `${diagnostic.skillId} should include cause categories.`);
  check(["yes", "no", "needs-more-data"].includes(diagnostic.balanceChangeRecommended), `${diagnostic.skillId} should have a valid recommendation.`);
  check(["low", "medium", "high"].includes(diagnostic.confidence), `${diagnostic.skillId} should have confidence.`);
  check(Array.isArray(diagnostic.reproducedAcrossSeeds), `${diagnostic.skillId} should include reproduction labels.`);
  check(diagnostic.evidence && typeof diagnostic.evidence === "object", `${diagnostic.skillId} should include evidence.`);
}

const activeCount = report.skillDiagnostics.filter((entry) => entry.skillKind === "move").length;
const passiveCount = report.skillDiagnostics.filter((entry) => entry.skillKind === "benefit").length;
check(activeCount > 0, "Watchlist diagnosis should include active skills.");
check(passiveCount > 0, "Watchlist diagnosis should include passive skills.");

if (errors.length > 0) {
  console.error("Realtime watchlist validation failed:");
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}

console.log("Realtime watchlist validation passed.");
console.log(JSON.stringify({
  watchTotal: report.summary.watchTotal,
  activeCount,
  passiveCount,
  causeCounts: report.summary.causeCounts,
  reproducedWatch: report.summary.reproducedWatch,
  notReproducedWatch: report.summary.notReproducedWatch,
  needsMoreData: report.summary.needsMoreData.length,
}, null, 2));
