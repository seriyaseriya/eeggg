import fs from "node:fs";
import path from "node:path";

const repoRoot = process.cwd();
const read = (file) => fs.readFileSync(path.join(repoRoot, file), "utf8");
const checks = [];
const check = (condition, message) => checks.push({ condition, message });

const menuBook = read("features/menu/components/MenuBook.tsx");
const menuPage = read("features/menu/components/MenuPage.tsx");
const ownedFoodPage = read("features/owned-food/components/OwnedFoodPage.tsx");
const ownedFoodVm = read("features/owned-food/logic/createOwnedFoodViewModel.ts");
const skillEditor = read("features/skills/components/SkillEquipmentEditor.tsx");
const tokens = read("features/menu/logic/menuPresentationTokens.ts");
const settings = read("features/menu/logic/menuSettings.ts");
const menuSe = read("features/audio/hooks/useMenuSoundEffects.ts");
const displayName = read("features/food/logic/ownedFoodDisplayName.ts");
const app = read("app/page.tsx");

[
  "menuWidthRem",
  "menuHeightRem",
  "bookmarkWidthRem",
  "contentPaddingRem",
  "pageTransitionDurationMs",
  "modalWidthRem",
  "modalPortraitSizePx",
  "gridGapRem",
  "pokedexCardSizeRem",
  "foodListMaxHeightRem",
].forEach((token) => check(tokens.includes(token), `Missing menu token: ${token}`));

check(menuBook.includes("menuPresentationTokens.menuWidthRem") && menuBook.includes("menuPresentationTokens.menuHeightRem"), "Menu shell should use fixed shared size tokens.");
check(menuBook.includes("menu-page-in") && menuBook.includes("pageTransitionDurationMs"), "Menu bookmark change should have a short page animation.");
check(menuBook.includes('playMenuSe("menu-open")') && menuBook.includes('playMenuSe("menu-page")') && menuBook.includes('playMenuSe("menu-close")'), "Menu open/page/close SE hooks should exist.");
check(menuSe.includes('useAudioChannelMultiplier("se")') && menuSe.includes("getMenuSeDefinition"), "Menu SE should use SE channel settings and definitions.");
check(menuPage.includes("MenuOptionsPanel") && settings.includes("textSpeed") && settings.includes("screenShake") && settings.includes("simplifiedEffects") && settings.includes("operationGuide"), "Options should include persistent presentation settings.");
check(ownedFoodVm.includes("resolveFoodPortrait") && ownedFoodVm.includes("portraitSrc") && !ownedFoodVm.includes("spritePath:"), "Owned food VM should use portraitSrc instead of spritePath for menu display.");
check(ownedFoodPage.includes("FoodDetailModal") && ownedFoodPage.includes("RenameModal") && ownedFoodPage.includes("onRenameFood"), "Food list should provide detail and nickname UI.");
check(!ownedFoodPage.includes("instanceId}</") && !ownedFoodPage.includes("layerLabel"), "Food list production UI should not show instance id or layer.");
check(ownedFoodPage.includes('scrollIntoView({ block: "nearest" })'), "Food list should auto-scroll keyboard selection.");
check(displayName.includes("resolveOwnedFoodDisplayName") && displayName.includes("nickname"), "Owned food display name resolver should support nickname fallback.");
check(skillEditor.includes("SkillDetailDialog") && skillEditor.includes("getSkillDefinition") && !skillEditor.includes("Voice"), "Skill equipment should expose skill detail from formal resolver without voice dependency.");
check(app.includes("normalizeFoodNickname") && app.includes("handleRenameOwnedFood") && app.includes("nickname: undefined"), "Nickname should be saved as optional FoodInstance data.");

const failed = checks.filter((item) => !item.condition);
if (failed.length > 0) {
  console.error("Menu presentation validation failed:");
  for (const failure of failed) console.error(`- ${failure.message}`);
  process.exit(1);
}

console.log("Menu presentation validation passed.");
