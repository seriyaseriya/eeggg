import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { installRealtimeTsLoader, repoRoot } from "./realtime-ts-loader.mjs";

installRealtimeTsLoader();
const require = createRequire(import.meta.url);

const {
  AUDIO_SETTINGS_MAX_PERCENT,
  AUDIO_SETTINGS_MIN_PERCENT,
  AUDIO_SETTINGS_STEP_PERCENT,
  AUDIO_SETTINGS_STORAGE_KEY,
  defaultAudioSettings,
  getAudioChannelMultiplier,
  sanitizeAudioSettings,
} = require("../features/audio/logic/audioSettings.ts");
const {
  battleSeMasterGain,
} = require("../features/audio/data/battleSeDefinitions.ts");
const {
  battleGenericAttackVoiceChance,
  battleVoiceMasterVolume,
} = require("../features/audio/data/voiceSettings.ts");

const errors = [];
const check = (condition, message) => {
  if (!condition) errors.push(message);
};
const readSource = (relativePath) => fs.readFileSync(path.join(repoRoot, relativePath), "utf8");

check(AUDIO_SETTINGS_STORAGE_KEY === "tamagou.audio-settings", "Audio settings should use the dedicated localStorage key.");
check(AUDIO_SETTINGS_MIN_PERCENT === 0, "Audio settings min should be 0%.");
check(AUDIO_SETTINGS_MAX_PERCENT === 150, "Audio settings max should be 150%.");
check(AUDIO_SETTINGS_STEP_PERCENT === 5, "Audio settings step should be 5%.");
check(defaultAudioSettings.bgmVolumePercent === 100, "Default BGM volume should be 100%.");
check(defaultAudioSettings.seVolumePercent === 100, "Default SE volume should be 100%.");
check(defaultAudioSettings.voiceVolumePercent === 100, "Default Voice volume should be 100%.");

const sanitized = sanitizeAudioSettings({
  bgmVolumePercent: -50,
  seVolumePercent: 178,
  voiceVolumePercent: Number.NaN,
});
check(sanitized.bgmVolumePercent === 0, "Invalid persisted BGM values should clamp to 0%.");
check(sanitized.seVolumePercent === 150, "Invalid persisted SE values should clamp to 150%.");
check(sanitized.voiceVolumePercent === 100, "Invalid persisted Voice values should fallback to 100%.");

check(getAudioChannelMultiplier({ bgmVolumePercent: 0, seVolumePercent: 100, voiceVolumePercent: 150 }, "bgm") === 0, "BGM 0% should map to mute.");
check(getAudioChannelMultiplier({ bgmVolumePercent: 100, seVolumePercent: 100, voiceVolumePercent: 100 }, "se") === 1, "SE 100% should preserve existing mix.");
check(getAudioChannelMultiplier({ bgmVolumePercent: 100, seVolumePercent: 100, voiceVolumePercent: 150 }, "voice") === 1.5, "Voice 150% should map to 1.5x.");

const bgmControllerSource = readSource("features/audio/components/BgmController.tsx");
const battleSePlayerSource = readSource("features/audio/components/BattleSePlayer.tsx");
const battleResultSePlayerSource = readSource("features/audio/components/BattleResultSePlayer.tsx");
const voicePlayerSource = readSource("features/audio/components/VoicePlayer.tsx");
const dialogueOverlaySource = readSource("features/dialogue/components/DialogueOverlay.tsx");
const stage2DSource = readSource("features/stage-2d/components/Stage2DScene.tsx");
const openingSource = readSource("features/presentation/components/OpeningPresentation.tsx");
const titleSeSource = readSource("features/title/hooks/useTitleSoundEffects.ts");
const audioOptionsPanelSource = readSource("features/audio/components/AudioOptionsPanel.tsx");
const menuPageSource = readSource("features/menu/components/MenuPage.tsx");
const titleDialogsSource = readSource("features/title/components/TitleDialogs.tsx");

check(bgmControllerSource.includes('useAudioChannelMultiplier("bgm")'), "BGM controller should read the user BGM multiplier.");
check(battleSePlayerSource.includes('useAudioChannelMultiplier("se")'), "Battle SE player should read the user SE multiplier.");
check(battleSePlayerSource.includes("battleSeMasterGain * userSeVolumeMultiplier"), "Battle SE gain should be existing master gain times user multiplier.");
check(battleResultSePlayerSource.includes('useAudioChannelMultiplier("se")'), "Battle Result SE should read the user SE multiplier.");
check(battleResultSePlayerSource.includes("battleSeMasterGain * userSeVolumeMultiplier"), "Battle Result SE gain should be existing master gain times user multiplier.");
check(titleSeSource.includes('useAudioChannelMultiplier("se")'), "Title/UI SE should read the user SE multiplier.");
check(voicePlayerSource.includes('useAudioChannelMultiplier("voice")'), "VoicePlayer should read the user Voice multiplier.");
check(dialogueOverlaySource.includes('useAudioChannelMultiplier("voice")'), "DialogueOverlay should read the user Voice multiplier.");
check(stage2DSource.includes('useAudioChannelMultiplier("voice")'), "Stage2D dialogue voice should read the user Voice multiplier.");
check(openingSource.includes('useAudioChannelMultiplier("voice")'), "Opening voice should read the user Voice multiplier.");
check(voicePlayerSource.includes("connectAudioElementGain") && dialogueOverlaySource.includes("connectAudioElementGain"), "Voice playback should use a GainNode path for >100% settings.");
check(audioOptionsPanelSource.includes('max={AUDIO_SETTINGS_MAX_PERCENT}') && audioOptionsPanelSource.includes('step={AUDIO_SETTINGS_STEP_PERCENT}'), "Audio options UI should use the centralized slider range.");
check(menuPageSource.includes("<AudioOptionsPanel />") && menuPageSource.includes('tab.id === "options"'), "Menu options page should render AudioOptionsPanel.");
check(titleDialogsSource.includes("<AudioOptionsPanel />"), "Title options dialog should render AudioOptionsPanel.");

check(Math.abs(battleSeMasterGain - 2.55) < 0.0001, "battleSeMasterGain must remain 2.55.");
check(Math.abs(battleVoiceMasterVolume - 0.5) < 0.0001, "battleVoiceMasterVolume must remain 0.5.");
check(Math.abs(battleGenericAttackVoiceChance - 0.5) < 0.0001, "battleGenericAttackVoiceChance must remain 0.5.");

if (errors.length > 0) {
  console.error("Audio settings validation failed:");
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}

console.log("Audio settings validation passed.");
