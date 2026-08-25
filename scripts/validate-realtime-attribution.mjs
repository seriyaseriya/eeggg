import { createRequire } from "node:module";
import { installRealtimeTsLoader } from "./realtime-ts-loader.mjs";

installRealtimeTsLoader();
const require = createRequire(import.meta.url);
const { simulateRealtimeBatch } = require("../features/battle-realtime/analytics/realtimeAnalytics.ts");

const errors = [];
const check = (label, condition) => {
  if (!condition) errors.push(label);
};

const normalizeResultOnly = (report) => report.battles.map((battle) => ({
  battleSeed: battle.battleSeed,
  result: battle.result,
  winner: battle.winner,
  durationMs: battle.durationMs,
  remainingHp: battle.remainingHp,
  remainingSp: battle.remainingSp,
}));

const config = {
  battleCount: 8,
  seed: 18018,
  battleType: "normal",
  buildMode: "archetype-biased",
  maxDurationMs: 30000,
  stepMs: 100,
};

const first = simulateRealtimeBatch(config);
const second = simulateRealtimeBatch(config);

check("same seed battle results should remain deterministic", JSON.stringify(normalizeResultOnly(first)) === JSON.stringify(normalizeResultOnly(second)));
check("damage attribution should separate system normal attacks from unknown", first.attributionQuality.byKind.damage.system >= 0 && first.attributionQuality.byKind.damage.unknown === 0);
check("heal attribution should be serializable", Number.isFinite(first.attributionQuality.byKind.heal.unknownRatio));
check("barrier attribution should be serializable", Number.isFinite(first.attributionQuality.byKind.barrier.unknownRatio));
check("SP attribution should be serializable", Number.isFinite(first.attributionQuality.byKind.sp.unknownRatio));
check("system breakdown should explicitly name normal attacks when present", first.attributionQuality.systemBreakdown["basic-normal-attack"] !== undefined || first.attributionQuality.byKind.damage.system === 0);
check("active funnel should include selected/execution stages", Object.values(first.skillRanking.byActivation).every((skill) => skill.selectedCount >= 0 && skill.executionStartedCount >= 0));
check("passive funnel should include opportunities and blocks", Object.values(first.skillRanking.byActivation).every((skill) => skill.triggerOpportunityCount >= 0 && skill.icdBlockedCount >= 0 && skill.conditionBlockedCount >= 0));
check("SP economy should include starvation counters", first.spEconomy.startingSp > 0 && first.spEconomy.skillCandidateRejectedBySpCount >= 0);
check("CT/Gauge analytics should include floor time", first.ctGauge.averageEffectiveNormalCt > 0 && first.ctGauge.normalCtFloorTimeMs >= 0);
check("barrier runaway analytics should include threshold time", first.barrierRunaway.timeAbove50Ms >= 0 && first.barrierRunaway.barrierGeneratedPerSecond >= 0);
check("snowball analytics should include stack rates", first.snowball.stackAcquisitionRatePerSecond >= 0 && first.snowball.maxStacks >= 0);

const mirror = simulateRealtimeBatch({
  ...config,
  battleCount: 4,
  seed: 18019,
  buildMode: "mirror",
});
check("mirror bias should report pair count", mirror.mirror?.pairCount === 2);
check("mirror bias should report first-action and first-KO sides", mirror.mirror?.firstActionSide && mirror.mirror?.firstKoSide);

const replaySeed = first.battles[2].battleSeed;
const replay = simulateRealtimeBatch({
  ...config,
  battleCount: 1,
  replayBattleSeed: replaySeed,
});
check("replay should preserve result payload", replay.battles[0].battleSeed === replaySeed && replay.battles[0].result === first.battles[2].result);
check("replay payload should serialize", JSON.parse(JSON.stringify(replay.battles[0].replay)).battleSeed === replaySeed);

if (errors.length > 0) {
  console.error("Realtime attribution validation failed:");
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}

console.log("Realtime attribution validation passed.");
console.log(JSON.stringify({
  battles: first.battleCount,
  seed: first.seed,
  attributionQuality: first.attributionQuality,
  spEconomy: first.spEconomy,
  ctGauge: first.ctGauge,
  barrierRunaway: first.barrierRunaway,
  snowball: first.snowball,
  mirror: mirror.mirror,
}, null, 2));
