"use client";

import { useCallback, useEffect, useState } from "react";
import type { AreaIntroDefinition } from "@/features/presentation/logic/areaIntroPresentation";

const skipKeys = new Set(["Enter", " ", "Spacebar", "e", "E", "Escape"]);

const isKeyboardInputTarget = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName) || target.isContentEditable);

export const AreaIntroPresentation = ({
  definition,
  onComplete,
}: {
  definition: AreaIntroDefinition;
  onComplete: () => void;
}) => {
  const [isImageReady, setIsImageReady] = useState(false);

  const complete = useCallback(() => {
    onComplete();
  }, [onComplete]);

  useEffect(() => {
    let isActive = true;
    const image = new Image();
    image.onload = () => {
      if (isActive) setIsImageReady(true);
    };
    image.onerror = () => {
      if (isActive) complete();
    };
    image.src = definition.imageSrc;
    return () => {
      isActive = false;
    };
  }, [complete, definition.imageSrc]);

  useEffect(() => {
    if (!isImageReady) return undefined;
    const timerId = window.setTimeout(complete, definition.durationMs);
    return () => window.clearTimeout(timerId);
  }, [complete, definition.durationMs, isImageReady]);

  useEffect(() => {
    if (!isImageReady) return undefined;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.repeat || isKeyboardInputTarget(event.target) || !skipKeys.has(event.key)) return;
      event.preventDefault();
      complete();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [complete, isImageReady]);

  return (
    <div
      className="absolute inset-0 z-[240] overflow-hidden bg-[#160f0b] text-[#fff7df]"
      role="dialog"
      aria-label={`${definition.title}の紹介`}
      onClick={isImageReady ? complete : undefined}
    >
      <style>{`
        @keyframes area-intro-fade {
          0% { opacity: 0; }
          16% { opacity: 1; }
          84% { opacity: 1; }
          100% { opacity: 0; }
        }
        @keyframes area-intro-image {
          0% { transform: scale(1.04) translate3d(0, 0.5rem, 0); opacity: 0; }
          18% { opacity: 1; }
          100% { transform: scale(1.12) translate3d(0, -0.6rem, 0); opacity: 1; }
        }
        @keyframes area-intro-title {
          0%, 18% { transform: translateY(0.7rem); opacity: 0; }
          34%, 100% { transform: translateY(0); opacity: 1; }
        }
      `}</style>
      {isImageReady ? (
        <div className="absolute inset-0 animate-[area-intro-fade_3.2s_ease-in-out_both]">
          <div
            className="absolute inset-0 bg-cover bg-center animate-[area-intro-image_3.8s_ease-out_both]"
            style={{ backgroundImage: `url(${definition.imageSrc})` }}
          />
          <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,0.2),rgba(0,0,0,0.08)_45%,rgba(0,0,0,0.58))]" />
          <div className="absolute inset-x-[8%] bottom-[12%] animate-[area-intro-title_1.4s_ease-out_both]">
            <p className="text-xs font-black tracking-[0.28em] text-[#f4d08f]">AREA</p>
            <h2 className="mt-2 text-4xl font-black leading-tight drop-shadow-[0_0.25rem_0_rgba(0,0,0,0.45)] sm:text-6xl">
              {definition.title}
            </h2>
            {definition.subtitle ? (
              <p className="mt-3 max-w-[32rem] text-base font-black leading-7 text-[#fff0c6] sm:text-lg">{definition.subtitle}</p>
            ) : null}
          </div>
          <p className="absolute bottom-5 right-6 text-[11px] font-black tracking-[0.16em] text-[#fff7df]/72">
            Click / Enter to skip
          </p>
        </div>
      ) : null}
    </div>
  );
};
