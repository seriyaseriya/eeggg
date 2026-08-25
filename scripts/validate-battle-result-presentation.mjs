import fs from "node:fs";
import path from "node:path";
import { repoRoot } from "./realtime-ts-loader.mjs";

const errors = [];
const check = (condition, message) => {
  if (!condition) errors.push(message);
};

const read = (...parts) => fs.readFileSync(path.join(repoRoot, ...parts), "utf8");

const resultPanelSource = read("features", "battle", "components", "BattleResultPanel.tsx");
const battleTypesSource = read("features", "battle", "types.ts");
const growthViewModelSource = read("features", "battle", "logic", "createBattleGrowthResultViewModel.ts");
const realtimeContainerSource = read("features", "battle-realtime", "components", "RealtimeEncounterBattleContainer.tsx");
const battleContainerSource = read("features", "battle", "components", "BattleContainer.tsx");
const cssSource = read("features", "battle", "components", "BattleScreen.module.css");
const previewSource = read("app", "dev", "battle-result-preview", "page.tsx");
const appPageSource = read("app", "page.tsx");

check(resultPanelSource.includes("type ResultPresentationStep"), "Result presentation should use an explicit step model.");
check(
  ["\"party-exp\"", "\"growth\"", "\"currency\"", "\"recipe\"", "\"complete\""].every((token) => resultPanelSource.includes(token)),
  "Result sequence should include EXP, growth, currency, recipe, and completion steps.",
);
check(resultPanelSource.includes("resultFoodLineup") && resultPanelSource.includes("resultFoodPortrait"), "Result should present party Food portraits.");
check(resultPanelSource.includes("growthResult.portraitSrc") && !resultPanelSource.includes("growthResult.spritePath"), "Result should render resolved Food portraits instead of raw Food sprite paths.");
check(resultPanelSource.includes("resultExpTrack") && resultPanelSource.includes("resultExpFill"), "Result should include EXP gauge presentation.");
check(resultPanelSource.includes("resultAnimationPlaying") && resultPanelSource.includes("RESULT_STEP_ANIMATION_MS"), "Result should have a skippable animation model.");
check(resultPanelSource.includes("onLevelUpPresentationAudio") && resultPanelSource.includes("levelUpAudioNotifiedRef"), "Result should expose an exactly-once Level Up audio hook.");
check(resultPanelSource.includes("learnedMoveNames"), "Result should display newly learned skills from reward data.");
check(resultPanelSource.includes("statIncreases") && resultPanelSource.includes("visibleStatRows"), "Result should display newly earned permanent stat bonuses.");
check(resultPanelSource.includes("recipeRewards") && resultPanelSource.includes("<li key={recipe.name}>{recipe.name}</li>"), "Result recipe step should display supplied Recipe Master names without duplicating a recipe suffix.");
check(resultPanelSource.includes("window.addEventListener(\"keydown\"") && resultPanelSource.includes('event.key !== "Enter"') && resultPanelSource.includes('event.key !== " "') && resultPanelSource.includes("event.repeat"), "Result should support Enter/Space with repeat guard.");
check(resultPanelSource.includes("onClick={advance}") && !resultPanelSource.includes("<button"), "Result should advance by click/keyboard rather than a Close button.");
check(!resultPanelSource.includes("Victory") && !resultPanelSource.includes("Battle Complete"), "Production result should not show redundant legacy victory copy.");

check(battleTypesSource.includes("foodId: FoodId") && battleTypesSource.includes("portraitSrc: string") && battleTypesSource.includes("levelStart") && battleTypesSource.includes("levelEnd"), "BattleRewardViewModel should expose Food identity, resolved portrait, and EXP gauge metadata.");
check(growthViewModelSource.includes("rewardFoodResult.previousExperience") && growthViewModelSource.includes("rewardFoodResult.nextExperience"), "Result ViewModel should use confirmed reward result EXP values.");
check(growthViewModelSource.includes("rewardFoodResult.newlyLearnedMoveIds") && growthViewModelSource.includes("rewardFoodResult.newlyEarnedStatBonuses"), "Result ViewModel should use confirmed skill/stat reward data.");
check(growthViewModelSource.includes("resolveFoodPortrait(foodDefinition.id, foodDefinition.name)") && growthViewModelSource.includes("portraitSrc: portrait.portraitSrc"), "Result ViewModel should resolve Food portraits through the shared FoodId portrait resolver.");

check(realtimeContainerSource.includes('if (result.outcome === "victory")') && realtimeContainerSource.includes("showBattleResult(result)") && !realtimeContainerSource.includes("onShowResult={showBattleResult}"), "Realtime victory should enter Result Presentation without an extra victory confirmation screen.");
check(!realtimeContainerSource.includes("getCompletedResultTitle") && !realtimeContainerSource.includes('postBattleView !== "completed"') && !realtimeContainerSource.includes("戻る"), "Production realtime result should not fall through to the old completed Victory/Back panel.");
check(realtimeContainerSource.includes("notifyBattleComplete") && realtimeContainerSource.includes("hasSavedRewardRef") && realtimeContainerSource.includes("hasSavedDefeatRef") && realtimeContainerSource.includes("hasNotifiedCompleteRef"), "Realtime result/save/return should remain exactly-once guarded.");
check(battleContainerSource.includes("resolveVictoryRecipeRewards") && realtimeContainerSource.includes("resolveVictoryRecipeRewards"), "Battle containers should resolve recipe reward metadata from the victory reward path when Result starts.");
check(battleContainerSource.includes("hasSavedBattleRewardRef") || battleContainerSource.includes("hasSavedRewardRef"), "Legacy battle reward save path should remain guarded.");

check(appPageSource.includes("resolveBattleVictoryRecipeRewards") && appPageSource.includes("applyBattleResultRecipeRewardsForPresentation") && appPageSource.includes("resolveVictoryRecipeRewards={resolveBattleVictoryRecipeRewards}"), "Production battle inputs should pass authoritative victory recipe rewards into Result presentation.");
check(!appPageSource.includes("resultRecipeRewards"), "Recipe Result data should not be guessed from the battle-start snapshot.");
check(!appPageSource.includes("const recipeMessage = createRecipeRewardMessage([SAKURA_TOWN_CHICKEN_RECIPE_ID]") && appPageSource.includes('setSakuraRoadBossEvent({ phase: "recognition", recipeMessage: null })'), "Battle-origin recipe rewards should not reopen the old recipe message modal after Result.");
check(appPageSource.includes("applyRecipeRewardsToPlayerSaveData"), "Recipe unlock/save logic should remain in the existing save path.");

check(cssSource.includes("--result-food-size") && cssSource.includes("--result-exp-width") && cssSource.includes("--result-reward-card-width"), "Result presentation tokens should be centralized in CSS variables.");
check(cssSource.includes("@keyframes resultExpFill") && cssSource.includes("@keyframes resultFoodBounce") && cssSource.includes("@keyframes resultSparkle"), "Result should include EXP, Level Up, and sparkle animations.");
check(cssSource.includes(".resultInputHint"), "Result should include subtle input guidance.");
check(previewSource.includes("BattleResultPanel") && previewSource.includes("recipeRewards") && previewSource.includes("portraitSrc") && previewSource.includes("notFound()"), "Dev result preview should exercise EXP, growth, stat, skill, portrait, and recipe presentation without production access.");

if (errors.length > 0) {
  console.error("Battle result presentation validation failed:");
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}

console.log("Battle result presentation validation passed.");
console.log(JSON.stringify({
  sequence: ["party-exp", "growth", "currency", "recipe", "complete"],
  clickEnterSpace: true,
  animationSkip: true,
  noLegacyVictoryPanel: true,
  recipePresentationUnified: true,
  foodPortraitResolver: true,
}, null, 2));
