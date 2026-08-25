import fs from "node:fs";
import path from "node:path";
import { repoRoot } from "./realtime-ts-loader.mjs";

const reportPath = path.join(repoRoot, "artifacts", "battle-analytics", "realtime-balance-diagnosis-18211.json");
const baselinePath = path.join(repoRoot, "artifacts", "battle-analytics", "realtime-baseline-18180-250.json");

const errors = [];
const check = (label, condition) => {
  if (!condition) errors.push(label);
};

const report = JSON.parse(fs.readFileSync(reportPath, "utf8"));
const baseline = JSON.parse(fs.readFileSync(baselinePath, "utf8"));

check("balance report should exist with input paths", Boolean(report.inputs?.baseline && report.inputs?.sample && report.inputs?.mirror));
check("mirror report should use at least 400 pairs", report.mirrorBias?.verifiedPairCount >= 400);
check("mirror side delta should be measured", Number.isFinite(report.mirrorBias?.sideDelta));
check("mirror side delta should be below pre-balance investigation threshold", Math.abs(report.mirrorBias?.sideDelta ?? 1) <= 0.05);
check("critical/strong/watch buckets should exist", Array.isArray(report.critical) && Array.isArray(report.strongConcern) && Array.isArray(report.watch));
check("changed skills should be explicitly listed", Array.isArray(report.changedSkills));
check("no generated balance change should be recorded without critical evidence", report.critical.length > 0 || report.changedSkills.length === 0);
check("baseline should include four report legs", Array.isArray(baseline.reports) && baseline.reports.length === 4);
check("formal coverage should preserve 366 in baseline coverage leg", baseline.reports[0].formalCoverage?.total === 366);
check("baseline attribution unknown should remain zero", baseline.reports.every((entry) => entry.attributionQuality?.unknown === 0));
check("diagnosis should preserve generated/master immutability by changing no skills in this pass", report.changedSkills.length === 0);

if (errors.length > 0) {
  console.error("Realtime balance report validation failed:");
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}

console.log("Realtime balance report validation passed.");
console.log(JSON.stringify({
  reportPath: path.relative(repoRoot, reportPath),
  critical: report.critical.length,
  strongConcern: report.strongConcern.length,
  watch: report.watch.length,
  changedSkills: report.changedSkills.length,
  mirror: report.mirrorBias,
}, null, 2));
