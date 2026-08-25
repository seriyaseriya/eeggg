import fs from "node:fs";
import path from "node:path";

const repoRoot = process.cwd();
const read = (file) => fs.readFileSync(path.join(repoRoot, file), "utf8");
const data = read("features/adventure-diary/data/adventureDiaryEntries.ts");
const logic = read("features/adventure-diary/logic/adventureDiary.ts");
const component = read("features/adventure-diary/components/AdventureDiaryPage.tsx");
const saveTypes = read("features/save/types.ts");
const serialization = read("features/save/logic/playerSaveSerialization.ts");
const normalCooking = read("features/save/logic/applyNormalCooking.ts");
const miracleCooking = read("features/save/logic/applyMiracleCookingResult.ts");

const requiredIds = [
  "chapter1_departure",
  "chapter1_sakura_road_arrival",
  "chapter1_conveyor_sushi_defeated",
  "chapter1_sakura_town_arrival",
  "chapter1_three_sushi_collected",
  "chapter1_premium_sushi_defeated",
  "first_normal_cooking",
  "first_miracle_cooking",
];

const checks = requiredIds.map((id) => [data.includes(id) && logic.includes(id), `Missing diary entry id: ${id}`]);
checks.push([component.includes("AdventureDiaryPage") && component.includes('scrollIntoView({ block: "nearest" })'), "Diary UI should render and auto-scroll."]);
checks.push([saveTypes.includes("adventureDiaryProgress") && serialization.includes("createInitialAdventureDiaryProgress"), "Diary progress should be backward-compatible in save data."]);
checks.push([normalCooking.includes("first_normal_cooking") && miracleCooking.includes("first_miracle_cooking"), "Cooking achievements should unlock on successful save mutation."]);
checks.push([logic.includes("deriveAdventureDiaryProgressFromSave") && logic.includes("storyProgress.flags"), "Story entries should derive from existing save/story sources."]);

const failed = checks.filter(([condition]) => !condition);
if (failed.length > 0) {
  console.error("Adventure diary validation failed:");
  for (const [, message] of failed) console.error(`- ${message}`);
  process.exit(1);
}

console.log("Adventure diary validation passed.");
