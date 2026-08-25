export type AudioSettings = {
  bgmVolumePercent: number;
  seVolumePercent: number;
  voiceVolumePercent: number;
};

export type AudioChannel = "bgm" | "se" | "voice";

export const AUDIO_SETTINGS_STORAGE_KEY = "tamagou.audio-settings";
export const AUDIO_SETTINGS_MIN_PERCENT = 0;
export const AUDIO_SETTINGS_MAX_PERCENT = 150;
export const AUDIO_SETTINGS_STEP_PERCENT = 5;

export const defaultAudioSettings: AudioSettings = {
  bgmVolumePercent: 100,
  seVolumePercent: 100,
  voiceVolumePercent: 100,
};

const clampPercent = (value: unknown): number => {
  const numericValue = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(numericValue)) return 100;
  return Math.max(
    AUDIO_SETTINGS_MIN_PERCENT,
    Math.min(AUDIO_SETTINGS_MAX_PERCENT, Math.round(numericValue / AUDIO_SETTINGS_STEP_PERCENT) * AUDIO_SETTINGS_STEP_PERCENT),
  );
};

export const sanitizeAudioSettings = (value: Partial<AudioSettings> | null | undefined): AudioSettings => ({
  bgmVolumePercent: clampPercent(value?.bgmVolumePercent ?? defaultAudioSettings.bgmVolumePercent),
  seVolumePercent: clampPercent(value?.seVolumePercent ?? defaultAudioSettings.seVolumePercent),
  voiceVolumePercent: clampPercent(value?.voiceVolumePercent ?? defaultAudioSettings.voiceVolumePercent),
});

export const getAudioChannelMultiplier = (settings: AudioSettings, channel: AudioChannel): number => {
  const percentage =
    channel === "bgm"
      ? settings.bgmVolumePercent
      : channel === "se"
        ? settings.seVolumePercent
        : settings.voiceVolumePercent;
  return percentage / 100;
};

const readStoredAudioSettings = (): AudioSettings => {
  if (typeof window === "undefined") return defaultAudioSettings;
  try {
    const rawValue = window.localStorage.getItem(AUDIO_SETTINGS_STORAGE_KEY);
    if (!rawValue) return defaultAudioSettings;
    return sanitizeAudioSettings(JSON.parse(rawValue));
  } catch {
    return defaultAudioSettings;
  }
};

let cachedAudioSettings: AudioSettings = defaultAudioSettings;
let didLoadClientAudioSettings = false;
const listeners = new Set<() => void>();

const notifyAudioSettingsListeners = () => {
  for (const listener of listeners) listener();
};

export const getClientAudioSettingsSnapshot = (): AudioSettings => {
  if (typeof window === "undefined") return defaultAudioSettings;
  if (!didLoadClientAudioSettings) {
    cachedAudioSettings = readStoredAudioSettings();
    didLoadClientAudioSettings = true;
  }
  return cachedAudioSettings;
};

export const getServerAudioSettingsSnapshot = (): AudioSettings => defaultAudioSettings;

export const subscribeAudioSettings = (listener: () => void): (() => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const saveAudioSettings = (nextSettings: AudioSettings) => {
  const sanitized = sanitizeAudioSettings(nextSettings);
  cachedAudioSettings = sanitized;
  didLoadClientAudioSettings = true;
  if (typeof window !== "undefined") {
    window.localStorage.setItem(AUDIO_SETTINGS_STORAGE_KEY, JSON.stringify(sanitized));
  }
  notifyAudioSettingsListeners();
  return sanitized;
};

export const updateAudioSettings = (patch: Partial<AudioSettings>): AudioSettings =>
  saveAudioSettings(sanitizeAudioSettings({ ...getClientAudioSettingsSnapshot(), ...patch }));
