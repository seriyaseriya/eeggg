import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import vm from "node:vm";
import ts from "typescript";

const root = process.cwd();
const errors = [];

const assertScenario = (label, condition) => {
  if (!condition) errors.push(label);
};

const loadTypeScriptModule = (relativePath, contextValues = {}) => {
  const source = readFileSync(resolve(root, relativePath), "utf8").replace(
    /import[\s\S]*?from\s+"[^"]+";\r?\n/g,
    "",
  );
  const output = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText;
  const commonJsModule = { exports: {} };
  vm.runInNewContext(output, {
    Array,
    console,
    exports: commonJsModule.exports,
    Math,
    module: commonJsModule,
    RangeError,
    Set,
    ...contextValues,
  }, { filename: relativePath });
  return commonJsModule.exports;
};

const imageModule = loadTypeScriptModule("features/recipe-map/data/recipeMapImageDefinitions.ts", {
  HERO_PLAYER_SPRITE_SRC: "/images/characters/foods/tamagou.png",
});
const definitionModule = loadTypeScriptModule("features/recipe-map/data/recipeMapDefinitions.ts", {
  RECIPE_MAP_IMAGE_DEFINITIONS: imageModule.RECIPE_MAP_IMAGE_DEFINITIONS,
});
const progressModule = loadTypeScriptModule("features/recipe-map/logic/recipeMapProgress.ts");
const navigationModule = loadTypeScriptModule("features/recipe-map/logic/recipeMapNavigation.ts", {
  canTravelToRecipeMapNode: progressModule.canTravelToRecipeMapNode,
});
const viewModelModule = loadTypeScriptModule("features/recipe-map/logic/recipeMapViewModel.ts", {
  canSelectRecipeMapNode: progressModule.canSelectRecipeMapNode,
  canTravelToRecipeMapNode: progressModule.canTravelToRecipeMapNode,
  getUnlockedWarpNodeIds: progressModule.getUnlockedWarpNodeIds,
  resolveRecipeMapNodeState: progressModule.resolveRecipeMapNodeState,
});
const appSource = readFileSync(resolve(root, "app/page.tsx"), "utf8");

const definition = definitionModule.RECIPE_MAP_DEFINITION;
const nodeIds = definition.nodes.map((node) => node.id);
const routeIds = definition.routes.map((route) => route.id);
const nodeIdSet = new Set(nodeIds);
const mainRoute = definition.mainRouteNodeIds;
const initialProgress = progressModule.createInitialRecipeBookMapProgress({ canDepartFoodTown: true });
const lockedProgress = progressModule.createInitialRecipeBookMapProgress({ canDepartFoodTown: false });
const initialViewModel = viewModelModule.createRecipeMapViewModel({
  definition,
  progress: initialProgress,
  selectedNodeId: "exploration-area-1",
});
const lockedViewModel = viewModelModule.createRecipeMapViewModel({
  definition,
  progress: lockedProgress,
  selectedNodeId: "exploration-area-1",
});

assertScenario("Recipe map should define exactly the requested 9 node ids", nodeIds.join(",") === "food-town,exploration-area-1,sakura-branch,sakura-road,exploration-area-2,sakura-town,exploration-area-3,port,mozzarella-town");
assertScenario("Recipe map node ids should be unique", nodeIds.length === nodeIdSet.size);
assertScenario("Recipe map route ids should be unique", routeIds.length === new Set(routeIds).size);
assertScenario("Every connectedNodeId should exist and not self-connect", definition.nodes.every((node) => node.connectedNodeIds.every((connectedId) => connectedId !== node.id && nodeIdSet.has(connectedId))));
assertScenario("Every route endpoint should exist and not self-connect", definition.routes.every((route) => route.fromNodeId !== route.toNodeId && nodeIdSet.has(route.fromNodeId) && nodeIdSet.has(route.toNodeId)));
assertScenario("Food Town and first exploration area should exist", nodeIdSet.has("food-town") && nodeIdSet.has("exploration-area-1"));
assertScenario("Sakura Road should be a side dungeon", definition.nodes.find((node) => node.id === "sakura-road")?.nodeType === "side-dungeon");
assertScenario("Only towns and ports should allow warp", definition.nodes.every((node) => node.warpAllowed === (node.nodeType === "town" || node.nodeType === "port")));
assertScenario("All node coordinates should be in page bounds", definition.nodes.every((node) => node.position.xPercent >= 0 && node.position.xPercent <= 100 && node.position.yPercent >= 0 && node.position.yPercent <= 100));
assertScenario("Main route should connect Food Town to Mozzarella Town without requiring Sakura Road", mainRoute.join(",") === "food-town,exploration-area-1,sakura-branch,exploration-area-2,sakura-town,exploration-area-3,port,mozzarella-town" && !mainRoute.includes("sakura-road"));
assertScenario("Main route adjacent nodes should be connected", mainRoute.slice(0, -1).every((nodeId, index) => definition.nodes.find((node) => node.id === nodeId)?.connectedNodeIds.includes(mainRoute[index + 1])));
assertScenario("Sakura Road should connect only through the branch", definition.nodes.find((node) => node.id === "sakura-road")?.connectedNodeIds.join(",") === "sakura-branch");
assertScenario("Image definitions should have unique valid public paths", Object.values(imageModule.RECIPE_MAP_IMAGE_DEFINITIONS.nodeImages).every((path) => path.startsWith("/images/")) && new Set(Object.values(imageModule.RECIPE_MAP_IMAGE_DEFINITIONS.nodeImages)).size === nodeIds.length && imageModule.RECIPE_MAP_IMAGE_DEFINITIONS.playerMarkerPath.startsWith("/images/"));
assertScenario("Initial progress after mayor event should unlock only Food Town and area 1", initialProgress.currentNodeId === "food-town" && initialProgress.visitedNodeIds.join(",") === "food-town" && initialProgress.unlockedNodeIds.join(",") === "food-town,exploration-area-1");
assertScenario("Before mayor event the first exploration area should be locked", lockedViewModel.nodes.find((node) => node.id === "exploration-area-1")?.state === "locked");
assertScenario("ViewModel should make locked nodes unselectable", lockedViewModel.nodes.filter((node) => node.state === "locked").every((node) => !node.isSelectable && !node.isTravelable));
assertScenario("ViewModel should mark Food Town current and area 1 travelable", initialViewModel.currentNode.id === "food-town" && initialViewModel.nodes.find((node) => node.id === "food-town")?.state === "current" && initialViewModel.nodes.find((node) => node.id === "exploration-area-1")?.isTravelable === true);
assertScenario("Warp basis should return visited town/port nodes only", progressModule.getUnlockedWarpNodeIds(definition, initialProgress).join(",") === "food-town");
assertScenario("Travel request should be pure and reject locked destinations", navigationModule.startRecipeMapTravel({ definition, fromNodeId: "food-town", progress: initialProgress, destinationNodeId: "exploration-area-1" })?.destinationKind === "exploration" && navigationModule.startRecipeMapTravel({ definition, fromNodeId: "food-town", progress: lockedProgress, destinationNodeId: "exploration-area-1" }) === null);
assertScenario("Sakura Town travel should be a town warp request", navigationModule.startRecipeMapTravel({ definition, fromNodeId: "exploration-area-2", progress: { currentNodeId: "exploration-area-2", visitedNodeIds: ["food-town", "exploration-area-1", "sakura-branch", "exploration-area-2"], unlockedNodeIds: ["food-town", "exploration-area-1", "sakura-branch", "exploration-area-2", "sakura-town"] }, destinationNodeId: "sakura-town" })?.destinationKind === "town-warp");
assertScenario("app/page.tsx should connect the Sakura Town recipe node to the existing Sakura stage scene", appSource.includes("handleEnterSakuraTownFromRecipeMap") && appSource.includes('request.destinationNodeId === "sakura-town"') && appSource.includes("SAKURA_STAGE_DEFINITION.initialMapId") && appSource.includes('type: "sakura-stage"'));
assertScenario("app/page.tsx should return Sakura stage exits to the Sakura Town recipe map node", appSource.includes('destinationId === "recipe-map" && gameView.type === "sakura-stage"') && appSource.includes('setRecipeMapCurrentNodeId("sakura-town")'));
assertScenario("Recipe map implementation files should exist in the intended structure", [
  "features/recipe-map/components/RecipeMapScene.tsx",
  "features/recipe-map/components/RecipeBookMap.tsx",
  "features/recipe-map/components/RecipeMapNode.tsx",
  "features/recipe-map/components/RecipeMapRoute.tsx",
  "features/recipe-map/components/RecipeMapPlayerMarker.tsx",
  "features/recipe-map/components/RecipeMapNodeDetails.tsx",
  "features/recipe-map/components/RecipeMapControls.tsx",
  "features/recipe-map/data/recipeMapDefinitions.ts",
  "features/recipe-map/data/recipeMapImageDefinitions.ts",
  "features/recipe-map/logic/recipeMapTypes.ts",
  "features/recipe-map/logic/recipeMapNavigation.ts",
  "features/recipe-map/logic/recipeMapProgress.ts",
  "features/recipe-map/logic/recipeMapViewModel.ts",
  "features/recipe-map/index.ts",
].every((path) => existsSync(resolve(root, path))));

console.log("Recipe map validation report");
console.log(`Nodes: ${definition.nodes.length}`);
console.log(`Routes: ${definition.routes.length}`);
console.log(`Recipe map validation issues: ${errors.length}`);

if (errors.length > 0) {
  console.log("");
  for (const error of errors) console.log(`- ${error}`);
  process.exit(1);
}

console.log("");
console.log("Recipe map validation passed.");
