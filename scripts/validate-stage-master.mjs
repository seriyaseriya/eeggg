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
const roadSource = readSource("features/sakura-road/logic/sakuraRoadDefinition.ts");
const appSource = readSource("app/page.tsx");
const battleNavigationSource = readSource("features/battle/logic/battleNavigation.ts");
const battleSessionSource = readSource("features/battle/logic/battleSession.ts");
const encountersSource = readSource("features/dungeon/data/dungeonEncounters.ts");
const debugMenuSource = readSource("features/debug/components/WorldDebugMenu.tsx");
const navigationSource = readSource("features/world/logic/worldNavigation.ts");
const stageClearTypesSource = readSource("features/stage-clear/logic/stageClearDefinition.ts");
const stageClearResultSource = readSource("features/stage-clear/logic/createStageClearResult.ts");
const stageClearScreenSource = readSource("features/stage-clear/components/StageClearScreen.tsx");
const sakuraStageClearSource = readSource("features/sakura-stage/logic/sakuraStageClearDefinition.ts");

const requiredMapIds = [
  "sakura-entrance",
  "sakura-shopping-street",
  "sakura-residential-area",
  "sakura-shrine",
  "sakura-bamboo-grove",
  "sakura-castle-town",
  "sakura-castle",
];

const mapIdArrayMatch = stageSource.match(/SAKURA_STAGE_MAP_IDS = \[([\s\S]*?)\] as const;/);
assert(mapIdArrayMatch, "SAKURA_STAGE_MAP_IDS must be defined as the canonical map id list.");
const definedMapIds = [...mapIdArrayMatch[1].matchAll(/"([^"]+)"/g)].map((match) => match[1]);
assert(definedMapIds.length === 7, "Sakura stage must define exactly 7 map ids.");
assert(new Set(definedMapIds).size === definedMapIds.length, "Sakura stage map ids must be unique.");
for (const mapId of requiredMapIds) {
  assert(definedMapIds.includes(mapId), `Missing Sakura stage map id: ${mapId}`);
}

assert(stageSource.includes('id: "sakura-stage"'), 'Stage id must be "sakura-stage".');
assert(stageSource.includes('initialMapId: "sakura-entrance"'), "Initial Sakura stage map must be the entrance.");
assert(stageSource.includes('displayName: "サクラステージ"'), "Sakura stage display name must be present.");
assert(stageSource.includes('camera: SAKURA_STAGE_CAMERA'), "Every Sakura stage map should use the shared camera setting.");
assert(stageSource.includes('playerSpawn: [0, 0, 8.4]'), "Sakura stage maps must define a player spawn.");
assert(stageSource.includes("colliders:"), "Sakura stage maps must define colliders.");
assert(stageSource.includes("npcs:"), "Sakura stage maps should support NPC definitions.");
assert(stageSource.includes("inspectPoints:"), "Sakura stage maps should support inspect point definitions.");
assert(!stageSource.includes("enemySymbols"), "Sakura stage definition must not add enemies in this PR.");

const expectedForwardConnections = [
  ["sakura-entrance", "sakura-shopping-street"],
  ["sakura-shopping-street", "sakura-residential-area"],
  ["sakura-residential-area", "sakura-shrine"],
  ["sakura-shrine", "sakura-bamboo-grove"],
  ["sakura-bamboo-grove", "sakura-castle-town"],
  ["sakura-castle-town", "sakura-castle"],
];

for (const [, to] of expectedForwardConnections) {
  assert(stageSource.includes(`mapId: "${to}"`), `Missing forward connection to ${to}.`);
}

for (const [from] of expectedForwardConnections) {
  assert(stageSource.includes(`mapId: "${from}"`), `Missing backward connection to ${from}.`);
}

assert(
  stageSource.includes('destination: { type: "sakura-road", mapId: "sakura-road-3"'),
  "Sakura stage entrance must be able to return to Sakura Road 3.",
);
assert(
  roadSource.includes('destination: { type: "world", destinationId: "sakura-stage" }') &&
    roadSource.includes("サクラの町へ進みますか？"),
  "Sakura Road 3 deepest exit must connect to the Sakura stage.",
);

const entranceRequiredSnippets = [
  'displayName: "サクラの町・入口"',
  'displayName: "おにぎり"',
  'displayName: "たまご寿司"',
  'displayName: "うどん"',
  'label: "宿屋"',
  'label: "木製看板"',
  'label: "ベンチ"',
  'label: "町門"',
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
  "ようこそ！",
  "この町では料理同士が",
  "宿屋です。",
  "サクラの町",
  "料理たちが",
  "サクラ街道へ続いている。",
];
for (const snippet of dialogueRequiredSnippets) {
  assert(dialogueSource.includes(snippet), `Sakura entrance dialogue is missing: ${snippet}`);
}

const shoppingRequiredSnippets = [
  'displayName: "サクラ商店街"',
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
  'displayName: "回転寿司"',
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
  'label: "団子屋"',
  'label: "お茶屋"',
  'label: "八百屋"',
  'label: "提灯"',
];
for (const snippet of shoppingRequiredSnippets) {
  assert(stageSource.includes(snippet), `Sakura shopping street is missing expected data: ${snippet}`);
}

const shoppingDialogueSnippets = [
  "今日はよく賑わっているね。",
  "おいしかった！",
  "今日は焼きたてのお団子が",
  "いい香りのお茶が",
  "新鮮な野菜が",
  "夜になると",
  "FEを見つけた！",
  "レシピを見つけた！",
  "宝箱は空っぽです。",
];
for (const snippet of shoppingDialogueSnippets) {
  assert(dialogueSource.includes(snippet), `Sakura shopping dialogue is missing: ${snippet}`);
}
assert(stageSceneSource.includes("勝負しますか？"), "StageScene must show a sparring confirmation prompt.");

const residentialBlockMatch = stageSource.match(/id: "sakura-residential-area"[\s\S]*?createSakuraStageMap\(\{\s*id: "sakura-shrine"/);
assert(residentialBlockMatch, "Sakura residential area definition block must be present.");
const residentialBlock = residentialBlockMatch[0];

const residentialRequiredSnippets = [
  'displayName: "サクラ住宅街"',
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
  'label: "井戸"',
  'label: "味噌樽"',
  'label: "醤油樽"',
  'label: "縁側"',
  'label: "フォークの農具"',
  'label: "小さな庭"',
  'mapId: "sakura-shopping-street"',
  'mapId: "sakura-shrine"',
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
  "朝から料理の腕を磨いているんだ。",
  "井戸の近くは",
  "少し手合わせをしていかない？",
  "なかなかコシのある料理だね！",
  "料理たちが毎日使っている",
  "じっくり時間をかけて",
  "香ばしい醤油の香りが",
  "ひなたぼっこをするみたい。",
  "大きなフォークが",
  "春の野菜が",
  "レシピメモ No.03を見つけた。",
];
for (const snippet of residentialDialogueSnippets) {
  assert(dialogueSource.includes(snippet), `Sakura residential dialogue is missing: ${snippet}`);
}

const shrineBlockMatch = stageSource.match(/id: "sakura-shrine"[\s\S]*?createSakuraStageMap\(\{\s*id: "sakura-bamboo-grove"/);
assert(shrineBlockMatch, "Sakura shrine definition block must be present.");
const shrineBlock = shrineBlockMatch[0];

const shrineRequiredSnippets = [
  'displayName: "サクラ神社"',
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
  'label: "手水舎"',
  'label: "絵馬"',
  'dialogueIds: ["sakura-shrine-ema-stronger", "sakura-shrine-ema-sushi", "sakura-shrine-ema-cook"]',
  'label: "鈴"',
  'label: "お賽銭箱"',
  'label: "石灯籠"',
  'label: "鳥居"',
  'label: "和傘"',
  'label: "苔"',
  'label: "御神木"',
  'label: "御神木の裏"',
  'mapId: "sakura-residential-area"',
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
  "まず一礼してから修行を始めるんだ。",
  "町のみんなの声が",
  "ここは静かな修行の場だ。",
  "いい包丁さばきだった。",
  "心もお腹も整った気がする。",
  "もっと強くなれますように。",
  "いつか特上握り寿司様みたいに",
  "毎日おいしく料理できますように。",
  "カラン……",
  "澄んだ音が町中へ響いた。",
  "今はまだ奉納できないみたい。",
  "やさしい灯りが",
  "ここから先は",
  "きれいに手入れされている。",
  "静かな時間が",
  "町のみんなを",
  "御神木の裏側にも",
  "レシピを見つけた！",
];
for (const snippet of shrineDialogueSnippets) {
  assert(dialogueSource.includes(snippet), `Sakura shrine dialogue is missing: ${snippet}`);
}

const bambooBlockMatch = stageSource.match(/id: "sakura-bamboo-grove"[\s\S]*?createSakuraStageMap\(\{\s*id: "sakura-castle-town"/);
assert(bambooBlockMatch, "Sakura bamboo grove definition block must be present.");
const bambooBlock = bambooBlockMatch[0];

const bambooRequiredSnippets = [
  'displayName: "サクラ竹林"',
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
  'id: "bamboo-friendly-egg-sushi"',
  'foodId: foodId("food_egg_sushi")',
  'id: "bamboo-vegetables-sparring"',
  'battleEncounterId: "sakura-bamboo-sparring-vegetables"',
  'postVictoryDialogueId: "sakura-bamboo-sparring-vegetables-victory"',
  'id: "bamboo-rest-branch-fe-chest"',
  'id: "bamboo-hidden-recipe-chest"',
  'label: "竹製の案内板"',
  'label: "竹筒"',
  'label: "竹かご"',
  'label: "苔の生えた石"',
  'label: "休憩所"',
  'label: "竹の隙間"',
  'label: "落ち葉"',
  'label: "隠し通路の奥"',
  'mapId: "sakura-shrine"',
  'mapId: "sakura-castle-town"',
];
for (const snippet of bambooRequiredSnippets) {
  assert(bambooBlock.includes(snippet), `Sakura bamboo grove is missing expected data: ${snippet}`);
}
assert(countMatches(bambooBlock, /id: "bamboo-friendly-vegetables"|"bamboo-friendly-egg-sushi"|"bamboo-vegetables-sparring"/g) === 3, "Sakura bamboo grove must define 3 NPCs.");
assert(countMatches(bambooBlock, /id: "bamboo-enemy-[^"]+"/g) === 6, "Sakura bamboo grove must define 6 enemies.");
assert(countMatches(bambooBlock, /id: "bamboo-enemy-vegetables-[^"]+"/g) === 2, "Sakura bamboo grove must define 2 vegetable enemies.");
assert(countMatches(bambooBlock, /id: "bamboo-enemy-udon-[^"]+"/g) === 2, "Sakura bamboo grove must define 2 udon enemies.");
assert(countMatches(bambooBlock, /id: "bamboo-enemy-fish"/g) === 1, "Sakura bamboo grove must define 1 fish enemy.");
assert(countMatches(bambooBlock, /id: "bamboo-enemy-white-rice"/g) === 1, "Sakura bamboo grove must define 1 white rice enemy.");
assert(countMatches(bambooBlock, /movement: \{ type: "stationary"/g) === 3, "Sakura bamboo grove must define 3 stationary enemies.");
assert(countMatches(bambooBlock, /movement: \{ type: "patrol"/g) === 3, "Sakura bamboo grove must define 3 patrol enemies.");
assert(countMatches(bambooBlock, /id: "bamboo-[^"]+chest"/g) === 2, "Sakura bamboo grove must define 2 chests.");

const bambooDialogueSnippets = [
  "風の音を聞いていると",
  "城下町へ続く道はひとつだよ。",
  "竹林で修行しているんだ。",
  "まっすぐ伸びる竹みたいな",
  "この先、",
  "竹の中を風が通り、",
  "採れたての食材を",
  "きれいな苔が育っている。",
  "旅の料理たちが",
  "城下町が少し見える。",
  "竹の葉が",
  "ここだけ風の流れが",
  "FEを見つけた！",
  "レシピを見つけた！",
];
for (const snippet of bambooDialogueSnippets) {
  assert(dialogueSource.includes(snippet), `Sakura bamboo dialogue is missing: ${snippet}`);
}

const castleTownBlockMatch = stageSource.match(/id: "sakura-castle-town"[\s\S]*?createSakuraStageMap\(\{\s*id: "sakura-castle"/);
assert(castleTownBlockMatch, "Sakura castle town definition block must be present.");
const castleTownBlock = castleTownBlockMatch[0];

const castleTownRequiredSnippets = [
  'displayName: "サクラ城下町"',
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
  'label: "城下町の門"',
  'label: "挑戦者受付所"',
  'label: "修行場"',
  'label: "巨大な包丁掛け"',
  'label: "長い菜箸"',
  'label: "鍋蓋"',
  'label: "米俵"',
  'label: "寿司桶"',
  'label: "城前の看板"',
  'label: "茶屋"',
  'label: "隠し通路の奥"',
  'mapId: "sakura-bamboo-grove"',
  'mapId: "sakura-castle"',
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
  "サクラ城へ挑む料理たちが、",
  "城の前まで来ると、",
  "特上握り寿司様は強いよ。",
  "最後の手合わせをしない？",
  "サクラ城でもきっと戦えるよ！",
  "ここから先は、",
  "名前が並んでいる。",
  "最後の調整をしている。",
  "立派な包丁が",
  "まるで槍のような",
  "修行では盾のように",
  "たくさん積まれている。",
  "大きな寿司桶だ。",
  "サクラ城。",
  "挑戦前にひと休みする料理で",
  "城へ吹く風が感じられる。",
  "FEを見つけた！",
  "レシピを見つけた！",
];
for (const snippet of castleTownDialogueSnippets) {
  assert(dialogueSource.includes(snippet), `Sakura castle town dialogue is missing: ${snippet}`);
}

const castleBlockMatch = stageSource.match(/id: "sakura-castle"[\s\S]*?\n\s*\]\,\n\} as const;/);
assert(castleBlockMatch, "Sakura castle definition block must be present.");
const castleBlock = castleBlockMatch[0];

const castleRequiredSnippets = [
  'displayName: "サクラ城"',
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
  'displayName: "特上たまご寿司"',
  'battleEncounterId: "sakura-castle-sparring-premium-egg-sushi"',
  'postVictoryDialogueId: "sakura-castle-sparring-premium-egg-sushi-victory"',
  'id: "castle-rest-space-fe-chest"',
  'id: "castle-scroll-side-recipe-chest"',
  'id: "boss-room"',
  'label: "王の扉"',
  'label: "最後の休憩所"',
  'label: "玉座"',
  'label: "掛け軸"',
  'label: "黄金フライパン"',
  'label: "巨大しゃもじ"',
  'label: "王の扉"',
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
assert(castleBlock.includes('label: "王の扉"'), "Sakura castle boss gate must be labeled as the royal door.");
assert(castleBlock.includes('battleEncounterId: "sakura-stage-boss-premium-sushi"'), "Sakura castle boss gate must reference the premium sushi boss encounter.");
assert(castleBlock.includes('postVictoryDialogueId: "sakura-castle-boss-door-victory"'), "Sakura castle boss gate must define a post-victory dialogue.");
assert(castleBlock.includes('stageClearDefinitionId: "sakura-stage-clear"'), "Sakura castle boss gate must reference a stage clear definition.");
assert(castleBlock.includes('label: "扉の装飾"'), "Sakura castle must keep non-boss door inspection separate from the boss gate.");

const castleDialogueSnippets = [
  "ここまで来たんだね。",
  "応援しているよ。",
  "最後の手合わせをしよう。",
  "もう十分強い。",
  "胸を張って進もう。",
  "ここで最後の準備ができそうだ。",
  "この先に",
  "特上握り寿司様がいる。",
  "王の間へ進みますか？",
  "王だけが座ることを",
  "歴代の料理王が",
  "神聖な調理器具らしい。",
  "料理王だけが",
  "大きな扉の向こうから",
  "静かな気配を感じる。",
  "FEを見つけた！",
  "レシピを見つけた！",
];
for (const snippet of castleDialogueSnippets) {
  assert(dialogueSource.includes(snippet), `Sakura castle dialogue is missing: ${snippet}`);
}
for (const snippet of [
  'id: "sakura-castle-boss-door"',
  "特上握り寿司様がいる。",
  "王の間へ進みますか？",
  'id: "sakura-castle-boss-door-victory"',
  "王の間から",
  "静かな気配が消えている。",
  "特上握り寿司との戦いに",
  "勝利した。",
]) {
  assert(dialogueSource.includes(snippet), `Sakura castle boss dialogue is missing: ${snippet}`);
}

assert(stageTypesSource.includes("export type StageDefinition"), "StageDefinition must be defined.");
assert(stageTypesSource.includes('type: "stage-map"'), "Stage exits must support map-to-map movement.");
assert(stageTypesSource.includes('type: "sakura-road"'), "Stage exits must support returning to Sakura Road.");
assert(stageTypesSource.includes("export type StageNpcDefinition"), "Stage NPC definition must be defined.");
assert(stageTypesSource.includes("export type StageInspectPointDefinition"), "Stage inspect point definition must be defined.");
assert(stageTypesSource.includes("dialogueIds?: readonly string[]"), "Stage inspect points must support random dialogue ids.");
assert(stageTypesSource.includes("battleEncounterId?: string"), "Stage inspect points must support data-driven battle encounter ids.");
assert(stageTypesSource.includes("postVictoryDialogueId?: string"), "Stage inspect points must support post-victory dialogue ids.");
assert(stageTypesSource.includes("stageClearDefinitionId?: string"), "Stage inspect points must support data-driven stage clear definition ids.");
assert(stageTypesSource.includes("export type StageDialogueDefinition"), "Stage dialogue definition must be defined.");
assert(stageTypesSource.includes("export type StageEnemyDefinition"), "Stage enemy definition must be defined.");
assert(stageTypesSource.includes("export type StageChestDefinition"), "Stage chest definition must be defined.");
assert(stageTypesSource.includes('type: "patrol"'), "Stage enemy definition must support patrol movement.");
assert(stageTypesSource.includes('type: "sway"'), "Stage illustration definition must support sway animation.");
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
  "sakura-stage-boss-premium-sushi",
]) {
  assert(encountersSource.includes(`id: "${encounterId}"`), `Missing Sakura stage encounter: ${encounterId}`);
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
assert(appSource.includes("isInteractionLocked={isMenuOpen || stageClearResult !== null}") && appSource.includes("isOpen={stageClearResult === null && isMenuOpen}"), "Stage clear screen must lock Sakura stage interaction and menu overlay.");
assert(appSource.includes("handleReturnFromStageClear") && appSource.includes("getWorldSceneRoute(result.returnDestination)"), "Stage clear return must use world navigation and the result return destination.");

assert(navigationSource.includes('"sakura-stage"'), "World navigation must include the Sakura stage destination.");
assert(appSource.includes('type: "sakura-stage"'), "app/page.tsx must include the Sakura stage game view.");
assert(appSource.includes("<SakuraStageScene"), "app/page.tsx must render SakuraStageScene.");
assert(appSource.includes("handleReturnToSakuraRoadFromStage"), "app/page.tsx must receive Sakura stage exits back to Sakura Road.");
assert(appSource.includes("SAKURA_STAGE_DEFINITION.maps.map"), "Debug menu maps must be derived from Sakura stage definition.");
assert(debugMenuSource.includes("sakuraStageMaps.map"), "WorldDebugMenu must render passed Sakura stage maps.");

console.log("Stage master validation passed.");
