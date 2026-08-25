"use client";

import Image from "next/image";
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import type { BattleGrowthResultViewModel, BattleRewardViewModel } from "@/features/battle/types";
import styles from "./BattleScreen.module.css";

export type BattleResultPanelProps = {
  errorMessage?: string | null;
  isSaving?: boolean;
  onLevelUpPresentationAudio?: (growthResult: BattleGrowthResultViewModel) => void;
  onContinue?: () => void;
  rewardViewModel: BattleRewardViewModel;
};

type ResultPresentationStep =
  | { kind: "party-exp" }
  | { kind: "growth"; growthResults: readonly BattleGrowthResultViewModel[] }
  | { kind: "currency" }
  | { kind: "recipe" }
  | { kind: "complete" };

const RESULT_STEP_ANIMATION_MS = 900;

const statRows = [
  { key: "hp", label: "HP" },
  { key: "attack", label: "攻撃" },
  { key: "defense", label: "防御" },
  { key: "sp", label: "SP" },
] as const;

const hasGrowthReward = (growthResult: BattleGrowthResultViewModel) =>
  growthResult.level.leveledUp ||
  growthResult.learnedMoveNames.length > 0 ||
  statRows.some((row) => growthResult.statIncreases[row.key] > 0);

const getExpRatio = (growthResult: BattleGrowthResultViewModel, useNext: boolean) => {
  const value = useNext ? growthResult.experience.next : growthResult.experience.previous;
  const range = growthResult.experience.levelEnd - growthResult.experience.levelStart;
  if (range <= 0) return 1;
  return Math.max(0, Math.min(1, (value - growthResult.experience.levelStart) / range));
};

const createResultPresentationSteps = (rewardViewModel: BattleRewardViewModel): ResultPresentationStep[] => {
  const growthResults = rewardViewModel.growthResults.filter(hasGrowthReward);
  return [
    { kind: "party-exp" },
    ...(growthResults.length > 0 ? [{ kind: "growth", growthResults } satisfies ResultPresentationStep] : []),
    { kind: "currency" },
    ...((rewardViewModel.recipeRewards?.length ?? 0) > 0 ? [{ kind: "recipe" } satisfies ResultPresentationStep] : []),
    { kind: "complete" },
  ];
};

export const BattleResultPanel = ({
  errorMessage = null,
  isSaving = false,
  onLevelUpPresentationAudio,
  onContinue,
  rewardViewModel,
}: BattleResultPanelProps) => {
  const steps = useMemo(() => createResultPresentationSteps(rewardViewModel), [rewardViewModel]);
  const [stepIndex, setStepIndex] = useState(0);
  const [isAnimationComplete, setIsAnimationComplete] = useState(false);
  const levelUpAudioNotifiedRef = useRef(new Set<string>());
  const step = useMemo(
    () => steps[Math.min(stepIndex, steps.length - 1)] ?? { kind: "complete" as const },
    [stepIndex, steps],
  );

  useEffect(() => {
    const timeoutId = window.setTimeout(() => setIsAnimationComplete(true), RESULT_STEP_ANIMATION_MS);
    return () => window.clearTimeout(timeoutId);
  }, [stepIndex]);

  useEffect(() => {
    if (step.kind !== "growth") return;
    for (const growthResult of step.growthResults) {
      if (!growthResult.level.leveledUp || levelUpAudioNotifiedRef.current.has(growthResult.instanceId)) continue;
      levelUpAudioNotifiedRef.current.add(growthResult.instanceId);
      onLevelUpPresentationAudio?.(growthResult);
    }
  }, [onLevelUpPresentationAudio, step]);

  const advance = useCallback(() => {
    if (isSaving) return;
    if (!isAnimationComplete) {
      setIsAnimationComplete(true);
      return;
    }
    if (step.kind === "complete") {
      onContinue?.();
      return;
    }
    setIsAnimationComplete(false);
    setStepIndex((current) => Math.min(current + 1, steps.length - 1));
  }, [isAnimationComplete, isSaving, onContinue, step.kind, steps.length]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.repeat) return;
      if (event.key !== "Enter" && event.key !== " " && event.key !== "Spacebar") return;
      event.preventDefault();
      event.stopPropagation();
      advance();
    };
    window.addEventListener("keydown", handleKeyDown, { capture: true });
    return () => window.removeEventListener("keydown", handleKeyDown, { capture: true });
  }, [advance]);

  const animated = isAnimationComplete ? styles.resultAnimationComplete : styles.resultAnimationPlaying;

  return (
    <section
      aria-label="バトルリザルト"
      className={styles.resultPanel}
      onClick={advance}
      role="button"
      tabIndex={0}
    >
      <div className={styles.resultBoard}>
        <p className={styles.outcomeKicker}>BATTLE RESULT</p>
        <h2 className={styles.outcomeTitle}>今日の成長</h2>
        <div className={styles.resultFoodLineup}>
          {rewardViewModel.growthResults.map((growthResult) => (
            <article
              className={`${styles.resultFoodCard} ${step.kind === "growth" && hasGrowthReward(growthResult) ? styles.resultFoodLevelUp : ""}`}
              key={growthResult.instanceId}
            >
              <Image alt="" className={styles.resultFoodPortrait} height={180} src={growthResult.portraitSrc} unoptimized width={180} />
              <h3 className={styles.resultGrowthName}>{growthResult.foodName}</h3>
              <div className={styles.resultLevelLine}>
                Lv {step.kind === "party-exp" && !isAnimationComplete ? growthResult.level.previous : growthResult.level.next}
              </div>
              <div className={styles.resultExpTrack} style={{ "--result-exp-start": `${getExpRatio(growthResult, false) * 100}%`, "--result-exp-end": `${getExpRatio(growthResult, step.kind !== "party-exp" || isAnimationComplete) * 100}%` } as CSSProperties}>
                <div className={`${styles.resultExpFill} ${animated}`} />
              </div>
              <div className={styles.resultExpValue}>{growthResult.experienceGained.displayValue} EXP</div>
            </article>
          ))}
        </div>

        {step.kind === "party-exp" ? (
          <div className={styles.resultRewardCard}>
            <strong>{rewardViewModel.experience.displayValue} EXP</strong>
            <span>みんなに経験値が入った！</span>
          </div>
        ) : null}

        {step.kind === "growth" ? (
          <div className={`${styles.resultRewardCard} ${styles.resultSparkleCard}`}>
            <strong>LEVEL UP!</strong>
            <div className={styles.resultGrowthList}>
              {step.growthResults.map((growthResult) => {
                const visibleStatRows = statRows.filter((row) => growthResult.statIncreases[row.key] > 0);
                return (
                  <article className={styles.resultGrowthCard} key={growthResult.instanceId}>
                    <h3 className={styles.resultGrowthName}>{growthResult.foodName} {growthResult.level.displayValue}</h3>
                    {growthResult.learnedMoveNames.length > 0 ? (
                      <ul className={styles.resultLearnedMoveList}>
                        {growthResult.learnedMoveNames.map((moveName) => <li key={moveName}>新しい技「{moveName}」</li>)}
                      </ul>
                    ) : null}
                    {visibleStatRows.length > 0 ? (
                      <dl className={styles.resultGrowthRows}>
                        {visibleStatRows.map((row) => (
                          <div className={styles.resultGrowthRow} key={row.key}>
                            <dt>{row.label}</dt>
                            <dd>+{growthResult.statIncreases[row.key]}</dd>
                          </div>
                        ))}
                      </dl>
                    ) : null}
                  </article>
                );
              })}
            </div>
          </div>
        ) : null}

        {step.kind === "currency" ? (
          <div className={styles.resultRewardCard}>
            <strong>獲得</strong>
            <dl className={styles.resultList}>
              <div className={styles.resultRow}>
                <dt>{rewardViewModel.fe.label}</dt>
                <dd>{rewardViewModel.fe.displayValue}</dd>
              </div>
            </dl>
          </div>
        ) : null}

        {step.kind === "recipe" ? (
          <div className={`${styles.resultRewardCard} ${styles.resultRecipeCard} ${styles.resultSparkleCard}`}>
            <strong>新しいレシピを手に入れた！</strong>
            <ul className={styles.resultLearnedMoveList}>
              {rewardViewModel.recipeRewards?.map((recipe) => <li key={recipe.name}>{recipe.name}</li>)}
            </ul>
          </div>
        ) : null}

        {step.kind === "complete" ? (
          <div className={styles.resultRewardCard}>
            <strong>冒険へ戻ろう</strong>
            <span>報酬を確認しました。</span>
          </div>
        ) : null}

        {errorMessage ? <p className={styles.resultError}>{errorMessage}</p> : null}
        <p className={styles.resultInputHint}>クリック / Enter / Space で進む</p>
      </div>
    </section>
  );
};
