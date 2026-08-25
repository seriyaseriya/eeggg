"use client";

import { useEffect, useRef } from "react";

export type TitleOpeningStep = "black" | "book" | "open-book" | "logo" | "characters" | "menu";

const openingTimeline: readonly { delayMs: number; step: TitleOpeningStep }[] = [
  { delayMs: 700, step: "book" },
  { delayMs: 1900, step: "open-book" },
  { delayMs: 3100, step: "logo" },
  { delayMs: 4300, step: "characters" },
  { delayMs: 5800, step: "menu" },
];

export type OpeningControllerProps = {
  isSkipped: boolean;
  onComplete: () => void;
  onStepChange: (step: TitleOpeningStep) => void;
};

export const OpeningController = ({
  isSkipped,
  onComplete,
  onStepChange,
}: OpeningControllerProps) => {
  const hasCompletedRef = useRef(false);

  useEffect(() => {
    if (!isSkipped) return;
    onStepChange("menu");
    if (!hasCompletedRef.current) {
      hasCompletedRef.current = true;
      onComplete();
    }
  }, [isSkipped, onComplete, onStepChange]);

  useEffect(() => {
    if (isSkipped) return undefined;

    const timeoutIds = openingTimeline.map(({ delayMs, step }) =>
      window.setTimeout(() => {
        onStepChange(step);
        if (step === "menu") {
          if (!hasCompletedRef.current) {
            hasCompletedRef.current = true;
            onComplete();
          }
        }
      }, delayMs),
    );

    return () => {
      timeoutIds.forEach((timeoutId) => window.clearTimeout(timeoutId));
    };
  }, [isSkipped, onComplete, onStepChange]);

  return null;
};
