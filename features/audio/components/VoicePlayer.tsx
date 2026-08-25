"use client";

import { useCallback, useEffect, useRef } from "react";
import { voiceMasterVolume } from "@/features/audio/data/voiceSettings";
import { useAudioChannelMultiplier } from "@/features/audio/hooks/useAudioSettings";
import { clampAudioElementVolume, connectAudioElementGain, createAudioContext } from "@/features/audio/logic/audioElementGain";
import type { VoiceCue } from "@/features/audio/logic/voiceTypes";

type VoicePlayerProps = {
  cue: VoiceCue | null;
  masterVolume?: number;
  muted?: boolean;
};

export const VoicePlayer = ({ cue, masterVolume = voiceMasterVolume, muted = false }: VoicePlayerProps) => {
  const userVoiceVolumeMultiplier = useAudioChannelMultiplier("voice");
  const handledCueIdsRef = useRef(new Set<string>());
  const activeVoiceRef = useRef<HTMLAudioElement | null>(null);
  const activeGainRef = useRef<ReturnType<typeof connectAudioElementGain> | null>(null);
  const audioContextRef = useRef<AudioContext | undefined>(undefined);
  const userVoiceVolumeMultiplierRef = useRef(userVoiceVolumeMultiplier);

  const stopActiveVoice = useCallback(() => {
    activeVoiceRef.current?.pause();
    activeGainRef.current?.disconnect();
    activeVoiceRef.current = null;
    activeGainRef.current = null;
  }, []);

  useEffect(() => {
    if (muted || !cue || typeof window === "undefined") return undefined;
    if (handledCueIdsRef.current.has(cue.id)) return undefined;
    handledCueIdsRef.current.add(cue.id);

    stopActiveVoice();

    const audio = new Audio(cue.src);
    audioContextRef.current ??= createAudioContext();
    const audioContext = audioContextRef.current;
    const voiceMultiplier = userVoiceVolumeMultiplierRef.current;
    audio.volume = clampAudioElementVolume(masterVolume * (cue.volume ?? 1) * (audioContext ? 1 : voiceMultiplier));
    audio.preload = "auto";
    const gainConnection = connectAudioElementGain(audio, audioContext, voiceMultiplier);
    activeVoiceRef.current = audio;
    activeGainRef.current = gainConnection;

    const cleanup = () => {
      if (activeVoiceRef.current !== audio) return;
      gainConnection.disconnect();
      activeVoiceRef.current = null;
      activeGainRef.current = null;
    };
    audio.addEventListener("ended", cleanup, { once: true });
    audio.addEventListener("error", cleanup, { once: true });
    audio.play().catch(cleanup);

    return () => {
      audio.pause();
      if (activeVoiceRef.current === audio) cleanup();
    };
  }, [cue, masterVolume, muted, stopActiveVoice]);

  useEffect(() => {
    userVoiceVolumeMultiplierRef.current = userVoiceVolumeMultiplier;
    const audio = activeVoiceRef.current;
    if (!audio || !cue) return;
    if (activeGainRef.current?.gainNode) {
      audio.volume = clampAudioElementVolume(masterVolume * (cue.volume ?? 1));
      activeGainRef.current.setGain(userVoiceVolumeMultiplier);
    } else {
      audio.volume = clampAudioElementVolume(masterVolume * (cue.volume ?? 1) * userVoiceVolumeMultiplier);
    }
  }, [cue, masterVolume, userVoiceVolumeMultiplier]);

  useEffect(() => () => {
    stopActiveVoice();
    void audioContextRef.current?.close();
    audioContextRef.current = undefined;
  }, [stopActiveVoice]);

  return null;
};
