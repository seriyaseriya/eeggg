"use client";

import { useEffect, useRef } from "react";
import { battleSeMasterGain, battleSeMasterVolume, getBattleSeDefinition } from "@/features/audio/data/battleSeDefinitions";
import { useAudioChannelMultiplier } from "@/features/audio/hooks/useAudioSettings";
import { clampAudioElementVolume, connectAudioElementGain, createAudioContext } from "@/features/audio/logic/audioElementGain";
import type { BattleSeCue, BattleSeId } from "@/features/audio/logic/battleSeTypes";

type BattleSePlayerProps = {
  cues: readonly BattleSeCue[];
  muted?: boolean;
};

type PlayingAudio = {
  seId: BattleSeId;
  audio: HTMLAudioElement;
  gainNode?: GainNode;
  setGain: (gain: number) => void;
  setOutputVolume: (userVolumeMultiplier: number) => void;
  disconnect: () => void;
};

const MAX_TOTAL_CONCURRENT_BATTLE_SE = 8;

export const BattleSePlayer = ({ cues, muted = false }: BattleSePlayerProps) => {
  const userSeVolumeMultiplier = useAudioChannelMultiplier("se");
  const handledCueIdsRef = useRef(new Set<string>());
  const lastPlayedAtRef = useRef(new Map<BattleSeId, number>());
  const playingRef = useRef<PlayingAudio[]>([]);
  const audioContextRef = useRef<AudioContext | undefined>(undefined);

  useEffect(() => {
    if (muted || typeof window === "undefined") return;

    for (const cue of cues) {
      if (handledCueIdsRef.current.has(cue.id)) continue;
      handledCueIdsRef.current.add(cue.id);
      const definition = getBattleSeDefinition(cue.seId);
      if (!definition?.src) continue;

      const now = performance.now();
      const lastPlayedAt = lastPlayedAtRef.current.get(definition.id) ?? -Infinity;
      if (now - lastPlayedAt < definition.cooldownMs) continue;
      if (playingRef.current.length >= MAX_TOTAL_CONCURRENT_BATTLE_SE) continue;

      const sameSePlaying = playingRef.current.filter((entry) => entry.seId === definition.id);
      if (sameSePlaying.length >= definition.maxConcurrent) continue;

      const audio = new Audio(definition.src);
      audioContextRef.current ??= createAudioContext();
      const audioContext = audioContextRef.current;
      audio.volume = clampAudioElementVolume(
        battleSeMasterVolume * definition.volume * (audioContext ? 1 : userSeVolumeMultiplier),
      );
      audio.preload = "auto";
      const gainConnection = connectAudioElementGain(audio, audioContext, battleSeMasterGain * userSeVolumeMultiplier);

      const entry = {
        seId: definition.id,
        audio,
        gainNode: gainConnection.gainNode,
        setGain: gainConnection.setGain,
        setOutputVolume: (nextUserSeVolumeMultiplier: number) => {
          if (gainConnection.gainNode) {
            audio.volume = clampAudioElementVolume(battleSeMasterVolume * definition.volume);
            gainConnection.setGain(battleSeMasterGain * nextUserSeVolumeMultiplier);
          } else {
            audio.volume = clampAudioElementVolume(battleSeMasterVolume * definition.volume * nextUserSeVolumeMultiplier);
          }
        },
        disconnect: gainConnection.disconnect,
      };
      playingRef.current = [...playingRef.current, entry];
      lastPlayedAtRef.current.set(definition.id, now);
      const cleanup = () => {
        entry.disconnect();
        playingRef.current = playingRef.current.filter((candidate) => candidate !== entry);
      };
      audio.addEventListener("ended", cleanup, { once: true });
      audio.addEventListener("error", cleanup, { once: true });
      audio.play().catch(cleanup);
    }
  }, [cues, muted, userSeVolumeMultiplier]);

  useEffect(() => {
    for (const entry of playingRef.current) {
      entry.setOutputVolume(userSeVolumeMultiplier);
    }
  }, [userSeVolumeMultiplier]);

  useEffect(() => () => {
    for (const { audio } of playingRef.current) {
      audio.pause();
      audio.src = "";
    }
    for (const entry of playingRef.current) entry.disconnect();
    playingRef.current = [];
    void audioContextRef.current?.close();
    audioContextRef.current = undefined;
  }, []);

  return null;
};
