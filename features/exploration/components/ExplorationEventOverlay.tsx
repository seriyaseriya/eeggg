"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ExplorationEventChoiceList } from "@/features/exploration/components/ExplorationEventChoiceList";
import { ExplorationEventContent } from "@/features/exploration/components/ExplorationEventContent";
import { createExplorationBattleRequest, type ExplorationBattleRequest } from "@/features/exploration/logic/explorationBattleGateway";
import { createExplorationCompanionJoinRequest, type ExplorationCompanionJoinRequest } from "@/features/exploration/logic/explorationCompanionJoin";
import { createExplorationEventResult } from "@/features/exploration/logic/explorationEventResult";
import { createExplorationEventViewModel } from "@/features/exploration/logic/explorationEventViewModel";
import type { ExplorationEventId, ExplorationEventPresentationPhase } from "@/features/exploration/logic/explorationTypes";
import type { ExplorationResolvedEventResult } from "@/features/exploration/logic/explorationEventResult";

const inputCooldownMs = 180;

const isConfirmKey = (key: string) => key === "Enter" || key === " " || key === "Spacebar" || key.toLowerCase() === "e";
const isCancelKey = (key: string) => key === "Escape";
const isPreviousKey = (key: string) => key === "ArrowUp" || key === "ArrowLeft" || key.toLowerCase() === "w" || key.toLowerCase() === "a";
const isNextKey = (key: string) => key === "ArrowDown" || key === "ArrowRight" || key.toLowerCase() === "s" || key.toLowerCase() === "d";

export const ExplorationEventOverlay = ({
  eventId,
  onBattleRequest,
  onCompanionJoinRequest,
  onFeRewardRequest,
  onReturnFoodTownRequest,
  onStartFoodTownReturnRequest,
  onStartSakuraRoadRequest,
  onStartSakuraTownRouteRequest,
  onComplete,
}: {
  eventId: ExplorationEventId;
  onBattleRequest?: (request: ExplorationBattleRequest) => void;
  onCompanionJoinRequest?: (request: ExplorationCompanionJoinRequest) => string | null;
  onFeRewardRequest?: (reward: NonNullable<ExplorationResolvedEventResult["feReward"]>) => string | null;
  onReturnFoodTownRequest?: () => void;
  onStartFoodTownReturnRequest?: () => void;
  onStartSakuraRoadRequest?: () => void;
  onStartSakuraTownRouteRequest?: () => void;
  onComplete: () => void;
}) => {
  const [presentationPhase, setPresentationPhase] = useState<ExplorationEventPresentationPhase>("prompt");
  const [resolvedResultText, setResolvedResultText] = useState<string | undefined>(undefined);
  const [selectedChoiceIndex, setSelectedChoiceIndex] = useState(0);
  const lastInputAtRef = useRef(0);
  const hasResolvedPromptRef = useRef(false);
  const viewModel = useMemo(
    () => createExplorationEventViewModel({ eventId, presentationPhase, resolvedResultText, selectedChoiceIndex }),
    [eventId, presentationPhase, resolvedResultText, selectedChoiceIndex],
  );

  const canAcceptInput = useCallback(() => {
    const now = performance.now();
    if (now - lastInputAtRef.current < inputCooldownMs) return false;
    lastInputAtRef.current = now;
    return true;
  }, []);

  const moveSelection = useCallback((direction: 1 | -1) => {
    setSelectedChoiceIndex((current) => {
      const nextIndex = current + direction;
      if (nextIndex < 0) return viewModel.choices.length - 1;
      if (nextIndex >= viewModel.choices.length) return 0;
      return nextIndex;
    });
  }, [viewModel.choices.length]);

  const confirm = useCallback(() => {
    if (!canAcceptInput()) return;
    if (presentationPhase === "prompt") {
      if (hasResolvedPromptRef.current) return;
      const selectedChoice = viewModel.choices[viewModel.selectedChoiceIndex];
      if (selectedChoice?.action === "start-battle") {
        hasResolvedPromptRef.current = true;
        const battleRequest = createExplorationBattleRequest(eventId);
        if (battleRequest) {
          onBattleRequest?.(battleRequest);
          return;
        }
        hasResolvedPromptRef.current = false;
      }
      if (selectedChoice?.action === "start-sakura-road") {
        hasResolvedPromptRef.current = true;
        onStartSakuraRoadRequest?.();
        return;
      }
      if (selectedChoice?.action === "start-food-town-return") {
        hasResolvedPromptRef.current = true;
        onStartFoodTownReturnRequest?.();
        return;
      }
      if (selectedChoice?.action === "start-sakura-town-route") {
        hasResolvedPromptRef.current = true;
        onStartSakuraTownRouteRequest?.();
        return;
      }
      if (selectedChoice?.action === "return-food-town") {
        hasResolvedPromptRef.current = true;
        onReturnFoodTownRequest?.();
        return;
      }
      if (viewModel.eventType === "friend" && selectedChoice?.id === "invite") {
        hasResolvedPromptRef.current = true;
        const companionJoinRequest = createExplorationCompanionJoinRequest({
          eventId,
          randomSource: () => Math.random(),
        });
        const resultText = onCompanionJoinRequest?.(companionJoinRequest);
        setResolvedResultText(resultText ?? createExplorationEventResult({
          choiceIndex: viewModel.selectedChoiceIndex,
          eventId,
          randomSource: () => Math.random(),
        }).resultText);
        setPresentationPhase("result");
        return;
      }
      hasResolvedPromptRef.current = true;
      const eventResult = createExplorationEventResult({
        choiceIndex: viewModel.selectedChoiceIndex,
        eventId,
        randomSource: () => Math.random(),
      });
      if (eventResult.feReward) {
        const resultText = onFeRewardRequest?.(eventResult.feReward);
        setResolvedResultText(resultText ?? eventResult.resultText);
      } else {
        setResolvedResultText(eventResult.resultText);
      }
      setPresentationPhase("result");
      return;
    }
    onComplete();
  }, [canAcceptInput, eventId, onBattleRequest, onCompanionJoinRequest, onComplete, onFeRewardRequest, onReturnFoodTownRequest, onStartFoodTownReturnRequest, onStartSakuraRoadRequest, onStartSakuraTownRouteRequest, presentationPhase, viewModel.choices, viewModel.eventType, viewModel.selectedChoiceIndex]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.repeat) return;
      if (isPreviousKey(event.key) && presentationPhase === "prompt" && viewModel.choices.length > 1) {
        event.preventDefault();
        if (canAcceptInput()) moveSelection(-1);
        return;
      }
      if (isNextKey(event.key) && presentationPhase === "prompt" && viewModel.choices.length > 1) {
        event.preventDefault();
        if (canAcceptInput()) moveSelection(1);
        return;
      }
      if (isConfirmKey(event.key) || isCancelKey(event.key)) {
        event.preventDefault();
        confirm();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [canAcceptInput, confirm, moveSelection, presentationPhase, viewModel.choices.length]);

  useEffect(() => {
    let animationFrameId = 0;
    let wasConfirmPressed = false;
    let wasAxisMoved = false;
    const pollGamepad = () => {
      const gamepads = Array.from(navigator.getGamepads?.() ?? []);
      const isConfirmPressed = gamepads.some((gamepad) => gamepad?.buttons[0]?.pressed);
      const verticalAxis = gamepads.find((gamepad) => gamepad)?.axes[1] ?? 0;
      const isAxisMoved = Math.abs(verticalAxis) > 0.55;

      if (isConfirmPressed && !wasConfirmPressed) confirm();
      if (presentationPhase === "prompt" && viewModel.choices.length > 1 && isAxisMoved && !wasAxisMoved && canAcceptInput()) {
        moveSelection(verticalAxis > 0 ? 1 : -1);
      }
      wasConfirmPressed = isConfirmPressed;
      wasAxisMoved = isAxisMoved;
      animationFrameId = window.requestAnimationFrame(pollGamepad);
    };
    animationFrameId = window.requestAnimationFrame(pollGamepad);
    return () => window.cancelAnimationFrame(animationFrameId);
  }, [canAcceptInput, confirm, moveSelection, presentationPhase, viewModel.choices.length]);

  return (
    <section className="absolute inset-0 z-40 grid place-items-center bg-[#2b1a10]/45 p-6 text-[#3b2414] backdrop-blur-[2px]">
      <div className="w-[min(56rem,94%)] rounded-[34px] border-[5px] border-[#6b4424] bg-[#fff4d4]/97 p-8 text-center shadow-[0_12px_0_rgba(107,68,36,0.48)]">
        <ExplorationEventContent viewModel={viewModel} />
        {viewModel.presentationPhase === "prompt" && viewModel.isChoiceListVisible ? (
          <ExplorationEventChoiceList viewModel={viewModel} onSelectChoice={setSelectedChoiceIndex} />
        ) : viewModel.presentationPhase === "prompt" ? (
          <button
            type="button"
            className="mt-6 min-h-12 rounded-full border-[3px] border-[#623716] bg-[#fff0b9] px-8 text-sm font-black shadow-[0_4px_0_#623716] transition hover:-translate-y-0.5 hover:bg-[#fff6cc] focus:outline-none focus:ring-4 focus:ring-[#d9a34e]/50"
            onClick={confirm}
          >
            {viewModel.confirmLabel}
          </button>
        ) : (
          <button
            type="button"
            className="mt-6 min-h-12 rounded-full border-[3px] border-[#623716] bg-[#fff0b9] px-8 text-sm font-black shadow-[0_4px_0_#623716] transition hover:-translate-y-0.5 hover:bg-[#fff6cc] focus:outline-none focus:ring-4 focus:ring-[#d9a34e]/50"
            onClick={confirm}
          >
            {viewModel.confirmLabel}
          </button>
        )}
      </div>
    </section>
  );
};
