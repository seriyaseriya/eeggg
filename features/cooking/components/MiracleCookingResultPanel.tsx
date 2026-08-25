"use client";

import Image from "next/image";
import { useCallback, useEffect, useMemo, useState } from "react";
import { miracleCookingPresentationTokens } from "@/features/cooking/components/miracleCookingPresentationTokens";
import type {
  MiracleCookingInheritedSkillViewModel,
  MiracleCookingResultViewModel,
} from "@/features/cooking/logic/createMiracleCookingResultViewModel";
import type { FoodStats } from "@/features/food/types";

export type MiracleCookingResultPanelProps = {
  result: MiracleCookingResultViewModel;
  onContinueCooking: () => void;
  onExitKiln: () => void;
  onOpenPartyFormation?: () => void;
};

type ResultStage = "absorb" | "charge" | "reveal" | "skills" | "choice";

const RESULT_STAGE_ORDER: readonly ResultStage[] = ["absorb", "charge", "reveal", "skills", "choice"];
const RESULT_STAGE_INTERVAL_MS = miracleCookingPresentationTokens.chargeDurationMs;

const statRows: readonly { key: keyof FoodStats; label: string }[] = [
  { key: "hp", label: "HP" },
  { key: "attack", label: "Attack" },
  { key: "defense", label: "Defense" },
  { key: "sp", label: "SP" },
];

const hasAnyStatBonus = (stats: FoodStats) => statRows.some((row) => stats[row.key] > 0);

const getStageIndex = (stage: ResultStage) => RESULT_STAGE_ORDER.indexOf(stage);

const getNextStage = (stage: ResultStage): ResultStage =>
  RESULT_STAGE_ORDER[Math.min(getStageIndex(stage) + 1, RESULT_STAGE_ORDER.length - 1)];

const isStageVisible = (currentStage: ResultStage, targetStage: ResultStage) =>
  getStageIndex(currentStage) >= getStageIndex(targetStage);

const SkillList = ({
  skills,
  title,
}: {
  skills: readonly MiracleCookingInheritedSkillViewModel[];
  title: string;
}) => {
  if (skills.length === 0) return null;

  return (
    <div className="rounded-[22px] border-2 border-[#d0a263] bg-[#fff9e6] p-5">
      <h4 className="text-lg font-black">{title}</h4>
      <ul className="mt-4 grid gap-3 sm:grid-cols-2">
        {skills.map((skill) => (
          <li
            key={skill.skillId}
            className="rounded-[14px] border-2 border-[#d0a263] bg-[#fff4d4] px-4 py-3 text-base font-bold"
          >
            {skill.name}
          </li>
        ))}
      </ul>
    </div>
  );
};

export const MiracleCookingResultPanel = ({
  onContinueCooking,
  onExitKiln,
  onOpenPartyFormation,
  result,
}: MiracleCookingResultPanelProps) => {
  const [stage, setStage] = useState<ResultStage>("absorb");
  const [choiceIndex, setChoiceIndex] = useState(0);
  const isChoiceStage = stage === "choice";

  const choices = useMemo(
    () => [
      { label: "まだ続ける", action: onContinueCooking },
      { label: "調理釜を出る", action: onExitKiln },
    ],
    [onContinueCooking, onExitKiln],
  );

  useEffect(() => {
    if (stage === "choice") return undefined;
    const timer = window.setTimeout(() => {
      setStage((currentStage) => getNextStage(currentStage));
    }, RESULT_STAGE_INTERVAL_MS);
    return () => window.clearTimeout(timer);
  }, [stage]);

  const advance = useCallback(() => {
    if (stage !== "choice") {
      setStage(getNextStage(stage));
      return;
    }
    choices[choiceIndex]?.action();
  }, [choiceIndex, choices, stage]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.repeat) return;
      if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
        if (isChoiceStage) {
          event.preventDefault();
          setChoiceIndex((current) => Math.max(0, current - 1));
        }
        return;
      }
      if (event.key === "ArrowRight" || event.key === "ArrowDown") {
        if (isChoiceStage) {
          event.preventDefault();
          setChoiceIndex((current) => Math.min(choices.length - 1, current + 1));
        }
        return;
      }
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        advance();
      }
      if (event.key === "Escape") {
        event.preventDefault();
        if (stage === "choice") {
          onContinueCooking();
        } else {
          setStage("choice");
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [advance, choices.length, isChoiceStage, onContinueCooking, stage]);

  return (
    <div className="grid min-h-0 gap-6 overflow-y-auto p-7 lg:grid-cols-[0.95fr_1.05fr] xl:p-8">
      <section
        className="relative flex min-h-[36rem] flex-col items-center justify-center overflow-hidden rounded-[24px] border-2 border-[#d0a263] bg-[#fff9e6] p-7 text-center"
        onClick={(event) => {
          if (event.target instanceof HTMLElement && event.target.closest("button")) return;
          advance();
        }}
      >
        <div
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(255,236,148,0.7),rgba(255,249,230,0)_58%)]"
          style={{ opacity: miracleCookingPresentationTokens.sparkleIntensity }}
        />
        <div
          className={`pointer-events-none absolute left-1/2 top-[43%] -translate-x-1/2 -translate-y-1/2 rounded-b-[48%] rounded-t-[42%] border-[5px] border-[#6b4424] bg-[#8f5a31] shadow-[inset_0_12px_0_rgba(255,255,255,0.16)] transition ${
            isStageVisible(stage, "charge") ? "motion-safe:animate-pulse" : ""
          }`}
          style={{
            height: 160 + miracleCookingPresentationTokens.potShakeStrengthPx,
            width: 192 + miracleCookingPresentationTokens.potShakeStrengthPx,
            boxShadow: `inset 0 12px 0 rgba(255,255,255,0.16), 0 0 ${miracleCookingPresentationTokens.glowStrengthPx}px rgba(255,185,64,0.6)`,
            transitionDuration: `${miracleCookingPresentationTokens.absorbDurationMs}ms`,
          }}
          aria-hidden="true"
        />
        <div
          className={`pointer-events-none absolute left-1/2 top-[27%] h-24 w-56 -translate-x-1/2 rounded-full bg-[#fff4d4]/60 blur-xl transition ${
            isStageVisible(stage, "charge") ? "opacity-100" : "opacity-20"
          }`}
          style={{
            opacity: isStageVisible(stage, "charge") ? miracleCookingPresentationTokens.steamStrengthOpacity : 0.2,
            transitionDuration: `${miracleCookingPresentationTokens.chargeDurationMs}ms`,
          }}
          aria-hidden="true"
        />
        <div className="relative z-10 flex min-h-44 w-full items-center justify-center">
          {result.parentPortraits.map((parent, index) => (
            <div
              key={parent.instanceId}
              className={`absolute rounded-[22px] border-2 border-[#d0a263] bg-[#fff4d4] p-3 shadow-[0_4px_0_#d0a263] transition-all ${
                stage === "absorb"
                  ? index === 0
                    ? "-translate-x-36 opacity-100"
                    : index === 1
                      ? "translate-x-36 opacity-100"
                      : "translate-y-20 opacity-100"
                  : "translate-x-0 translate-y-8 scale-50 opacity-0"
              }`}
              style={{ transitionDuration: `${miracleCookingPresentationTokens.absorbDurationMs}ms` }}
            >
              <Image
                src={parent.portraitSrc}
                alt={parent.name}
                width={miracleCookingPresentationTokens.parentFoodSizePx}
                height={miracleCookingPresentationTokens.parentFoodSizePx}
                className="h-24 w-24 object-contain"
                draggable={false}
              />
            </div>
          ))}
        </div>

        {isStageVisible(stage, "reveal") ? (
          <div
            key={result.childFoodInstanceId}
            className="relative z-10 mt-1 rounded-[28px] border-2 border-[#d0a263] bg-[#fff4d4] p-6 transition motion-safe:animate-pulse"
            style={{ boxShadow: `0 0 ${miracleCookingPresentationTokens.glowStrengthPx}px rgba(255,197,79,0.72)` }}
          >
            <Image
              src={result.portraitSrc}
              alt={result.childName}
              width={miracleCookingPresentationTokens.revealFoodSizePx}
              height={miracleCookingPresentationTokens.revealFoodSizePx}
              className="h-64 w-64 object-contain"
              draggable={false}
            />
          </div>
        ) : (
          <p className="relative z-10 mt-4 rounded-[18px] border-2 border-[#d0a263] bg-[#fff4d4] px-5 py-3 text-xl font-black">
            調理釜が光をためています
          </p>
        )}

        <h3 className="relative z-10 mt-5 text-4xl font-black">{result.childName}</h3>

        {isStageVisible(stage, "skills") ? (
          <div className="relative z-10 mt-4 grid gap-2">
            {result.inheritedActiveSkills.length > 0 ? (
              <p className="rounded-[16px] bg-[#dff0c5] px-5 py-3 text-base font-black text-[#31582f]">
                技を受け継いだ！
              </p>
            ) : null}
            {result.inheritedPassiveSkills.length > 0 ? (
              <p className="rounded-[16px] bg-[#dcecff] px-5 py-3 text-base font-black text-[#284c7a]">
                恩恵を受け継いだ！
              </p>
            ) : null}
            {result.isHeroInherited ? (
              <p className="rounded-[16px] bg-[#dff0c5] px-5 py-3 text-base font-black text-[#31582f]">
                主人公の力を引き継ぎました。
              </p>
            ) : null}
            {result.grantedModifierName ? (
              <p className="rounded-[16px] bg-[#ffe2a8] px-5 py-3 text-base font-black text-[#7a4a25]">
                修飾詞「{result.grantedModifierName}」が付きました。
              </p>
            ) : null}
            {result.isNewDiscovery ? (
              <p className="rounded-[16px] bg-[#fff0b9] px-5 py-3 text-base font-black text-[#7a4a25]">
                図鑑に新しく登録されました。
              </p>
            ) : null}
          </div>
        ) : null}

        <p className="relative z-10 mt-5 text-xs font-black text-[#7a4a25]">
          クリック / Enter / Spaceで演出を進めます。
        </p>
      </section>

      <section className="grid min-h-0 content-start gap-5">
        {hasAnyStatBonus(result.inheritedStatBonuses) ? (
          <div className="rounded-[22px] border-2 border-[#d0a263] bg-[#fff9e6] p-5">
            <h4 className="text-lg font-black">受け継いだ能力</h4>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {statRows
                .filter((row) => result.inheritedStatBonuses[row.key] > 0)
                .map((row) => (
                  <dl
                    key={row.key}
                    className="grid grid-cols-[5rem_1fr] rounded-[14px] border-2 border-[#d0a263] bg-[#fff4d4] px-4 py-3 text-base font-bold"
                  >
                    <dt className="font-black">{row.label}</dt>
                    <dd>+{result.inheritedStatBonuses[row.key]}</dd>
                  </dl>
                ))}
            </div>
          </div>
        ) : null}

        <SkillList skills={result.inheritedActiveSkills} title="継承Active Skill" />
        <SkillList skills={result.inheritedPassiveSkills} title="継承Passive / Benefit" />

        <div className="rounded-[22px] border-2 border-[#d0a263] bg-[#fff9e6] p-5">
          <h4 className="text-lg font-black">最終ステータス</h4>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {statRows.map((row) => (
              <dl
                key={row.key}
                className="grid grid-cols-[5rem_1fr] rounded-[14px] border-2 border-[#d0a263] bg-[#fff4d4] px-4 py-3 text-base font-bold"
              >
                <dt className="font-black">{row.label}</dt>
                <dd>{result.finalStats[row.key]}</dd>
              </dl>
            ))}
          </div>
        </div>

        {isChoiceStage ? (
          <div className="rounded-[22px] border-2 border-[#d0a263] bg-[#fff9e6] p-5">
            <h4 className="text-lg font-black">調理を続けますか？</h4>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {choices.map((choice, index) => (
                <button
                  key={choice.label}
                  type="button"
                  onClick={choice.action}
                  className={`min-h-12 rounded-full border-[3px] px-5 text-sm font-black shadow-[0_4px_0_rgba(49,88,47,0.75)] ${
                    choiceIndex === index
                      ? "border-[#31582f] bg-[#4f8d55] text-[#fff4d4] ring-4 ring-[#dff0c5]"
                      : "border-[#623716] bg-[#fff0b9]"
                  }`}
                >
                  {choice.label}
                </button>
              ))}
            </div>
            {onOpenPartyFormation ? (
              <button
                type="button"
                onClick={onOpenPartyFormation}
                className="mt-4 min-h-11 w-full rounded-full border-[3px] border-[#31582f] bg-[#fff8dc] px-5 text-sm font-black shadow-[0_4px_0_#31582f]"
              >
                編成を開く
              </button>
            ) : null}
          </div>
        ) : null}
      </section>
    </div>
  );
};
