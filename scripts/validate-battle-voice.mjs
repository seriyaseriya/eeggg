import fs from "node:fs";
import path from "node:path";
import { repoRoot } from "./realtime-ts-loader.mjs";

const readJson = (relativePath) =>
  JSON.parse(fs.readFileSync(path.join(repoRoot, relativePath), "utf8"));
const voiceCatalog = readJson("features/audio/data/generated/voiceCatalog.json");
const commonSkills = readJson("features/skills/data/generated/commonSkills.json");

const errors = [];
const check = (condition, message) => {
  if (!condition) errors.push(message);
};

const voiceRoot = path.join(repoRoot, "public", "audio", "voices");
const skillVoiceRoot = path.join(voiceRoot, "battle", "skills");
const genericRoot = path.join(voiceRoot, "battle", "generic");

const mp3Files = (directory) =>
  fs.existsSync(directory)
    ? fs.readdirSync(directory).filter((file) => file.toLowerCase().endsWith(".mp3")).sort((a, b) => a.localeCompare(b, "en", { numeric: true }))
    : [];

const publicSrc = (...segments) => `/${path.posix.join("audio", "voices", ...segments)}`;
const eventKind = (file) => file.replace(/\.mp3$/i, "").replace(/-\d+$/u, "");

const srcExists = (src) => fs.existsSync(path.join(repoRoot, "public", src.replace(/^\//, "")));
const duplicateValues = (values) => {
  const seen = new Set();
  const duplicates = new Set();
  for (const value of values) {
    if (seen.has(value)) duplicates.add(value);
    seen.add(value);
  }
  return [...duplicates];
};

check(fs.existsSync(skillVoiceRoot), "Battle skill voice root is missing.");
check(fs.existsSync(genericRoot), "Battle generic voice root is missing.");

const skillFiles = mp3Files(skillVoiceRoot);
const diskSkillMap = Object.fromEntries(skillFiles.map((file) => [file.replace(/\.mp3$/i, ""), publicSrc("battle", "skills", file)]));
const catalogSkillIds = Object.keys(voiceCatalog.battle.skills).sort();
check(JSON.stringify(catalogSkillIds) === JSON.stringify(Object.keys(diskSkillMap).sort()), "Battle skill voice catalog is not synced with filesystem.");
for (const [skillId, src] of Object.entries(voiceCatalog.battle.skills)) {
  check(src === diskSkillMap[skillId], `Skill voice src mismatch: ${skillId}`);
  check(srcExists(src), `Skill voice src is missing on disk: ${skillId} ${src}`);
}
check(duplicateValues(Object.values(voiceCatalog.battle.skills)).length === 0, "Duplicate Battle skill voice src detected.");

const formalSkillsById = new Map(commonSkills.skills.map((skill) => [skill.id, skill]));
const requiredSkillIds = commonSkills.skills
  .filter((skill) => skill.skillType === "active" && (skill.tier === "basic" || skill.tier === "popular"))
  .map((skill) => skill.id)
  .sort();
const missingRequired = requiredSkillIds.filter((skillId) => !voiceCatalog.battle.skills[skillId]);
const extraSkillIds = catalogSkillIds.filter((skillId) => {
  const skill = formalSkillsById.get(skillId);
  return !skill || skill.skillType !== "active" || (skill.tier !== "basic" && skill.tier !== "popular");
});
const passiveVoiceIds = catalogSkillIds.filter((skillId) => formalSkillsById.get(skillId)?.skillType === "passive");

check(missingRequired.length === 0, `Missing basic/popular Common Active skill voices: ${missingRequired.join(", ")}`);
check(extraSkillIds.length === 0, `Battle skill voices include non-target skill ids: ${extraSkillIds.join(", ")}`);
check(passiveVoiceIds.length === 0, `Passive skills must not have Skill Voice targets: ${passiveVoiceIds.join(", ")}`);

for (const setId of ["tamagou", "basic", "boss"]) {
  const directory = path.join(genericRoot, setId);
  check(fs.existsSync(directory), `Battle generic voice set is missing: ${setId}`);
  const expectedByEvent = {};
  for (const file of mp3Files(directory)) {
    const kind = eventKind(file);
    expectedByEvent[kind] ??= [];
    expectedByEvent[kind].push(publicSrc("battle", "generic", setId, file));
  }
  const actualByEvent = voiceCatalog.battle.generic[setId] ?? {};
  check(JSON.stringify(actualByEvent) === JSON.stringify(expectedByEvent), `Battle generic voice catalog is not synced: ${setId}`);
  for (const srcs of Object.values(actualByEvent)) {
    for (const src of srcs) check(srcExists(src), `Battle generic voice src is missing on disk: ${src}`);
  }
}

const resolverSource = fs.readFileSync(path.join(repoRoot, "features", "audio", "logic", "battleVoiceResolver.ts"), "utf8");
const screenSource = fs.readFileSync(path.join(repoRoot, "features", "battle-realtime", "components", "RealtimeProductionBattleScreen.tsx"), "utf8");
const logicAudioRefs = fs.readdirSync(path.join(repoRoot, "features", "battle-realtime", "logic"))
  .filter((file) => file.endsWith(".ts"))
  .filter((file) => /VoicePlayer|battleVoice|audio\/voices|new Audio/.test(fs.readFileSync(path.join(repoRoot, "features", "battle-realtime", "logic", file), "utf8")));

check(resolverSource.includes("battleGenericAttackVoiceChance"), "Battle generic attack voice chance should be centralized.");
check(fs.readFileSync(path.join(repoRoot, "features", "audio", "data", "voiceSettings.ts"), "utf8").includes("battleVoiceMasterVolume = 0.5"), "Battle Voice master volume should be centralized at 0.5.");
check(fs.readFileSync(path.join(repoRoot, "features", "audio", "data", "voiceSettings.ts"), "utf8").includes("battleGenericAttackVoiceChance = 0.5"), "Battle normal attack generic voice chance should be 0.5.");
check(resolverSource.includes("getCommonSkillVoiceSrc(event.moveId)") && !resolverSource.includes("common_001"), "Skill Voice should resolve by skillId catalog without manual bindings.");
check(resolverSource.includes('combatant.isHero') && resolverSource.includes('foodRank === "basic"'), "Battle generic voice should use combatant metadata.");
check(screenSource.includes("voiceRngRef") && screenSource.includes("battleVoiceCooldownsRef"), "Production battle should use presentation Voice RNG and cooldown state.");
check(screenSource.includes("<VoicePlayer cue={battleVoiceCue} masterVolume={battleVoiceMasterVolume} />"), "Production battle should render VoicePlayer with Battle Voice master volume.");
check(logicAudioRefs.length === 0, `Realtime battle logic must not play voice audio: ${logicAudioRefs.join(", ")}`);

if (errors.length > 0) {
  console.error("Battle voice validation failed:");
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}

console.log("Battle voice validation passed.");
console.log(JSON.stringify({
  battleGenericSets: Object.keys(voiceCatalog.battle.generic).length,
  skillVoiceAssets: catalogSkillIds.length,
  requiredBasicPopularActive: requiredSkillIds.length,
  missingRequired: missingRequired.length,
  passiveVoiceTargets: passiveVoiceIds.length,
}, null, 2));
