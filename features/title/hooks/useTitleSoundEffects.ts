"use client";

import { useCallback, useRef } from "react";
import { useAudioChannelMultiplier } from "@/features/audio/hooks/useAudioSettings";
import { clampAudioElementVolume } from "@/features/audio/logic/audioElementGain";
import {
  getTitleSoundEffectDefinition,
  type TitleSoundEffectId,
} from "@/features/title/data/titleSoundEffects";

export const useTitleSoundEffects = () => {
  const userSeVolumeMultiplier = useAudioChannelMultiplier("se");
  const audioCacheRef = useRef(new Map<TitleSoundEffectId, HTMLAudioElement>());

  return useCallback((effectId: TitleSoundEffectId) => {
    if (typeof window === "undefined") return;

    const definition = getTitleSoundEffectDefinition(effectId);
    let audioElement = audioCacheRef.current.get(effectId);

    if (!audioElement) {
      audioElement = new Audio(definition.src);
      audioElement.preload = "auto";
      audioElement.addEventListener("error", () => {
        audioCacheRef.current.delete(effectId);
      }, { once: true });
      audioCacheRef.current.set(effectId, audioElement);
    }

    audioElement.volume = clampAudioElementVolume(definition.volume * userSeVolumeMultiplier);
    audioElement.currentTime = 0;
    audioElement.play().catch(() => {
      // Missing files or autoplay restrictions should not block the title screen.
    });
  }, [userSeVolumeMultiplier]);
};
