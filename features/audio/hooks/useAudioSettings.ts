"use client";

import { useSyncExternalStore } from "react";
import {
  getAudioChannelMultiplier,
  getClientAudioSettingsSnapshot,
  getServerAudioSettingsSnapshot,
  subscribeAudioSettings,
  updateAudioSettings,
  type AudioChannel,
  type AudioSettings,
} from "@/features/audio/logic/audioSettings";

export const useAudioSettings = (): AudioSettings =>
  useSyncExternalStore(subscribeAudioSettings, getClientAudioSettingsSnapshot, getServerAudioSettingsSnapshot);

export const useAudioChannelMultiplier = (channel: AudioChannel): number =>
  getAudioChannelMultiplier(useAudioSettings(), channel);

export { updateAudioSettings };
