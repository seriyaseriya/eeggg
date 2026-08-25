import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { installRealtimeTsLoader, repoRoot } from "./realtime-ts-loader.mjs";

installRealtimeTsLoader();
const require = createRequire(import.meta.url);

const readJson = (relativePath) =>
  JSON.parse(fs.readFileSync(path.join(repoRoot, relativePath), "utf8"));
const voiceCatalog = readJson("features/audio/data/generated/voiceCatalog.json");
const {
  getDialogueGenericVoiceSetId,
  resolveDialogueVoiceSrc,
} = require("../features/audio/logic/dialogueVoiceResolver.ts");
const {
  getFoodTownStoryEvent,
} = require("../features/food-town/logic/foodTownStory.ts");
const {
  SAKURA_STAGE_DEFINITION,
} = require("../features/sakura-stage/logic/sakuraStageDefinition.ts");

const errors = [];
const check = (condition, message) => {
  if (!condition) errors.push(message);
};

const voiceRoot = path.join(repoRoot, "public", "audio", "voices");
const dialogueRoot = path.join(voiceRoot, "dialogue", "generic");

const mp3Files = (directory) =>
  fs.existsSync(directory)
    ? fs.readdirSync(directory).filter((file) => file.toLowerCase().endsWith(".mp3")).sort((a, b) => a.localeCompare(b, "en", { numeric: true }))
    : [];

const publicSrc = (...segments) => `/${path.posix.join("audio", "voices", ...segments)}`;
const srcExists = (src) => fs.existsSync(path.join(repoRoot, "public", src.replace(/^\//, "")));

for (const setId of ["tamagou", "mob"]) {
  const directory = path.join(dialogueRoot, setId);
  check(fs.existsSync(directory), `Dialogue generic voice set is missing: ${setId}`);
  const expected = mp3Files(directory).map((file) => publicSrc("dialogue", "generic", setId, file));
  const actual = voiceCatalog.dialogue.generic[setId] ?? [];
  check(JSON.stringify(actual) === JSON.stringify(expected), `Dialogue generic voice catalog is not synced: ${setId}`);
  check(actual.length > 0, `Dialogue generic voice set has no assets: ${setId}`);
  for (const src of actual) check(srcExists(src), `Dialogue generic voice src is missing on disk: ${src}`);
}

const overlaySource = fs.readFileSync(path.join(repoRoot, "features", "dialogue", "components", "DialogueOverlay.tsx"), "utf8");
const stage2DSource = fs.readFileSync(path.join(repoRoot, "features", "stage-2d", "components", "Stage2DScene.tsx"), "utf8");
const resolverSource = fs.readFileSync(path.join(repoRoot, "features", "audio", "logic", "dialogueVoiceResolver.ts"), "utf8");
check(overlaySource.includes("playedVoiceKeysRef"), "Dialogue overlay should guard each page voice with a stable exactly-once key.");
check(overlaySource.includes("activeVoiceRef.current?.pause()"), "Dialogue overlay should stop previous voice on page change/close.");
check(overlaySource.includes("resolveDialogueVoiceSrc"), "Dialogue overlay should use the shared Dialogue Voice resolver.");
check(stage2DSource.includes("resolveDialogueVoiceSrc"), "Stage2D production dialogue panel should use the shared Dialogue Voice resolver.");
check(stage2DSource.includes("playedVoiceKeysRef"), "Stage2D production dialogue panel should guard each page voice with a stable exactly-once key.");
check(!stage2DSource.includes("[dialogue.id, page, pageIndex, stopVoice]"), "Stage2D page 0 voice effect must not depend on unstable page object identity.");
check(stage2DSource.includes("[dialogue.id, hasPage, pageSpeakerId, pageVoiceId, pageIndex, stopVoice]"), "Stage2D page 0 voice effect should depend on stable dialogue/page voice keys.");
check(stage2DSource.indexOf("activeVoiceRef.current = voice;") < stage2DSource.indexOf("playedVoiceKeys.add(voiceKey);"), "Stage2D exactly-once guard should be consumed after a voice playback object is prepared.");
check(overlaySource.indexOf("activeVoiceRef.current = voice;") < overlaySource.indexOf("playedVoiceKeys.add(voiceKey);"), "DialogueOverlay exactly-once guard should be consumed after a voice playback object is prepared.");
check(stage2DSource.includes("let didStartPlayback = false") && stage2DSource.includes("playedVoiceKeys.delete(voiceKey)"), "Stage2D page 0 voice guard should be released if cleanup happens before playback starts.");
check(overlaySource.includes("let didStartPlayback = false") && overlaySource.includes("playedVoiceKeys.delete(voiceKey)"), "DialogueOverlay page 0 voice guard should be released if cleanup happens before playback starts.");
check(resolverSource.includes('"hero-tamagou"') && resolverSource.includes('"mob"'), "Dialogue generic resolver should map Tamagou and normal NPC voices.");
check(resolverSource.includes("getDialogueExplicitVoiceSrc") && resolverSource.includes("voiceId"), "Dialogue generic resolver should prefer existing explicit voiceId assets and fallback to generic voice.");
check(!resolverSource.includes("reaction"), "Dialogue generic resolver should not add emotion/reaction selection yet.");

const motherIntro = getFoodTownStoryEvent("mother-intro");
const tamagouLine = motherIntro.lines.find((line) => line.speakerId === "hero-tamagou");
const npcLine = motherIntro.lines.find((line) => line.speakerId !== "hero-tamagou");
const sakuraMayorNpc = SAKURA_STAGE_DEFINITION.maps
  .flatMap((map) => map.npcs ?? [])
  .find((npc) => npc.id === "sakura-town-mayor");
const sakuraOtherNpc = SAKURA_STAGE_DEFINITION.maps
  .flatMap((map) => map.npcs ?? [])
  .find((npc) => npc.id !== "sakura-town-mayor" && npc.dialogueId);
check(tamagouLine !== undefined && getDialogueGenericVoiceSetId(tamagouLine.speakerId) === "tamagou", "Food Town Tamagou dialogue speaker should resolve to tamagou Generic Voice.");
check(npcLine !== undefined && getDialogueGenericVoiceSetId(npcLine.speakerId) === "mob", "Food Town normal NPC dialogue speaker should resolve to mob Generic Voice.");
check(sakuraMayorNpc !== undefined && getDialogueGenericVoiceSetId(sakuraMayorNpc.id) === "mob", "Sakura mayor map NPC id should resolve to mob Generic Voice.");
check(sakuraOtherNpc !== undefined && getDialogueGenericVoiceSetId(sakuraOtherNpc.id) === "mob", "Sakura non-mayor map NPC id should resolve to mob Generic Voice.");
check(getDialogueGenericVoiceSetId("narrator") === undefined, "Narrator/system dialogue should not resolve a Generic Voice set.");
check(resolveDialogueVoiceSrc({ speakerId: "hero-tamagou", random: () => 0 }) === voiceCatalog.dialogue.generic.tamagou[0], "Tamagou Generic Voice should resolve from catalog.");
check(resolveDialogueVoiceSrc({ speakerId: npcLine?.speakerId, random: () => 0 }) === voiceCatalog.dialogue.generic.mob[0], "NPC Generic Voice should resolve from catalog.");
check(resolveDialogueVoiceSrc({ speakerId: sakuraMayorNpc?.id, random: () => 0 }) === voiceCatalog.dialogue.generic.mob[0], "Sakura mayor runtime speaker id should reach mob Generic Voice assets.");
check(resolveDialogueVoiceSrc({ speakerId: sakuraOtherNpc?.id, random: () => 0 }) === voiceCatalog.dialogue.generic.mob[0], "Sakura map NPC runtime speaker id should reach mob Generic Voice assets.");
check(resolveDialogueVoiceSrc({ speakerId: "hero-tamagou", voiceId: "missing-dialogue-voice", random: () => 0 }) === voiceCatalog.dialogue.generic.tamagou[0], "Missing explicit voiceId should fallback to Generic Voice.");
check(resolveDialogueVoiceSrc({ speakerId: sakuraMayorNpc?.id, voiceId: "missing-dialogue-voice", random: () => 0 }) === voiceCatalog.dialogue.generic.mob[0], "Missing explicit voiceId on NPC page should fallback to mob Generic Voice.");
check(resolveDialogueVoiceSrc({ speakerId: "narrator", voiceId: "missing-dialogue-voice", random: () => 0 }) === undefined, "Missing explicit narrator voice should stay silent.");
check(resolveDialogueVoiceSrc({ speakerId: "hero-tamagou", voiceId: "opening-narration-01", random: () => 0 }) === voiceCatalog.dialogue.explicit["opening-narration-01"], "Existing explicit voiceId should be preferred over Generic Voice.");

if (errors.length > 0) {
  console.error("Dialogue voice validation failed:");
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}

console.log("Dialogue voice validation passed.");
console.log(JSON.stringify({
  tamagouGeneric: voiceCatalog.dialogue.generic.tamagou.length,
  mobGeneric: voiceCatalog.dialogue.generic.mob.length,
}, null, 2));
