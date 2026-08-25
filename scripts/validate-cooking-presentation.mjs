import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const root = process.cwd();
const errors = [];

const readSource = (relativePath) => readFileSync(resolve(root, relativePath), "utf8");
const check = (condition, message) => {
  if (!condition) errors.push(message);
};

const normalPanelSource = readSource("features/cooking/components/NormalCookingPanel.tsx");
const normalResultPanelSource = readSource("features/cooking/components/NormalCookingResultPanel.tsx");
const miracleContainerSource = readSource("features/cooking/components/MiracleCookingContainer.tsx");
const miracleSelectionPanelSource = readSource("features/cooking/components/MiracleCookingSelectionPanel.tsx");
const miraclePreviewPanelSource = readSource("features/cooking/components/MiracleCookingPreviewPanel.tsx");
const miracleResultPanelSource = readSource("features/cooking/components/MiracleCookingResultPanel.tsx");
const miracleDisplayLabelsSource = readSource("features/cooking/logic/miracleCookingDisplayLabels.ts");
const miracleTokensSource = readSource("features/cooking/components/miracleCookingPresentationTokens.ts");
const miracleResultViewModelSource = readSource("features/cooking/logic/createMiracleCookingResultViewModel.ts");
const skillEquipmentEditorSource = readSource("features/skills/components/SkillEquipmentEditor.tsx");
const cookingSeHookSource = readSource("features/cooking/hooks/useCookingSoundEffects.ts");
const cookingSeDefinitionsSource = readSource("features/cooking/data/cookingSoundEffects.ts");
const appPageSource = readSource("app/page.tsx");

const mojibakePattern = /郢ｧ|隴－騾怖陷ｿ|邵ｺ|髫ｱ|陟｢|隰・霑ｴ|闕ｳ|闖ｫ|鬮ｦ|驍ｯ|驛｢|髫ｴ|髯ｷ|繧|譁|逕|蜿|隕|謚|縺|荳|鬟|邯|髦|蠕|莠|蛾|遨|隱|菴|諠|蜷|螟|喧|陬|髑|邇|鮟/;
const productionSources = [
  ["NormalCookingPanel", normalPanelSource],
  ["NormalCookingResultPanel", normalResultPanelSource],
  ["MiracleCookingContainer", miracleContainerSource],
  ["MiracleCookingSelectionPanel", miracleSelectionPanelSource],
  ["MiracleCookingPreviewPanel", miraclePreviewPanelSource],
  ["MiracleCookingResultPanel", miracleResultPanelSource],
  ["MiracleCookingDisplayLabels", miracleDisplayLabelsSource],
  ["MiracleCookingPresentationTokens", miracleTokensSource],
  ["MiracleCookingResultViewModel", miracleResultViewModelSource],
  ["SkillEquipmentEditor", skillEquipmentEditorSource],
];

const miracleCookingUiImageSources = [
  ["MiracleCookingSelectionPanel", miracleSelectionPanelSource],
  ["MiracleCookingPreviewPanel", miraclePreviewPanelSource],
  ["MiracleCookingResultPanel", miracleResultPanelSource],
];

check(
  !normalPanelSource.includes("resultFoodInstance") &&
    !normalPanelSource.includes("NormalCookingResultCard") &&
    miracleContainerSource.includes('"normal-result"') &&
    miracleContainerSource.includes("<NormalCookingResultPanel") &&
    miracleContainerSource.includes("returnToNormalCookingList"),
  "Normal cooking list and Result presentation should be separated by presentation state.",
);

check(
  normalResultPanelSource.includes("resolveFoodPortrait(foodDefinition.id, foodDefinition.name)") &&
    normalResultPanelSource.includes("getSkillDefinition") &&
    normalResultPanelSource.includes("isActiveMoveSkillDefinition") &&
    normalResultPanelSource.includes("isPassiveBenefitSkillDefinition"),
  "Normal cooking Result should use shared portrait and formal Skill resolvers.",
);

check(
  normalResultPanelSource.includes("getFoodRankLabel(foodDefinition.rank)") &&
    normalResultPanelSource.includes("getFoodSystemLabel(foodDefinition.system)") &&
    normalResultPanelSource.includes('label: "HP"') &&
    normalResultPanelSource.includes('label: "Attack"') &&
    normalResultPanelSource.includes('label: "Defense"') &&
    normalResultPanelSource.includes('label: "SP"') &&
    normalResultPanelSource.includes("Active Skill") &&
    normalResultPanelSource.includes("Passive / Benefit"),
  "Normal cooking Result should display Rank, four stats, Active Skills, and Passive / Benefit Skills.",
);

check(
  normalResultPanelSource.includes('event.key === "Enter"') &&
    normalResultPanelSource.includes('event.key === " "') &&
    normalResultPanelSource.includes('event.key === "Escape"') &&
    normalResultPanelSource.includes("event.repeat") &&
    normalResultPanelSource.includes("event.preventDefault()"),
  "Normal cooking Result should support Click, Enter, Space, and Escape input.",
);

check(
  normalResultPanelSource.includes("inputReadyRef") &&
    normalResultPanelSource.includes("requestAnimationFrame") &&
    normalResultPanelSource.includes("setIsAnimationComplete(true)") &&
    normalResultPanelSource.includes("onReturnToRecipeList()"),
  "Normal cooking Result should guard input carry-over and separate animation skip from return.",
);

check(
  miracleResultViewModelSource.includes("resolveFoodPortrait(childFoodDefinition.id, childFoodDefinition.name)") &&
    miracleResultViewModelSource.includes("portraitSrc: portrait.portraitSrc") &&
    miracleResultViewModelSource.includes("parentPortraits") &&
    miracleResultViewModelSource.includes("inheritedActiveSkills") &&
    miracleResultViewModelSource.includes("inheritedPassiveSkills") &&
    miracleResultViewModelSource.includes("getSkillDefinition"),
  "Miracle result ViewModel should keep shared portraits, parent snapshots, and formal Skill resolver output.",
);

for (const [label, source] of miracleCookingUiImageSources) {
  check(
    source.includes("portraitSrc") && !source.includes("src={definition.spritePath}") && !source.includes("src={resultDefinition.spritePath}"),
    `${label} should render Food portraits from portraitSrc instead of legacy spritePath.`,
  );
}

check(
  miracleSelectionPanelSource.includes("seenSpecialCandidateKeys") &&
    miracleSelectionPanelSource.includes("getCandidateKey") &&
    miracleSelectionPanelSource.includes("キラン！") &&
    miracleSelectionPanelSource.includes("特殊配合！") &&
    miracleSelectionPanelSource.includes("specialCandidateFloat") &&
    miracleSelectionPanelSource.includes("specialCandidateIntro") &&
    miracleSelectionPanelSource.includes("onAnimationEnd") &&
    miracleSelectionPanelSource.includes("specialCombinationGlowPx") &&
    miracleSelectionPanelSource.includes("specialCombinationFloatPx"),
  "Special combination first appearance should be keyed, exactly-once, and visually highlighted.",
);

check(
  miracleDisplayLabelsSource.includes("特殊配合") &&
    miracleDisplayLabelsSource.includes("isSpecialMiracleCookingKind") &&
    miracleContainerSource.includes("sortMiracleCandidatesForPresentation") &&
    miracleContainerSource.includes("isSpecialMiracleCookingKind"),
  "Special Miracle candidates should be labeled and prioritized before ordinary candidates.",
);

check(
  miracleSelectionPanelSource.includes("data-cooking-overlay=\"parent-detail\"") &&
    miracleSelectionPanelSource.includes("FoodDetailDialog") &&
    miracleSelectionPanelSource.includes("現在装備中Skill") &&
    miracleSelectionPanelSource.includes("クリックで詳細") &&
    miracleSelectionPanelSource.includes("親フードの詳しい技・恩恵・修飾詞"),
  "Miracle parent details should be shown in a dedicated overlay instead of cramped inline sections.",
);

check(
  miracleResultPanelSource.includes("RESULT_STAGE_ORDER") &&
    miracleResultPanelSource.includes('"absorb"') &&
    miracleResultPanelSource.includes('"charge"') &&
    miracleResultPanelSource.includes('"reveal"') &&
    miracleResultPanelSource.includes('"skills"') &&
    miracleResultPanelSource.includes('"choice"') &&
    miracleResultPanelSource.includes("result.parentPortraits") &&
    miracleResultPanelSource.includes("継承Active Skill") &&
    miracleResultPanelSource.includes("継承Passive / Benefit") &&
    miracleResultPanelSource.includes("まだ続ける") &&
    miracleResultPanelSource.includes("調理釜を出る"),
  "Miracle result should include absorption, pot charge, reveal, inherited skill, and post-result choice presentation.",
);

check(
  miracleTokensSource.includes("parentFoodSizePx") &&
    miracleTokensSource.includes("absorbDurationMs") &&
    miracleTokensSource.includes("potShakeStrengthPx") &&
    miracleTokensSource.includes("steamStrengthOpacity") &&
    miracleTokensSource.includes("glowStrengthPx") &&
    miracleTokensSource.includes("chargeDurationMs") &&
    miracleTokensSource.includes("revealFoodSizePx") &&
    miracleTokensSource.includes("sparkleIntensity") &&
    miracleTokensSource.includes("specialCombinationGlowPx") &&
    miracleTokensSource.includes("specialCombinationFloatPx") &&
    miracleTokensSource.includes("parentDetailWidthRem") &&
    miracleTokensSource.includes("parentDetailPortraitSizePx") &&
    miracleTokensSource.includes("skillFoodListMaxHeightRem"),
  "Miracle presentation tuning values should be centralized.",
);

check(
  skillEquipmentEditorSource.includes("skillFoodListMaxHeightRem") &&
    skillEquipmentEditorSource.includes("scrollIntoView({ block: \"nearest\" })") &&
    skillEquipmentEditorSource.includes("getValidEquippedSkillIds(selectedFood)") &&
    skillEquipmentEditorSource.includes("Slot {selectedSlotIndex + 1}へ装備"),
  "Skill equipment should support many owned foods, keyboard-friendly auto-scroll, and formal equippedSkillIds.",
);

check(
  miracleContainerSource.includes("goBack") &&
    miracleContainerSource.includes("continueCookingFromResult") &&
    miracleContainerSource.includes("onOpenPartyFormation") &&
    miracleContainerSource.includes("data-cooking-overlay='parent-detail'"),
  "Miracle cooking container should keep back hierarchy, party entry, and post-result continue/exit flow.",
);

check(
  cookingSeDefinitionsSource.includes("/audio/se/cooking/") &&
    cookingSeHookSource.includes('useAudioChannelMultiplier("se")') &&
    cookingSeHookSource.includes("connectAudioElementGain") &&
    cookingSeHookSource.includes("Cooking SE files are optional"),
  "Cooking SE should remain wired through the existing SE channel with silent missing-file fallback.",
);

check(
  miracleContainerSource.includes("useCookingSoundEffects") &&
    miracleContainerSource.includes('playCookingSoundEffect("start")') &&
    miracleContainerSource.includes('playCookingSoundEffect("reveal")') &&
    miracleContainerSource.includes('playCookingSoundEffect("success")'),
  "Cooking container should trigger start/reveal/success presentation SE hooks.",
);

check(
  miracleContainerSource.includes("onOpenPartyFormation") &&
    appPageSource.includes("handleOpenPartyFormationFromCooking") &&
    appPageSource.includes('setCurrentMenuTab("formation")') &&
    appPageSource.includes("resetPartyFormationDraft(activeSaveData)") &&
    appPageSource.includes("onOpenPartyFormation={handleOpenPartyFormationFromCooking}"),
  "Miracle result should keep the existing party formation entry.",
);

for (const [label, source] of productionSources) {
  check(!mojibakePattern.test(source), `${label} should not contain mojibake production UI text.`);
}

if (errors.length > 0) {
  console.error("Cooking presentation validation failed:");
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}

console.log("Cooking presentation validation passed.");
console.log(JSON.stringify({
  normalResultSeparated: true,
  miracleAnimation: true,
  specialFirstAppearance: true,
  parentDetailModal: true,
  keyboardAutoScroll: true,
  presentationTokens: true,
  mojibake: 0,
}, null, 2));
