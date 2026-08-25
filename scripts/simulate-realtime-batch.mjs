import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { installRealtimeTsLoader, repoRoot } from "./realtime-ts-loader.mjs";

installRealtimeTsLoader();
const require = createRequire(import.meta.url);
const { simulateRealtimeBatch } = require("../features/battle-realtime/analytics/realtimeAnalytics.ts");

const parseArgs = (argv) => {
  const args = new Map();
  for (const raw of argv) {
    if (!raw.startsWith("--")) continue;
    const [key, value = "true"] = raw.slice(2).split("=");
    args.set(key, value);
  }
  return args;
};

const args = parseArgs(process.argv.slice(2));
const numberArg = (name, fallback) => {
  const raw = args.get(name);
  if (raw === undefined) return fallback;
  const value = Number(raw);
  if (!Number.isFinite(value)) throw new Error(`--${name} must be a finite number.`);
  return value;
};

const stringArg = (name, fallback) => args.get(name) ?? fallback;

const makeConfig = (overrides = {}) => ({
  battleCount: Math.max(1, Math.floor(numberArg("battles", 100))),
  seed: Math.floor(numberArg("seed", 12345)),
  battleType: stringArg("battleType", "normal"),
  buildMode: stringArg("buildMode", "fixture"),
  fixtureName: args.get("fixture"),
  maxDurationMs: Math.max(1000, Math.floor(numberArg("maxDurationMs", stringArg("battleType", "normal") === "boss" ? 600000 : 300000))),
  stepMs: Math.max(16, Math.floor(numberArg("stepMs", 100))),
  replayBattleSeed: args.has("replayBattleSeed") ? Math.floor(numberArg("replayBattleSeed", 0)) : undefined,
  ...overrides,
});

const validateConfig = (config) => {
  if (!["normal", "boss"].includes(config.battleType)) throw new Error("--battleType must be normal or boss.");
  if (!["fixture", "random", "archetype-biased", "mirror", "coverage"].includes(config.buildMode)) {
    throw new Error("--buildMode must be fixture, random, archetype-biased, mirror, or coverage.");
  }
};

const outputDir = path.join(repoRoot, "artifacts", "battle-analytics");
fs.mkdirSync(outputDir, { recursive: true });

const writeReport = (report, label) => {
  const config = report.config;
  const suffix = config.replayBattleSeed !== undefined ? `replay-${config.replayBattleSeed}` : `${config.buildMode}-${config.battleCount}`;
  const outputPath = path.join(outputDir, `realtime-${config.seed}-${label ?? suffix}.json`);
  fs.writeFileSync(outputPath, `${JSON.stringify(report, null, 2)}\n`);
  return outputPath;
};

const summarize = (report, outputPath) => ({
  outputPath: path.relative(repoRoot, outputPath),
  battleCount: report.battleCount,
  seed: report.seed,
  replayBattleSeed: report.config.replayBattleSeed,
  buildMode: report.config.buildMode,
  battleType: report.config.battleType,
  winRate: report.winRate,
  averageDurationMs: report.averageDurationMs,
  medianDurationMs: report.medianDurationMs,
  p95DurationMs: report.p95DurationMs,
  timeouts: report.totals.timeouts,
  anomalies: report.totals.anomalies,
  performance: report.performance,
  formalCoverage: {
    total: report.formalCoverage.total,
    equipped: report.formalCoverage.equipped,
    activationAttempted: report.formalCoverage.activationAttempted,
    registered: report.formalCoverage.registered,
    triggered: report.formalCoverage.triggered,
    effectOrTriggerExecuted: report.formalCoverage.effectOrTriggerExecuted,
    runtimePathVisited: report.formalCoverage.runtimePathVisited,
    notEquippedCount: report.formalCoverage.notEquipped.length,
    notVisitedCount: report.formalCoverage.notVisited.length,
    reasonCounts: report.formalCoverage.reasonCounts,
    causeCounts: report.formalCoverage.causeCounts,
  },
  attributionQuality: report.attributionQuality,
  spEconomy: report.spEconomy,
  ctGauge: report.ctGauge,
  barrierRunaway: report.barrierRunaway,
  snowball: report.snowball,
  mirror: report.mirror,
  balanceWarningCandidates: report.balanceWarningCandidates,
});

if (args.get("baseline") === "true") {
  const baselineBattles = Math.max(10, Math.floor(numberArg("baselineBattles", 100)));
  const baselineSeed = Math.floor(numberArg("seed", 12345));
  const configs = [
    makeConfig({ battleCount: baselineBattles, seed: baselineSeed, battleType: "normal", buildMode: "coverage", maxDurationMs: 60000 }),
    makeConfig({ battleCount: baselineBattles, seed: baselineSeed + 1, battleType: "normal", buildMode: "archetype-biased", maxDurationMs: 120000 }),
    makeConfig({ battleCount: baselineBattles, seed: baselineSeed + 2, battleType: "boss", buildMode: "archetype-biased", maxDurationMs: 360000 }),
    makeConfig({ battleCount: baselineBattles, seed: baselineSeed + 3, battleType: "normal", buildMode: "mirror", maxDurationMs: 120000 }),
  ];
  const reports = configs.map((config) => {
    validateConfig(config);
    return simulateRealtimeBatch(config);
  });
  const baseline = {
    generatedAt: new Date().toISOString(),
    reports,
    summary: reports.map((report, index) => summarize(report, `baseline-part-${index}`)),
  };
  const outputPath = path.join(outputDir, `realtime-baseline-${baselineSeed}-${baselineBattles}.json`);
  fs.writeFileSync(outputPath, `${JSON.stringify(baseline, null, 2)}\n`);
  console.log("Realtime baseline simulation completed.");
  console.log(JSON.stringify({ outputPath: path.relative(repoRoot, outputPath), summary: baseline.summary }, null, 2));
  process.exit(0);
}

const config = makeConfig(args.has("replayBattleSeed") ? { battleCount: 1 } : {});
validateConfig(config);
const report = simulateRealtimeBatch(config);
const outputPath = writeReport(report);

console.log("Realtime batch simulation completed.");
console.log(JSON.stringify(summarize(report, outputPath), null, 2));
