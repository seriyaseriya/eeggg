import fs from "node:fs";
import path from "node:path";
import { repoRoot } from "./realtime-ts-loader.mjs";

const errors = [];
const check = (condition, message) => {
  if (!condition) errors.push(message);
};

const read = (...parts) => fs.readFileSync(path.join(repoRoot, ...parts), "utf8");

const screenSource = read("features", "battle-realtime", "components", "RealtimeProductionBattleScreen.tsx");
const containerSource = read("features", "battle-realtime", "components", "RealtimeEncounterBattleContainer.tsx");
const cssSource = read("features", "battle-realtime", "components", "RealtimeProductionBattleScreen.module.css");
const devPageSource = read("features", "battle-realtime", "components", "RealtimeProductionBattleDevPage.tsx");
const backgroundSource = read("features", "battle-realtime", "logic", "realtimeBattleBackground.ts");
const backgroundDefinitionsSource = read("features", "battle", "data", "battleBackgroundDefinitions.ts");
const stage2DSource = read("features", "stage-2d", "components", "Stage2DScene.tsx");
const audioRoot = path.join(repoRoot, "public", "audio");

const mojibakePatterns = ["縺", "繝", "謚", "諱", "譁", "竊", "髯", "豸", "蜍"];
for (const pattern of mojibakePatterns) {
  check(!screenSource.includes(pattern), `Production battle screen contains mojibake marker: ${pattern}`);
}

check(screenSource.includes('type ProductionBattleStage = "intro" | "benefits" | "running" | "finished"'), "Production screen should have explicit presentation stages.");
check(screenSource.includes("RESULT_PRESENTATION_DELAY_MS = 900"), "Result presentation delay should prevent instant map return.");
check(screenSource.includes("getResultTitle") && screenSource.includes("const exhaustive: never"), "Runtime result presentation should use exhaustive victory/defeat/surrender mapping.");
check(!screenSource.includes('battleState.result.status === "victory" ? "Victory" : battleState.result.status === "defeat" ? "Defeat" : "Surrender"'), "Unknown/ongoing result must not fall back to Surrender in presentation.");
check(screenSource.includes("MAX_VISIBLE_LOG_ENTRIES = 12"), "Battle log should be capped for high-speed realtime battles.");
check(screenSource.includes("BattlePresentationTokens") && screenSource.includes("DEFAULT_BATTLE_PRESENTATION_TOKENS"), "Production battle layout should centralize presentation sizing/position tokens.");
check(screenSource.includes("createBattlePresentationStyle") && screenSource.includes("--battle-ally-food-size"), "Presentation tokens should be exposed as CSS variables.");
check(screenSource.includes("--battle-enemy-lane-x") && screenSource.includes("--battle-ally-lane-x"), "Presentation tokens should include left/right battle lanes.");
check(screenSource.includes("--battle-center-skill-toast-y") && screenSource.includes("--battle-center-skill-toast-width"), "Presentation tokens should include center Active Skill toast placement.");
check(screenSource.includes("resolveRealtimeBattleBackground") && screenSource.includes("battleBackground.label"), "Production battle should resolve formal battle backgrounds.");
check(backgroundSource.includes("resolveRealtimeBattleBackground") && backgroundDefinitionsSource.includes("BATTLE_BACKGROUND_DEFINITIONS"), "Realtime battle background resolver should use shared Battle background definitions.");
check(screenSource.includes("floatingTextFromEvent"), "Runtime damage/heal/resource events should create floating presentation text.");
check(screenSource.includes("toastFromEvent") && screenSource.includes("BattleToastTone"), "Important Skill/Passive/Result events should use a bounded battle toast model.");
check(screenSource.includes("impactFromEvent") && screenSource.includes("CombatantImpactTone"), "Runtime events should create presentation-only combatant impact feedback.");
check(screenSource.includes("MAX_FLOATING_TEXTS = 14") && screenSource.includes("MAX_ACTIVE_VFX = 8"), "Floating text and VFX should be capped to prevent realtime stacking.");
check(screenSource.includes("MAX_SE_CUES = 24") && screenSource.includes("BattleSePlayer"), "Battle SE cues should be capped and wired through the optional SE player.");
check(screenSource.includes("getBoundingClientRect") && screenSource.includes("combatantElementsRef") && screenSource.includes("battlefieldRef"), "VFX anchors should be resolved from production DOM combatant positions.");
check(screenSource.includes("BattleVfxPlayer") && screenSource.includes("getFormalSkillVisualEffectBindings"), "Production screen should use formal Skill VFX bindings and player.");
check(screenSource.includes("if (bindings.length === 0) continue"), "Moves without VFX should skip presentation without blocking battle.");
check(screenSource.includes("binding.trigger === vfxContext.trigger"), "Production VFX should follow runtime presentation triggers.");
check(screenSource.includes("applyBattleStartBenefits") && screenSource.includes("startRealtimeBattle"), "Start flow should apply benefits before automatic realtime start.");
check(screenSource.includes("benefitEventCount === 0") && screenSource.includes("return startRealtimeBattle"), "Benefit 0 path should auto-start realtime.");
check(screenSource.includes("Gauge and clock are paused."), "Benefit presentation should communicate stopped clock/gauge state.");
check(screenSource.includes("surrenderRealtimeBattle"), "Surrender should use realtime runtime API.");
check(screenSource.includes("Battle Start") && screenSource.includes("Surrender"), "Production controls should expose Start and Surrender.");
check(!screenSource.includes("<h1 className={styles.title}>{input.battleId}</h1>"), "Production header should not display internal battle IDs.");
check(screenSource.includes("presentationShowBattleLog ?"), "Production Battle Log should be hidden unless explicitly enabled for dev preview.");
check(screenSource.includes("resultCompletionTimerRef") && screenSource.includes("latestBattleCompleteRef"), "Result return timer should survive parent callback rerenders.");
check(!screenSource.includes("Returning after result presentation."), "Production result overlay should not show temporary return debug text.");
check(!screenSource.includes("Battle Complete"), "Production battle screen should not show debug Battle Complete text.");
check(!screenSource.includes("Realtime開始") && !screenSource.includes("Pause") && !screenSource.includes("2x"), "Production screen should not expose dev-only realtime start/speed controls.");
check(!screenSource.includes("devControlGrid") && !screenSource.includes("setScenario"), "Production BattleScreen should not contain dev preview controls.");

check(cssSource.includes("--battle-background-image") && cssSource.includes("--battle-background-fallback-image"), "Battlefield should render formal background image variables.");
check(cssSource.includes(".combatantHud") && cssSource.includes(".foodSpriteFrame"), "Food character and compact HUD layers should be separated.");
check(cssSource.includes("var(--battle-ally-food-size)") && cssSource.includes("var(--battle-enemy-food-size)") && cssSource.includes("var(--battle-boss-food-scale)"), "Food size and boss scale should be tokenized.");
check(cssSource.includes("left: var(--battle-enemy-lane-x)") && cssSource.includes("right: var(--battle-ally-lane-x)"), "Production layout should place enemy lane left and ally lane right.");
check(cssSource.includes('grid-template-areas: "hud food"') && cssSource.includes('grid-template-areas: "food hud"'), "Combatant HUD should sit outside the food sprites on both sides.");
check(cssSource.includes(".playerCombatant .portrait") && cssSource.includes("scaleX(-1)"), "Ally food sprites should be presentation-flipped toward the center.");
check(cssSource.includes("var(--battle-hud-width)") && cssSource.includes("var(--battle-hp-bar-height)") && cssSource.includes("var(--battle-action-gauge-height)"), "HUD width and bar sizes should be tokenized.");
check(cssSource.includes("var(--battle-log-width)") && cssSource.includes("var(--battle-log-height)") && cssSource.includes("var(--battle-log-right)") && cssSource.includes("var(--battle-log-bottom)"), "Battle log size/position should be tokenized.");
check(cssSource.includes("var(--battle-center-skill-toast-y)") && cssSource.includes("var(--battle-center-skill-toast-width)"), "Active Skill toast should be centered through presentation tokens.");
check(cssSource.includes("repeating-linear-gradient") && cssSource.includes("var(--battle-wood-panel-opacity)"), "Wood UI treatment should be isolated to panels via opacity token.");
check(cssSource.includes(".floatingLayer") && cssSource.includes(".floatingText") && cssSource.includes("@keyframes floatUp"), "Floating text layer styles should exist.");
check(cssSource.includes(".floating-damage") && cssSource.includes(".floating-heal") && cssSource.includes(".floating-sp") && cssSource.includes(".floating-barrier"), "Damage/heal/SP/barrier floating tones should exist.");
check(cssSource.includes(".floating-freeze") && cssSource.includes(".floating-shock") && cssSource.includes(".floating-seed"), "Freeze/Shock/Seed floating tones should exist.");
check(cssSource.includes(".vfxLayer") && cssSource.includes("pointer-events: none"), "VFX presentation should not block input.");
check(cssSource.includes(".impact-hit") && cssSource.includes(".impact-heal") && cssSource.includes(".impact-barrier") && cssSource.includes(".impact-freeze"), "Presentation-only hit/heal/barrier/freeze impact animations should exist.");
check(cssSource.includes(".readyMeter") && cssSource.includes(".pausedMeter"), "Gauge ready/frozen states should have visible styles.");
check(cssSource.includes(".toast-skill") && cssSource.includes(".toast-passive") && cssSource.includes(".toast-result"), "Skill/passive/result toast tones should exist.");
check(cssSource.includes(".bossHeader") && cssSource.includes(".bossBattlefield"), "Boss/rival presentation styling hooks should exist.");
check(cssSource.includes("@media (max-height: 760px)") && cssSource.includes("@media (max-width: 820px)"), "Production battle layout should have compact and mobile responsive guards.");
check(!cssSource.includes(".skillList"), "Production combatant HUD should not reserve space for full skill lists.");
check(devPageSource.includes("realtimeBattleBackgroundIds") && devPageSource.includes("Background"), "Dev preview should expose battle background selection.");
check(devPageSource.includes("Food scale") && devPageSource.includes("Enemy X") && devPageSource.includes("Ally X") && devPageSource.includes("Skill toast Y"), "Dev preview should expose side-layout presentation token controls.");
check(devPageSource.includes("State sample") && devPageSource.includes("Log density"), "Dev preview should expose state and log-density presentation controls.");
check(devPageSource.includes("presentationShowBattleLog"), "Dev preview should be able to show the hidden production Battle Log.");
check(screenSource.includes("presentationPreviewState") && screenSource.includes("presentationPreviewLogDensity"), "Production screen should accept presentation-only preview state/log props.");

check(containerSource.includes("notifyBattleComplete") && containerSource.includes("hasNotifiedCompleteRef") && !containerSource.includes("getCompletedResultTitle"), "Encounter container should finish through the Result panel callback without the old completed presentation.");
check(!containerSource.includes('outcome === "surrendered" ? "Surrendered" : "Battle Complete"') && !containerSource.includes("Battle Complete"), "Completed presentation must not collapse outcomes into a generic fallback.");
check(stage2DSource.includes("getDialoguePageKey") && stage2DSource.includes("lastVisibleDialoguePageKeyRef"), "Stage2D dialogue page notification should be guarded by a stable primitive page key.");
check(stage2DSource.includes("areStage2DEnemyStatesEqual") && stage2DSource.includes("setEnemyStates(nextEnemyStates)"), "Stage2D enemy tick should avoid same-value state updates.");
check(stage2DSource.includes("current === null ? current : null") && stage2DSource.includes("current?.key === nextReactionKey ? current"), "Stage2D dialogue reaction state should avoid same-page update loops.");

const collectAudioFiles = (dir) => {
  if (!fs.existsSync(dir)) return [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  return entries.flatMap((entry) => {
    const fullPath = path.join(dir, entry.name);
    return entry.isDirectory() ? collectAudioFiles(fullPath) : [fullPath];
  });
};
const audioFiles = collectAudioFiles(audioRoot);
const seAssets = audioFiles.filter((file) => /[\\/](?:se|sfx|sound-effects?)[\\/]/i.test(file));
check(seAssets.length === 0 || !screenSource.includes("new Audio("), "Production battle should not add uncapped ad-hoc SE playback.");

if (errors.length > 0) {
  console.error("Realtime production presentation validation failed:");
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}

console.log("Realtime production presentation validation passed.");
console.log(JSON.stringify({
  component: "RealtimeProductionBattleScreen",
  logLimit: 12,
  resultDelayMs: 900,
  domAnchors: true,
  floatingText: true,
  presentationOnlyImpact: true,
  seAssetsFound: seAssets.length > 0,
  battleSeCues: true,
}, null, 2));
