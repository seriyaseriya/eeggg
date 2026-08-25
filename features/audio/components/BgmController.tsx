"use client";

import { useEffect, useRef } from "react";
import { getBgmDefinition } from "@/features/audio/data/bgmDefinitions";
import { useAudioChannelMultiplier } from "@/features/audio/hooks/useAudioSettings";
import type { BgmId } from "@/features/audio/logic/bgmTypes";

export type BgmControllerProps = {
  bgmId: BgmId | null;
  fadeDurationMs?: number;
  masterVolume?: number;
  muted?: boolean;
};

const DEFAULT_MASTER_VOLUME = 1;
const fadeStepMs = 50;
const DEFAULT_FADE_DURATION_MS = 350;

const clampVolume = (volume: number) => Math.min(1, Math.max(0, volume));

export const BgmController = ({
  bgmId,
  fadeDurationMs = DEFAULT_FADE_DURATION_MS,
  masterVolume = DEFAULT_MASTER_VOLUME,
  muted = false,
}: BgmControllerProps) => {
  const userBgmVolumeMultiplier = useAudioChannelMultiplier("bgm");
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const currentBgmIdRef = useRef<BgmId | null>(null);
  const pendingPlayRef = useRef(false);
  const fadeTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const playbackGenerationRef = useRef(0);
  const effectiveMasterVolume = muted ? 0 : clampVolume(masterVolume * userBgmVolumeMultiplier);

  useEffect(() => {
    if (audioRef.current) return;

    const audioElement = new Audio();
    audioElement.preload = "auto";
    audioElement.addEventListener("error", () => {
      pendingPlayRef.current = false;
    });
    audioRef.current = audioElement;

    return () => {
      playbackGenerationRef.current += 1;
      if (fadeTimerRef.current) {
        clearInterval(fadeTimerRef.current);
        fadeTimerRef.current = null;
      }
      audioElement.pause();
      audioElement.src = "";
      audioRef.current = null;
      currentBgmIdRef.current = null;
      pendingPlayRef.current = false;
    };
  }, []);

  useEffect(() => {
    const audioElement = audioRef.current;
    if (!audioElement) return;
    const generation = playbackGenerationRef.current + 1;
    playbackGenerationRef.current = generation;

    const isCurrentGeneration = () => playbackGenerationRef.current === generation;

    const clearFadeTimer = () => {
      if (!fadeTimerRef.current) return;
      clearInterval(fadeTimerRef.current);
      fadeTimerRef.current = null;
    };

    const fadeToVolume = (targetVolume: number) => {
      clearFadeTimer();
      const startVolume = audioElement.volume;
      const steps = Math.max(1, Math.round(fadeDurationMs / fadeStepMs));
      let currentStep = 0;

      fadeTimerRef.current = setInterval(() => {
        currentStep += 1;
        const progress = Math.min(1, currentStep / steps);
        audioElement.volume = clampVolume(startVolume + (targetVolume - startVolume) * progress);
        if (progress >= 1) {
          clearFadeTimer();
        }
      }, fadeStepMs);
    };

    const startBgm = (nextBgmId: BgmId) => {
      if (!isCurrentGeneration()) return;
      const definition = getBgmDefinition(nextBgmId);
      const targetVolume = clampVolume(definition.volume * effectiveMasterVolume);
      audioElement.pause();
      audioElement.currentTime = 0;
      audioElement.src = definition.src;
      audioElement.loop = definition.loop;
      audioElement.volume = 0;
      currentBgmIdRef.current = nextBgmId;

      if (targetVolume > 0) {
        const playPromise = audioElement.play();
        pendingPlayRef.current = true;
        playPromise
          .then(() => {
            pendingPlayRef.current = false;
          })
          .catch(() => {
            pendingPlayRef.current = true;
          });
        fadeToVolume(targetVolume);
      } else {
        pendingPlayRef.current = false;
      }
    };

    const fadeOutCurrent = (onComplete: () => void) => {
      clearFadeTimer();
      const startVolume = audioElement.volume;
      const steps = Math.max(1, Math.round(fadeDurationMs / fadeStepMs));
      let currentStep = 0;

      if (startVolume <= 0 || audioElement.paused) {
        if (isCurrentGeneration()) onComplete();
        return;
      }

      fadeTimerRef.current = setInterval(() => {
        currentStep += 1;
        const progress = Math.min(1, currentStep / steps);
        audioElement.volume = clampVolume(startVolume * (1 - progress));
        if (progress >= 1) {
          clearFadeTimer();
          if (isCurrentGeneration()) onComplete();
        }
      }, fadeStepMs);
    };

    if (!bgmId) {
      if (currentBgmIdRef.current === null) return;
      fadeOutCurrent(() => {
        audioElement.pause();
        audioElement.src = "";
        currentBgmIdRef.current = null;
        pendingPlayRef.current = false;
      });
      return;
    }

    const definition = getBgmDefinition(bgmId);
    const targetVolume = clampVolume(definition.volume * effectiveMasterVolume);

    if (currentBgmIdRef.current !== bgmId) {
      if (currentBgmIdRef.current === null || audioElement.paused) {
        clearFadeTimer();
        startBgm(bgmId);
      } else {
        fadeOutCurrent(() => startBgm(bgmId));
      }
      return;
    }

    audioElement.loop = definition.loop;
    audioElement.volume = targetVolume;

    if (audioElement.paused && targetVolume > 0) {
      const playPromise = audioElement.play();
      pendingPlayRef.current = true;
      playPromise
        .then(() => {
          pendingPlayRef.current = false;
        })
        .catch(() => {
          pendingPlayRef.current = true;
        });
    }

    if (targetVolume === 0) {
      audioElement.pause();
    }
  }, [bgmId, effectiveMasterVolume, fadeDurationMs]);

  useEffect(() => {
    const retryPlayback = () => {
      const audioElement = audioRef.current;
      if (!audioElement || !currentBgmIdRef.current || !pendingPlayRef.current || audioElement.volume <= 0) return;

      audioElement.play()
        .then(() => {
          pendingPlayRef.current = false;
        })
        .catch(() => {
          pendingPlayRef.current = true;
        });
    };

    window.addEventListener("pointerdown", retryPlayback);
    window.addEventListener("keydown", retryPlayback);
    return () => {
      window.removeEventListener("pointerdown", retryPlayback);
      window.removeEventListener("keydown", retryPlayback);
    };
  }, []);

  return null;
};
