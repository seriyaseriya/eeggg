"use client";

import { useState } from "react";
import { BattleContainer, type BattleCompletionResult } from "@/features/battle/components/BattleContainer";
import type { BattleRewardDefinition, BattleState } from "@/features/battle/types";
import { sampleEvolutionRules } from "@/features/cooking/data/recipes";
import { experienceTables } from "@/features/food/data/experienceTables";
import { foodCatalog } from "@/features/food/data/foods";
import type { PlayerSaveData } from "@/features/save/types";

export type BattleDevClientProps = {
  initialBattleState: BattleState;
  initialPlayerSaveData: PlayerSaveData;
};

const DEV_BATTLE_REWARD_DEFINITION = {
  partyExperience: 120,
  earnedFe: 80,
} satisfies BattleRewardDefinition;

export const BattleDevClient = ({
  initialBattleState,
  initialPlayerSaveData,
}: BattleDevClientProps) => {
  const [receivedCompletionResult, setReceivedCompletionResult] =
    useState<BattleCompletionResult | null>(null);

  return (
    <>
      <BattleContainer
        evolutionRules={sampleEvolutionRules}
        experienceTables={experienceTables}
        foodDefinitions={foodCatalog}
        initialBattleState={initialBattleState}
        initialPlayerSaveData={initialPlayerSaveData}
        onBattleComplete={setReceivedCompletionResult}
        rewardDefinition={DEV_BATTLE_REWARD_DEFINITION}
      />
      {receivedCompletionResult ? (
        <p
          aria-live="polite"
          style={{
            bottom: "0.75rem",
            color: "#3d2413",
            fontSize: "0.75rem",
            fontWeight: 800,
            left: "0.75rem",
            margin: 0,
            position: "fixed",
            zIndex: 30,
          }}
        >
          battle-dev: {receivedCompletionResult.outcome} result received
        </p>
      ) : null}
    </>
  );
};
