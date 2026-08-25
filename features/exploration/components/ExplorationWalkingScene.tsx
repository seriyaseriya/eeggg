"use client";

import type { ExplorationAreaDefinition, ExplorationViewModel } from "@/features/exploration/logic/explorationTypes";
import { ScrollingExplorationBackground } from "@/features/exploration/components/ScrollingExplorationBackground";
import { ExplorationWalkingCharacter } from "@/features/exploration/components/ExplorationWalkingCharacter";
import { ExplorationHud } from "@/features/exploration/components/ExplorationHud";

export const ExplorationWalkingScene = ({
  definition,
  isFastForwarding,
  isPaused,
  scrollEndPercent,
  scrollStartPercent,
  speedMultiplier,
  viewModel,
}: {
  definition: ExplorationAreaDefinition;
  isFastForwarding: boolean;
  isPaused: boolean;
  scrollEndPercent: number;
  scrollStartPercent: number;
  speedMultiplier: number;
  viewModel: ExplorationViewModel;
}) => (
  <>
    <ScrollingExplorationBackground
      definition={definition}
      isPaused={isPaused}
      scrollEndPercent={scrollEndPercent}
      scrollStartPercent={scrollStartPercent}
      speedMultiplier={speedMultiplier}
    />
    <ExplorationWalkingCharacter definition={definition} isWalking={!isPaused && viewModel.phase === "walking"} />
    <ExplorationHud isFastForwarding={isFastForwarding} viewModel={viewModel} />
  </>
);
