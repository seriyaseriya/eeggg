import fs from "node:fs";
import path from "node:path";

const repoRoot = process.cwd();
const read = (file) => fs.readFileSync(path.join(repoRoot, file), "utf8");
const menuPage = read("features/menu/components/MenuPage.tsx");
const app = read("app/page.tsx");
const progress = read("features/recipe-map/logic/recipeMapProgress.ts");

const checks = [
  [progress.includes("getUnlockedWarpNodeIds") && progress.includes("canWarpToRecipeMapNode"), "Warp eligibility should use existing recipe-map progress helpers."],
  [menuPage.includes("RecipeMapWarpPage") && menuPage.includes("warpNodeIds") && menuPage.includes("canWarp"), "Menu recipe map should show visited-only warp choices."],
  [menuPage.includes("window.confirm") && menuPage.includes("onWarp(node.id)"), "Warp should ask for confirmation before travel."],
  [app.includes("handleMenuRecipeMapWarp") && app.includes("handleStartRecipeMapTravel"), "Menu warp should route through the existing map transition pipeline."],
  [app.includes("recipeMap={menuRecipeMapData}"), "MenuContainer should receive recipe map warp data."],
];

const failed = checks.filter(([condition]) => !condition);
if (failed.length > 0) {
  console.error("Recipe map warp validation failed:");
  for (const [, message] of failed) console.error(`- ${message}`);
  process.exit(1);
}

console.log("Recipe map warp validation passed.");
