"use client";

import Image from "next/image";
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import type { FoodDefinition, FoodInstance, FoodRank, FoodStats } from "@/features/food/types";
import { getFoodRankLabel, getFoodSystemLabel } from "@/features/food/logic/foodDisplayLabels";
import { resolveFoodPortrait } from "@/features/portraits/logic/resolveFoodPortrait";
import {
  getSkillDefinition,
  isActiveMoveSkillDefinition,
  isPassiveBenefitSkillDefinition,
} from "@/features/skills/logic/skillDefinitions";
import type { SkillId } from "@/features/game/types/ids";

export type NormalCookingResultPanelProps = {
  foodDefinitions: readonly Pick<FoodDefinition, "id" | "name" | "rank" | "system">[];
  foodInstance: FoodInstance;
  onReturnToRecipeList: () => void;
};

const RESULT_REVEAL_DURATION_MS = 900;
const RESULT_FOOD_SIZE_PX = 320;
const RESULT_CONTENT_MAX_WIDTH_REM = 68;
const RESULT_PANEL_GAP_REM = 1.25;
const RESULT_SPARKLE_INTENSITY = 0.92;

const statRows: readonly { key: keyof FoodStats; label: string }[] = [
  { key: "hp", label: "HP" },
  { key: "attack", label: "Attack" },
  { key: "defense", label: "Defense" },
  { key: "sp", label: "SP" },
];

const rankAccentByRank = {
  basic: "from-[#fff9e6] to-[#f5dfaa]",
  popular: "from-[#f4fff0] to-[#cfeebd]",
  premium: "from-[#eef6ff] to-[#cbdfff]",
  golden: "from-[#fff6c7] to-[#f2bd4f]",
} as const satisfies Record<FoodRank, string>;

const getResolvedSkills = (skillIds: readonly SkillId[], kind: "active" | "passive") =>
  skillIds.flatMap((skillId) => {
    const skill = getSkillDefinition(skillId);
    if (!skill) return [];
    if (kind === "active" && !isActiveMoveSkillDefinition(skill)) return [];
    if (kind === "passive" && !isPassiveBenefitSkillDefinition(skill)) return [];
    return [skill];
  });

export const NormalCookingResultPanel = ({
  foodDefinitions,
  foodInstance,
  onReturnToRecipeList,
}: NormalCookingResultPanelProps) => {
  const [isAnimationComplete, setIsAnimationComplete] = useState(false);
  const inputReadyRef = useRef(false);
  const foodDefinition = foodDefinitions.find((food) => food.id === foodInstance.foodId);
  const portrait = foodDefinition ? resolveFoodPortrait(foodDefinition.id, foodDefinition.name) : null;
  const activeSkills = useMemo(
    () => getResolvedSkills(foodInstance.knownMoveIds, "active"),
    [foodInstance.knownMoveIds],
  );
  const passiveSkills = useMemo(
    () => getResolvedSkills(foodInstance.knownBenefitIds, "passive"),
    [foodInstance.knownBenefitIds],
  );

  useEffect(() => {
    inputReadyRef.current = false;
    const readyFrame = requestAnimationFrame(() => {
      inputReadyRef.current = true;
    });
    const revealTimer = window.setTimeout(() => {
      setIsAnimationComplete(true);
    }, RESULT_REVEAL_DURATION_MS);

    return () => {
      cancelAnimationFrame(readyFrame);
      window.clearTimeout(revealTimer);
    };
  }, [foodInstance.instanceId]);

  const handleAdvance = useCallback(
    (forceReturn = false) => {
      if (!inputReadyRef.current) return;
      if (forceReturn || isAnimationComplete) {
        onReturnToRecipeList();
        return;
      }
      setIsAnimationComplete(true);
    },
    [isAnimationComplete, onReturnToRecipeList],
  );

  const handleKeyDown = useCallback(
    (event: KeyboardEvent<HTMLDivElement>) => {
      if (event.repeat) return;
      if (event.key === " " || event.key === "Enter") {
        event.preventDefault();
        handleAdvance(false);
        return;
      }
      if (event.key === "Escape") {
        event.preventDefault();
        handleAdvance(true);
      }
    },
    [handleAdvance],
  );

  if (!foodDefinition || !portrait) {
    return (
      <div className="grid place-items-center p-8 text-center">
        <p className="rounded-[22px] border-2 border-[#d0a263] bg-[#fff9e6] px-6 py-5 text-xl font-black">
          完成したフードの情報を確認できませんでした。
        </p>
      </div>
    );
  }

  const resultStyle = {
    "--normal-cooking-result-food-size": `${RESULT_FOOD_SIZE_PX}px`,
    "--normal-cooking-result-content-width": `${RESULT_CONTENT_MAX_WIDTH_REM}rem`,
    "--normal-cooking-result-gap": `${RESULT_PANEL_GAP_REM}rem`,
    "--normal-cooking-result-reveal-ms": `${RESULT_REVEAL_DURATION_MS}ms`,
    "--normal-cooking-result-sparkle": RESULT_SPARKLE_INTENSITY,
  } as CSSProperties;

  return (
    <div
      role="button"
      tabIndex={0}
      style={resultStyle}
      className={`relative grid min-h-0 cursor-pointer place-items-center overflow-hidden bg-gradient-to-br ${rankAccentByRank[foodDefinition.rank]} p-6 outline-none`}
      onClick={() => handleAdvance(false)}
      onKeyDown={handleKeyDown}
    >
      <div
        className="pointer-events-none absolute inset-0 opacity-[var(--normal-cooking-result-sparkle)]"
        style={{
          background:
            "radial-gradient(circle at 22% 24%, rgba(255,255,255,0.95) 0 0.45rem, transparent 0.5rem), radial-gradient(circle at 80% 18%, rgba(255,230,123,0.85) 0 0.55rem, transparent 0.6rem), radial-gradient(circle at 72% 78%, rgba(255,255,255,0.85) 0 0.4rem, transparent 0.45rem)",
        }}
      />

      <section className="relative grid w-full max-w-[var(--normal-cooking-result-content-width)] gap-[var(--normal-cooking-result-gap)] rounded-[28px] border-[5px] border-[#6b4424] bg-[#fff9e6]/95 p-6 shadow-[0_10px_0_rgba(59,36,20,0.45)] lg:grid-cols-[0.9fr_1.1fr]">
        <div className="flex flex-col items-center justify-center text-center">
          <p className="text-xs font-black tracking-[0.24em] text-[#9b6a37]">COOKED</p>
          <div
            className={`mt-4 grid h-[var(--normal-cooking-result-food-size)] w-[var(--normal-cooking-result-food-size)] place-items-center rounded-[28px] border-4 border-[#d0a263] bg-[#fff4d4] transition duration-[var(--normal-cooking-result-reveal-ms)] ${
              isAnimationComplete ? "scale-100 opacity-100" : "scale-90 opacity-70"
            }`}
          >
            <Image
              src={portrait.portraitSrc}
              alt={foodDefinition.name}
              width={420}
              height={420}
              className="h-[88%] w-[88%] object-contain drop-shadow-[0_10px_0_rgba(59,36,20,0.18)]"
              priority
            />
          </div>
          <h3 className="mt-5 text-4xl font-black text-[#3b2414]">{foodDefinition.name}</h3>
          <p className="mt-2 rounded-full border-2 border-[#d0a263] bg-[#fff0b9] px-4 py-2 text-sm font-black">
            {getFoodRankLabel(foodDefinition.rank)} / {getFoodSystemLabel(foodDefinition.system)} / Lv.{foodInstance.level}
          </p>
        </div>

        <div
          className={`grid content-center gap-4 transition delay-150 duration-500 ${
            isAnimationComplete ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"
          }`}
        >
          <div className="grid gap-3 sm:grid-cols-2">
            {statRows.map((row) => (
              <dl
                key={row.key}
                className="rounded-[18px] border-2 border-[#d0a263] bg-[#fff4d4] px-4 py-3"
              >
                <dt className="text-xs font-black tracking-[0.14em] text-[#8a5d30]">{row.label}</dt>
                <dd className="mt-1 text-3xl font-black text-[#3b2414]">{foodInstance.stats[row.key]}</dd>
              </dl>
            ))}
          </div>

          <SkillSection title="Active Skill" emptyLabel="覚えているActive Skillはありません。" skills={activeSkills} />
          <SkillSection title="Passive / Benefit" emptyLabel="覚えているPassive / Benefitはありません。" skills={passiveSkills} />

          <p className="text-center text-sm font-black text-[#7a4a25]">
            クリック / Enter / Space / Escape で戻る
          </p>
        </div>
      </section>
    </div>
  );
};

const SkillSection = ({
  emptyLabel,
  skills,
  title,
}: {
  emptyLabel: string;
  skills: readonly { id: string; name: string }[];
  title: string;
}) => (
  <div className="rounded-[20px] border-2 border-[#d0a263] bg-[#fff9e6] p-4">
    <h4 className="text-base font-black text-[#3b2414]">{title}</h4>
    {skills.length > 0 ? (
      <ul className="mt-3 grid gap-2 sm:grid-cols-2">
        {skills.map((skill) => (
          <li key={skill.id} className="rounded-full border-2 border-[#d0a263] bg-[#fff4d4] px-3 py-2 text-sm font-black">
            {skill.name}
          </li>
        ))}
      </ul>
    ) : (
      <p className="mt-3 rounded-[14px] bg-[#fff4d4] px-3 py-2 text-sm font-bold text-[#7a4a25]">
        {emptyLabel}
      </p>
    )}
  </div>
);
