"use client";

import Image from "next/image";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { voiceMasterVolume } from "@/features/audio/data/voiceSettings";
import { useAudioChannelMultiplier } from "@/features/audio/hooks/useAudioSettings";
import { clampAudioElementVolume, connectAudioElementGain, createAudioContext } from "@/features/audio/logic/audioElementGain";
import { resolveDialogueVoiceSrc } from "@/features/audio/logic/dialogueVoiceResolver";
import { getDialoguePortraitDefinition } from "@/features/dialogue/data/dialoguePortraitDefinitions";
import type { DialogueDefinition, DialogueCharacterId, DialogueReaction } from "@/features/dialogue/logic/dialogueTypes";

const heroCharacterId: DialogueCharacterId = "hero-tamagou";
const dialogueReactionLabels = {
  exclamation: "!",
  question: "?",
  surprise: "!?",
} as const satisfies Record<DialogueReaction, string>;
const DIALOGUE_TEXT_SPEED_MS = 30;
const DIALOGUE_PUNCTUATION_WAIT_MS = 95;
const DIALOGUE_PUNCTUATION_CHARS = new Set(["、", "。", "！", "？", "…", "\n"]);

const isKeyboardInputTarget = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName) || target.isContentEditable);

const DialoguePortrait = ({
  characterId,
  isActive,
  side,
}: {
  characterId: DialogueCharacterId;
  isActive: boolean;
  side: "left" | "right";
}) => {
  const portrait = getDialoguePortraitDefinition(characterId);
  const [hasImageError, setHasImageError] = useState(false);
  const sideClassName = side === "left" ? "left-[3%] items-start" : "right-[3%] items-end";
  const facingClassName = side === "left" ? "scale-x-[-1]" : "";
  const activityClassName = isActive
    ? "translate-y-[-0.25rem] scale-100 brightness-105 opacity-100"
    : "translate-y-1 scale-[0.97] brightness-[0.78] opacity-80";
  const animationClassName = isActive ? "animate-[dialogue-speaker_1.8s_ease-in-out_infinite]" : "";

  return (
    <div className={`pointer-events-none absolute bottom-[20%] z-20 flex h-[58%] w-[30%] max-w-[22rem] ${sideClassName}`}>
      <div className={`relative h-full w-full transition-all duration-300 ${activityClassName} ${animationClassName}`}>
        {!hasImageError ? (
          <Image
            src={portrait.portraitSrc}
            alt={portrait.displayName}
            fill
            sizes="32vw"
            onError={() => setHasImageError(true)}
            className={`object-contain drop-shadow-[0_1rem_0_rgba(65,37,18,0.28)] ${facingClassName}`}
            priority
          />
        ) : (
          <div className="absolute bottom-0 left-1/2 h-[78%] w-[68%] -translate-x-1/2 rounded-t-full border-[5px] border-[#6b4424] bg-[#d6c3a4] shadow-[0_1rem_0_rgba(65,37,18,0.24)]" />
        )}
      </div>
    </div>
  );
};

export const DialogueOverlay = ({
  dialogue,
  onComplete,
}: {
  dialogue: DialogueDefinition;
  onComplete: () => void;
}) => {
  const userVoiceVolumeMultiplier = useAudioChannelMultiplier("voice");
  const [currentLineIndex, setCurrentLineIndex] = useState(0);
  const [displayedCharacterCount, setDisplayedCharacterCount] = useState(0);
  const wasGamepadConfirmPressedRef = useRef(false);
  const activeVoiceRef = useRef<HTMLAudioElement | null>(null);
  const activeVoiceGainRef = useRef<ReturnType<typeof connectAudioElementGain> | null>(null);
  const audioContextRef = useRef<AudioContext | undefined>(undefined);
  const userVoiceVolumeMultiplierRef = useRef(userVoiceVolumeMultiplier);
  const playedVoiceKeysRef = useRef(new Set<string>());
  const currentLine = dialogue.lines[currentLineIndex] ?? dialogue.lines[dialogue.lines.length - 1];
  const currentLineCharacters = useMemo(() => Array.from(currentLine.text), [currentLine.text]);
  const isCurrentLineComplete = displayedCharacterCount >= currentLineCharacters.length;
  const speaker = getDialoguePortraitDefinition(currentLine.speakerId);
  const partnerCharacterId = dialogue.partnerCharacterId;
  const isLastLine = currentLineIndex >= dialogue.lines.length - 1;

  const advance = useCallback(() => {
    if (!isCurrentLineComplete) {
      setDisplayedCharacterCount(currentLineCharacters.length);
      return;
    }
    if (isLastLine) {
      onComplete();
      return;
    }
    setDisplayedCharacterCount(0);
    setCurrentLineIndex((index) => Math.min(index + 1, dialogue.lines.length - 1));
  }, [currentLineCharacters.length, dialogue.lines.length, isCurrentLineComplete, isLastLine, onComplete]);

  useEffect(() => {
    if (isCurrentLineComplete) return undefined;

    const previousCharacter = currentLineCharacters[Math.max(0, displayedCharacterCount - 1)];
    const waitMs = previousCharacter && DIALOGUE_PUNCTUATION_CHARS.has(previousCharacter)
      ? DIALOGUE_PUNCTUATION_WAIT_MS
      : DIALOGUE_TEXT_SPEED_MS;
    const timeoutId = window.setTimeout(() => {
      setDisplayedCharacterCount((count) => Math.min(count + 1, currentLineCharacters.length));
    }, waitMs);

    return () => window.clearTimeout(timeoutId);
  }, [currentLineCharacters, displayedCharacterCount, isCurrentLineComplete]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.repeat || isKeyboardInputTarget(event.target)) return;
      if (!["Enter", " ", "Spacebar", "e", "E", "Escape"].includes(event.key)) return;
      event.preventDefault();
      advance();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [advance]);

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      const gamepad = navigator.getGamepads().find((candidate) => candidate !== null);
      const isConfirmPressed = gamepad?.buttons.some((button) => button.pressed) ?? false;
      if (isConfirmPressed && !wasGamepadConfirmPressedRef.current) advance();
      wasGamepadConfirmPressedRef.current = isConfirmPressed;
    }, 180);

    return () => window.clearInterval(intervalId);
  }, [advance]);

  useEffect(() => {
    activeVoiceRef.current?.pause();
    activeVoiceGainRef.current?.disconnect();
    activeVoiceRef.current = null;
    activeVoiceGainRef.current = null;

    const voiceKey = `${dialogue.id}:${currentLineIndex}:${currentLine.speakerId}:${currentLine.voiceId ?? "generic"}`;
    const playedVoiceKeys = playedVoiceKeysRef.current;
    if (playedVoiceKeys.has(voiceKey)) return undefined;

    const src = resolveDialogueVoiceSrc({
      speakerId: currentLine.speakerId,
      voiceId: currentLine.voiceId,
    });
    if (!src) return undefined;

    const voice = new Audio(src);
    audioContextRef.current ??= createAudioContext();
    const audioContext = audioContextRef.current;
    const voiceMultiplier = userVoiceVolumeMultiplierRef.current;
    voice.volume = clampAudioElementVolume(voiceMasterVolume * (audioContext ? 1 : voiceMultiplier));
    const gainConnection = connectAudioElementGain(voice, audioContext, voiceMultiplier);
    activeVoiceRef.current = voice;
    activeVoiceGainRef.current = gainConnection;
    playedVoiceKeys.add(voiceKey);
    let didStartPlayback = false;
    void voice.play().then(() => {
      didStartPlayback = true;
    }).catch(() => {
      playedVoiceKeys.delete(voiceKey);
      if (activeVoiceRef.current === voice) activeVoiceRef.current = null;
    });

    return () => {
      voice.pause();
      gainConnection.disconnect();
      if (!didStartPlayback) playedVoiceKeys.delete(voiceKey);
      if (activeVoiceRef.current === voice) {
        activeVoiceRef.current = null;
        activeVoiceGainRef.current = null;
      }
    };
  }, [currentLine.speakerId, currentLine.voiceId, currentLineIndex, dialogue.id]);

  useEffect(() => {
    userVoiceVolumeMultiplierRef.current = userVoiceVolumeMultiplier;
    const voice = activeVoiceRef.current;
    if (!voice) return;
    if (activeVoiceGainRef.current?.gainNode) {
      voice.volume = clampAudioElementVolume(voiceMasterVolume);
      activeVoiceGainRef.current.setGain(userVoiceVolumeMultiplier);
    } else {
      voice.volume = clampAudioElementVolume(voiceMasterVolume * userVoiceVolumeMultiplier);
    }
  }, [userVoiceVolumeMultiplier]);

  useEffect(() => () => {
    activeVoiceRef.current?.pause();
    activeVoiceGainRef.current?.disconnect();
    activeVoiceRef.current = null;
    activeVoiceGainRef.current = null;
    void audioContextRef.current?.close();
    audioContextRef.current = undefined;
  }, []);

  const speakerName = useMemo(() => currentLine.speakerName ?? speaker.displayName, [currentLine.speakerName, speaker.displayName]);
  const displayedText = useMemo(
    () => currentLineCharacters.slice(0, displayedCharacterCount).join(""),
    [currentLineCharacters, displayedCharacterCount],
  );

  return (
    <div
      className="absolute inset-0 z-50 overflow-hidden bg-[linear-gradient(180deg,rgba(33,19,10,0.05),rgba(33,19,10,0.26))]"
      role="dialog"
      aria-label={`${speakerName}との会話`}
      onClick={advance}
    >
      <style>{`
        @keyframes dialogue-speaker {
          0%,
          100% {
            transform: translateY(-0.25rem) scale(1);
          }
          50% {
            transform: translateY(-0.5rem) scale(1.035);
          }
        }
        @keyframes dialogue-next-mark {
          0%,
          100% {
            opacity: 0.3;
            transform: translateY(0);
          }
          50% {
            opacity: 1;
            transform: translateY(0.18rem);
          }
        }
        @keyframes dialogue-reaction-pop {
          0% { opacity: 0; transform: translate(-50%, 0.5rem) scale(0.3); }
          18% { opacity: 1; transform: translate(-50%, -0.1rem) scale(1.16); }
          46% { opacity: 1; transform: translate(-50%, -0.45rem) scale(1); }
          100% { opacity: 0; transform: translate(-50%, -1.1rem) scale(0.92); }
        }
      `}</style>
      <DialoguePortrait characterId={heroCharacterId} isActive={currentLine.speakerId === heroCharacterId} side="left" />
      <DialoguePortrait characterId={partnerCharacterId} isActive={currentLine.speakerId === partnerCharacterId} side="right" />
      {currentLine.reaction && (currentLine.speakerId === heroCharacterId || currentLine.speakerId === partnerCharacterId) ? (
        <div
          key={`${currentLineIndex}:${currentLine.speakerId}:${currentLine.reaction}`}
          className={`pointer-events-none absolute top-[18%] z-30 rounded-full border-2 border-[#6b4424] bg-[#fff7d8] px-4 py-2 text-2xl font-black leading-none text-[#3b2414] shadow-[0_5px_0_rgba(107,68,36,0.34)] animate-[dialogue-reaction-pop_760ms_ease-out_both] ${
            currentLine.speakerId === heroCharacterId ? "left-[18%]" : "right-[18%]"
          }`}
        >
          {dialogueReactionLabels[currentLine.reaction]}
        </div>
      ) : null}
      <div className="absolute inset-x-[10%] bottom-[5%] z-30 mx-auto max-w-[62rem] rounded-[30px] border-[5px] border-[#6b4424] bg-[#fff4d4]/96 p-5 text-[#3b2414] shadow-[0_0.65rem_0_rgba(107,68,36,0.45)] backdrop-blur-[2px] sm:p-6 lg:bottom-[6%]">
        <div className="flex items-center justify-between gap-4">
          <p className="rounded-full border-[3px] border-[#8b5527] bg-[#f3cf82] px-5 py-2 text-xl font-black text-[#4a2a15] shadow-[0_0.25rem_0_rgba(107,68,36,0.35)]">
            {speakerName}
          </p>
          <p className="text-xs font-black tracking-[0.18em] text-[#90602d]">
            {currentLineIndex + 1}/{dialogue.lines.length}
          </p>
        </div>
        <p className="mt-4 min-h-[5.8rem] whitespace-pre-line rounded-[22px] bg-[#fff9e6] px-5 py-4 text-[1.35rem] font-bold leading-[1.75] sm:text-[1.55rem] lg:text-[1.7rem]">
          {displayedText}
          {isCurrentLineComplete ? (
            <span className="ml-3 inline-block animate-[dialogue-next-mark_1s_ease-in-out_infinite] text-[#8b5527]">▼</span>
          ) : null}
        </p>
        <div className="mt-4 flex justify-end">
          <button
            type="button"
            className="min-h-12 rounded-full border-[3px] border-[#623716] bg-[#fff0b9] px-7 text-sm font-black text-[#3b2414] shadow-[0_4px_0_#623716]"
            onClick={(event) => {
              event.stopPropagation();
              advance();
            }}
          >
            {!isCurrentLineComplete ? "全文表示" : isLastLine ? dialogue.buttonLabel ?? "とじる" : "次へ"}
          </button>
        </div>
      </div>
    </div>
  );
};
