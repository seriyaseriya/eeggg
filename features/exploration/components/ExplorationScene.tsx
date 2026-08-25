"use client";

import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from "react";
import { ExplorationEventOverlay } from "@/features/exploration/components/ExplorationEventOverlay";
import { ExplorationTransition } from "@/features/exploration/components/ExplorationTransition";
import { ExplorationWalkingScene } from "@/features/exploration/components/ExplorationWalkingScene";
import { getExplorationAreaDefinition } from "@/features/exploration/data/explorationDefinitions";
import { resolveNextExplorationEvent } from "@/features/exploration/logic/explorationEventResolver";
import { normalizeExplorationSpeedMultiplier } from "@/features/exploration/logic/explorationProgress";
import { advanceExplorationPhase, createInitialExplorationState } from "@/features/exploration/logic/explorationStateMachine";
import type { ExplorationBattleRequest } from "@/features/exploration/logic/explorationBattleGateway";
import type { ExplorationAreaId, ExplorationRunKind, ExplorationState, ExplorationStateEvent } from "@/features/exploration/logic/explorationTypes";
import { createExplorationViewModel } from "@/features/exploration/logic/explorationViewModel";
import type { ExplorationCompanionJoinRequest } from "@/features/exploration/logic/explorationCompanionJoin";
import type { ExplorationResolvedEventResult } from "@/features/exploration/logic/explorationEventResult";

const isConfirmKey = (key: string) => key === "Enter" || key === " " || key === "Spacebar";

export const ExplorationScene = ({
  areaId,
  initialState,
  onBattleRequest,
  onCompanionJoinRequest,
  onComplete,
  onFeRewardRequest,
  onReturnFoodTownRequest,
  onStartFoodTownReturnRequest,
  onStartSakuraRoadRequest,
  onStartSakuraTownRouteRequest,
  runKind = "normal",
}: {
  areaId: ExplorationAreaId;
  initialState?: ExplorationState;
  onBattleRequest?: (request: ExplorationBattleRequest, returnState: ExplorationState) => void;
  onCompanionJoinRequest?: (request: ExplorationCompanionJoinRequest) => string | null;
  onComplete?: (areaId: ExplorationAreaId) => void;
  onFeRewardRequest?: (reward: NonNullable<ExplorationResolvedEventResult["feReward"]>) => string | null;
  onReturnFoodTownRequest?: () => void;
  onStartFoodTownReturnRequest?: () => void;
  onStartSakuraRoadRequest?: () => void;
  onStartSakuraTownRouteRequest?: () => void;
  runKind?: ExplorationRunKind;
}) => {
  const definition = useMemo(() => getExplorationAreaDefinition(areaId), [areaId]);
  const [state, dispatch] = useReducer(
    (currentState: ExplorationState, event: ExplorationStateEvent) =>
      advanceExplorationPhase(currentState, event, definition),
    initialState ?? { areaId, runKind },
    (initializer) => initialState ?? createInitialExplorationState(initializer),
  );
  const [isFastForwarding, setIsFastForwarding] = useState(false);
  const speedMultiplier = normalizeExplorationSpeedMultiplier({
    isFastForwarding,
    fastForwardMultiplier: definition.fastForwardMultiplier,
  });
  const speedMultiplierRef = useRef(speedMultiplier);
  const viewModel = createExplorationViewModel({ definition, state });
  const scrollStartPercent = Math.min(
    definition.backgroundScrollDistancePercent,
    state.currentStepIndex * definition.walkingSegmentScrollDistancePercent,
  );
  const scrollEndPercent = Math.min(
    definition.backgroundScrollDistancePercent,
    scrollStartPercent + definition.walkingSegmentScrollDistancePercent,
  );

  const setFastForward = useCallback((nextValue: boolean) => {
    setIsFastForwarding((current) => (current === nextValue ? current : nextValue));
  }, []);

  const handleBattleRequest = useCallback((request: ExplorationBattleRequest) => {
    const returnState = advanceExplorationPhase(state, { type: "event-complete" }, definition);
    onBattleRequest?.(request, returnState);
  }, [definition, onBattleRequest, state]);

  useEffect(() => {
    speedMultiplierRef.current = speedMultiplier;
  }, [speedMultiplier]);

  useEffect(() => {
    if (state.phase !== "entering") return;
    const timerId = window.setTimeout(() => dispatch({ type: "fade-in-complete" }), 520);
    return () => window.clearTimeout(timerId);
  }, [state.phase]);

  useEffect(() => {
    if (state.phase !== "walking") return;

    let animationFrameId = 0;
    let previousTimestamp: number | null = null;
    let elapsedMs = 0;
    const tick = (timestamp: number) => {
      if (previousTimestamp !== null) {
        elapsedMs += (timestamp - previousTimestamp) * speedMultiplierRef.current;
      }
      previousTimestamp = timestamp;
      if (elapsedMs >= definition.walkingDurationMs) {
        dispatch({ type: "walking-complete" });
        return;
      }
      animationFrameId = window.requestAnimationFrame(tick);
    };
    animationFrameId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(animationFrameId);
  }, [definition.walkingDurationMs, state.phase]);

  useEffect(() => {
    if (state.phase !== "resolving-event") return;
    const eventId = resolveNextExplorationEvent({
      definition,
      randomSource: () => Math.random(),
      runKind: state.runKind,
      stepIndex: state.currentStepIndex,
    });
    const timerId = window.setTimeout(() => dispatch({ type: "event-ready", eventId }), 320);
    return () => window.clearTimeout(timerId);
  }, [definition, state.currentStepIndex, state.phase, state.runKind]);

  useEffect(() => {
    if (state.phase !== "leaving") return;
    const timerId = window.setTimeout(() => onComplete?.(definition.id), 520);
    return () => window.clearTimeout(timerId);
  }, [definition.id, onComplete, state.phase]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.repeat || !isConfirmKey(event.key)) return;
      if (state.phase !== "walking") return;
      event.preventDefault();
      setFastForward(true);
    };
    const handleKeyUp = (event: KeyboardEvent) => {
      if (!isConfirmKey(event.key)) return;
      event.preventDefault();
      setFastForward(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
    };
  }, [setFastForward, state.phase]);

  useEffect(() => {
    let animationFrameId = 0;
    let wasPressed = false;
    const pollGamepad = () => {
      const isPressed = Array.from(navigator.getGamepads?.() ?? []).some((gamepad) => gamepad?.buttons[0]?.pressed);
      if (state.phase === "walking" && isPressed !== wasPressed) {
        wasPressed = isPressed;
        setFastForward(isPressed);
      }
      animationFrameId = window.requestAnimationFrame(pollGamepad);
    };
    animationFrameId = window.requestAnimationFrame(pollGamepad);
    return () => window.cancelAnimationFrame(animationFrameId);
  }, [setFastForward, state.phase]);

  return (
    <section
      aria-label={viewModel.areaName}
      className="relative h-full w-full overflow-hidden bg-[#2f612f] text-[#3b2414]"
    >
      <ExplorationWalkingScene
        definition={definition}
        isFastForwarding={isFastForwarding && viewModel.canFastForward}
        isPaused={state.phase !== "walking"}
        scrollEndPercent={scrollEndPercent}
        scrollStartPercent={scrollStartPercent}
        speedMultiplier={speedMultiplier}
        viewModel={viewModel}
      />
      {viewModel.showEventOverlay && state.currentEventId ? (
        <ExplorationEventOverlay
          key={`${state.currentStepIndex}-${state.currentEventId}`}
          eventId={state.currentEventId}
          onBattleRequest={handleBattleRequest}
          onCompanionJoinRequest={onCompanionJoinRequest}
          onFeRewardRequest={onFeRewardRequest}
          onReturnFoodTownRequest={onReturnFoodTownRequest}
          onStartFoodTownReturnRequest={onStartFoodTownReturnRequest}
          onStartSakuraRoadRequest={onStartSakuraRoadRequest}
          onStartSakuraTownRouteRequest={onStartSakuraTownRouteRequest}
          onComplete={() => dispatch({ type: "event-complete" })}
        />
      ) : null}
      <ExplorationTransition phase={state.phase} />
    </section>
  );
};
