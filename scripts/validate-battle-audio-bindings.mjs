import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { installRealtimeTsLoader, repoRoot } from "./realtime-ts-loader.mjs";

installRealtimeTsLoader();
const require = createRequire(import.meta.url);
const {
  battleSeDefinitions,
  battleSeIds,
  battleSeMasterGain,
  battleSeMasterVolume,
} = require("../features/audio/data/battleSeDefinitions.ts");
const { battleSkillSeBindings } = require("../features/audio/data/battleSkillSeBindings.ts");

const errors = [];
const check = (condition, message) => {
  if (!condition) errors.push(message);
};

const battleSeRoot = path.join(repoRoot, "public", "audio", "se", "battle");
const expectedIds = new Set(battleSeIds);
const definitionIds = new Set();
const definitionSrcs = new Set();

check(Number.isFinite(battleSeMasterVolume) && battleSeMasterVolume >= 0 && battleSeMasterVolume <= 1, "battleSeMasterVolume must be 0-1.");
check(Number.isFinite(battleSeMasterGain) && battleSeMasterGain > 0, "battleSeMasterGain must be positive.");
check(Math.abs(battleSeMasterGain - 2.55) < 0.0001, "battleSeMasterGain should provide the requested 2.55x Battle SE gain.");
check(fs.existsSync(battleSeRoot), "Battle SE root is missing: public/audio/se/battle");

for (const definition of battleSeDefinitions) {
  check(expectedIds.has(definition.id), `Unknown Battle SE id in definition: ${definition.id}`);
  check(!definitionIds.has(definition.id), `Duplicate Battle SE id: ${definition.id}`);
  definitionIds.add(definition.id);
  check(definition.src === `/audio/se/battle/${definition.id}.mp3`, `${definition.id} src should map directly to /audio/se/battle/<id>.mp3.`);
  check(!definition.src.includes("/旧/"), `${definition.id} should not point at legacy SE originals.`);
  check(!definitionSrcs.has(definition.src), `Duplicate Battle SE src: ${definition.src}`);
  definitionSrcs.add(definition.src);
  check(Number.isFinite(definition.volume) && definition.volume >= 0 && definition.volume <= 1, `${definition.id} volume must be 0-1.`);
  check(Number.isFinite(definition.cooldownMs) && definition.cooldownMs >= 0, `${definition.id} cooldownMs must be >= 0.`);
  check(Number.isInteger(definition.maxConcurrent) && definition.maxConcurrent > 0, `${definition.id} maxConcurrent must be > 0.`);
  const diskPath = path.join(repoRoot, "public", definition.src.replace(/^\//, ""));
  check(fs.existsSync(diskPath), `${definition.id} src does not exist: ${definition.src}`);
}

for (const id of battleSeIds) {
  check(definitionIds.has(id), `Battle SE id has no definition: ${id}`);
}

const battleMp3Files = fs.readdirSync(battleSeRoot).filter((file) => file.endsWith(".mp3"));
for (const file of battleMp3Files) {
  const id = file.replace(/\.mp3$/, "");
  check(expectedIds.has(id), `Battle SE asset has no typed id: ${file}`);
}

const bindingKeys = new Set();
for (const binding of battleSkillSeBindings) {
  check(expectedIds.has(binding.impactSeId), `Skill SE binding references unknown impactSeId: ${binding.impactSeId}`);
  check(!bindingKeys.has(binding.skillId), `Duplicate Skill SE binding: ${binding.skillId}`);
  bindingKeys.add(binding.skillId);
}

const playerSource = fs.readFileSync(path.join(repoRoot, "features", "audio", "components", "BattleSePlayer.tsx"), "utf8");
const resultPlayerSource = fs.readFileSync(path.join(repoRoot, "features", "audio", "components", "BattleResultSePlayer.tsx"), "utf8");
const audioGainSource = fs.readFileSync(path.join(repoRoot, "features", "audio", "logic", "audioElementGain.ts"), "utf8");
const resolverSource = fs.readFileSync(path.join(repoRoot, "features", "audio", "logic", "battleSeResolver.ts"), "utf8");
const screenSource = fs.readFileSync(path.join(repoRoot, "features", "battle-realtime", "components", "RealtimeProductionBattleScreen.tsx"), "utf8");
const encounterContainerSource = fs.readFileSync(path.join(repoRoot, "features", "battle-realtime", "components", "RealtimeEncounterBattleContainer.tsx"), "utf8");
const appPageSource = fs.readFileSync(path.join(repoRoot, "app", "page.tsx"), "utf8");
const bgmControllerSource = fs.readFileSync(path.join(repoRoot, "features", "audio", "components", "BgmController.tsx"), "utf8");
const realtimeLogicDir = path.join(repoRoot, "features", "battle-realtime", "logic");
const realtimeLogicAudioRefs = fs.readdirSync(realtimeLogicDir)
  .filter((file) => file.endsWith(".ts"))
  .flatMap((file) => {
    const source = fs.readFileSync(path.join(realtimeLogicDir, file), "utf8");
    return /BattleSe|new Audio|audio\/se\/battle/.test(source) ? [file] : [];
  });

check(playerSource.includes("battleSeMasterVolume"), "Battle SE player should use centralized master volume.");
check(playerSource.includes("battleSeMasterGain"), "Battle SE player should use centralized master gain.");
check(playerSource.includes("connectAudioElementGain") && audioGainSource.includes("createMediaElementSource") && audioGainSource.includes("createGain"), "Battle SE player should use a Web Audio gain stage.");
check(playerSource.includes("battleSeMasterGain * userSeVolumeMultiplier"), "Battle SE gain node should apply battleSeMasterGain with the user SE multiplier.");
check(playerSource.includes("MAX_TOTAL_CONCURRENT_BATTLE_SE"), "Battle SE player should enforce a total concurrent spam guard.");
check(playerSource.includes("cooldownMs") && playerSource.includes("maxConcurrent"), "Battle SE player should enforce per-SE cooldown and max concurrent spam guards.");
check(playerSource.includes("audio.play().catch(cleanup)"), "Battle SE playback errors should be cleaned up without console noise.");
check(resultPlayerSource.includes("BattleResultSePlayer"), "Battle Result SE should have a dedicated persistent player.");
check(resultPlayerSource.includes('"victory"') && resultPlayerSource.includes('"defeat"') && resultPlayerSource.includes('"surrender"'), "Battle Result SE player should only accept result SE ids.");
check(resultPlayerSource.includes("stopCurrent()"), "Battle Result SE player should replace a previous result SE when a new result starts.");
check(resultPlayerSource.includes("battleSeMasterGain * userSeVolumeMultiplier"), "Battle Result SE should use the same Battle SE gain stage with the user SE multiplier.");
check(resolverSource.includes('"hit-light"') && resolverSource.includes('"hit-heavy"'), "Battle SE resolver should distinguish normal attack and active skill hit defaults.");
check(resolverSource.includes('"barrier-hit"') && resolverSource.includes('"barrier-break"'), "Battle SE resolver should map barrier absorb/break separately.");
check(resolverSource.includes('"burn-tick"') && resolverSource.includes('"shock"'), "Battle SE resolver should map Heat tick and Shock.");
check(screenSource.includes("previousGaugeReadyRef") && screenSource.includes('"gauge-ready"'), "Production screen should emit gauge-ready only from transition tracking.");
check(screenSource.includes("previousKnockoutRef") && screenSource.includes('"ko"') && screenSource.includes('"revive"'), "Production screen should emit KO/Revive transition SE.");
check(screenSource.includes("BattleSePlayer") && screenSource.includes("createBattleSeCueFromEvent"), "Production screen should wire Battle SE cues.");
check(screenSource.includes("onBattleResultAudioCue") && screenSource.includes("resultAudioNotifiedRef"), "Production screen should send result SE upward exactly once.");
check(!screenSource.includes("setBattleSeCues((current) => [...current.slice(-(MAX_SE_CUES - 1)), resultCue]"), "Production screen should not queue result SE in the local BattleSePlayer.");
check(encounterContainerSource.includes("onBattleResultAudioCue={onBattleResultAudioCue}"), "Realtime encounter container should forward result SE cues.");
check(appPageSource.includes("BattleResultSePlayer") && appPageSource.includes("battleResultAudio"), "App page should own persistent result SE playback.");
check(appPageSource.includes("shouldStopBattleBgmForResult") && appPageSource.includes("currentBgmId") && appPageSource.includes("? null"), "App page should stop Battle BGM after confirmed runtime result.");
check(appPageSource.includes("fadeDurationMs={currentBgmFadeDurationMs}"), "BGM controller should receive the result-specific short fade duration.");
check(bgmControllerSource.includes("fadeDurationMs = DEFAULT_FADE_DURATION_MS"), "BGM controller should keep its normal fade default while allowing result stop fade override.");
check(bgmControllerSource.includes("playbackGenerationRef"), "BGM controller should guard async fade callbacks with a playback generation.");
check(!bgmControllerSource.includes("bgmDefinitions.find"), "BGM controller should not keep a separate volume-follow fade effect that can cancel track switching.");
check(bgmControllerSource.includes("if (isCurrentGeneration()) onComplete()"), "BGM fade completion should only mutate the current playback generation.");
check(!bgmControllerSource.includes("BattleSePlayer"), "Battle SE should remain separated from BGM controller.");
check(realtimeLogicAudioRefs.length === 0, `Realtime battle logic must not import/play audio: ${realtimeLogicAudioRefs.join(", ")}`);

if (errors.length > 0) {
  console.error("Battle audio binding validation failed:");
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}

console.log("Battle audio binding validation passed.");
console.log(JSON.stringify({
  seDefinitions: battleSeDefinitions.length,
  mp3Assets: battleMp3Files.length,
  skillSpecificBindings: battleSkillSeBindings.length,
  masterVolume: battleSeMasterVolume,
  masterGain: battleSeMasterGain,
  persistentResultSe: true,
  logicAudioRefs: realtimeLogicAudioRefs.length,
}, null, 2));
