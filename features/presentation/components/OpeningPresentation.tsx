"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { useAudioChannelMultiplier } from "@/features/audio/hooks/useAudioSettings";
import { clampAudioElementVolume, connectAudioElementGain, createAudioContext } from "@/features/audio/logic/audioElementGain";
import { createDialogueVoiceSrc } from "@/features/dialogue/logic/dialogueVoice";
import type { OpeningCutDefinition, OpeningPresentationDefinition } from "@/features/presentation/logic/openingPresentation";

type OpeningPresentationProps = {
  definition: OpeningPresentationDefinition;
  onComplete: () => void;
};

const getAnimationClassName = (cut: OpeningCutDefinition) => {
  switch (cut.animation) {
    case "slow-zoom-out":
      return "opening-visual--zoom-out";
    case "slow-pan-left":
      return "opening-visual--pan-left";
    case "slow-pan-right":
      return "opening-visual--pan-right";
    case "king-pullback":
      return "opening-visual--king";
    case "slow-zoom-in":
    default:
      return "opening-visual--zoom-in";
  }
};

export function OpeningPresentation({ definition, onComplete }: OpeningPresentationProps) {
  const userVoiceVolumeMultiplier = useAudioChannelMultiplier("voice");
  const [cutIndex, setCutIndex] = useState(0);
  const [segmentIndex, setSegmentIndex] = useState(0);
  const [imageLoadState, setImageLoadState] = useState<{
    src: string;
    status: "loaded" | "failed";
  } | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioGainRef = useRef<ReturnType<typeof connectAudioElementGain> | null>(null);
  const audioContextRef = useRef<AudioContext | undefined>(undefined);
  const userVoiceVolumeMultiplierRef = useRef(userVoiceVolumeMultiplier);
  const isCompletingRef = useRef(false);

  const currentCut = definition.cuts[cutIndex] ?? null;
  const currentSegment = currentCut?.segments[segmentIndex] ?? null;

  const stopVoice = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.pause();
    audioGainRef.current?.disconnect();
    audioRef.current = null;
    audioGainRef.current = null;
  }, []);

  const complete = useCallback(() => {
    if (isCompletingRef.current) return;
    isCompletingRef.current = true;
    stopVoice();
    onComplete();
  }, [onComplete, stopVoice]);

  const advance = useCallback(() => {
    if (!currentCut) {
      complete();
      return;
    }
    if (segmentIndex + 1 < currentCut.segments.length) {
      setSegmentIndex((current) => current + 1);
      return;
    }
    if (cutIndex + 1 < definition.cuts.length) {
      setCutIndex((current) => current + 1);
      setSegmentIndex(0);
      return;
    }
    complete();
  }, [complete, currentCut, cutIndex, definition.cuts.length, segmentIndex]);

  useEffect(() => {
    if (!currentCut) {
      complete();
      return;
    }

    const image = new Image();
    image.onload = () => setImageLoadState({ src: currentCut.imageSrc, status: "loaded" });
    image.onerror = () => setImageLoadState({ src: currentCut.imageSrc, status: "failed" });
    image.src = currentCut.imageSrc;

    return () => {
      image.onload = null;
      image.onerror = null;
    };
  }, [complete, currentCut]);

  useEffect(() => {
    if (!currentSegment) return;
    const timer = window.setTimeout(advance, currentSegment.durationMs);
    return () => window.clearTimeout(timer);
  }, [advance, currentSegment]);

  useEffect(() => {
    stopVoice();
    if (!currentSegment?.voiceId) return;

    const audio = new Audio(createDialogueVoiceSrc(currentSegment.voiceId));
    audioContextRef.current ??= createAudioContext();
    const audioContext = audioContextRef.current;
    const voiceMultiplier = userVoiceVolumeMultiplierRef.current;
    audio.volume = clampAudioElementVolume(definition.audio.voiceVolume * (audioContext ? 1 : voiceMultiplier));
    const gainConnection = connectAudioElementGain(audio, audioContext, voiceMultiplier);
    audioRef.current = audio;
    audioGainRef.current = gainConnection;
    audio.play().catch(() => {
      if (audioRef.current === audio) {
        gainConnection.disconnect();
        audioRef.current = null;
        audioGainRef.current = null;
      }
    });

    return () => {
      if (audioRef.current === audio) {
        audio.pause();
        gainConnection.disconnect();
        audioRef.current = null;
        audioGainRef.current = null;
      }
    };
  }, [currentSegment, definition.audio.voiceVolume, stopVoice]);

  useEffect(() => {
    userVoiceVolumeMultiplierRef.current = userVoiceVolumeMultiplier;
    const audio = audioRef.current;
    if (!audio) return;
    if (audioGainRef.current?.gainNode) {
      audio.volume = clampAudioElementVolume(definition.audio.voiceVolume);
      audioGainRef.current.setGain(userVoiceVolumeMultiplier);
    } else {
      audio.volume = clampAudioElementVolume(definition.audio.voiceVolume * userVoiceVolumeMultiplier);
    }
  }, [definition.audio.voiceVolume, userVoiceVolumeMultiplier]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        complete();
        return;
      }
      if (event.key === "Enter" || event.key === " " || event.key === "Spacebar") {
        event.preventDefault();
        advance();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [advance, complete]);

  useEffect(() => () => {
    stopVoice();
    void audioContextRef.current?.close();
    audioContextRef.current = undefined;
  }, [stopVoice]);

  const subtitleClassName = useMemo(() => {
    const base =
      "pointer-events-none absolute left-1/2 z-[3] w-[min(82vw,860px)] -translate-x-1/2 whitespace-pre-line text-center font-serif tracking-[0.04em] text-[#fff7de] opacity-0 drop-shadow-[0_4px_14px_rgba(0,0,0,0.9)] opening-subtitle";
    if (currentSegment?.variant === "king") {
      return `${base} bottom-[17%] text-3xl font-semibold sm:text-4xl`;
    }
    return `${base} bottom-[10%] text-2xl font-medium sm:text-3xl`;
  }, [currentSegment?.variant]);

  if (!currentCut || !currentSegment) return null;

  const imageStatus = imageLoadState?.src === currentCut.imageSrc ? imageLoadState.status : "loading";
  const isImageReady = imageStatus !== "loading";
  const visualStyle = imageStatus === "failed"
    ? undefined
    : { backgroundImage: `url("${currentCut.imageSrc}")` };

  return (
    <div
      className="absolute inset-0 z-[260] overflow-hidden bg-black text-white"
      role="dialog"
      aria-label="オープニング"
      onClick={advance}
    >
      <style>{`
        @keyframes openingFadeIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes openingFadeOut { from { opacity: 1; } to { opacity: 0; } }
        @keyframes openingSubtitle { 0% { opacity: 0; transform: translate(-50%, 10px); } 15% { opacity: 1; transform: translate(-50%, 0); } 82% { opacity: 1; transform: translate(-50%, 0); } 100% { opacity: 0; transform: translate(-50%, -6px); } }
        @keyframes openingZoomIn { from { transform: scale(1.02); } to { transform: scale(1.12); } }
        @keyframes openingZoomOut { from { transform: scale(1.13); } to { transform: scale(1.03); } }
        @keyframes openingPanLeft { from { transform: scale(1.09) translateX(2.4%); } to { transform: scale(1.09) translateX(-2.4%); } }
        @keyframes openingPanRight { from { transform: scale(1.09) translateX(-2.4%); } to { transform: scale(1.09) translateX(2.4%); } }
        @keyframes openingKing { 0% { transform: scale(1.1); } 48% { transform: scale(1.03); } 100% { transform: scale(1.09); } }
        @keyframes openingFlash { 0% { opacity: 0; } 16% { opacity: 0.55; } 100% { opacity: 0; } }
        .opening-visual { animation: openingFadeIn 700ms ease both; background-position: center; background-repeat: no-repeat; background-size: cover; }
        .opening-visual--zoom-in { animation: openingFadeIn 700ms ease both, openingZoomIn 9000ms ease-in-out both; }
        .opening-visual--zoom-out { animation: openingFadeIn 700ms ease both, openingZoomOut 9000ms ease-in-out both; }
        .opening-visual--pan-left { animation: openingFadeIn 700ms ease both, openingPanLeft 9000ms ease-in-out both; }
        .opening-visual--pan-right { animation: openingFadeIn 700ms ease both, openingPanRight 9000ms ease-in-out both; }
        .opening-visual--king { animation: openingFadeIn 700ms ease both, openingKing 12000ms ease-in-out both; }
        .opening-subtitle { animation: openingSubtitle var(--opening-segment-duration) ease both; }
        .opening-flash { animation: openingFlash 900ms ease-out both; }
        @media (prefers-reduced-motion: reduce) {
          .opening-visual,
          .opening-visual--zoom-in,
          .opening-visual--zoom-out,
          .opening-visual--pan-left,
          .opening-visual--pan-right,
          .opening-visual--king {
            animation: openingFadeIn 300ms ease both;
            transform: none;
          }
          .opening-subtitle {
            animation: openingFadeIn 250ms ease both;
          }
        }
      `}</style>
      <div className="absolute inset-0 bg-black" />
      {isImageReady ? (
        <div
          key={currentCut.id}
          className={`opening-visual absolute inset-0 ${getAnimationClassName(currentCut)}`}
          style={visualStyle}
        />
      ) : null}
      <div className="absolute inset-0 z-[2] bg-gradient-to-b from-black/25 via-black/5 to-black/55" />
      {currentCut.flashSegmentId === currentSegment.id ? <div className="opening-flash absolute inset-0 z-[4] bg-white" /> : null}
      <p
        key={currentSegment.id}
        className={subtitleClassName}
        style={{ "--opening-segment-duration": `${currentSegment.durationMs}ms` } as CSSProperties}
      >
        {currentSegment.text}
      </p>
      <button
        type="button"
        className="absolute right-5 top-5 z-[6] rounded-full border border-white/35 bg-black/45 px-4 py-2 text-sm font-semibold text-white/90 shadow-lg backdrop-blur transition hover:bg-white/15 focus:outline-none focus:ring-2 focus:ring-white/70"
        onClick={(event) => {
          event.stopPropagation();
          complete();
        }}
      >
        Skip
      </button>
    </div>
  );
}
