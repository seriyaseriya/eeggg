"use client";

import { useCallback, useEffect, useRef } from "react";
import { getMenuSeDefinition, type MenuSeId } from "@/features/audio/data/menuSeDefinitions";
import { useAudioChannelMultiplier } from "@/features/audio/hooks/useAudioSettings";
import { clampAudioElementVolume, connectAudioElementGain, createAudioContext, type AudioElementGainConnection } from "@/features/audio/logic/audioElementGain";

type CachedMenuSound = {
  audio: HTMLAudioElement;
  gain: AudioElementGainConnection;
};

export const useMenuSoundEffects = () => {
  const userSeVolumeMultiplier = useAudioChannelMultiplier("se");
  const audioContextRef = useRef<AudioContext | undefined>(undefined);
  const cacheRef = useRef(new Map<MenuSeId, CachedMenuSound>());

  useEffect(
    () => () => {
      for (const cached of cacheRef.current.values()) {
        cached.audio.pause();
        cached.audio.src = "";
      }
      cacheRef.current.clear();
      void audioContextRef.current?.close();
      audioContextRef.current = undefined;
    },
    [],
  );

  return useCallback(
    (id: MenuSeId) => {
      const definition = getMenuSeDefinition(id);
      if (!definition) return;
      audioContextRef.current ??= createAudioContext();
      let cached = cacheRef.current.get(id);
      if (!cached) {
        const audio = new Audio(definition.src);
        audio.preload = "auto";
        const gain = connectAudioElementGain(audio, audioContextRef.current, userSeVolumeMultiplier);
        audio.addEventListener("error", () => cacheRef.current.delete(id), { once: true });
        cached = { audio, gain };
        cacheRef.current.set(id, cached);
      }
      if (audioContextRef.current) {
        cached.audio.volume = clampAudioElementVolume(definition.volume);
        cached.gain.setGain(userSeVolumeMultiplier);
      } else {
        cached.audio.volume = clampAudioElementVolume(definition.volume * userSeVolumeMultiplier);
      }
      cached.audio.currentTime = 0;
      cached.audio.play().catch(() => undefined);
    },
    [userSeVolumeMultiplier],
  );
};
