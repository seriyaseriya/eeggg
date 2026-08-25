import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const voiceRoot = path.join(repoRoot, "public", "audio", "voices");
const outputPath = path.join(repoRoot, "features", "audio", "data", "generated", "voiceCatalog.json");

const mp3Files = (directory) => {
  if (!fs.existsSync(directory)) return [];
  return fs.readdirSync(directory, { withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.toLowerCase().endsWith(".mp3"))
    .map((entry) => entry.name)
    .sort((a, b) => a.localeCompare(b, "en", { numeric: true }));
};

const toPublicSrc = (...segments) =>
  `/${path.posix.join("audio", "voices", ...segments).replaceAll("\\", "/")}`;

const eventKindFromFile = (fileName) =>
  fileName
    .replace(/\.mp3$/i, "")
    .replace(/-\d+$/u, "");

const collectGenericSet = (setName) => {
  const setRoot = path.join(voiceRoot, "battle", "generic", setName);
  const byEvent = {};
  for (const fileName of mp3Files(setRoot)) {
    const eventKind = eventKindFromFile(fileName);
    byEvent[eventKind] ??= [];
    byEvent[eventKind].push(toPublicSrc("battle", "generic", setName, fileName));
  }
  return byEvent;
};

const collectDialogueSet = (setName) =>
  mp3Files(path.join(voiceRoot, "dialogue", "generic", setName))
    .map((fileName) => toPublicSrc("dialogue", "generic", setName, fileName));

const collectExplicitDialogueVoices = () => {
  const result = {};
  for (const fileName of mp3Files(voiceRoot)) {
    const voiceId = fileName.replace(/\.mp3$/i, "");
    result[voiceId] = toPublicSrc(fileName);
  }
  return result;
};

const collectSkillVoices = () => {
  const result = {};
  for (const fileName of mp3Files(path.join(voiceRoot, "battle", "skills"))) {
    const skillId = fileName.replace(/\.mp3$/i, "");
    result[skillId] = toPublicSrc("battle", "skills", fileName);
  }
  return result;
};

const catalog = {
  generatedAt: new Date(0).toISOString(),
  sourceRoot: "public/audio/voices",
  battle: {
    generic: {
      tamagou: collectGenericSet("tamagou"),
      basic: collectGenericSet("basic"),
      boss: collectGenericSet("boss"),
    },
    skills: collectSkillVoices(),
  },
  dialogue: {
    explicit: collectExplicitDialogueVoices(),
    generic: {
      tamagou: collectDialogueSet("tamagou"),
      mob: collectDialogueSet("mob"),
    },
  },
};

fs.mkdirSync(path.dirname(outputPath), { recursive: true });
fs.writeFileSync(outputPath, `${JSON.stringify(catalog, null, 2)}\n`);

const skillVoiceCount = Object.keys(catalog.battle.skills).length;
const battleGenericCount = Object.values(catalog.battle.generic)
  .flatMap((set) => Object.values(set).flat())
  .length;
const dialogueGenericCount = Object.values(catalog.dialogue.generic).flat().length;
const dialogueExplicitCount = Object.keys(catalog.dialogue.explicit).length;

console.log("Voice catalog generated.");
console.log(JSON.stringify({
  output: path.relative(repoRoot, outputPath),
  battleGeneric: battleGenericCount,
  skillVoices: skillVoiceCount,
  dialogueExplicit: dialogueExplicitCount,
  dialogueGeneric: dialogueGenericCount,
}, null, 2));
