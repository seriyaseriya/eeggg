"use client";

import { useEffect, useRef } from "react";
import { battleSeMasterGain, battleSeMasterVolume, getBattleSeDefinition } from "@/features/audio/data/battleSeDefinitions";
import { useAudioChannelMultiplier } from "@/features/audio/hooks/useAudioSettings";
import { clampAudioElementVolume, connectAudioElementGain, createAudioContext } from "@/features/audio/logic/audioElementGain";
import type { BattleSeCue } from "@/features/audio/logic/battleSeTypes";

type BattleResultSePlayerProps = {
  cue: BattleSeCue | null;
  muted?: boolean;
};

type PlayingResultAudio = {
  audio: HTMLAudioElement;
  gainNode?: GainNode;
  setGain: (gain: number) => void;
  disconnect: () => void;
};

const resultSeIds = new Set(["victory", "defeat", "surrender"]);

export const BattleResultSePlayer = ({ cue, muted = false }: BattleResultSePlayerProps) => {
  const userSeVolumeMultiplier = useAudioChannelMultiplier("se");
  const handledCueIdsRef = useRef(new Set<string>());
  const audioContextRef = useRef<AudioContext | undefined>(undefined);
  const playingRef = useRef<PlayingResultAudio | null>(null);

  useEffect(() => {
    if (!cue || muted || typeof window === "undefined") return;
    if (handledCueIdsRef.current.has(cue.id)) return;
    handledCueIdsRef.current.add(cue.id);
    if (!resultSeIds.has(cue.seId)) return;

    const definition = getBattleSeDefinition(cue.seId);
    if (!definition) return;

    const stopCurrent = () => {
      if (!playingRef.current) return;
      playingRef.current.audio.pause();
      playingRef.current.audio.src = "";
      playingRef.current.disconnect();
      playingRef.current = null;
    };

    stopCurrent();

    const audio = new Audio(definition.src);
    audioContextRef.current ??= createAudioContext();
    const audioContext = audioContextRef.current;
    audio.volume = clampAudioElementVolume(
      battleSeMasterVolume * definition.volume * (audioContext ? 1 : userSeVolumeMultiplier),
    );
    audio.preload = "auto";

    const gainConnection = connectAudioElementGain(audio, audioContext, battleSeMasterGain * userSeVolumeMultiplier);

    const entry = {
      audio,
      gainNode: gainConnection.gainNode,
      setGain: gainConnection.setGain,
      disconnect: gainConnection.disconnect,
    };
    playingRef.current = entry;
    const cleanup = () => {
      if (playingRef.current !== entry) return;
      entry.disconnect();
      playingRef.current = null;
    };
    audio.addEventListener("ended", cleanup, { once: true });
    audio.addEventListener("error", cleanup, { once: true });
    audio.play().catch(cleanup);
  }, [cue, muted, userSeVolumeMultiplier]);

  useEffect(() => {
    const entry = playingRef.current;
    if (!entry || !cue) return;
    const definition = getBattleSeDefinition(cue.seId);
    if (!definition) return;
    if (entry.gainNode) {
      entry.audio.volume = clampAudioElementVolume(battleSeMasterVolume * definition.volume);
      entry.setGain(battleSeMasterGain * userSeVolumeMultiplier);
    } else {
      entry.audio.volume = clampAudioElementVolume(battleSeMasterVolume * definition.volume * userSeVolumeMultiplier);
    }
  }, [cue, userSeVolumeMultiplier]);

  useEffect(() => () => {
    if (playingRef.current) {
      playingRef.current.audio.pause();
      playingRef.current.audio.src = "";
      playingRef.current.disconnect();
      playingRef.current = null;
    }
    void audioContextRef.current?.close();
    audioContextRef.current = undefined;
  }, []);

  return null;
};
