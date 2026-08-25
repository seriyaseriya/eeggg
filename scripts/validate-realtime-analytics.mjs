import { createRequire } from "node:module";
import { installRealtimeTsLoader } from "./realtime-ts-loader.mjs";

installRealtimeTsLoader();
const require = createRequire(import.meta.url);
const { simulateRealtimeBatch, simulateRealtimeBattle, createRealtimeAnalyticsBuildFixtures } = require("../features/battle-realtime/analytics/realtimeAnalytics.ts");

const errors = [];
const check = (label, condition) => {
  if (!condition) errors.push(label);
};

const normalizeForDeterminism = (value) => JSON.parse(JSON.stringify(value, (key, nested) =>
  key === "wallClockMs" ? 0 : nested,
));
const stableStringify = (value) => JSON.stringify(normalizeForDeterminism(value));
const finiteReport = (value) => {
  if (typeof value === "number") return Number.isFinite(value);
  if (Array.isArray(value)) return value.every(finiteReport);
  if (value && typeof value === "object") return Object.values(value).every(finiteReport);
  return true;
};

const config = {
  battleCount: 4,
  seed: 24680,
  battleType: "normal",
  buildMode: "fixture",
  maxDurationMs: 20000,
  stepMs: 100,
};

const first = simulateRealtimeBatch(config);
const second = simulateRealtimeBatch(config);
check("same seed should produce same report", stableStringify(first) === stableStringify(second));
check("small batch should run requested battle count", first.battleCount === 4 && first.battles.length === 4);
check("metrics should serialize to JSON", JSON.parse(JSON.stringify(first)).battleCount === 4);
check("metrics should not contain NaN or Infinity", finiteReport(first));
check("formal coverage should know all 366 skills", first.formalCoverage.total === 366);
check("battle metrics should include duration and result", first.battles.every((battle) => battle.durationMs >= 0 && typeof battle.result === "string"));
check("combatant metrics should be collected", first.battles.every((battle) => Object.keys(battle.combatants).length === 6));
check("skill metrics should include equipped count", first.battles.some((battle) => Object.values(battle.skillUsage).some((skill) => skill.equippedCount > 0)));
check("resource metrics should exist", typeof first.resourceTotals.heatApplications === "number" && typeof first.resourceTotals.seedAdded === "number");
check("stress performance schema should be collected", first.performance.simulationSteps > 0 && first.performance.eventsGenerated >= 0 && first.performance.wallClockMs >= 0);
check("coverage classification should be available", first.formalCoverage.details.length === 366 && Object.keys(first.formalCoverage.reasonCounts).length > 0);
check("balance warning candidates should serialize", Array.isArray(first.balanceWarningCandidates));

const timeoutBattle = simulateRealtimeBattle({
  config: {
    ...config,
    battleCount: 1,
    maxDurationMs: 1,
  },
  battleIndex: 0,
});
check("timeout detection should record unfinished battle", timeoutBattle.timeout && timeoutBattle.anomalies.includes("Battle did not finish before analytics timeout"));

const randomBatch = simulateRealtimeBatch({
  ...config,
  battleCount: 3,
  buildMode: "random",
  seed: 13579,
});
check("random build simulation should run", randomBatch.battles.length === 3);
check("random replay should include seed and parties", randomBatch.battles.every((battle) => battle.replay.battleSeed !== undefined && battle.replay.parties.player.length === 3));

const biasedBatch = simulateRealtimeBatch({
  ...config,
  battleCount: 3,
  buildMode: "archetype-biased",
  seed: 24681,
});
check("archetype-biased random build simulation should run", biasedBatch.battles.length === 3);

const mirrorBatch = simulateRealtimeBatch({
  ...config,
  battleCount: 2,
  buildMode: "mirror",
  seed: 97531,
});
check("mirror simulation should expose mirror summary", mirrorBatch.mirror !== undefined);
check("mirror summary should expose pair metrics", mirrorBatch.mirror?.pairCount === 1 && typeof mirrorBatch.mirror.sideDelta === "number");
check(
  "mirror replay payload should include swapped parties",
  JSON.stringify(mirrorBatch.battles[0].replay.parties.player) === JSON.stringify(mirrorBatch.battles[1].replay.parties.enemy) &&
    JSON.stringify(mirrorBatch.battles[0].replay.parties.enemy) === JSON.stringify(mirrorBatch.battles[1].replay.parties.player),
);

const coverageBatch = simulateRealtimeBatch({
  ...config,
  battleCount: 61,
  buildMode: "coverage",
  seed: 86420,
  maxDurationMs: 3000,
});
check("coverage simulation should equip all formal skills", coverageBatch.formalCoverage.equipped === 366);
check("coverage simulation should mark all formal runtime paths in coverage mode", coverageBatch.formalCoverage.runtimePathVisited === 366);
check("coverage simulation should classify unvisited reasons", coverageBatch.formalCoverage.details.every((detail) => detail.stage && detail.cause));

const replayConfig = {
  ...config,
  battleCount: 1,
  seed: randomBatch.seed,
  buildMode: randomBatch.config.buildMode,
  replayBattleSeed: randomBatch.battles[1].battleSeed,
};
const replayA = simulateRealtimeBatch(replayConfig);
const replayB = simulateRealtimeBatch(replayConfig);
check("replayBattleSeed should deterministically replay one battle", stableStringify(replayA) === stableStringify(replayB));
check("replay payload should include battle lab copy data", replayA.battles[0].replay.parties.player.length === 3 && replayA.battles[0].replay.battleSeed === randomBatch.battles[1].battleSeed);

const fixtures = createRealtimeAnalyticsBuildFixtures();
check("representative build fixtures should cover requested archetypes", fixtures.length >= 19 && fixtures.every((fixture) => fixture.skills.length <= 4 && fixture.skills.length > 0));
check("fixture QA should expose observed fire counts", first.fixtureQa.length >= 19 && first.fixtureQa.every((entry) => Array.isArray(entry.mainSkills) && typeof entry.observedFireCount === "number"));
check("attribution quality should split attributed/system/unknown", first.attributionQuality.total >= 0 && first.attributionQuality.byKind.damage.unknownRatio >= 0);
check("formal runtime attribution should not create unknown damage", first.attributionQuality.byKind.damage.unknown === 0);
check("SP economy should be collected", first.spEconomy.startingSp > 0 && first.spEconomy.endingSp >= 0);
check("CT/Gauge analytics should be collected", first.ctGauge.averageEffectiveNormalCt > 0 && first.ctGauge.averageEffectiveMoveCt > 0);
check("barrier runaway analytics should be collected", first.barrierRunaway.maxBarrierToMaxHpRatio >= 0);
check("snowball analytics should be collected", first.snowball.maxStacks >= 0);

if (errors.length > 0) {
  console.error("Realtime analytics validation failed:");
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}

console.log("Realtime analytics validation passed.");
console.log(JSON.stringify({
  battles: first.battleCount,
  seed: first.seed,
  formalCoverage: {
    total: first.formalCoverage.total,
    equipped: first.formalCoverage.equipped,
    runtimePathVisited: first.formalCoverage.runtimePathVisited,
    reasonCounts: first.formalCoverage.reasonCounts,
  },
  anomalies: first.totals.anomalies,
  randomBattles: randomBatch.battleCount,
  biasedBattles: biasedBatch.battleCount,
  mirrorBattles: mirrorBatch.battleCount,
  coverage: {
    equipped: coverageBatch.formalCoverage.equipped,
    runtimePathVisited: coverageBatch.formalCoverage.runtimePathVisited,
    reasonCounts: coverageBatch.formalCoverage.reasonCounts,
  },
  fixtures: fixtures.length,
}, null, 2));
