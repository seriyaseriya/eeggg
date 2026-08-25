"use client";

import { useCallback, useEffect, useRef } from "react";
import { useAudioChannelMultiplier } from "@/features/audio/hooks/useAudioSettings";
import {
  clampAudioElementVolume,
  connectAudioElementGain,
  createAudioContext,
  type AudioElementGainConnection,
} from "@/features/audio/logic/audioElementGain";
import {
  getCookingSoundEffectDefinition,
  type CookingSoundEffectId,
} from "@/features/cooking/data/cookingSoundEffects";

type CachedCookingSound = {
  audio: HTMLAudioElement;
  gain: AudioElementGainConnection;
};

export const useCookingSoundEffects = () => {
  const userSeVolumeMultiplier = useAudioChannelMultiplier("se");
  const audioContextRef = useRef<AudioContext | undefined>(undefined);
  const audioCacheRef = useRef(new Map<CookingSoundEffectId, CachedCookingSound>());

  useEffect(
    () => () => {
      for (const cached of audioCacheRef.current.values()) {
        cached.audio.pause();
        cached.gain.disconnect();
      }
      audioCacheRef.current.clear();
      void audioContextRef.current?.close();
      audioContextRef.current = undefined;
    },
    [],
  );

  return useCallback(
    (effectId: CookingSoundEffectId) => {
      if (typeof window === "undefined") return;

      const definition = getCookingSoundEffectDefinition(effectId);
      if (!definition) return;

      audioContextRef.current ??= createAudioContext();
      let cached = audioCacheRef.current.get(effectId);

      if (!cached) {
        const audio = new Audio(definition.src);
        audio.preload = "auto";
        const gain = connectAudioElementGain(audio, audioContextRef.current, userSeVolumeMultiplier);
        audio.addEventListener(
          "error",
          () => {
            gain.disconnect();
            audioCacheRef.current.delete(effectId);
          },
          { once: true },
        );
        cached = { audio, gain };
        audioCacheRef.current.set(effectId, cached);
      }

      cached.audio.volume = clampAudioElementVolume(definition.volume);
      cached.gain.setGain(userSeVolumeMultiplier);
      cached.audio.currentTime = 0;
      cached.audio.play().catch(() => {
        // Cooking SE files are optional; missing files must not block cooking.
      });
    },
    [userSeVolumeMultiplier],
  );
};
