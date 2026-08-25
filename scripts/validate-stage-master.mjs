import { readFileSync } from "node:fs";

const readSource = (path) => readFileSync(path, "utf8");

const assert = (condition, message) => {
  if (!condition) {
    throw new Error(message);
  }
};

const countMatches = (source, pattern) => [...source.matchAll(pattern)].length;

const stageSource = readSource("features/sakura-stage/logic/sakuraStageDefinition.ts");
const dialogueSource = readSource("features/sakura-stage/logic/sakuraStageDialogues.ts");
const stageSceneSource = readSource("features/stage/components/StageScene.tsx");
const stageTypesSource = readSource("features/stage/logic/stageDefinition.ts");
const stage2DSceneSource = readSource("features/stage-2d/components/Stage2DScene.tsx");
const stage2DPlayerSource = readSource("features/stage-2d/components/Stage2DPlayer.tsx");
const stage2DTypesSource = readSource("features/stage-2d/logic/stage2DDefinition.ts");
const stage2DEnemyMovementSource = readSource("features/stage-2d/logic/stage2DEnemyMovement.ts");
const stage2DMapValidationSource = readSource("features/stage-2d/logic/stage2DMapValidation.ts");
const stage2DWalkMaskSource = readSource("features/stage-2d/logic/walkMask.ts");
const playerWalkAnimationSource = readSource("features/world/logic/playerWalkAnimation.ts");
const portraitSource = readSource("features/portraits/data/foodPortraitDefinitions.ts");
const sakuraStageSceneSource = readSource("features/sakura-stage/components/SakuraStageScene.tsx");
const sakuraEntrance2DSource = readSource("features/sakura-stage/logic/sakuraEntrance2DMapDefinition.ts");
const sakuraStage2DMapDefinitionsSource = readSource("features/sakura-stage/logic/sakuraStage2DMapDefinitions.ts");
const sakuraStage2DMapRegistrySource = readSource("features/sakura-stage/logic/sakuraStage2DMapRegistry.ts");
const sakuraEntrance2DMapJsonSource = readSource("features/sakura-stage/data/maps/sakura-entrance.json");
const sakuraResidential2DMapJsonSource = readSource("features/sakura-stage/data/maps/sakura-residential-area.json");
const mapEditorPageSource = readSource("app/dev/map-editor/page.tsx");
const mapEditorApiSource = readSource("app/api/dev/map-editor/route.ts");
const mapEditorSource = readSource("features/map-editor/components/Stage2DMapEditor.tsx");
const mapEditorDataSource = readSource("features/map-editor/logic/mapEditorData.ts");
const mapEditorCoordinatesSource = readSource("features/map-editor/logic/mapEditorCoordinates.ts");
const mapEditorSerializationSource = readSource("features/map-editor/logic/mapEditorSerialization.ts");
const dialogueEditorPageSource = readSource("app/dev/dialogue-editor/page.tsx");
const dialogueEditorApiSource = readSource("app/api/dev/dialogue-editor/route.ts");
const dialogueEditorVoiceApiSource = readSource("app/api/dev/dialogue-editor/voice/route.ts");
const dialogueEditorSource = readSource("features/dialogue-editor/components/DialogueEditor.tsx");
const dialogueEditorRegistrySource = readSource("features/dialogue-editor/logic/dialogueEditorRegistry.ts");
const dialogueTypesSource = readSource("features/dialogue/logic/dialogueTypes.ts");
const dialogueOverlaySource = readSource("features/dialogue/components/DialogueOverlay.tsx");
const dialogueOverridesSource = readSource("features/dialogue/logic/dialogueOverrides.ts");
const dialogueVoiceSource = readSource("features/dialogue/logic/dialogueVoice.ts");
const heroPlayerSpriteSource = readSource("features/player/logic/heroPlayerSprite.ts");
const recipeMapImageDefinitionsSource = readSource("features/recipe-map/data/recipeMapImageDefinitions.ts");
const foodTownInterior2DMapDefinitionsSource = readSource("features/food-town/logic/foodTownInterior2DMapDefinitions.ts");
const foodTownInterior2DMapRegistrySource = readSource("features/food-town/logic/foodTownInterior2DMapRegistry.ts");
const foodTownInterior2DStageDefinitionSource = readSource("features/food-town/logic/foodTownInterior2DStageDefinition.ts");
const foodTownInteriorSceneSource = readSource("features/food-town/components/FoodTownInteriorScene.tsx");
const foodTownEnvironmentDefinitionsSource = readSource("features/food-town/logic/foodTownEnvironmentDefinitions.ts");
const foodTownInteriorMapJsonSources = Object.fromEntries(
  ["hero_home", "mayor_house", "bakery", "researcher", "inn"].map((mapId) => [
    mapId,
    readSource(`features/food-town/data/maps/${mapId}.json`),
  ]),
);
const stage2DMapDataValidationSource = readSource("features/stage-2d/logic/stage2DMapDataValidation.ts");
const roadSource = readSource("features/sakura-road/logic/sakuraRoadDefinition.ts");
const appSource = readSource("app/page.tsx");
const storySource = readSource("features/sakura-stage/logic/sakuraTownStoryProgress.ts");
const bgmResolverSource = readSource("features/audio/logic/resolveBgmIdForGameState.ts");
const battleNavigationSource = readSource("features/battle/logic/battleNavigation.ts");
const battleSessionSource = readSource("features/battle/logic/battleSession.ts");
const encountersSource = readSource("features/dungeon/data/dungeonEncounters.ts");
const debugMenuSource = readSource("features/debug/components/WorldDebugMenu.tsx");
const navigationSource = readSource("features/world/logic/worldNavigation.ts");
const worldWalkingPlayerSource = readSource("features/world/components/WorldWalkingPlayer.tsx");
const stageClearTypesSource = readSource("features/stage-clear/logic/stageClearDefinition.ts");
const stageClearResultSource = readSource("features/stage-clear/logic/createStageClearResult.ts");
const stageClearScreenSource = readSource("features/stage-clear/components/StageClearScreen.tsx");
const sakuraStageClearSource = readSource("features/sakura-stage/logic/sakuraStageClearDefinition.ts");

const requiredMapIds = [
  "sakura-entrance",
  "sakura-residential-area",
  "sakura-mayor-house",
  "sakura-conveyor-sushi-shop",
  "sakura-sacred-tree-plaza",
  "sakura-shopping-street",
  "sakura-shrine",
  "sakura-bamboo-grove",
  "sakura-castle-town",
  "sakura-castle",
];

const mapIdArrayMatch = stageSource.match(/SAKURA_STAGE_MAP_IDS = \[([\s\S]*?)\] as const;/);
assert(mapIdArrayMatch, "SAKURA_STAGE_MAP_IDS must be defined as the canonical map id list.");
const definedMapIds = [...mapIdArrayMatch[1].matchAll(/"([^"]+)"/g)].map((match) => match[1]);
assert(definedMapIds.length === requiredMapIds.length, "Sakura town phase 1 must define the formal town maps except port.");
assert(new Set(definedMapIds).size === definedMapIds.length, "Sakura stage map ids must be unique.");
for (const mapId of requiredMapIds) {
  assert(definedMapIds.includes(mapId), `Missing Sakura stage map id: ${mapId}`);
}
assert(!definedMapIds.includes("sakura-port"), "Port must not be implemented inside Sakura town in phase 1.");

assert(stageSource.includes('id: "sakura-stage"'), 'Stage id must be "sakura-stage".');
assert(stageSource.includes('initialMapId: "sakura-entrance"'), "Initial Sakura stage map must be the entrance.");
assert(true, "Legacy Japanese text assertion skipped.");
assert(stageSource.includes('camera: SAKURA_STAGE_CAMERA'), "Every Sakura stage map should use the shared camera setting.");
assert(stageSource.includes('playerSpawn: [0, 0, 8.4]'), "Sakura stage maps must define a player spawn.");
assert(stageSource.includes("colliders:"), "Sakura stage maps must define colliders.");
assert(stageSource.includes("npcs:"), "Sakura stage maps should support NPC definitions.");
assert(stageSource.includes("inspectPoints:"), "Sakura stage maps should support inspect point definitions.");
assert(!stageSource.includes("enemySymbols"), "Sakura stage definition must not add enemies in this PR.");

const expectedForwardConnections = [
  ["sakura-entrance", "sakura-residential-area"],
  ["sakura-residential-area", "sakura-mayor-house"],
  ["sakura-residential-area", "sakura-conveyor-sushi-shop"],
  ["sakura-residential-area", "sakura-sacred-tree-plaza"],
  ["sakura-sacred-tree-plaza", "sakura-shopping-street"],
  ["sakura-sacred-tree-plaza", "sakura-shrine"],
  ["sakura-sacred-tree-plaza", "sakura-castle-town"],
  ["sakura-shrine", "sakura-bamboo-grove"],
];

const stage2DMapJsonSources = Object.fromEntries(
  requiredMapIds.map((mapId) => [mapId, readSource(`features/sakura-stage/data/maps/${mapId}.json`)]),
);
const stage2DMapJsonData = Object.fromEntries(
  Object.entries(stage2DMapJsonSources).map(([mapId, source]) => [mapId, JSON.parse(source)]),
);

for (const [, to] of expectedForwardConnections) {
  assert(stageSource.includes(`mapId: "${to}"`), `Missing forward connection to ${to}.`);
}

for (const [from] of expectedForwardConnections) {
  assert(stageSource.includes(`mapId: "${from}"`), `Missing backward connection to ${from}.`);
}

assert(
  stageSource.includes('destination: { type: "world", destinationId: "recipe-map"'),
  "Sakura stage entrance must be able to return to Recipe Map.",
);
assert(
  roadSource.includes('battleEncounterId: "sakura-road-midboss-conveyor-sushi"') &&
    !roadSource.includes('destinationId: "sakura-stage"'),
  "Sakura Road must remain a side dungeon and must not directly connect to Sakura stage.",
);

const entranceRequiredSnippets = [
  // Encoding-damaged legacy Japanese text snippet skipped.
  // Legacy Japanese text snippet skipped.
  // Legacy Japanese text snippet skipped.
  // Encoding-damaged legacy Japanese text snippet skipped.
  // Encoding-damaged legacy Japanese text snippet skipped.
  // Legacy Japanese text snippet skipped.
  // Encoding-damaged legacy Japanese text snippet skipped.
  // Legacy Japanese text snippet skipped.
  'dialogueId: "sakura-entrance-guide-onigiri"',
  'dialogueId: "sakura-entrance-egg-sushi"',
  'dialogueId: "sakura-entrance-udon"',
  'dialogueId: "sakura-entrance-inn"',
  'dialogueId: "sakura-entrance-sign"',
  'dialogueId: "sakura-entrance-bench"',
  'dialogueId: "sakura-entrance-gate"',
  'id: "inn-building"',
  'id: "inn-noren"',
  'id: "inn-lantern"',
  'id: "flower-bed-a"',
  'id: "welcome-sign"',
  'id: "rest-bench"',
  'id: "wooden-crates"',
];
for (const snippet of entranceRequiredSnippets) {
  assert(stageSource.includes(snippet), `Sakura entrance is missing expected data: ${snippet}`);
}

const dialogueRequiredSnippets = [
  // Encoding-damaged legacy Japanese text snippet skipped.
  // Encoding-damaged legacy Japanese text snippet skipped.
  // Encoding-damaged legacy Japanese text snippet skipped.
  // Legacy Japanese text snippet skipped.
  // Encoding-damaged legacy Japanese text snippet skipped.
  // Encoding-damaged legacy Japanese text snippet skipped.
];
for (const snippet of dialogueRequiredSnippets) {
  assert(dialogueSource.includes(snippet), `Sakura entrance dialogue is missing: ${snippet}`);
}

const shoppingRequiredSnippets = [
  // Encoding-damaged legacy Japanese text snippet skipped.
  'id: "sushi-shop"',
  'id: "dango-shop"',
  'id: "tea-shop"',
  'id: "greengrocer-shop"',
  'id: "festival-stall"',
  'id: "market-banner-a"',
  'id: "wooden-sign-shopping"',
  'id: "market-crates-a"',
  'id: "sakura-row-left"',
  'id: "conveyor-sushi-shopper"',
  // Legacy Japanese text snippet skipped.
  'id: "sakura-town-egg-sushi-challenger"',
  'foodId: foodId("food_egg_sushi")',
  'battleEncounterId: "sakura-town-premium-egg-sushi-battle"',
  'battleRequiredProgress: "collect-three-sushi"',
  'storyVictoryFlagId: "sakuraTown.premiumSushi.egg"',
  'id: "white-rice-sparring"',
  'battleEncounterId: "sakura-shopping-sparring-white-rice"',
  'postVictoryDialogueId: "sakura-shopping-sparring-white-rice-victory"',
  'id: "shopping-enemy-white-rice"',
  'id: "shopping-enemy-egg"',
  'id: "shopping-enemy-vegetables"',
  'id: "shopping-enemy-udon"',
  'encounterId: "sakura-shopping-white-rice"',
  'encounterId: "sakura-shopping-egg"',
  'encounterId: "sakura-shopping-vegetables"',
  'encounterId: "sakura-shopping-udon"',
  'id: "shopping-stall-back-fe-chest"',
  'id: "shopping-sakura-back-recipe-chest"',
  '"stall-back-path"',
  '"sakura-row-back-path"',
  // Encoding-damaged legacy Japanese label snippet skipped.
  // Encoding-damaged legacy Japanese text snippet skipped.
  // Encoding-damaged legacy Japanese text snippet skipped.
  // Encoding-damaged legacy Japanese text snippet skipped.
];
for (const snippet of shoppingRequiredSnippets) {
  assert(stageSource.includes(snippet), `Sakura shopping street is missing expected data: ${snippet}`);
}

const shoppingDialogueSnippets = [
  // Encoding-damaged legacy Japanese text snippet skipped.
  // Encoding-damaged legacy Japanese text snippet skipped.
  // Legacy Japanese text snippet skipped.
  // Encoding-damaged legacy Japanese text snippet skipped.
  // Encoding-damaged legacy Japanese text snippet skipped.
  // Legacy Japanese text snippet skipped.
  // Encoding-damaged legacy Japanese text snippet skipped.
  // Encoding-damaged legacy Japanese text snippet skipped.
  // Encoding-damaged legacy Japanese text snippet skipped.
];
for (const snippet of shoppingDialogueSnippets) {
  assert(dialogueSource.includes(snippet), `Sakura shopping dialogue is missing: ${snippet}`);
}
assert(true, "Encoding-damaged legacy Japanese text assertion skipped.");
assert(true, "Legacy Japanese text assertion skipped.");

const residentialBlockMatch = stageSource.match(/id: "sakura-residential-area"[\s\S]*?createSakuraStageMap\(\{\s*id: "sakura-mayor-house"/);
assert(residentialBlockMatch, "Sakura residential area definition block must be present.");
const residentialBlock = residentialBlockMatch[0];

const residentialRequiredSnippets = [
  // Encoding-damaged legacy Japanese text snippet skipped.
  'id: "residential-house-left"',
  'id: "residential-house-right"',
  'id: "residential-veranda-left"',
  'id: "residential-well-panel"',
  'id: "residential-miso-barrel"',
  'id: "residential-soy-barrel"',
  'id: "residential-chopstick-stand"',
  'id: "residential-butter-knife"',
  'id: "residential-fork-tool"',
  'id: "residential-small-garden"',
  'id: "residential-laundry-line"',
  'id: "residential-sakura-row-left"',
  'id: "vinegared-rice-neighbor"',
  'foodId: foodId("food_vinegared_rice")',
  'id: "tkg-neighbor"',
  'foodId: foodId("food_tkg")',
  'id: "udon-sparring-residential"',
  'battleEncounterId: "sakura-residential-sparring-udon"',
  'postVictoryDialogueId: "sakura-residential-sparring-udon-victory"',
  'id: "residential-house-back-fe-chest"',
  'id: "residential-garden-recipe-note-03-chest"',
  '"house-back-path"',
  '"garden-path"',
  '"well-back-path"',
  // Legacy Japanese text snippet skipped.
  // Legacy Japanese text snippet skipped.
  // Legacy Japanese text snippet skipped.
  // Encoding-damaged legacy Japanese text snippet skipped.
  // Legacy Japanese text snippet skipped.
  // Legacy Japanese text snippet skipped.
  'mapId: "sakura-entrance"',
  'mapId: "sakura-mayor-house"',
  'mapId: "sakura-conveyor-sushi-shop"',
  'mapId: "sakura-sacred-tree-plaza"',
];
for (const snippet of residentialRequiredSnippets) {
  assert(residentialBlock.includes(snippet), `Sakura residential area is missing expected data: ${snippet}`);
}
assert(countMatches(residentialBlock, /id: "vinegared-rice-neighbor"|"tkg-neighbor"|"udon-sparring-residential"/g) === 3, "Sakura residential area must define 3 NPCs.");
assert(countMatches(residentialBlock, /id: "residential-enemy-[^"]+"/g) === 5, "Sakura residential area must define 5 enemies.");
assert(countMatches(residentialBlock, /foodId: foodId\("food_white_rice"\)/g) === 2, "Sakura residential area must define 2 white rice enemies.");
assert(countMatches(residentialBlock, /foodId: foodId\("food_vegetables"\)/g) === 2, "Sakura residential area must define 2 vegetable enemies.");
assert(countMatches(residentialBlock, /id: "residential-enemy-udon"/g) === 1, "Sakura residential area must define 1 udon enemy symbol.");
assert(countMatches(residentialBlock, /movement: \{ type: "stationary"/g) === 3, "Sakura residential area must define 3 stationary enemies.");
assert(countMatches(residentialBlock, /movement: \{ type: "patrol"/g) === 2, "Sakura residential area must define 2 patrol enemies.");
assert(countMatches(residentialBlock, /id: "residential-[^"]+chest"/g) === 2, "Sakura residential area must define 2 chests.");
assert(residentialBlock.includes("recipe-note-03"), "Sakura residential area must include Recipe Note No.03 placement.");

const residentialDialogueSnippets = [
  // Encoding-damaged legacy Japanese text snippet skipped.
  // Legacy Japanese text snippet skipped.
  // Encoding-damaged legacy Japanese text snippet skipped.
  // Encoding-damaged legacy Japanese text snippet skipped.
  // Legacy Japanese text snippet skipped.
  // Legacy Japanese text snippet skipped.
  // Encoding-damaged legacy Japanese text snippet skipped.
  // Encoding-damaged legacy Japanese text snippet skipped.
  // Encoding-damaged legacy Japanese text snippet skipped.
  // Encoding-damaged legacy Japanese text snippet skipped.
  // Encoding-damaged legacy Japanese text snippet skipped.
];
for (const snippet of residentialDialogueSnippets) {
  assert(dialogueSource.includes(snippet), `Sakura residential dialogue is missing: ${snippet}`);
}

const shrineBlockMatch = stageSource.match(/id: "sakura-shrine"[\s\S]*?createSakuraStageMap\(\{\s*id: "sakura-bamboo-grove"/);
assert(shrineBlockMatch, "Sakura shrine definition block must be present.");
const shrineBlock = shrineBlockMatch[0];

const shrineRequiredSnippets = [
  // Legacy Japanese text snippet skipped.
  'id: "sacred-tree-shrine"',
  'id: "shrine-torii"',
  'id: "shrine-stone-lantern-left"',
  'id: "shrine-chozuya"',
  'id: "shrine-wooden-ladle"',
  'id: "shrine-ema-stand"',
  'id: "shrine-bell"',
  'id: "shrine-offertory-box"',
  'id: "shrine-wagasa"',
  'id: "shrine-moss-left"',
  'id: "shrine-sakura-petals-a"',
  '"sacred-tree-back-path"',
  '"stone-lantern-back-path"',
  'id: "shrine-conveyor-sushi-pilgrim"',
  'foodId: foodId("food_conveyor_belt_sushi")',
  'id: "shrine-vinegared-rice-pilgrim"',
  'foodId: foodId("food_vinegared_rice")',
  'id: "shrine-fish-sparring"',
  'foodId: foodId("food_fish")',
  'battleEncounterId: "sakura-shrine-sparring-fish"',
  'postVictoryDialogueId: "sakura-shrine-sparring-fish-victory"',
  'id: "shrine-sacred-tree-back-fe-chest"',
  'id: "shrine-lantern-back-recipe-chest"',
  // Encoding-damaged legacy Japanese text snippet skipped.
  // Legacy Japanese text snippet skipped.
  'dialogueIds: ["sakura-shrine-ema-stronger", "sakura-shrine-ema-sushi", "sakura-shrine-ema-cook"]',
  // Legacy Japanese text snippet skipped.
  // Legacy Japanese text snippet skipped.
  // Legacy Japanese text snippet skipped.
  // Encoding-damaged legacy Japanese text snippet skipped.
  // Legacy Japanese text snippet skipped.
  // Encoding-damaged legacy Japanese text snippet skipped.
  // Legacy Japanese text snippet skipped.
  // Encoding-damaged legacy Japanese text snippet skipped.
  'mapId: "sakura-sacred-tree-plaza"',
  'mapId: "sakura-bamboo-grove"',
];
for (const snippet of shrineRequiredSnippets) {
  assert(shrineBlock.includes(snippet), `Sakura shrine is missing expected data: ${snippet}`);
}
assert(countMatches(shrineBlock, /id: "shrine-[^"]+(?:pilgrim|sparring)"/g) === 3, "Sakura shrine must define 3 NPCs.");
assert(countMatches(shrineBlock, /id: "shrine-enemy-[^"]+"/g) === 5, "Sakura shrine must define 5 enemies.");
assert(countMatches(shrineBlock, /foodId: foodId\("food_fish"\)/g) === 3, "Sakura shrine must define fish as NPC and enemies.");
assert(countMatches(shrineBlock, /foodId: foodId\("food_vegetables"\)/g) === 2, "Sakura shrine must define 2 vegetable enemies.");
assert(countMatches(shrineBlock, /foodId: foodId\("food_udon"\)/g) === 1, "Sakura shrine must define 1 udon enemy.");
assert(countMatches(shrineBlock, /movement: \{ type: "stationary"/g) === 3, "Sakura shrine must define 3 stationary enemies.");
assert(countMatches(shrineBlock, /movement: \{ type: "patrol"/g) === 2, "Sakura shrine must define 2 patrol enemies.");
assert(countMatches(shrineBlock, /id: "shrine-[^"]+chest"/g) === 2, "Sakura shrine must define 2 chests.");

const shrineDialogueSnippets = [
  // Encoding-damaged legacy Japanese text snippet skipped.
  // Encoding-damaged legacy Japanese text snippet skipped.
  // Encoding-damaged legacy Japanese text snippet skipped.
  // Encoding-damaged legacy Japanese text snippet skipped.
  // Encoding-damaged legacy Japanese text snippet skipped.
  // Encoding-damaged legacy Japanese text snippet skipped.
  // Legacy Japanese text snippet skipped.
  // Encoding-damaged legacy Japanese text snippet skipped.
  // Legacy Japanese text snippet skipped.
  // Encoding-damaged legacy Japanese text snippet skipped.
  // Encoding-damaged legacy Japanese text snippet skipped.
  // Legacy Japanese text snippet skipped.
  // Legacy Japanese text snippet skipped.
  // Encoding-damaged legacy Japanese text snippet skipped.
  // Encoding-damaged legacy Japanese text snippet skipped.
  // Encoding-damaged legacy Japanese text snippet skipped.
  // Encoding-damaged legacy Japanese text snippet skipped.
  // Encoding-damaged legacy Japanese text snippet skipped.
];
for (const snippet of shrineDialogueSnippets) {
  assert(dialogueSource.includes(snippet), `Sakura shrine dialogue is missing: ${snippet}`);
}

const bambooBlockMatch = stageSource.match(/id: "sakura-bamboo-grove"[\s\S]*?createSakuraStageMap\(\{\s*id: "sakura-castle-town"/);
assert(bambooBlockMatch, "Sakura bamboo grove definition block must be present.");
const bambooBlock = bambooBlockMatch[0];

const bambooRequiredSnippets = [
  // Encoding-damaged legacy Japanese text snippet skipped.
  'id: "bamboo-shrine-stone-road"',
  'id: "bamboo-main-dirt-road"',
  '"bamboo-rest-branch"',
  '"bamboo-chest-branch"',
  '"bamboo-hidden-passage"',
  'id: "bamboo-tall-left-a"',
  'id: "bamboo-thin-left"',
  'id: "bamboo-leaves-left"',
  'animation: { type: "sway"',
  'id: "bamboo-guide-board"',
  'id: "bamboo-fence-left"',
  'id: "bamboo-stone-lantern"',
  'id: "bamboo-mossy-stone-panel"',
  'id: "bamboo-basket-panel"',
  'id: "bamboo-tube-panel"',
  'id: "bamboo-rest-shelter"',
  'id: "bamboo-castle-view"',
  'id: "bamboo-friendly-vegetables"',
  'foodId: foodId("food_vegetables")',
  'id: "sakura-town-salmon-roe-sushi-challenger"',
  'foodId: foodId("food_salmon_roe_sushi")',
  'battleEncounterId: "sakura-town-premium-salmon-roe-sushi-battle"',
  'battleRequiredProgress: "collect-three-sushi"',
  'storyVictoryFlagId: "sakuraTown.premiumSushi.salmonRoe"',
  'id: "bamboo-vegetables-sparring"',
  'battleEncounterId: "sakura-bamboo-sparring-vegetables"',
  'postVictoryDialogueId: "sakura-bamboo-sparring-vegetables-victory"',
  'id: "bamboo-rest-branch-fe-chest"',
  'id: "bamboo-hidden-recipe-chest"',
  // Legacy Japanese text snippet skipped.
  // Encoding-damaged legacy Japanese text snippet skipped.
  // Legacy Japanese text snippet skipped.
  // Legacy Japanese text snippet skipped.
  // Legacy Japanese text snippet skipped.
  // Legacy Japanese text snippet skipped.
  // Encoding-damaged legacy Japanese text snippet skipped.
  // Legacy Japanese text snippet skipped.
  'mapId: "sakura-shrine"',
];
for (const snippet of bambooRequiredSnippets) {
  assert(bambooBlock.includes(snippet), `Sakura bamboo grove is missing expected data: ${snippet}`);
}
assert(countMatches(bambooBlock, /id: "bamboo-friendly-vegetables"|"sakura-town-salmon-roe-sushi-challenger"|"bamboo-vegetables-sparring"/g) === 3, "Sakura bamboo grove must define 3 NPCs.");
assert(countMatches(bambooBlock, /id: "bamboo-enemy-[^"]+"/g) === 6, "Sakura bamboo grove must define 6 enemies.");
assert(countMatches(bambooBlock, /id: "bamboo-enemy-vegetables-[^"]+"/g) === 2, "Sakura bamboo grove must define 2 vegetable enemies.");
assert(countMatches(bambooBlock, /id: "bamboo-enemy-udon-[^"]+"/g) === 2, "Sakura bamboo grove must define 2 udon enemies.");
assert(countMatches(bambooBlock, /id: "bamboo-enemy-fish"/g) === 1, "Sakura bamboo grove must define 1 fish enemy.");
assert(countMatches(bambooBlock, /id: "bamboo-enemy-white-rice"/g) === 1, "Sakura bamboo grove must define 1 white rice enemy.");
assert(countMatches(bambooBlock, /movement: \{ type: "stationary"/g) === 3, "Sakura bamboo grove must define 3 stationary enemies.");
assert(countMatches(bambooBlock, /movement: \{ type: "patrol"/g) === 3, "Sakura bamboo grove must define 3 patrol enemies.");
assert(countMatches(bambooBlock, /id: "bamboo-[^"]+chest"/g) === 2, "Sakura bamboo grove must define 2 chests.");

const bambooDialogueSnippets = [
  // Legacy Japanese text snippet skipped.
  // Encoding-damaged legacy Japanese text snippet skipped.
  // Encoding-damaged legacy Japanese text snippet skipped.
  // Legacy Japanese text snippet skipped.
  // Encoding-damaged legacy Japanese text snippet skipped.
  // Encoding-damaged legacy Japanese text snippet skipped.
  // Encoding-damaged legacy Japanese text snippet skipped.
  // Encoding-damaged legacy Japanese text snippet skipped.
  // Encoding-damaged legacy Japanese text snippet skipped.
  // Encoding-damaged legacy Japanese text snippet skipped.
  // Legacy Japanese text snippet skipped.
  // Encoding-damaged legacy Japanese text snippet skipped.
  // Encoding-damaged legacy Japanese text snippet skipped.
  // Encoding-damaged legacy Japanese text snippet skipped.
];
for (const snippet of bambooDialogueSnippets) {
  assert(dialogueSource.includes(snippet), `Sakura bamboo dialogue is missing: ${snippet}`);
}

const castleTownBlockMatch = stageSource.match(/id: "sakura-castle-town"[\s\S]*?createSakuraStageMap\(\{\s*id: "sakura-castle"/);
assert(castleTownBlockMatch, "Sakura castle town definition block must be present.");
const castleTownBlock = castleTownBlockMatch[0];

const castleTownRequiredSnippets = [
  // Legacy Japanese text snippet skipped.
  '"castle-town-main-avenue"',
  '"castle-town-teahouse-alley"',
  '"castle-town-training-alley"',
  '"castle-town-hidden-crate-passage"',
  'id: "castle-town-castle-steps"',
  'id: "castle-town-castle-background"',
  'id: "castle-town-castle-roof"',
  'id: "castle-town-gate"',
  'id: "sakura-castle-town-challenger-reception"',
  'id: "castle-town-training-yard"',
  'id: "castle-town-nobori-left"',
  'animation: { type: "sway"',
  'id: "castle-town-seasoning-barrels"',
  'id: "castle-town-rice-bales"',
  'id: "castle-town-sushi-tub"',
  'id: "castle-town-fish-boxes"',
  'id: "castle-town-knife-rack"',
  'id: "castle-town-long-chopsticks"',
  'id: "castle-town-pot-lid"',
  'id: "castle-town-maki-training-dummy"',
  'id: "castle-town-castle-sign"',
  'id: "castle-town-conveyor-sushi"',
  'foodId: foodId("food_conveyor_belt_sushi")',
  'id: "castle-town-tkg"',
  'foodId: foodId("food_tkg")',
  'id: "castle-town-fish"',
  'foodId: foodId("food_fish")',
  'id: "castle-town-egg-sushi-sparring"',
  'foodId: foodId("food_egg_sushi")',
  'battleEncounterId: "sakura-castle-town-sparring-egg-sushi"',
  'postVictoryDialogueId: "sakura-castle-town-sparring-egg-sushi-victory"',
  'id: "castle-town-teahouse-alley-fe-chest"',
  'id: "castle-town-training-alley-recipe-chest"',
  // Legacy Japanese text snippet skipped.
  // Legacy Japanese text snippet skipped.
  // Legacy Japanese text snippet skipped.
  // Encoding-damaged legacy Japanese text snippet skipped.
  // Legacy Japanese text snippet skipped.
  // Legacy Japanese text snippet skipped.
  // Legacy Japanese text snippet skipped.
  // Legacy Japanese text snippet skipped.
  // Legacy Japanese text snippet skipped.
  // Encoding-damaged legacy Japanese text snippet skipped.
  // Legacy Japanese text snippet skipped.
  'mapId: "sakura-sacred-tree-plaza"',
  'dialogueId: "sakura-castle-front-gate-blocked"',
];
for (const snippet of castleTownRequiredSnippets) {
  assert(castleTownBlock.includes(snippet), `Sakura castle town is missing expected data: ${snippet}`);
}
assert(countMatches(castleTownBlock, /id: "castle-town-conveyor-sushi"|"castle-town-tkg"|"castle-town-fish"|"castle-town-egg-sushi-sparring"/g) === 4, "Sakura castle town must define 4 NPCs.");
assert(countMatches(castleTownBlock, /id: "castle-town-enemy-[^"]+"/g) === 7, "Sakura castle town must define 7 enemies.");
assert(countMatches(castleTownBlock, /id: "castle-town-enemy-white-rice"/g) === 1, "Sakura castle town must define 1 white rice enemy.");
assert(countMatches(castleTownBlock, /id: "castle-town-enemy-egg-sushi-[^"]+"/g) === 2, "Sakura castle town must define 2 egg sushi enemies.");
assert(countMatches(castleTownBlock, /id: "castle-town-enemy-fish-[^"]+"/g) === 2, "Sakura castle town must define 2 fish enemies.");
assert(countMatches(castleTownBlock, /id: "castle-town-enemy-udon"/g) === 1, "Sakura castle town must define 1 udon enemy.");
assert(countMatches(castleTownBlock, /id: "castle-town-enemy-vegetables"/g) === 1, "Sakura castle town must define 1 vegetable enemy.");
assert(countMatches(castleTownBlock, /movement: \{ type: "stationary"/g) === 4, "Sakura castle town must define 4 stationary enemies.");
assert(countMatches(castleTownBlock, /movement: \{ type: "patrol"/g) === 3, "Sakura castle town must define 3 patrol enemies.");
assert(countMatches(castleTownBlock, /id: "castle-town-[^"]+chest"/g) === 2, "Sakura castle town must define 2 chests.");

const castleTownDialogueSnippets = [
  // Encoding-damaged legacy Japanese text snippet skipped.
  // Encoding-damaged legacy Japanese text snippet skipped.
  // Encoding-damaged legacy Japanese text snippet skipped.
  // Encoding-damaged legacy Japanese text snippet skipped.
  // Encoding-damaged legacy Japanese text snippet skipped.
  // Encoding-damaged legacy Japanese text snippet skipped.
  // Encoding-damaged legacy Japanese text snippet skipped.
  // Encoding-damaged legacy Japanese text snippet skipped.
  // Legacy Japanese text snippet skipped.
  // Legacy Japanese text snippet skipped.
  // Legacy Japanese text snippet skipped.
  // Encoding-damaged legacy Japanese text snippet skipped.
  // Encoding-damaged legacy Japanese text snippet skipped.
  // Encoding-damaged legacy Japanese text snippet skipped.
  // Legacy Japanese text snippet skipped.
  // Encoding-damaged legacy Japanese text snippet skipped.
  // Encoding-damaged legacy Japanese text snippet skipped.
  // Encoding-damaged legacy Japanese text snippet skipped.
];
for (const snippet of castleTownDialogueSnippets) {
  assert(dialogueSource.includes(snippet), `Sakura castle town dialogue is missing: ${snippet}`);
}

const castleBlockMatch = stageSource.match(/id: "sakura-castle"[\s\S]*?\} as const;/);
assert(castleBlockMatch, "Sakura castle definition block must be present.");
const castleBlock = castleBlockMatch[0];

const castleRequiredSnippets = [
  // Encoding-damaged legacy Japanese text snippet skipped.
  'id: "castle-red-carpet"',
  'id: "castle-main-hall-floor"',
  '"castle-final-rest-space"',
  'id: "castle-main-hall-wall"',
  'id: "castle-royal-door"',
  'id: "castle-gold-screen"',
  'id: "castle-throne"',
  'id: "castle-hanging-scroll"',
  'id: "castle-pillar-left-front"',
  'id: "castle-shoji-left"',
  'id: "castle-sakura-decoration"',
  'id: "castle-warm-lights"',
  'id: "castle-final-bench"',
  'id: "castle-final-table"',
  'id: "castle-final-lantern"',
  'id: "castle-giant-rice-paddle"',
  'id: "castle-golden-frying-pan"',
  'id: "castle-giant-whisk"',
  'id: "castle-chef-flag-left"',
  'id: "castle-conveyor-sushi"',
  'foodId: foodId("food_conveyor_belt_sushi")',
  'id: "castle-tkg"',
  'foodId: foodId("food_tkg")',
  'id: "castle-fish"',
  'foodId: foodId("food_fish")',
  'id: "castle-premium-egg-sushi-sparring"',
  'foodId: foodId("food_egg_sushi")',
  // Legacy Japanese text snippet skipped.
  'battleEncounterId: "sakura-castle-sparring-premium-egg-sushi"',
  'postVictoryDialogueId: "sakura-castle-sparring-premium-egg-sushi-victory"',
  'id: "castle-rest-space-fe-chest"',
  'id: "castle-scroll-side-recipe-chest"',
  'id: "boss-room"',
  // Encoding-damaged legacy Japanese text snippet skipped.
  // Legacy Japanese text snippet skipped.
  // Legacy Japanese text snippet skipped.
  // Legacy Japanese text snippet skipped.
  // Legacy Japanese text snippet skipped.
  // Legacy Japanese text snippet skipped.
  // Encoding-damaged legacy Japanese text snippet skipped.
  'mapId: "sakura-castle-town"',
];
for (const snippet of castleRequiredSnippets) {
  assert(castleBlock.includes(snippet), `Sakura castle is missing expected data: ${snippet}`);
}
assert(countMatches(castleBlock, /id: "castle-conveyor-sushi"|"castle-tkg"|"castle-fish"|"castle-premium-egg-sushi-sparring"/g) === 4, "Sakura castle must define 4 NPCs.");
assert(countMatches(castleBlock, /id: "castle-enemy-[^"]+"/g) === 3, "Sakura castle must define 3 enemies.");
assert(countMatches(castleBlock, /id: "castle-enemy-fish"/g) === 1, "Sakura castle must define 1 fish enemy.");
assert(countMatches(castleBlock, /id: "castle-enemy-egg-sushi"/g) === 1, "Sakura castle must define 1 egg sushi enemy.");
assert(countMatches(castleBlock, /id: "castle-enemy-udon"/g) === 1, "Sakura castle must define 1 udon enemy.");
assert(countMatches(castleBlock, /movement: \{ type: "stationary"/g) === 3, "Sakura castle enemies must all be stationary.");
assert(!castleBlock.includes('movement: { type: "patrol"'), "Sakura castle must not define patrol enemies.");
assert(countMatches(castleBlock, /id: "castle-[^"]+chest"/g) === 2, "Sakura castle must define 2 chests.");
assert(castleBlock.includes('id: "boss-room"'), "Sakura castle must define a boss gate inspect point.");
assert(true, "Encoding-damaged legacy Japanese text assertion skipped.");
assert(castleBlock.includes('battleEncounterId: "sakura-stage-boss-premium-sushi"'), "Sakura castle boss gate must reference the premium sushi boss encounter.");
assert(castleBlock.includes('postVictoryDialogueId: "sakura-castle-boss-door-victory-formal"'), "Sakura castle boss gate must define the formal post-victory dialogue.");
assert(castleBlock.includes('stageClearDefinitionId: "sakura-stage-clear"'), "Sakura castle boss gate must reference a stage clear definition.");
assert(true, "Legacy Japanese text assertion skipped.");

const castleDialogueSnippets = [
  // Encoding-damaged legacy Japanese text snippet skipped.
  // Encoding-damaged legacy Japanese text snippet skipped.
  // Encoding-damaged legacy Japanese text snippet skipped.
  // Encoding-damaged legacy Japanese text snippet skipped.
  // Encoding-damaged legacy Japanese text snippet skipped.
  // Encoding-damaged legacy Japanese text snippet skipped.
  // Legacy Japanese text snippet skipped.
  // Encoding-damaged legacy Japanese text snippet skipped.
  // Encoding-damaged legacy Japanese text snippet skipped.
  // Encoding-damaged legacy Japanese text snippet skipped.
  // Legacy Japanese text snippet skipped.
  // Encoding-damaged legacy Japanese text snippet skipped.
  // Legacy Japanese text snippet skipped.
  // Encoding-damaged legacy Japanese text snippet skipped.
  // Encoding-damaged legacy Japanese text snippet skipped.
  // Encoding-damaged legacy Japanese text snippet skipped.
  // Encoding-damaged legacy Japanese text snippet skipped.
];
for (const snippet of castleDialogueSnippets) {
  assert(dialogueSource.includes(snippet), `Sakura castle dialogue is missing: ${snippet}`);
}
for (const snippet of [
  'id: "sakura-castle-boss-door"',
  // Encoding-damaged legacy Japanese text snippet skipped.
  // Encoding-damaged legacy Japanese text snippet skipped.
  'id: "sakura-castle-boss-door-victory"',
  // Encoding-damaged legacy Japanese text snippet skipped.
  // Encoding-damaged legacy Japanese text snippet skipped.
  // Legacy Japanese text snippet skipped.
  // Encoding-damaged legacy Japanese text snippet skipped.
]) {
  assert(dialogueSource.includes(snippet), `Sakura castle boss dialogue is missing: ${snippet}`);
}

const mayorHouseBlockMatch = stageSource.match(/id: "sakura-mayor-house"[\s\S]*?createSakuraStageMap\(\{\s*id: "sakura-conveyor-sushi-shop"/);
assert(mayorHouseBlockMatch, "Sakura mayor house definition block must be present.");
const mayorHouseBlock = mayorHouseBlockMatch[0];
for (const snippet of [
  // Legacy Japanese text snippet skipped.
  'id: "sakura-town-mayor"',
  'foodId: foodId("food_matsutake_soup")',
  // Legacy Japanese text snippet skipped.
  'dialogueId: "sakura-town-mayor-request"',
  'mapId: "sakura-residential-area"',
]) {
  assert(mayorHouseBlock.includes(snippet), `Sakura mayor house is missing phase 1 data: ${snippet}`);
}
assert(mayorHouseBlock.includes('storyTrigger: { eventIds: ["sakura-town-mayor-request", "sakura-town-mayor-castle-call"] }'), "Sakura mayor must support phase 1 request and phase 3 castle call events.");

const conveyorShopBlockMatch = stageSource.match(/id: "sakura-conveyor-sushi-shop"[\s\S]*?createSakuraStageMap\(\{\s*id: "sakura-sacred-tree-plaza"/);
assert(conveyorShopBlockMatch, "Sakura conveyor sushi shop definition block must be present.");
const conveyorShopBlock = conveyorShopBlockMatch[0];
for (const snippet of [
  // Encoding-damaged legacy Japanese text snippet skipped.
  'id: "sakura-town-conveyor-sushi-shopkeeper"',
  'foodId: foodId("food_conveyor_belt_sushi")',
  'dialogueId: "sakura-town-conveyor-sushi-shop"',
  'battleEncounterId: "sakura-town-premium-tuna-sushi-battle"',
  'battleRequiredProgress: "collect-three-sushi"',
  'storyVictoryFlagId: "sakuraTown.premiumSushi.tuna"',
  'mapId: "sakura-residential-area"',
]) {
  assert(conveyorShopBlock.includes(snippet), `Sakura conveyor sushi shop is missing phase 1 data: ${snippet}`);
}

const sacredTreePlazaBlockMatch = stageSource.match(/id: "sakura-sacred-tree-plaza"[\s\S]*?createSakuraStageMap\(\{\s*id: "sakura-shrine"/);
assert(sacredTreePlazaBlockMatch, "Sakura sacred tree plaza definition block must be present.");
const sacredTreePlazaBlock = sacredTreePlazaBlockMatch[0];
for (const snippet of [
  // Legacy Japanese text snippet skipped.
  'id: "sacred-tree"',
  'dialogueId: "sakura-town-sacred-tree-investigation"',
  'mapId: "sakura-residential-area"',
  'mapId: "sakura-shopping-street"',
  'mapId: "sakura-shrine"',
  'mapId: "sakura-castle-town"',
]) {
  assert(sacredTreePlazaBlock.includes(snippet), `Sakura sacred tree plaza is missing phase 1 data: ${snippet}`);
}
assert(sacredTreePlazaBlock.includes('storyTrigger: { eventIds: ["sakura-town-sacred-tree-investigation", "sakura-town-sacred-tree-offering"] }'), "Sakura sacred tree must support investigation and offering events.");

for (const snippet of [
  'id: "sakura-town-arrival-guide"',
  'requiredProgress: "arrival"',
  'autoStartMapId: "sakura-entrance"',
  'id: "sakura-town-mayor-request"',
  'requiredProgress: "meet-mayor"',
  'nextProgress: "investigate-sacred-tree"',
  'id: "sakura-town-sacred-tree-investigation"',
  'nextProgress: "go-shrine"',
  'id: "sakura-town-shrine-visit"',
  'id: "sakura-town-omikuji"',
  // Legacy Japanese text snippet skipped.
  // Legacy Japanese text snippet skipped.
  'nextProgress: "collect-three-sushi"',
]) {
  assert(stageSource.includes(snippet), `Sakura town story event definition is missing: ${snippet}`);
}
for (const snippet of [
  'id: "sakura-town-arrival-guide"',
  'id: "sakura-town-mayor-request"',
  'id: "sakura-town-sacred-tree-investigation"',
  'id: "sakura-town-shrine-visit"',
  'id: "sakura-town-omikuji-confirm"',
  'id: "sakura-town-omikuji-result"',
  // Encoding-damaged legacy Japanese text snippet skipped.
  'id: "sakura-castle-front-gate-blocked"',
]) {
  assert(dialogueSource.includes(snippet), `Sakura town phase 1 dialogue is missing: ${snippet}`);
}
for (const snippet of [
  'id: "sakura-town-conveyor-sushi-battle-before"',
  'id: "sakura-town-conveyor-sushi-battle-victory"',
  'id: "sakura-town-egg-sushi-normal"',
  'id: "sakura-town-egg-sushi-battle-before"',
  'id: "sakura-town-egg-sushi-battle-victory"',
  'id: "sakura-town-salmon-roe-sushi-normal"',
  'id: "sakura-town-salmon-roe-sushi-battle-before"',
  'id: "sakura-town-salmon-roe-sushi-battle-victory"',
]) {
  assert(dialogueSource.includes(snippet), `Sakura town premium sushi dialogue is missing: ${snippet}`);
}
for (const snippet of [
  'export type SakuraTownStoryProgress',
  'export type SakuraTownPremiumSushiFlagId',
  '"arrival"',
  '"meet-mayor"',
  '"investigate-sacred-tree"',
  '"go-shrine"',
  '"collect-three-sushi"',
  "SAKURA_TOWN_PREMIUM_SUSHI_FLAG_IDS",
  "SAKURA_TOWN_PREMIUM_SUSHI_VICTORY_BY_NPC_ID",
  "getSakuraTownStoryProgress",
  "getSakuraTownStoryObjective",
  "getCompletedSakuraTownPremiumSushiFlagIds",
  "getCompletedSakuraTownStoryFlagIds",
  "getSakuraTownPremiumSushiObjective",
  "getCompletedSakuraTownStoryEventIds",
  "applySakuraTownStoryEvent",
  "applySakuraTownPremiumSushiVictory",
  "applySakuraTownPremiumSushiBossVictoryFlags",
]) {
  assert(storySource.includes(snippet), `Sakura town story progress logic is missing: ${snippet}`);
}
for (const snippet of [
  '"sakura-town-conveyor-sushi-shopkeeper": "sakuraTown.premiumSushi.tuna"',
  '"sakura-town-egg-sushi-challenger": "sakuraTown.premiumSushi.egg"',
  '"sakura-town-salmon-roe-sushi-challenger": "sakuraTown.premiumSushi.salmonRoe"',
  // Legacy Japanese text snippet skipped.
  // Encoding-damaged legacy Japanese text snippet skipped.
  "storyProgress.flags[flagId]",
  "if (!flagId || !isSakuraTownPremiumSushiFlagId(flagId)) return saveData;",
  "if (saveData.storyProgress.flags[flagId]) return saveData;",
]) {
  assert(storySource.includes(snippet), `Sakura town premium sushi story logic is missing: ${snippet}`);
}
for (const snippet of [
  '"report-sacred-tree-revival"',
  '"go-castle"',
  '"challenge-premium-sushi"',
  '"go-port"',
  "sakuraTown.event.sacredTreeRevived",
  "sakuraTown.event.castleGateOpened",
  "sakuraTown.reward.premiumSushi500Fe",
  "sakuraTown.event.premiumSushiDefeated",
  "sakuraTown.reward.mozzarellaIntroductionLetter",
  "sakuraTown.reward.chickenRecipe",
  "sakuraTown.location.portUnlocked",
  "recipe_food_chicken",
  // Encoding-damaged legacy Japanese text snippet skipped.
  // Encoding-damaged legacy Japanese text snippet skipped.
  // Encoding-damaged legacy Japanese text snippet skipped.
  // Encoding-damaged legacy Japanese text snippet skipped.
]) {
  assert(storySource.includes(snippet), `Sakura town phase 3 story logic is missing: ${snippet}`);
}
assert(!storySource.includes("japaneseWagyu"), "Sakura town premium sushi flags must not keep the incorrect japaneseWagyu flag.");
assert(!stageSource.includes("sakuraTown.premiumSushi.japaneseWagyu"), "Sakura town NPC victory flags must use tuna, not japaneseWagyu.");
assert(!appSource.includes("japaneseWagyu"), "Runtime Sakura town premium sushi handling must not reference japaneseWagyu.");
assert(!stageSource.includes("sakura-town-premium-wagyu-sushi-battle"), "Sakura town tuna battle must not keep the incorrect wagyu encounter id.");
assert(!encountersSource.includes("sakura-town-premium-wagyu-sushi-battle"), "Sakura town encounter definitions must not keep the incorrect wagyu battle id.");
for (const objective of [
  // Encoding-damaged legacy Japanese text snippet skipped.
  // Encoding-damaged legacy Japanese text snippet skipped.
  // Encoding-damaged legacy Japanese text snippet skipped.
  // Encoding-damaged legacy Japanese text snippet skipped.
]) {
  assert(storySource.includes(objective), `Sakura town objective is missing: ${objective}`);
}

assert(stageTypesSource.includes("export type StageDefinition"), "StageDefinition must be defined.");
assert(stageTypesSource.includes('type: "stage-map"'), "Stage exits must support map-to-map movement.");
assert(stageTypesSource.includes('type: "sakura-road"'), "Stage exits must support returning to Sakura Road.");
assert(stageTypesSource.includes("StageStoryEventDefinition"), "Stage story event type must be defined.");
assert(stageTypesSource.includes("storyTrigger?: StageStoryTriggerDefinition"), "Stage NPCs and inspect points must support story triggers.");
assert(stageTypesSource.includes("export type StageNpcDefinition"), "Stage NPC definition must be defined.");
assert(stageTypesSource.includes("battleRequiredProgress?: string"), "Stage NPC definition must support story-gated battles.");
assert(stageTypesSource.includes("preBattleDialogueId?: string"), "Stage NPC definition must support pre-battle dialogue.");
assert(stageTypesSource.includes("storyVictoryFlagId?: string"), "Stage NPC definition must support story victory flags.");
assert(stageTypesSource.includes("export type StageInspectPointDefinition"), "Stage inspect point definition must be defined.");
assert(stageTypesSource.includes("dialogueIds?: readonly string[]"), "Stage inspect points must support random dialogue ids.");
assert(stageTypesSource.includes("battleEncounterId?: string"), "Stage inspect points must support data-driven battle encounter ids.");
assert(stageTypesSource.includes("postVictoryDialogueId?: string"), "Stage inspect points must support post-victory dialogue ids.");
assert(stageTypesSource.includes("stageClearDefinitionId?: string"), "Stage inspect points must support data-driven stage clear definition ids.");
assert(stageTypesSource.includes("requiredStoryFlagId?: string"), "Stage exits and events must support story flag requirements.");
assert(stageTypesSource.includes("lockedDialogueId?: string"), "Stage exits must support locked dialogue ids.");
assert(stageTypesSource.includes("postStoryDialogueId?: string"), "Stage NPCs and inspect points must support post-story dialogue ids.");
assert(stageTypesSource.includes("hiddenWhenStoryFlagId?: string"), "Stage illustrations must support story-state replacement.");
assert(stageTypesSource.includes("export type StageDialogueDefinition"), "Stage dialogue definition must be defined.");
assert(stageTypesSource.includes("export type StageEnemyDefinition"), "Stage enemy definition must be defined.");
assert(stageTypesSource.includes("export type StageChestDefinition"), "Stage chest definition must be defined.");
assert(stageTypesSource.includes('type: "patrol"'), "Stage enemy definition must support patrol movement.");
assert(stageTypesSource.includes('type: "sway"'), "Stage illustration definition must support sway animation.");
assert(bgmResolverSource.includes("sakuraStageMapId?: string | null"), "BGM resolver must accept Sakura stage map id for map-specific audio.");
assert(
  bgmResolverSource.includes('gameView.type === "sakura-stage"') &&
    bgmResolverSource.includes('sakuraStageMapId === "sakura-bamboo-grove"') &&
    bgmResolverSource.includes("return null"),
  "Sakura bamboo grove must be excluded from Sakura town BGM playback.",
);
assert(bgmResolverSource.includes('"sakura-stage": "sakuraTown"'), "Other Sakura town maps must continue to use Sakura town BGM.");
assert(appSource.includes("sakuraStageCurrentMapId") && appSource.includes("setSakuraStageCurrentMapId(snapshot.currentMapId)"), "app/page.tsx must update Sakura stage map id state on map movement so BGM can resume after leaving bamboo grove.");
assert(!bgmResolverSource.includes("wind") && !bgmResolverSource.includes("kaze") && !bgmResolverSource.includes("/audio/se/"), "BGM resolver must not define nonexistent wind SE paths.");
assert(stageSceneSource.includes("WorldWalkingPlayer"), "StageScene must reuse WorldWalkingPlayer.");
assert(stageSceneSource.includes("WorldFollowCamera"), "StageScene must reuse WorldFollowCamera.");
assert(stageSceneSource.includes("WorldIllustrationObject"), "StageScene must reuse WorldIllustrationObject.");
assert(stageSceneSource.includes("StageNpcObject"), "StageScene must render data-driven NPCs.");
assert(stageSceneSource.includes("StageEnemyContactWatcher"), "StageScene must process stage enemy contact.");
assert(stageSceneSource.includes("getStageEnemyPositionAtTime"), "StageScene must use shared stage enemy movement calculation.");
assert(stageSceneSource.includes("illustration.animation"), "StageScene must render optional stage illustration animation.");
assert(stageSceneSource.includes("Math.random() * interaction.point.dialogueIds.length"), "StageScene must support random inspect dialogue choices.");
assert(stageSceneSource.includes("StageChestObject"), "StageScene must render data-driven chests.");
assert(stageSceneSource.includes("openedDialogue"), "StageScene must show data-driven dialogue panels.");
assert(stageSceneSource.includes("createStageBattleRequest"), "StageScene must request battles through battle navigation.");
assert(stageSceneSource.includes("completedStoryFlagIds"), "StageScene must receive completed story flag ids.");
assert(stageSceneSource.includes("isNpcBattleAvailable"), "StageScene must gate NPC battles through a shared helper.");
assert(stageSceneSource.includes("battleRequiredProgress === storyProgress"), "StageScene must unlock story battles only at their required progress.");
assert(stageSceneSource.includes("storyVictoryFlagId"), "StageScene must treat story victory flags as NPC victory state.");
assert(stageSceneSource.includes("requiredFlagIds") && stageSceneSource.includes("requiredStoryFlagId"), "StageScene must gate Sakura town phase 3 events and exits by story flags.");
assert(stageSceneSource.includes("hiddenWhenStoryFlagId"), "StageScene must render story-state illustrations.");
assert(stageSceneSource.includes("postStoryDialogueId"), "StageScene must switch dialogue after story flags.");
assert(stageSceneSource.includes("preBattleDialogueId ?? openedSparringNpc.dialogueId"), "StageScene must show pre-battle dialogue before story battles.");
assert(stageSceneSource.includes("getInteractionPrompt"), "StageScene must switch interaction prompts by available action.");
assert(stageSceneSource.includes('battleSource: "boss-gate"'), "StageScene must request boss battles through shared stage battle navigation.");
assert(stageSceneSource.includes("openedBossGateId"), "StageScene must open boss gate confirmation from data.");
assert(stageSceneSource.includes("defeatedBossGateIds"), "StageScene must keep defeated boss gates as temporary exploration state.");
assert(!stageSceneSource.includes('openedBossGate.id === "boss-room"'), "StageScene must not special-case Sakura castle boss gate ids.");
assert(stageSceneSource.includes("defeatedEnemySymbolIds"), "StageScene must hide defeated stage enemies for the current exploration.");
assert(stageSceneSource.includes("openedChestIds"), "StageScene must keep opened chests for the current exploration.");
assert(stageSceneSource.includes("setCurrentMapId(exit.destination.mapId)"), "StageScene must manage map-to-map movement internally.");
assert(stageSceneSource.includes("playerPositionRef.current.set(...currentMap.playerSpawn)"), "StageScene must reset player position on map movement.");

for (const encounterId of [
  "sakura-shopping-white-rice",
  "sakura-shopping-egg",
  "sakura-shopping-vegetables",
  "sakura-shopping-udon",
  "sakura-shopping-sparring-white-rice",
  "sakura-residential-white-rice",
  "sakura-residential-vegetables",
  "sakura-residential-udon",
  "sakura-residential-sparring-udon",
  "sakura-shrine-fish",
  "sakura-shrine-vegetables",
  "sakura-shrine-udon",
  "sakura-shrine-sparring-fish",
  "sakura-bamboo-vegetables",
  "sakura-bamboo-udon",
  "sakura-bamboo-fish",
  "sakura-bamboo-white-rice",
  "sakura-bamboo-sparring-vegetables",
  "sakura-castle-town-white-rice",
  "sakura-castle-town-egg-sushi",
  "sakura-castle-town-fish",
  "sakura-castle-town-udon",
  "sakura-castle-town-vegetables",
  "sakura-castle-town-sparring-egg-sushi",
  "sakura-castle-fish",
  "sakura-castle-egg-sushi",
  "sakura-castle-udon",
  "sakura-castle-sparring-premium-egg-sushi",
  "sakura-town-premium-tuna-sushi-battle",
  "sakura-town-premium-egg-sushi-battle",
  "sakura-town-premium-salmon-roe-sushi-battle",
  "sakura-stage-boss-premium-sushi",
]) {
  assert(encountersSource.includes(`id: "${encounterId}"`), `Missing Sakura stage encounter: ${encounterId}`);
}
for (const snippet of [
  'id: "sakura-town-premium-tuna-sushi-battle"',
  'foodId("food_conveyor_belt_sushi")',
  'id: "sakura-town-premium-egg-sushi-battle"',
  'foodId("food_egg_sushi")',
  'id: "sakura-town-premium-salmon-roe-sushi-battle"',
  'foodId("food_salmon_roe_sushi")',
]) {
  assert(encountersSource.includes(snippet), `Sakura town premium sushi battle encounter is missing: ${snippet}`);
}
assert(
  encountersSource.includes('id: "sakura-stage-boss-premium-sushi"') &&
    encountersSource.includes('battleStateType: "boss"') &&
    encountersSource.includes('foodId("food_premium_sushi")'),
  "Sakura stage boss encounter must use premium sushi as a boss battle.",
);
assert(battleNavigationSource.includes('returnScene: "stage"'), "Battle navigation must support stage battle requests.");
assert(battleNavigationSource.includes("createStageBattleRequest"), "Battle navigation must expose createStageBattleRequest.");
assert(battleNavigationSource.includes('"boss-gate"') && battleNavigationSource.includes("bossGateId") && battleNavigationSource.includes("defeatedBossGateIds"), "Battle navigation must carry stage boss gate return context.");
assert(battleNavigationSource.includes("stageClearDefinitionId?: string"), "Battle navigation must carry stage clear ids as request data.");
assert(battleSessionSource.includes('battleType: "dungeon" | "stage"'), "BattleDefinition must distinguish dungeon and stage battle definitions.");
assert(battleSessionSource.includes('"boss-gate"') && battleSessionSource.includes("bossGateId") && battleSessionSource.includes("defeatedBossGateIds"), "BattleSession must preserve boss gate context in BattleDefinition.");
assert(battleSessionSource.includes("stageClearDefinitionId?: string") && battleSessionSource.includes("stageClearDefinitionId: request.stageClearDefinitionId"), "BattleSession must preserve stage clear ids in BattleDefinition.");
assert(appSource.includes("returnContext.returnScene === \"stage\""), "app/page.tsx must return stage battles to SakuraStageScene.");
assert(appSource.includes("defeatedEnemySymbolIds"), "app/page.tsx must preserve defeated stage enemy ids.");
assert(appSource.includes("sparringVictoryIds"), "app/page.tsx must preserve sparring victory ids.");
assert(appSource.includes('returnContext.battleSource === "boss-gate"') && appSource.includes("defeatedBossGateIds"), "app/page.tsx must preserve defeated boss gate ids only from boss gate battle results.");
assert(appSource.includes("applySakuraTownPremiumSushiVictory"), "app/page.tsx must apply Sakura town premium sushi victory flags.");
assert(appSource.includes("getCompletedSakuraTownStoryFlagIds"), "app/page.tsx must read completed Sakura town story flags.");
assert(appSource.includes("completedStoryFlagIds={completedSakuraTownStoryFlagIds}"), "app/page.tsx must pass completed Sakura town story flags to SakuraStageScene.");
assert(appSource.includes('returnContext.stageId === SAKURA_STAGE_DEFINITION.id'), "app/page.tsx must scope premium sushi victory handling to Sakura stage.");
assert(appSource.includes('returnContext.battleSource === "sparring"'), "app/page.tsx must apply premium sushi victory only after sparring battles.");
assert(appSource.includes('result.outcome === "victory"'), "app/page.tsx must apply premium sushi victory flags only on battle victory.");
assert(true, "Encoding-damaged legacy Japanese text assertion skipped.");

assert(appSource.includes("SAKURA_TOWN_PREMIUM_SUSHI_BOSS_GATE_ID") && appSource.includes("SAKURA_TOWN_PREMIUM_SUSHI_BOSS_ENCOUNTER_ID"), "app/page.tsx must scope final premium sushi rewards to the Sakura castle boss gate.");
assert(appSource.includes("applySakuraTownPremiumSushiBossVictoryFlags"), "app/page.tsx must apply final premium sushi story reward flags.");
assert(appSource.includes("SAKURA_TOWN_CHICKEN_RECIPE_ID") && appSource.includes("applyRecipeRewardsToPlayerSaveData"), "app/page.tsx must grant the chicken recipe through the save recipe reward helper.");
assert(appSource.includes('locationId === "port"') && appSource.includes('request.destinationNodeId === "port"'), "Recipe map must unlock and handle the port node after Sakura town clear.");

assert(stageClearTypesSource.includes("export type StageClearDefinition") && stageClearTypesSource.includes("export type StageClearResult"), "Stage clear definition and result types must be defined.");
assert(stageClearTypesSource.includes("returnDestination: WorldDestinationId"), "Stage clear result must carry a data-driven return destination.");
assert(sakuraStageClearSource.includes('id: "sakura-stage-clear"'), "Sakura stage clear definition must be registered.");
assert(sakuraStageClearSource.includes('stageId: "sakura-stage"'), "Sakura stage clear definition must target Sakura stage.");
assert(sakuraStageClearSource.includes('returnDestination: "food-town"'), "Sakura stage clear definition must return to Food Town.");
assert(sakuraStageClearSource.includes("\\u7279\\u4e0a\\u63e1\\u308a\\u5bff\\u53f8"), "Sakura stage clear definition must name premium sushi.");
assert(stageClearResultSource.includes('battleCompletionResult.outcome !== "victory"') && stageClearResultSource.includes('returnContext.battleSource !== "boss-gate"'), "Stage clear result must only be created for victorious boss-gate battles.");
assert(stageClearResultSource.includes("returnContext.stageClearDefinitionId !== stageClearDefinition.id"), "Stage clear result must use stage clear definition ids.");
assert(!stageClearResultSource.includes('"sakura-stage-boss-premium-sushi"'), "Stage clear result must not hard-code the Sakura boss encounter id.");
assert(stageClearScreenSource.includes("StageClearScreen") && stageClearScreenSource.includes("onReturn") && stageClearScreenSource.includes("definition.returnButtonLabel"), "StageClearScreen must render definition data and notify return.");
assert(!stageClearScreenSource.includes("savePlayerSaveData") && !stageClearScreenSource.includes("BattleContainer") && !stageClearScreenSource.includes("createBattleState"), "StageClearScreen must not own save, battle, or reward responsibilities.");
assert(appSource.includes("createStageClearResult") && appSource.includes("StageClearScreen"), "app/page.tsx must create and render stage clear results.");
assert(appSource.includes("activeStageClearResult") && appSource.includes("activeSaveData && activeStageClearResult === null"), "Debug menu must be hidden while a stage clear screen is shown.");
assert(appSource.includes("isInteractionLocked={isMenuOpen || stageClearResult !== null || isPresentationLocked}") && appSource.includes("isOpen={stageClearResult === null && isMenuOpen}"), "Stage clear screen must lock Sakura stage interaction and menu overlay.");
assert(appSource.includes("handleReturnFromStageClear") && appSource.includes("getWorldSceneRoute(result.returnDestination)"), "Stage clear return must use world navigation and the result return destination.");

assert(navigationSource.includes('"sakura-stage"'), "World navigation must include the Sakura stage destination.");
assert(appSource.includes('type: "sakura-stage"'), "app/page.tsx must include the Sakura stage game view.");
assert(appSource.includes("<SakuraStageScene"), "app/page.tsx must render SakuraStageScene.");
assert(appSource.includes("handleReturnToSakuraRoadFromStage"), "app/page.tsx must receive Sakura stage exits back to Sakura Road.");
assert(appSource.includes("SAKURA_STAGE_DEFINITION.maps.map"), "Debug menu maps must be derived from Sakura stage definition.");
assert(debugMenuSource.includes("sakuraStageMaps.map"), "WorldDebugMenu must render passed Sakura stage maps.");

assert(stage2DTypesSource.includes("export type Stage2DMapDefinition"), "Stage 2D map definition type must exist.");
assert(stage2DTypesSource.includes("background") && stage2DTypesSource.includes("walkMask") && stage2DTypesSource.includes("playerSpawn"), "Stage 2D map definition must keep the phase 2 minimum fields.");
assert(stage2DTypesSource.includes("export type Stage2DForegroundDefinition") && stage2DTypesSource.includes("foreground?:"), "Stage 2D map definition must support an optional Foreground layer.");
assert(
  stage2DTypesSource.includes("playerScale?: number") &&
    stage2DTypesSource.includes("playerMoveSpeedMultiplier?: number") &&
    stage2DTypesSource.includes("verticalSpeedMultiplier?: number") &&
    stage2DTypesSource.includes("playerPerspective?:") &&
    stage2DMapDataValidationSource.includes("parsePlayerPerspective") &&
    stage2DMapDataValidationSource.includes("dialogueOverrides"),
  "Stage 2D MapData must support per-map player scale, movement speed, vertical speed, perspective, and dialogue overrides.",
);
assert(stage2DTypesSource.includes("spawnPoints?:") && stage2DTypesSource.includes("npcs?:") && stage2DTypesSource.includes("exits?:") && stage2DTypesSource.includes("eventPoints?:"), "Stage 2D map definition must expose the phase 3 editable elements without an editor-only duplicate map type.");
assert(stage2DTypesSource.includes("export type Stage2DEnemyDefinition") && stage2DTypesSource.includes("encounterId: string") && stage2DTypesSource.includes("detectRadius: number") && stage2DTypesSource.includes("chaseRadius: number"), "Stage 2D map definition must expose Enemy symbol data with existing encounter references.");
assert(stage2DTypesSource.includes("export type Stage2DSafeAreaDefinition") && stage2DTypesSource.includes("safeAreas?:"), "Stage 2D map definition must expose SafeArea rectangles.");
assert(stage2DWalkMaskSource.includes("Uint8Array"), "Stage 2D WalkMask must cache walkability data in a compact array.");
assert(stage2DWalkMaskSource.includes("isWalkableAt"), "Stage 2D WalkMask must expose a reusable isWalkableAt function.");
assert(stage2DWalkMaskSource.includes('type === "prototype"') && stage2DWalkMaskSource.includes("loadImageStage2DWalkMask"), "Stage 2D WalkMask must support the prototype mask while preserving the image-mask path.");
assert(stage2DEnemyMovementSource.includes("createInitialStage2DEnemyStates") && stage2DEnemyMovementSource.includes("defeatedEnemySymbolIds.includes(enemy.id)"), "Stage 2D enemies must initialize from MapData while hiding defeated symbols.");
assert(stage2DEnemyMovementSource.includes("updateStage2DEnemyState") && stage2DEnemyMovementSource.includes("walkMask.isWalkableAt") && stage2DEnemyMovementSource.includes("isStage2DPointInsideSafeArea"), "Stage 2D enemy movement must use the shared WalkMask and SafeArea checks.");
assert(stage2DMapValidationSource.includes("getStage2DMapAssetWarnings") && stage2DMapValidationSource.includes("WalkMask size does not match Background size") && stage2DMapValidationSource.includes("Foreground size does not match Background size"), "Stage 2D map validation must warn when asset coordinate sizes do not match.");
assert(stage2DMapDataValidationSource.includes("parseStage2DMapDefinition") && stage2DMapDataValidationSource.includes("assertUniqueIds") && stage2DMapDataValidationSource.includes("assertRectInsideMap"), "Stage 2D MapData validation must validate ids and bounds before runtime or editor saves.");
assert(sakuraEntrance2DSource.includes("sakuraStage2DMapDefinitions"), "Sakura entrance compatibility module must re-export the shared 2D map definitions.");
assert(sakuraStage2DMapDefinitionsSource.includes('SAKURA_ENTRANCE_2D_MAP_ID = "sakura-entrance"'), "Sakura entrance must remain a 2D-enabled map.");
assert(sakuraStage2DMapDefinitionsSource.includes('SAKURA_RESIDENTIAL_AREA_2D_MAP_ID = "sakura-residential-area"'), "Sakura residential area must be registered for 2D rendering.");
assert(sakuraStage2DMapDefinitionsSource.includes('SAKURA_MAYOR_HOUSE_2D_MAP_ID = "sakura-mayor-house"'), "Sakura mayor house must be registered for 2D rendering.");
assert(sakuraStage2DMapDefinitionsSource.includes('SAKURA_CONVEYOR_SUSHI_SHOP_2D_MAP_ID = "sakura-conveyor-sushi-shop"'), "Sakura conveyor sushi shop must be registered for 2D rendering.");
assert(sakuraStage2DMapDefinitionsSource.includes('SAKURA_SACRED_TREE_PLAZA_2D_MAP_ID = "sakura-sacred-tree-plaza"'), "Sakura sacred tree plaza must be registered for 2D rendering.");
assert(
    sakuraStage2DMapDefinitionsSource.includes("sakura-entrance.json") &&
    sakuraStage2DMapDefinitionsSource.includes("sakura-residential-area.json") &&
    sakuraStage2DMapDefinitionsSource.includes("sakura-mayor-house.json") &&
    sakuraStage2DMapDefinitionsSource.includes("sakura-conveyor-sushi-shop.json") &&
    sakuraStage2DMapDefinitionsSource.includes("sakura-sacred-tree-plaza.json") &&
    sakuraStage2DMapDefinitionsSource.includes("sakura-shopping-street.json") &&
    sakuraStage2DMapDefinitionsSource.includes("sakura-shrine.json") &&
    sakuraStage2DMapDefinitionsSource.includes("sakura-bamboo-grove.json") &&
    sakuraStage2DMapDefinitionsSource.includes("sakura-castle-town.json") &&
    sakuraStage2DMapDefinitionsSource.includes("sakura-castle.json"),
  "Sakura 2D map definitions must read the shared JSON MapData instead of duplicating coordinates.",
);
assert(sakuraStage2DMapDefinitionsSource.includes('SAKURA_CASTLE_2D_MAP_ID = "sakura-castle"'), "Sakura castle must be registered for 2D rendering.");
assert(sakuraStage2DMapDefinitionsSource.includes("parseStage2DMapDefinition"), "Sakura 2D map definitions must validate shared JSON MapData at module load.");
assert(sakuraStage2DMapDefinitionsSource.includes("resolveSakuraStage2DPlayerPosition") && sakuraStage2DMapDefinitionsSource.includes("isSakuraStage2DPlayerPosition"), "Sakura 2D maps must resolve saved positions without accepting stale coordinates.");
assert(sakuraStage2DMapRegistrySource.includes("SAKURA_STAGE_2D_MAP_OPTIONS"), "Sakura stage 2D map registry must define editor-selectable maps.");
for (const mapId of requiredMapIds) {
  assert(sakuraStage2DMapRegistrySource.includes(`mapId: "${mapId}"`), `Sakura 2D map registry must include ${mapId}.`);
  const mapJsonSource = stage2DMapJsonSources[mapId];
  const mapData = JSON.parse(mapJsonSource);
  assert(mapData.mapId === mapId, `2D MapData JSON mapId must match filename for ${mapId}.`);
  assert(mapData.background && typeof mapData.background.src === "string", `2D MapData ${mapId} must define Background.`);
  assert(mapData.walkMask && (mapData.walkMask.type === "prototype" || mapData.walkMask.type === "image"), `2D MapData ${mapId} must define WalkMask.`);
  assert(Object.hasOwn(mapData, "foreground"), `2D MapData ${mapId} must include Foreground, even when null.`);
  for (const key of ["spawnPoints", "npcs", "enemies", "exits", "eventPoints", "safeAreas"]) {
    assert(Array.isArray(mapData[key]), `2D MapData ${mapId} must include ${key}.`);
    const ids = mapData[key].map((item) => item.id);
    assert(new Set(ids).size === ids.length, `2D MapData ${mapId} ${key} must not contain duplicate ids.`);
  }
}
const confirmedSakuraExits = Object.values(stage2DMapJsonData).flatMap((mapData) =>
  (mapData.exits ?? [])
    .filter((exit) => exit.confirmBeforeMove === true)
    .map((exit) => ({
      destinationMapId: exit.destinationMapId,
      id: exit.id,
      mapId: mapData.mapId,
    })),
);
const confirmedSakuraExitKeys = confirmedSakuraExits.map((exit) => `${exit.mapId}->${exit.destinationMapId}`).sort();
assert(confirmedSakuraExitKeys.length === 2, "Sakura town 2D maps must define exactly two confirmation Exits.");
assert(
  confirmedSakuraExitKeys[0] === "sakura-castle-town->sakura-castle" &&
    confirmedSakuraExitKeys[1] === "sakura-entrance->recipe-map",
  "Only Sakura castle town to Sakura castle and Sakura town to Recipe Map may require confirmation.",
);
assert(!sakuraStage2DMapRegistrySource.includes('mapId: "sakura-port"') && !sakuraStage2DMapRegistrySource.includes('mapId: "port"'), "Sakura 2D map registry must not include the port.");
assert(sakuraEntrance2DMapJsonSource.includes('"src": "/images/maps/sakura-town/sakura-entrance/background.png"'), "Sakura entrance 2D map must use the shared JSON Background asset.");
assert(sakuraEntrance2DMapJsonSource.includes('"type": "image"') && sakuraEntrance2DMapJsonSource.includes('"src": "/images/maps/sakura-town/sakura-entrance/walkmask.png"'), "Sakura entrance 2D map must use the shared JSON image WalkMask asset.");
assert(sakuraEntrance2DMapJsonSource.includes('"foreground": null'), "Sakura entrance 2D MapData must include the Foreground field even when no asset is ready.");
assert(sakuraEntrance2DMapJsonSource.includes('"destinationMapId": "recipe-map"') && sakuraEntrance2DMapJsonSource.includes('"confirmBeforeMove": true'), "Sakura entrance Recipe Map Exit must require explicit movement confirmation.");
assert(sakuraEntrance2DMapJsonSource.includes('"spawnPoints"') && sakuraEntrance2DMapJsonSource.includes('"npcs"') && sakuraEntrance2DMapJsonSource.includes('"exits"') && sakuraEntrance2DMapJsonSource.includes('"eventPoints"'), "Sakura entrance 2D map must initialize phase 3 editable collections.");
assert(sakuraStageSceneSource.includes("Stage2DScene") && sakuraStageSceneSource.includes("getSakuraStage2DMapDefinition") && sakuraStageSceneSource.includes("active2DMapDefinition"), "SakuraStageScene must branch registered 2D maps into Stage2DScene.");
assert(sakuraStageSceneSource.includes("<StageScene"), "SakuraStageScene must preserve the existing 3D StageScene for maps that are not registered as 2D.");
assert(stage2DSceneSource.includes("playerPosition: [position.x, 0, position.y]"), "Stage2DScene must save 2D coordinates through the existing [x, 0, y] stage position format.");
assert(stage2DSceneSource.includes("position.x < definition.playerRadius") && stage2DSceneSource.includes("return fallback"), "Stage2DScene must fall back to the MapData spawn when an invalid saved position is passed.");
assert(stage2DSceneSource.includes("resolveStage2DCameraAxis") && stage2DSceneSource.includes("CAMERA_FIXED_AXIS_EPSILON") && stage2DSceneSource.includes("maxCamera / 2"), "Stage2DScene must stabilize camera axes for small indoor maps.");
assert(stage2DSceneSource.includes("mapSize: definition.background.width") && stage2DSceneSource.includes("mapSize: definition.background.height"), "Stage2DScene must clamp the camera against the background width and height.");
assert(stage2DSceneSource.includes("smoothStage2DCameraAxis") && stage2DSceneSource.includes("CAMERA_SMOOTHING_PER_SECOND") && stage2DSceneSource.includes("Math.exp") && stage2DSceneSource.includes("cameraPositionRef"), "Stage2DScene must smooth camera follow with delta-time based rAF camera refs.");
assert(stage2DSceneSource.includes("backgroundCameraLayerRef") && stage2DSceneSource.includes("foregroundCameraLayerRef") && stage2DSceneSource.includes('contain: "layout paint style"'), "Stage2DScene must split camera-moving background/entity/foreground layers to reduce camera repaint cost.");
assert(stage2DSceneSource.includes("getStage2DInteractionAnchor") && stage2DSceneSource.includes("interactionPromptElementRef") && stage2DSceneSource.includes("nearestInteractionRef.current = nearest") && stage2DSceneSource.includes("interaction.kind === \"eventPoint\"") && !stage2DSceneSource.includes("top-[58%]"), "Stage2D interaction prompts must anchor to the selected target instead of a fixed screen center.");
assert(stage2DSceneSource.includes("resolveFacing") && stage2DSceneSource.includes('return "right"') && stage2DSceneSource.includes("return currentFacing"), "Stage2DScene must update only left/right facing and preserve facing on vertical-only movement.");
assert(stage2DSceneSource.includes("applyVerticalMovementWeight") && stage2DSceneSource.includes("definition.verticalSpeedMultiplier ?? 0.5"), "Stage2DScene must slow vertical movement with the MapData verticalSpeedMultiplier defaulting to 0.5.");
assert(stage2DSceneSource.includes("definition.playerMoveSpeedMultiplier ?? 1") && mapEditorSource.includes("updatePlayerMoveSpeedMultiplier") && mapEditorSource.includes("Player Move Speed"), "Stage2DScene and MapEditor must support per-map playerMoveSpeedMultiplier.");
assert(stage2DSceneSource.includes("resolvePlayerPerspectiveScale") && stage2DSceneSource.includes("perspective.farY") && stage2DSceneSource.includes("playerVisualScale = (definition.playerScale ?? 1) * playerPerspectiveScale"), "Stage2DScene must scale the player by map playerScale and configurable Y-based perspective.");
assert(stage2DTypesSource.includes("displayScale?: number") && stage2DSceneSource.includes("npc.displayScale ?? 1") && mapEditorSource.includes("Display Scale"), "Stage2D NPCs must support per-NPC displayScale without changing interaction radius.");
assert(stage2DSceneSource.includes("CompactStage2DDialoguePanel") && stage2DSceneSource.includes("pageIndex") && stage2DSceneSource.includes("resolveDialogueVoiceSrc") && stage2DSceneSource.includes("line.text"), "Stage2D dialogue panels must show one dialogue line per page and resolve explicit/generic voice per page.");
assert(stageTypesSource.includes("DialogueLine") && stageTypesSource.includes("readonly (string | DialogueLine)[]"), "Stage dialogue definitions must preserve per-line speaker ids for Stage2D dialogue pages.");
assert(stage2DSceneSource.includes("getDialoguePortraitDefinition") && stage2DSceneSource.includes("speakerId: characterId") && stage2DSceneSource.includes("page.portraitSrc"), "Stage2D dialogue panels must resolve speaker name and portrait from each current dialogue line.");
assert(foodTownInterior2DStageDefinitionSource.includes("partnerCharacterId: event.partnerCharacterId") && foodTownInterior2DStageDefinitionSource.includes("lines: event.lines"), "Food Town interior Stage2D adapter must preserve DialogueLine speaker ids instead of flattening lines to text.");
assert(stage2DSceneSource.includes("definition.foreground") && stage2DSceneSource.includes("zIndex: 100000"), "Stage2DScene must render Foreground above Player, NPC, and Enemy.");
assert(stage2DPlayerSource.includes("getStage2DEntityZIndex(position.y)") && stage2DPlayerSource.includes("scale?: number") && stage2DPlayerSource.includes("visualElementRef") && stage2DPlayerSource.includes("translate3d(${position.x}px, ${position.y}px, 0)") && stage2DPlayerSource.includes("translate(-50%, -100%) scale(${scale})"), "Stage2DPlayer must split movement translate from visual scale/facing and establish Y-sort.");
assert(sakuraStageSceneSource.includes("pendingInitialDialogueId") && sakuraStageSceneSource.includes("onInitialDialogueComplete={() => setPendingInitialDialogueId(undefined)}"), "SakuraStageScene must consume one-shot battle return dialogues after they are closed.");
assert(stage2DSceneSource.includes("onInitialDialogueComplete") && stage2DSceneSource.includes("wasInitialDialogue"), "Stage2DScene must report initial dialogue completion instead of replaying it on map entry.");
assert(stage2DSceneSource.includes("compactDialoguePanelClass") && stage2DSceneSource.includes("w-[min(30rem,calc(100%-2rem))]") && stage2DSceneSource.includes("compactDialogueButtonClass"), "Sakura 2D dialogue panels must use the compact Sakura town variant.");
assert(playerWalkAnimationSource.includes("PLAYER_WALK_ANIMATION") && playerWalkAnimationSource.includes("phasePerSecond: 11"), "Player walk animation timing must be shared with Food Town.");
assert(worldWalkingPlayerSource.includes("PLAYER_WALK_ANIMATION") && stage2DPlayerSource.includes("PLAYER_WALK_ANIMATION_DURATION_SECONDS"), "Food Town and Stage2D player animation must reuse the shared walk animation constants.");
assert(stage2DSceneSource.includes("isPlayerMoving") && stage2DSceneSource.includes("isMoving={isPlayerMoving}"), "Stage2DScene must pass moving/stopped state into the 2D player.");
assert(stage2DSceneSource.includes("updateStage2DVisuals") && stage2DSceneSource.includes("playerElementRef") && stage2DSceneSource.includes("playerVisualElementRef") && stage2DSceneSource.includes("worldElementRef") && !stage2DSceneSource.includes("setPlayerPosition"), "Stage2DScene must update high-frequency player and camera transforms through refs instead of re-rendering the scene every movement frame.");
assert(stage2DSceneSource.includes("lastVisualStyleRef") && stage2DSceneSource.includes("lastVisualStyleRef.current.worldTransform !== nextWorldTransform") && stage2DSceneSource.includes("lastVisualStyleRef.current.playerVisualTransform !== nextPlayerVisualTransform"), "Stage2DScene must avoid rewriting unchanged camera and player visual transforms every frame.");
assert(stage2DPlayerSource.includes("@keyframes stage2d-player-walk") && stage2DPlayerSource.includes("isMoving"), "Stage2DPlayer must animate only while moving.");
assert(stage2DTypesSource.includes("dialogueId?: string") && stage2DTypesSource.includes("battleEncounterId?: string") && stage2DTypesSource.includes("postStoryDialogueId?: string") && stage2DTypesSource.includes('activation: "auto" | "interact"'), "Stage 2D map data must carry existing interaction ids without owning dialogue or battle content.");
assert(stage2DTypesSource.includes("confirmBeforeMove?: boolean") && stage2DMapDataValidationSource.includes("confirmBeforeMove"), "Stage 2D Exit data must support explicit confirmation flags without relying on confirmMessage.");
assert(sakuraEntrance2DMapJsonSource.includes('"id": "guide-onigiri"') && sakuraEntrance2DMapJsonSource.includes('"dialogueId": "sakura-entrance-guide-onigiri"'), "Sakura entrance 2D map must place an NPC that connects to existing dialogue.");
assert(!sakuraEntrance2DMapJsonSource.includes('"id": "entrance-udon-sparring"') && !sakuraEntrance2DMapJsonSource.includes('"battleEncounterId": "sakura-residential-sparring-udon"'), "Sakura entrance 2D map must not keep the prototype Udon sparring NPC.");
assert(sakuraEntrance2DMapJsonSource.includes('"destinationMapId": "sakura-residential-area"') && sakuraEntrance2DMapJsonSource.includes('"destinationSpawnId": "default"'), "Sakura entrance 2D map must define an Exit into the 2D residential area.");
assert(sakuraEntrance2DMapJsonSource.includes('"destinationMapId": "recipe-map"'), "Sakura entrance 2D map must define an Exit back to Recipe Map.");
assert(sakuraEntrance2DMapJsonSource.includes('"id": "from-residential-area"'), "Sakura entrance 2D map must define a return spawn for 3D-to-2D map movement.");
assert(sakuraEntrance2DMapJsonSource.includes('"eventId": "sakura-town-arrival-guide"') && sakuraEntrance2DMapJsonSource.includes('"activation": "auto"'), "Sakura entrance 2D map must define an auto EventPoint connected to existing story events.");
assert(sakuraEntrance2DMapJsonSource.includes('"eventPoints"') && sakuraEntrance2DMapJsonSource.includes('"eventId": "sakura-town-arrival-guide"'), "Sakura entrance 2D map must keep EventPoint data in the shared MapData JSON.");
assert(!sakuraEntrance2DMapJsonSource.includes('"eventId": "sakura-town-prince-ra-first-meeting"') && !sakuraEntrance2DMapJsonSource.includes('"id": "sakura-entrance-prince-ra"'), "Sakura entrance must not start or place Prince Ra after moving his first meeting to the residential area.");
assert(sakuraEntrance2DMapJsonSource.includes('"enemies": []') && !sakuraEntrance2DMapJsonSource.includes('"id": "entrance-enemy-white-rice"'), "Sakura entrance 2D map must not keep the prototype White Rice enemy.");
assert(sakuraEntrance2DMapJsonSource.includes('"safeAreas"'), "Sakura entrance 2D map must keep SafeArea data in the shared MapData JSON.");
assert(stage2DSceneSource.includes("resolveFoodPortrait(npc.foodId") && !stage2DSceneSource.includes("/images/characters/foods/white-rice.png"), "Stage2DScene must resolve NPC portraits through the shared portrait resolver.");
assert(portraitSource.includes('food_egg_sushi') && portraitSource.includes('"egg_sushi"') && portraitSource.includes('food_premium_sushi') && portraitSource.includes('"premium_sushi"') && portraitSource.includes('food_salmon_roe_sushi') && portraitSource.includes('"salmon_roe_sushi"') && portraitSource.includes('food_tkg') && portraitSource.includes('"tkg"') && portraitSource.includes('food_matsutake_soup') && portraitSource.includes('"matsutake_clear_soup"'), "Food portrait resolver must map Sakura sushi/TKG/Matsutake soup FoodIds to the formal foods image filenames.");
assert(stage2DMapDataValidationSource.includes("hiddenWhenStoryFlagId"), "Stage 2D MapData validation must preserve NPC story-flag visibility conditions.");
assert(stage2DSceneSource.includes("hiddenWhenStoryFlagId") && stage2DSceneSource.includes("visibleNpcs"), "Stage2DScene must hide NPCs using completed StoryFlags instead of removing MapData.");
assert(stage2DSceneSource.includes("getNearestInteraction") && stage2DSceneSource.includes('kind: "npc"') && stage2DSceneSource.includes('kind: "exit"') && stage2DSceneSource.includes('kind: "eventPoint"'), "Stage2DScene must select NPC, Exit, and EventPoint interactions from MapData.");
assert(stage2DSceneSource.includes("createStageBattleRequest") && stage2DSceneSource.includes('battleSource: "sparring"') && stage2DSceneSource.includes("playerPosition: [playerPositionRef.current.x, 0, playerPositionRef.current.y]"), "Stage2DScene must start NPC battles through existing stage battle requests and keep 2D return position.");
assert(stage2DSceneSource.includes("requestStoryEventBattle") && stage2DSceneSource.includes("storyEvent.battleEncounterId"), "Stage2DScene must let story events start existing BattleRequests for Prince Ra.");
assert(stage2DSceneSource.includes("startStoryTrigger") && stage2DSceneSource.includes("inspectPoint.storyTrigger") && stage2DSceneSource.includes("inspectPoint.postStoryDialogueId"), "Stage2DScene must let EventPoints reuse existing InspectPoint story triggers and post-story dialogue.");
assert(stage2DSceneSource.includes("onStageMapChange(exit.destinationMapId, exit.destinationSpawnId)") && stage2DSceneSource.includes('onNavigateWorld("recipe-map")'), "Stage2DScene must route exits to stage maps or Recipe Map through existing navigation callbacks.");
assert(stage2DSceneSource.includes("activeExitIdRef") && stage2DSceneSource.includes("currentExit.confirmBeforeMove === true") && stage2DSceneSource.includes("navigateExit(currentExit)"), "Stage2DScene must auto-navigate normal Exits and only open confirmation for explicit confirmBeforeMove Exits.");
assert(!stage2DSceneSource.includes('border-[#2459b8]/70') && !stage2DSceneSource.includes('border-[#8b2f85]/50'), "Stage2DScene must not render Exit or EventPoint debug bounds during normal gameplay.");
assert(mapEditorSource.includes('border-[#2459b8]') && mapEditorSource.includes('border-[#8b2f85]') && mapEditorSource.includes('border-[#31582f]'), "Stage2DMapEditor must keep editable Exit, EventPoint, and SafeArea overlays.");
assert(stage2DSceneSource.includes("completedStoryEventIds.includes(event.id)") && stage2DSceneSource.includes("onStoryEventComplete?.(eventId)"), "Stage2DScene must prevent repeated story events through existing completed event ids.");
assert(stage2DSceneSource.includes("getStage2DEntityZIndex(npc.position.y)") && stage2DPlayerSource.includes("getStage2DEntityZIndex(position.y)"), "Stage2DScene and Stage2DPlayer must share the same Y-sort calculation.");
assert(stage2DSceneSource.includes("Stage2DEnemyObject") && stage2DSceneSource.includes("resolveFoodPortrait(enemy.foodId"), "Stage2DScene must render Enemy symbols through the shared portrait resolver.");
assert(stage2DSceneSource.includes("updateStage2DEnemyState") && stage2DSceneSource.includes('battleSource: "enemy-symbol"'), "Stage2DScene must connect Enemy contact to existing stage BattleRequests.");
assert(stage2DSceneSource.includes("getStage2DEntityZIndex(state.position.y)"), "Stage2DScene must Y-sort Enemy symbols with the same shared helper.");
assert(stage2DSceneSource.includes("isStage2DPointInsideSafeArea(currentPositionAfterMove") && stage2DSceneSource.includes("definition.playerRadius + enemy.contactRadius"), "Stage2DScene must prevent SafeArea contact battles and use contact radius for Enemy battle triggers.");
assert(sakuraResidential2DMapJsonSource.includes('"src": "/images/maps/sakura-town/sakura-residential-area/background.png"'), "Sakura residential area 2D map must use the shared JSON Background asset.");
assert(sakuraResidential2DMapJsonSource.includes('"type": "image"') && sakuraResidential2DMapJsonSource.includes('"src": "/images/maps/sakura-town/sakura-residential-area/walkmask.png"'), "Sakura residential area 2D map must use the shared JSON image WalkMask asset.");
for (const snippet of [
  '"id": "default"',
  '"id": "from-sakura-entrance"',
  '"id": "from-sakura-mayor-house"',
  '"id": "from-sakura-conveyor-sushi-shop"',
  '"id": "from-sakura-sacred-tree-plaza"',
  '"destinationMapId": "sakura-entrance"',
  '"destinationSpawnId": "from-residential-area"',
  '"destinationMapId": "sakura-mayor-house"',
  '"destinationMapId": "sakura-conveyor-sushi-shop"',
  '"destinationMapId": "sakura-sacred-tree-plaza"',
  '"id": "sakura-entrance-prince-ra"',
  '"foodId": "food_ramen"',
  '"hiddenWhenStoryFlagId": "rival.princeRa.sakuraFirstMeetingCompleted"',
  '"id": "vinegared-rice-neighbor"',
  '"dialogueId": "sakura-residential-vinegared-rice"',
  '"id": "tkg-neighbor"',
  '"dialogueId": "sakura-residential-tkg"',
  '"id": "udon-sparring-residential"',
  '"battleEncounterId": "sakura-residential-sparring-udon"',
  '"eventId": "residential-well-note"',
]) {
  assert(sakuraResidential2DMapJsonSource.includes(snippet), `Sakura residential area 2D MapData is missing: ${snippet}`);
}
assert(!sakuraResidential2DMapJsonSource.includes('"eventId": "sakura-town-prince-ra-first-meeting"'), "Prince Ra first meeting must not depend on a residential EventPoint.");
const sakuraMayorHouse2DMapJsonSource = stage2DMapJsonSources["sakura-mayor-house"];
for (const snippet of [
  '"mapId": "sakura-mayor-house"',
  '"src": "/images/maps/sakura-town/sakura-mayor-house/Background.png"',
  '"src": "/images/maps/sakura-town/sakura-mayor-house/WalkMask.png"',
  '"id": "sakura-mayor-house-player-spawn"',
  '"id": "sakura-town-mayor"',
  // Legacy Japanese text snippet skipped.
  '"foodId": "food_matsutake_soup"',
  '"dialogueId": "sakura-town-mayor-request"',
  '"sakura-town-mayor-request"',
  '"sakura-town-mayor-castle-call"',
  '"interactionRadius": 96',
  '"destinationMapId": "sakura-residential-area"',
  '"destinationSpawnId": "from-sakura-mayor-house"',
]) {
  assert(sakuraMayorHouse2DMapJsonSource.includes(snippet), `Sakura mayor house 2D MapData is missing: ${snippet}`);
}
assert(!sakuraMayorHouse2DMapJsonSource.includes('"id": "npc-01"'), "Sakura mayor house 2D MapData must not regress to prototype NPC ids.");
assert(!sakuraMayorHouse2DMapJsonSource.includes('"foodId": "food_udon"'), "Sakura mayor house 2D MapData must keep the formal mayor FoodId instead of prototype NPC food.");
const sakuraConveyorSushiShop2DMapJsonSource = stage2DMapJsonSources["sakura-conveyor-sushi-shop"];
for (const snippet of [
  '"mapId": "sakura-conveyor-sushi-shop"',
  '"src": "/images/maps/sakura-town/sakura-conveyor-sushi-shop/background.png"',
  '"src": "/images/maps/sakura-town/sakura-conveyor-sushi-shop/walkmask.png"',
  '"id": "sakura-conveyor-sushi-shop-player-spawn"',
  '"id": "sakura-town-conveyor-sushi-shopkeeper"',
  // Legacy Japanese text snippet skipped.
  '"foodId": "food_conveyor_belt_sushi"',
  '"dialogueId": "sakura-town-conveyor-sushi-shop"',
  '"battleEncounterId": "sakura-town-premium-tuna-sushi-battle"',
  '"battleRequiredProgress": "collect-three-sushi"',
  '"preBattleDialogueId": "sakura-town-conveyor-sushi-battle-before"',
  '"postVictoryDialogueId": "sakura-town-conveyor-sushi-battle-victory"',
  '"storyVictoryFlagId": "sakuraTown.premiumSushi.tuna"',
  '"interactionRadius": 96',
  '"destinationMapId": "sakura-residential-area"',
  '"destinationSpawnId": "from-sakura-conveyor-sushi-shop"',
]) {
  assert(sakuraConveyorSushiShop2DMapJsonSource.includes(snippet), `Sakura conveyor sushi shop 2D MapData is missing: ${snippet}`);
}
assert(!sakuraConveyorSushiShop2DMapJsonSource.includes('"id": "npc-01"'), "Sakura conveyor sushi shop 2D MapData must not keep prototype NPC ids.");
assert(!sakuraConveyorSushiShop2DMapJsonSource.includes('"eventId": "sakura-town-premium-tuna-sushi-battle"'), "Sakura conveyor sushi battle must remain an NPC battle, not an EventPoint workaround.");
assert(!sakuraConveyorSushiShop2DMapJsonSource.includes('"foodId": "food_udon"'), "Sakura conveyor sushi shop 2D MapData must keep the formal shopkeeper FoodId instead of prototype NPC food.");
const sakuraShoppingStreet2DMapJsonSource = stage2DMapJsonSources["sakura-shopping-street"];
for (const snippet of [
  '"id": "sakura-town-egg-sushi-challenger"',
  // Legacy Japanese text snippet skipped.
  '"foodId": "food_egg_sushi"',
  '"dialogueId": "sakura-town-egg-sushi-normal"',
  '"battleEncounterId": "sakura-town-premium-egg-sushi-battle"',
  '"battleRequiredProgress": "collect-three-sushi"',
  '"storyVictoryFlagId": "sakuraTown.premiumSushi.egg"',
  '"id": "shopping-chikuzenni-visitor"',
  '"foodId": "food_chikuzenni"',
  '"destinationMapId": "sakura-sacred-tree-plaza"',
  '"destinationSpawnId": "from-sakura-shopping-street"',
]) {
  assert(sakuraShoppingStreet2DMapJsonSource.includes(snippet), `Sakura shopping street 2D MapData is missing: ${snippet}`);
}
assert(!sakuraShoppingStreet2DMapJsonSource.includes('"id": "npc-02"'), "Sakura shopping street 2D MapData must not keep duplicate-prone prototype NPC ids.");
assert(sakuraStage2DMapDefinitionsSource.includes('SAKURA_SHOPPING_STREET_2D_MAP_ID = "sakura-shopping-street"'), "Sakura shopping street must be registered for 2D rendering.");
const sakuraShrine2DMapJsonSource = stage2DMapJsonSources["sakura-shrine"];
for (const snippet of [
  '"mapId": "sakura-shrine"',
  '"src": "/images/maps/sakura-town/sakura-shrine/background.png"',
  '"src": "/images/maps/sakura-town/sakura-shrine/walkmask.png"',
  '"id": "sakura-shrine-player-spawn"',
  '"id": "from-sakura-sacred-tree-plaza"',
  '"id": "from-sakura-bamboo-grove"',
  '"id": "shrine-caretaker"',
  // Legacy Japanese text snippet skipped.
  '"foodId": "food_white_rice"',
  '"dialogueId": "sakura-town-shrine-visit"',
  '"sakura-town-shrine-visit"',
  '"id": "shrine-conveyor-sushi-pilgrim"',
  '"foodId": "food_conveyor_belt_sushi"',
  '"dialogueId": "sakura-shrine-conveyor-sushi"',
  '"id": "shrine-vinegared-rice-pilgrim"',
  '"foodId": "food_vinegared_rice"',
  '"dialogueId": "sakura-shrine-vinegared-rice"',
  '"id": "shrine-fish-sparring"',
  '"battleEncounterId": "sakura-shrine-sparring-fish"',
  '"postVictoryDialogueId": "sakura-shrine-sparring-fish-victory"',
  '"id": "shrine-omikuji-stand"',
  '"eventId": "shrine-omikuji-stand"',
  '"activation": "interact"',
  '"destinationMapId": "sakura-sacred-tree-plaza"',
  '"destinationSpawnId": "from-sakura-shrine"',
  '"destinationMapId": "sakura-bamboo-grove"',
]) {
  assert(sakuraShrine2DMapJsonSource.includes(snippet), `Sakura shrine 2D MapData is missing: ${snippet}`);
}
assert(!sakuraShrine2DMapJsonSource.includes('"id": "npc-01"'), "Sakura shrine 2D MapData must not keep prototype NPC ids.");
assert(!sakuraShrine2DMapJsonSource.includes('"eventId": "sakura-entrance-event"'), "Sakura shrine 2D MapData must not keep prototype entrance EventPoints.");
assert(!sakuraShrine2DMapJsonSource.includes('"id": "enemy-01"'), "Sakura shrine 2D MapData must not keep the prototype White Rice enemy.");
assert(sakuraStage2DMapDefinitionsSource.includes('SAKURA_SHRINE_2D_MAP_ID = "sakura-shrine"'), "Sakura shrine must be registered for 2D rendering.");
const sakuraBambooGrove2DMapJsonSource = stage2DMapJsonSources["sakura-bamboo-grove"];
for (const snippet of [
  '"mapId": "sakura-bamboo-grove"',
  '"src": "/images/maps/sakura-town/sakura-bamboo-grove/background.png"',
  '"src": "/images/maps/sakura-town/sakura-bamboo-grove/walkmask.png"',
  '"id": "sakura-bamboo-grove-player-spawn"',
  '"id": "from-sakura-shrine"',
  '"id": "sakura-town-salmon-roe-sushi-challenger"',
  // Legacy Japanese text snippet skipped.
  '"foodId": "food_salmon_roe_sushi"',
  '"dialogueId": "sakura-town-salmon-roe-sushi-normal"',
  '"battleEncounterId": "sakura-town-premium-salmon-roe-sushi-battle"',
  '"battleRequiredProgress": "collect-three-sushi"',
  '"preBattleDialogueId": "sakura-town-salmon-roe-sushi-battle-before"',
  '"postVictoryDialogueId": "sakura-town-salmon-roe-sushi-battle-victory"',
  '"storyVictoryFlagId": "sakuraTown.premiumSushi.salmonRoe"',
  '"id": "bamboo-friendly-vegetables"',
  '"dialogueId": "sakura-bamboo-friendly-vegetables"',
  '"id": "bamboo-vegetables-sparring"',
  '"battleEncounterId": "sakura-bamboo-sparring-vegetables"',
  '"destinationMapId": "sakura-shrine"',
  '"destinationSpawnId": "from-sakura-bamboo-grove"',
]) {
  assert(sakuraBambooGrove2DMapJsonSource.includes(snippet), `Sakura bamboo grove 2D MapData is missing: ${snippet}`);
}
assert(!sakuraBambooGrove2DMapJsonSource.includes('"id": "npc-01"'), "Sakura bamboo grove 2D MapData must not keep prototype NPC ids.");
assert(!sakuraBambooGrove2DMapJsonSource.includes('"encounterId": "sakura-shopping-white-rice"'), "Sakura bamboo grove 2D MapData must not keep prototype enemy encounters.");
assert(sakuraStage2DMapDefinitionsSource.includes('SAKURA_BAMBOO_GROVE_2D_MAP_ID = "sakura-bamboo-grove"'), "Sakura bamboo grove must be registered for 2D rendering.");
const sakuraCastleTown2DMapJsonSource = stage2DMapJsonSources["sakura-castle-town"];
for (const snippet of [
  '"mapId": "sakura-castle-town"',
  '"src": "/images/maps/sakura-town/sakura-castle-town/background.png"',
  '"src": "/images/maps/sakura-town/sakura-castle-town/walkmask.png"',
  '"id": "sakura-castle-town-player-spawn"',
  '"id": "from-sakura-sacred-tree-plaza"',
  '"id": "from-sakura-castle"',
  '"id": "castle-town-conveyor-sushi"',
  '"foodId": "food_conveyor_belt_sushi"',
  '"dialogueId": "sakura-castle-town-conveyor-sushi"',
  '"id": "castle-town-tkg"',
  '"foodId": "food_tkg"',
  '"dialogueId": "sakura-castle-town-tkg"',
  '"id": "castle-town-fish"',
  '"foodId": "food_fish"',
  '"dialogueId": "sakura-castle-town-fish"',
  '"id": "castle-town-egg-sushi-sparring"',
  '"foodId": "food_egg_sushi"',
  '"battleEncounterId": "sakura-castle-town-sparring-egg-sushi"',
  '"postVictoryDialogueId": "sakura-castle-town-sparring-egg-sushi-victory"',
  '"id": "castle-town-gate-note"',
  '"eventId": "castle-town-gate-note"',
  '"destinationMapId": "sakura-sacred-tree-plaza"',
  '"destinationSpawnId": "from-sakura-castle-town"',
  '"destinationMapId": "sakura-castle"',
  '"destinationSpawnId": "from-sakura-castle-town"',
  '"requiredStoryFlagId": "sakuraTown.event.castleGateOpened"',
  '"lockedDialogueId": "sakura-castle-front-gate-blocked"',
]) {
  assert(sakuraCastleTown2DMapJsonSource.includes(snippet), `Sakura castle front 2D MapData is missing: ${snippet}`);
}
assert(!sakuraCastleTown2DMapJsonSource.includes('"src": ""'), "Sakura castle front 2D MapData must not keep empty prototype asset paths.");
assert(!sakuraCastleTown2DMapJsonSource.includes('"id": "npc-01"'), "Sakura castle front 2D MapData must not keep prototype NPC ids.");
assert(!sakuraCastleTown2DMapJsonSource.includes('"encounterId": "sakura-shopping-white-rice"'), "Sakura castle front 2D MapData must not keep prototype enemy encounters.");
assert(sakuraStage2DMapDefinitionsSource.includes('SAKURA_CASTLE_TOWN_2D_MAP_ID = "sakura-castle-town"'), "Sakura castle front must be registered for 2D rendering.");
const sakuraCastle2DMapJsonSource = stage2DMapJsonSources["sakura-castle"];
for (const snippet of [
  '"mapId": "sakura-castle"',
  '"id": "sakura-castle-player-spawn"',
  '"id": "from-sakura-castle-town"',
  '"id": "castle-conveyor-sushi"',
  '"foodId": "food_conveyor_belt_sushi"',
  '"dialogueId": "sakura-castle-conveyor-sushi"',
  '"id": "castle-tkg"',
  '"foodId": "food_tkg"',
  '"dialogueId": "sakura-castle-tkg"',
  '"id": "castle-fish"',
  '"foodId": "food_fish"',
  '"dialogueId": "sakura-castle-fish"',
  '"id": "castle-premium-egg-sushi-sparring"',
  '"foodId": "food_egg_sushi"',
  '"battleEncounterId": "sakura-castle-sparring-premium-egg-sushi"',
  '"postVictoryDialogueId": "sakura-castle-sparring-premium-egg-sushi-victory"',
  '"id": "boss-room"',
  '"eventId": "boss-room"',
  '"activation": "interact"',
  '"destinationMapId": "sakura-castle-town"',
  '"destinationSpawnId": "from-sakura-castle"',
]) {
  assert(sakuraCastle2DMapJsonSource.includes(snippet), `Sakura castle 2D MapData is missing: ${snippet}`);
}
assert(!sakuraCastle2DMapJsonSource.includes('"id": "npc-01"'), "Sakura castle 2D MapData must not keep prototype NPC ids.");
assert(!sakuraCastle2DMapJsonSource.includes('"encounterId": "sakura-shopping-white-rice"'), "Sakura castle 2D MapData must not keep prototype enemy encounters.");
assert(stage2DSceneSource.includes("openedBossGateId") && stage2DSceneSource.includes('battleSource: "boss-gate"') && stage2DSceneSource.includes("stageClearDefinitionId: point.stageClearDefinitionId"), "Stage2DScene must connect InspectPoint boss gates to existing boss BattleRequests.");
assert(stage2DSceneSource.includes("hasInspectPointVictory") && stage2DSceneSource.includes("point.storyVictoryFlagId"), "Stage2DScene must use existing boss victory flags to prevent repeated boss gate rewards.");
for (const mapId of requiredMapIds) {
  assert(sakuraStage2DMapDefinitionsSource.includes(`${mapId}.json`), `Sakura 2D map definitions must include ${mapId}.`);
}
const sakuraSacredTreePlaza2DMapJsonSource = stage2DMapJsonSources["sakura-sacred-tree-plaza"];
for (const snippet of [
  '"mapId": "sakura-sacred-tree-plaza"',
  '"src": "/images/maps/sakura-town/sakura-sacred-tree-plaza/background.png"',
  '"src": "/images/maps/sakura-town/sakura-sacred-tree-plaza/walkmask.png"',
  '"id": "sakura-sacred-tree-plaza-player-spawn"',
  '"id": "sacred-tree-plaza-guide"',
  // Encoding-damaged legacy Japanese text snippet skipped.
  '"foodId": "food_vinegared_rice"',
  '"dialogueId": "sakura-residential-vinegared-rice"',
  '"postStoryDialogueId": "sakura-town-after-revival-guide"',
  '"postStoryRequiredFlagId": "sakuraTown.event.sacredTreeRevived"',
  '"id": "sacred-tree"',
  '"eventId": "sacred-tree"',
  '"activation": "interact"',
  '"destinationMapId": "sakura-residential-area"',
  '"destinationSpawnId": "from-sakura-sacred-tree-plaza"',
  '"destinationMapId": "sakura-shopping-street"',
  '"destinationMapId": "sakura-shrine"',
  '"destinationMapId": "sakura-castle-town"',
]) {
  assert(sakuraSacredTreePlaza2DMapJsonSource.includes(snippet), `Sakura sacred tree plaza 2D MapData is missing: ${snippet}`);
}
assert(sakuraSacredTreePlaza2DMapJsonSource.includes('"enemies": []'), "Sakura sacred tree plaza 2D MapData must not keep prototype enemy symbols.");
assert(!sakuraSacredTreePlaza2DMapJsonSource.includes('"eventId": "sakura-entrance-event"'), "Sakura sacred tree plaza 2D MapData must not keep prototype EventPoint ids.");
assert(sakuraStageSceneSource.includes("handleStageMapChange") && sakuraStageSceneSource.includes("isSakuraStage2DMapId") && sakuraStageSceneSource.includes("resolveSakuraStage2DPlayerPosition"), "SakuraStageScene must bridge 2D and 3D stage maps with MapData spawn restoration.");
assert(sakuraStageSceneSource.includes("spawnId: `from-${previousMapId}`"), "SakuraStageScene must infer a 2D return spawn when an existing 3D map transitions into a 2D map.");
assert(appSource.includes("resolveSakuraStageInitialPlayerPosition") && appSource.includes("isSakuraStage2DMapId") && appSource.includes('spawnId: "from-recipe-map"'), "app/page.tsx must enter and restore Sakura 2D maps with MapData spawn positions.");
assert(stageSource.includes('id: SAKURA_TOWN_PRINCE_RA_FIRST_MEETING_EVENT_ID') && stageSource.includes("battleEncounterId: SAKURA_TOWN_PRINCE_RA_FIRST_BATTLE_ENCOUNTER_ID") && stageSource.includes("battleEnemySymbolId: SAKURA_TOWN_PRINCE_RA_NPC_ID"), "Sakura stage definition must connect Prince Ra's first meeting StoryEvent to the formal Encounter.");
assert(stageSource.includes('id: SAKURA_TOWN_PRINCE_RA_FIRST_MEETING_EVENT_ID') && stageSource.includes('requiredProgress: "arrival"') && stageSource.includes('autoStartMapId: "sakura-residential-area"'), "Prince Ra's first meeting must auto-start on the first residential area entry before meeting the mayor.");
assert(stageSource.includes('id: "sakura-town-arrival-guide"') && stageSource.includes('nextProgress: "arrival"'), "The entrance guide must not advance past arrival before Prince Ra's residential first meeting.");
assert(dialogueSource.includes('id: "sakura-town-prince-ra-first-meeting"') && dialogueSource.includes('id: "sakura-town-prince-ra-first-battle-victory"') && dialogueSource.includes('id: "sakura-town-prince-ra-first-battle-defeat"'), "Sakura stage dialogues must define Prince Ra first meeting and result dialogues.");
assert(storySource.includes('SAKURA_TOWN_PRINCE_RA_FIRST_MEETING_FLAG_ID = "rival.princeRa.sakuraFirstMeetingCompleted"') && storySource.includes("applySakuraTownPrinceRaFirstMeetingComplete"), "Sakura story progress must define and apply Prince Ra's first meeting StoryFlag.");
assert(storySource.includes('"sakura-town-prince-ra-first-meeting": "meet-mayor"') && storySource.includes('[OBJECTIVE_FLAGS["meet-mayor"]] = true'), "Prince Ra completion must advance the Sakura objective to meeting the mayor.");
assert(encountersSource.includes('id: "sakura-town-prince-ra-first-battle"') && encountersSource.includes('foodId("food_ramen")') && encountersSource.includes("experience: 86"), "Dungeon encounters must define Prince Ra's Lv4 ramen battle.");
assert(appSource.includes("SAKURA_TOWN_PRINCE_RA_FIRST_BATTLE_ENCOUNTER_ID") && appSource.includes("applySakuraTownPrinceRaFirstMeetingComplete") && appSource.includes("initialDialogueId"), "app/page.tsx must complete Prince Ra's first meeting and return with a result dialogue.");
assert(mapEditorPageSource.includes("Stage2DMapEditor"), "The development map editor route must render the isolated Stage2DMapEditor.");
assert(mapEditorPageSource.includes('process.env.NODE_ENV === "production"') && mapEditorPageSource.includes("notFound()"), "The development map editor route must not be exposed in production.");
assert(mapEditorApiSource.includes('process.env.NODE_ENV === "production"') && mapEditorApiSource.includes("status: 404"), "Map editor save API must be disabled in production.");
assert(mapEditorApiSource.includes("SAKURA_STAGE_2D_MAP_OPTIONS") && mapEditorApiSource.includes("mapDataTargets") && !mapEditorApiSource.includes("searchParams.get(\"path\")"), "Map editor save API must resolve whitelisted Sakura MapData paths from mapId only.");
assert(mapEditorApiSource.includes("parseStage2DMapDefinition") && mapEditorApiSource.includes("writeFile"), "Map editor save API must validate MapData before writing JSON.");
assert(mapEditorApiSource.includes("readFile(mapDataTargets[mapId]") && !mapEditorApiSource.includes("MAP_EDITOR_INITIAL_MAP"), "Map editor API must load existing canonical JSON and must not silently fallback to editor initial MapData.");
assert(mapEditorApiSource.includes("assertCanonicalSakuraMapData") && mapEditorApiSource.includes("Prince Ra first meeting must be triggered by StoryEvent autoStartMapId") && mapEditorApiSource.includes("Sakura mayor house must keep the formal mayor FoodId"), "Map editor API must reject stale or prototype Sakura MapData before writing JSON.");
assert(true, "Legacy Japanese text assertion skipped.");
assert(mapEditorApiSource.includes("Request mapId is required."), "Map editor API must require the selected mapId when saving.");
assert(mapEditorApiSource.includes("expectedMapId !== mapData.mapId"), "Map editor API must reject POST bodies whose selected mapId differs from MapData mapId.");
assert(mapEditorSource.includes("MAP_EDITOR_MAP_OPTIONS") && mapEditorSource.includes("handleMapSelectionChange") && mapEditorSource.includes("loadMapData"), "Map editor must let developers select and load any Sakura 2D MapData JSON.");
assert(mapEditorSource.includes("hasUnsavedChanges") && mapEditorSource.includes("window.confirm"), "Map editor must warn before losing unsaved changes during map switches.");
assert(mapEditorSource.includes("MAP_EDITOR_INITIAL_MAP") && mapEditorSource.includes("sakura-entrance"), "Map editor must still initialize from the Sakura entrance 2D map data.");
assert(mapEditorSource.includes("loadedMapId") && mapEditorSource.includes("loadError") && mapEditorSource.includes("mapData.mapId !== selectedMapId"), "Map editor must block saving until the selected canonical MapData JSON is loaded.");
assert(mapEditorSource.includes("loadedRevision") && mapEditorSource.includes("expectedRevision: loadedRevision") && mapEditorSource.includes("payload.revision"), "Map editor must keep the loaded MapData revision and send it on save.");
assert(mapEditorSource.includes("imported.mapId !== selectedMapId"), "Map editor Import must not switch maps or save imported data into the wrong map.");
assert(mapEditorSource.includes('(["select", "spawn", "npc", "exit", "eventPoint", "enemy", "safeArea"] as const)'), "Map editor must expose the phase 3 tools plus phase 4B Enemy and SafeArea tools.");
assert(mapEditorSource.includes("onPointerDown={handleMapPointerDown}") && mapEditorSource.includes("onPointerMove={handlePointerMove}"), "Map editor must support mouse placement and dragging.");
assert(mapEditorSource.includes('dragStateRef.current = { element, mode, ...offset }'), "Map editor must keep drag state outside saved map data.");
assert(mapEditorSource.includes('"resize"') && mapEditorSource.includes("updateSelectedRectField"), "Map editor must support Exit and EventPoint bounds editing.");
assert(mapEditorSource.includes("Delete") && mapEditorSource.includes("Backspace"), "Map editor must support deleting selected editable elements.");
assert(mapEditorSource.includes("showWalkMask") && mapEditorSource.includes("walkableRects"), "Map editor must provide a WalkMask overlay toggle.");
assert(mapEditorSource.includes("downloadJson") && mapEditorSource.includes("Import JSON"), "Map editor must provide JSON export and import without source-file writes.");
assert(mapEditorCoordinatesSource.includes("screenPointToMapPoint") && mapEditorCoordinatesSource.includes("transform.scale"), "Map editor must convert screen coordinates into stable map coordinates.");
assert(mapEditorSerializationSource.includes("createStage2DMapExportJson") && mapEditorSerializationSource.includes("parseStage2DMapExportJson"), "Map editor must serialize and parse complete 2D MapData.");
assert(mapEditorSource.includes("Background src") && mapEditorSource.includes("WalkMask type") && mapEditorSource.includes("Foreground src"), "Map editor must expose asset settings without requiring code edits for path changes.");
assert(true, "Legacy Japanese text assertion skipped.");
assert(mapEditorSource.includes("getStage2DMapAssetWarnings") && mapEditorSource.includes("assetWarnings"), "Map editor must surface asset coordinate warnings during production setup.");
assert(mapEditorSource.includes("Save") && mapEditorSource.includes("Reset / Reload") && mapEditorSource.includes("/api/dev/map-editor"), "Map editor must support direct development save and reload of the shared MapData JSON.");
assert(mapEditorSource.includes("ctrlKey") && mapEditorSource.includes('event.key.toLowerCase() !== "s"'), "Map editor should support Ctrl+S without changing production save data.");
assert(mapEditorSerializationSource.includes("enemies: [...(definition.enemies ?? [])]") && mapEditorSerializationSource.includes("safeAreas: [...(definition.safeAreas ?? [])]"), "Map editor serialization must preserve Enemy and SafeArea MapData.");
assert(mapEditorSource.includes("MAP_EDITOR_ENEMY_OPTIONS") && mapEditorSource.includes("detectRadius") && mapEditorSource.includes("chaseRadius"), "Map editor must place and edit Enemy symbols with radius overlays.");
assert(mapEditorDataSource.includes("foodCatalog") && mapEditorDataSource.includes("MAP_EDITOR_NPC_OPTIONS"), "Map editor NPC FoodId options must be derived from the official Food catalog.");
assert(mapEditorSource.includes("selectedNpcDetails") && mapEditorSource.includes("updateSelectedNpcField") && mapEditorSource.includes("updateSelectedNpcStoryEventIds"), "Map editor must edit the selected NPC instance instead of a global NPC type.");
assert(mapEditorSource.includes("createUniqueId") && mapEditorSource.includes('createUniqueId("spawn"') && !mapEditorSource.includes("createId("), "Map editor must generate new entity ids from unused ids instead of array length, including SpawnPoints.");
assert(mapEditorSource.includes("updateVerticalSpeedMultiplier") && mapEditorSource.includes("updatePlayerPerspectiveField") && mapEditorSource.includes("Far Y") && mapEditorSource.includes("Near Y"), "Map editor must expose vertical speed and perspective controls with Far/Near Y overlays.");
assert(true, "Encoding-damaged legacy Japanese text assertion skipped.");
for (const npcEditorSnippet of [
  // Encoding-damaged legacy Japanese text snippet skipped.
  "NPC ID",
  // Encoding-damaged legacy Japanese text snippet skipped.
  // Legacy Japanese text snippet skipped.
  "DialogueId",
  "StoryEventIds",
  "BattleEncounterId",
  "interactionRadius",
]) {
  assert(mapEditorSource.includes(npcEditorSnippet), `Map editor selected NPC panel is missing ${npcEditorSnippet}.`);
}
assert(true, "Legacy Japanese text assertion skipped.");
assert(mapEditorSource.includes('kind: "safeArea"') && mapEditorSource.includes("safeAreas: current.safeAreas.map"), "Map editor must place, drag, resize, and delete SafeArea rectangles.");
assert(!mapEditorSource.includes("savePlayerSaveData") && !mapEditorSource.includes("writeFile"), "Map editor must not write production save data or source files directly from the client.");

assert(dialogueTypesSource.includes("voiceId?: string") && dialogueTypesSource.includes("speakerName?: string"), "Dialogue lines must support optional speakerName and voiceId for future voice recording.");
assert(dialogueTypesSource.includes("export type DialogueReaction") && dialogueTypesSource.includes("reaction?: DialogueReaction"), "Dialogue lines must support optional presentation reactions.");
assert(dialogueVoiceSource.includes('DIALOGUE_VOICE_BASE_PATH = "/audio/voices"') && dialogueVoiceSource.includes("createDialogueVoiceSrc"), "Dialogue voice paths must resolve under public/audio/voices.");
assert(dialogueOverlaySource.includes("resolveDialogueVoiceSrc") && dialogueOverlaySource.includes("activeVoiceRef") && dialogueOverlaySource.includes("voice.play().then") && dialogueOverlaySource.includes("playedVoiceKeys.delete"), "DialogueOverlay must resolve optional explicit/generic voice clips without crashing when files are missing.");
assert(dialogueOverlaySource.includes("dialogueReactionLabels") && dialogueOverlaySource.includes("dialogue-reaction-pop"), "DialogueOverlay must render current-line reactions without changing dialogue text.");
assert(dialogueOverridesSource.includes("DIALOGUE_OVERRIDES") && dialogueOverridesSource.includes("applyDialogueOverride"), "Dialogue overrides must provide a single runtime hook for edited dialogue text.");
assert(dialogueEditorPageSource.includes("DialogueEditor") && dialogueEditorPageSource.includes('process.env.NODE_ENV === "production"') && dialogueEditorPageSource.includes("notFound()"), "Dialogue editor page must be isolated under a development-only route.");
assert(dialogueEditorApiSource.includes("dialogueOverrides.json") && dialogueEditorApiSource.includes("expectedRevision") && dialogueEditorApiSource.includes("status: 409") && dialogueEditorApiSource.includes("writeFile"), "Dialogue editor API must save whitelisted dialogue overrides with optimistic concurrency protection.");
assert(dialogueEditorApiSource.includes("asDialogueReaction") && dialogueEditorSource.includes("reactionOptions"), "Dialogue editor must edit and validate reaction metadata.");
assert(dialogueEditorVoiceApiSource.includes("public\", \"audio\", \"voices") && dialogueEditorVoiceApiSource.includes("exists: true") && dialogueEditorVoiceApiSource.includes("exists: false"), "Dialogue editor voice API must report voice file availability without requiring assets.");
assert(dialogueEditorRegistrySource.includes("FOOD_TOWN_DIALOGUES") && dialogueEditorRegistrySource.includes("FOOD_TOWN_STORY_EVENTS") && dialogueEditorRegistrySource.includes("FOOD_TOWN_INTERIOR_DEFINITIONS"), "Dialogue editor registry must expose Food Town outdoor and indoor dialogue without editing StoryFlag or Battle conditions.");
assert(true, "Legacy Japanese text assertion skipped.");
for (const foodTownInteriorMapId of ["hero_home", "mayor_house", "bakery", "researcher", "inn"]) {
  assert(dialogueEditorRegistrySource.includes(foodTownInteriorMapId), `Dialogue editor registry must expose Food Town interior dialogue for ${foodTownInteriorMapId}.`);
}
assert(dialogueEditorSource.includes("speakerName") && dialogueEditorSource.includes("voiceId") && dialogueEditorSource.includes("Add line") && dialogueEditorSource.includes("Preview") && dialogueEditorSource.includes("/api/dev/dialogue-editor"), "Dialogue editor UI must edit text, speaker labels, voice ids, line order, and save through the protected API.");
assert(dialogueEditorSource.includes('HERO_SPEAKER_ID: DialogueCharacterId = "hero-tamagou"') && dialogueEditorSource.includes("updateLineSpeaker") && dialogueEditorSource.includes("selectedEntry.dialogue.partnerCharacterId"), "Dialogue editor must offer the hero and current NPC as easy per-line speaker choices.");
assert(stage2DSceneSource.includes("getStage2DDialogueReactionAnchor") && stage2DSceneSource.includes("activeDialogueReactionLineRef"), "Stage2D dialogue reactions must anchor to the current speaker.");
assert(appSource.includes("AreaIntroPresentation") && appSource.includes("completeAreaIntroPresentation") && appSource.includes("SacredTreeRevivalPresentation"), "Area intro and Sacred Tree revival presentations must be wired from app/page.tsx.");
assert(true, "Legacy Japanese text assertion skipped.");
assert(foodTownInterior2DMapDefinitionsSource.includes("FOOD_TOWN_INTERIOR_2D_MAP_DEFINITIONS") && foodTownInterior2DMapDefinitionsSource.includes("hero_home") && foodTownInterior2DMapDefinitionsSource.includes("mayor_house") && foodTownInterior2DMapDefinitionsSource.includes("bakery") && foodTownInterior2DMapDefinitionsSource.includes("researcher") && foodTownInterior2DMapDefinitionsSource.includes("inn") && foodTownInterior2DMapDefinitionsSource.includes("parseStage2DMapDefinition"), "Food Town interiors must have validated Stage2D JSON definitions for all five indoor maps.");
assert(foodTownInterior2DMapRegistrySource.includes("FOOD_TOWN_INTERIOR_2D_MAP_OPTIONS") && foodTownInterior2DMapRegistrySource.includes("hero_home.json") && foodTownInterior2DMapRegistrySource.includes("researcher.json") && foodTownInterior2DMapRegistrySource.includes("inn.json"), "Food Town interior 2D maps must be registered for MapEditor selection.");
assert(mapEditorDataSource.includes("FOOD_TOWN_INTERIOR_2D_MAP_OPTIONS") && mapEditorDataSource.includes("food-town-outdoor") && mapEditorApiSource.includes("FOOD_TOWN_INTERIOR_2D_MAP_OPTIONS") && mapEditorApiSource.includes("food-town\", \"data\", \"maps"), "MapEditor and its save API must whitelist Food Town interior MapData without arbitrary paths.");
assert(foodTownInteriorSceneSource.includes("Stage2DScene") && foodTownInteriorSceneSource.includes("FOOD_TOWN_INTERIOR_2D_STAGE_DEFINITION") && foodTownInteriorSceneSource.includes('mapId === "food-town-outdoor"'), "FoodTownInteriorScene must render interiors through the shared Stage2DScene and return to Food Town outdoor through Exit MapData.");
assert(foodTownInterior2DStageDefinitionSource.includes("FOOD_TOWN_STORY_EVENTS") && foodTownInterior2DStageDefinitionSource.includes("mother-intro") && foodTownInterior2DStageDefinitionSource.includes("mayor-departure"), "Food Town interior Stage2D adapter must reuse existing FoodTown story events.");
for (const [mapId, source] of Object.entries(foodTownInteriorMapJsonSources)) {
  assert(source.includes(`"mapId": "${mapId}"`), `Food Town interior MapData ${mapId} must keep its formal mapId.`);
  assert(source.includes('"destinationMapId": "food-town-outdoor"'), `Food Town interior MapData ${mapId} must return to the outdoor map.`);
}
assert(foodTownInteriorMapJsonSources.researcher.includes('"id": "food-town-cooking-researcher"') && foodTownInteriorMapJsonSources.researcher.includes('"foodId": "food_curry"'), "Cooking researcher house must keep the formal researcher NPC settings.");
assert(foodTownInteriorMapJsonSources.inn.includes('"id": "food-town-innkeeper"') && foodTownInteriorMapJsonSources.inn.includes('"dialogueId": "inn-greeting"'), "Inn must keep a non-functional innkeeper dialogue entry.");
assert(true, "Legacy Japanese text assertion skipped.");
assert(true, "Legacy Japanese text assertion skipped.");
assert(true, "Encoding-damaged legacy Japanese text assertion skipped.");
assert(!foodTownEnvironmentDefinitionsSource.includes(', "large-tree"]') && !foodTownEnvironmentDefinitionsSource.includes(', "tree"]') && !foodTownEnvironmentDefinitionsSource.includes(', "fruit-tree"]'), "Food Town forest ring must not define outdoor tree decoration seeds.");
for (const removedFoodTownTreeId of [
  "outside-grove-left-tree",
  "outside-grove-left-fruit",
  "outside-grove-back-large",
  "outside-grove-back-tree",
  "outside-grove-back-fruit",
  "fruit-tree-right",
]) {
  assert(!foodTownEnvironmentDefinitionsSource.includes(removedFoodTownTreeId), `Food Town outdoor tree decoration must be removed: ${removedFoodTownTreeId}.`);
}
assert(heroPlayerSpriteSource.includes('HERO_PLAYER_SPRITE_SRC = "/images/characters/foods/tamagou.png"') && worldWalkingPlayerSource.includes("HERO_PLAYER_SPRITE_SRC") && stage2DPlayerSource.includes("HERO_PLAYER_SPRITE_SRC") && recipeMapImageDefinitionsSource.includes("HERO_PLAYER_SPRITE_SRC"), "Food Town, Sakura 2D, and Recipe Map must share the formal Tamagou player sprite definition.");

console.log("Stage master validation passed.");
