import Image from "next/image";
import type { CSSProperties } from "react";
import { useEffect, useMemo, useState } from "react";
import { sampleMoveDefinitions } from "@/features/battle/data/moves";
import type { MiracleCookingCandidate } from "@/features/cooking/logic/createMiracleCookingCandidates";
import {
  getMiracleCookingKindLabel,
  isSpecialMiracleCookingKind,
} from "@/features/cooking/logic/miracleCookingDisplayLabels";
import { miracleCookingPresentationTokens } from "@/features/cooking/components/miracleCookingPresentationTokens";
import { foodCatalog } from "@/features/food/data/foods";
import { sampleModifierDefinitions } from "@/features/food/data/modifiers";
import { getFoodRankLabel, getFoodSystemLabel } from "@/features/food/logic/foodDisplayLabels";
import { formatFoodInstanceName } from "@/features/food/logic/modifier";
import type { FoodId, FoodInstance, FoodInstanceId, FoodMasterSkeleton, FoodStats } from "@/features/food/types";
import { resolveFoodPortrait } from "@/features/portraits/logic/resolveFoodPortrait";
import type { PlayerSaveData } from "@/features/save/types";
import { getSkillDefinition } from "@/features/skills/logic/skillDefinitions";

export type MiracleCookingSelectionPanelProps = {
  activeCandidate: MiracleCookingCandidate | null;
  candidates: readonly MiracleCookingCandidate[];
  noCandidateMessage: string;
  onClearParents: () => void;
  onSelectCandidate: (candidate: MiracleCookingCandidate) => void;
  onToggleParent: (instanceId: FoodInstanceId) => void;
  parentDisabledReason: (food: FoodInstance) => string | null;
  playerSaveData: PlayerSaveData;
  previewFailureMessage: string | null;
  selectedParentIds: readonly FoodInstanceId[];
  selectedParents: readonly FoodInstance[];
};

const statRows: readonly { key: keyof FoodStats; label: string }[] = [
  { key: "hp", label: "HP" },
  { key: "attack", label: "Attack" },
  { key: "defense", label: "Defense" },
  { key: "sp", label: "SP" },
];

const getFoodDefinition = (foodId: FoodId): FoodMasterSkeleton => {
  const foodDefinition = foodCatalog.find((food) => food.id === foodId);
  if (!foodDefinition) throw new RangeError(`FoodDefinition not found: ${foodId}.`);
  return foodDefinition;
};

const createFoodPortraitView = (foodId: FoodId) => {
  const definition = getFoodDefinition(foodId);
  return {
    definition,
    portraitSrc: resolveFoodPortrait(definition.id, definition.name).portraitSrc,
  };
};

const getFoodInstanceName = (food: FoodInstance) => {
  const definition = getFoodDefinition(food.foodId);
  return formatFoodInstanceName({
    baseName: food.isHero ? food.heroName : definition.name,
    modifierDefinitions: sampleModifierDefinitions,
    modifierIds: food.modifierIds,
  });
};

const getMoveName = (moveId: FoodInstance["knownMoveIds"][number]) =>
  sampleMoveDefinitions.find((move) => move.id === moveId)?.name ?? moveId;

const getModifierName = (modifierId: FoodInstance["modifierIds"][number]) =>
  sampleModifierDefinitions.find((modifier) => modifier.id === modifierId)?.displayName ?? modifierId;

const getCandidateKey = (candidate: MiracleCookingCandidate) =>
  `${candidate.kind}:${candidate.resultFoodId}:${candidate.recipeId ?? "none"}`;

const isSameCandidate = (
  left: MiracleCookingCandidate | null,
  right: MiracleCookingCandidate,
) =>
  left !== null &&
  left.kind === right.kind &&
  left.resultFoodId === right.resultFoodId &&
  left.recipeId === right.recipeId;

const FoodPortrait = ({
  alt,
  className,
  portraitSrc,
  size,
}: {
  alt: string;
  className: string;
  portraitSrc: string;
  size: number;
}) => (
  <Image
    src={portraitSrc}
    alt={alt}
    width={size}
    height={size}
    className={className}
    draggable={false}
  />
);

const FoodBadges = ({
  food,
  isParty,
}: {
  food: FoodInstance;
  isParty: boolean;
}) => (
  <div className="flex flex-wrap gap-1">
    {food.isHero ? (
      <span className="rounded-full bg-[#dff0c5] px-2 py-0.5 text-[0.65rem] font-black text-[#31582f]">
        主人公
      </span>
    ) : null}
    {isParty ? (
      <span className="rounded-full bg-[#dcecff] px-2 py-0.5 text-[0.65rem] font-black text-[#284c7a]">
        パーティ
      </span>
    ) : null}
  </div>
);

const FoodStatsRow = ({ stats }: { stats: FoodStats }) => (
  <dl className="grid grid-cols-4 gap-1 text-center text-[0.6rem] font-black text-[#623716]">
    {statRows.map((row) => (
      <div
        key={row.key}
        className="flex items-center justify-center gap-1 rounded-[8px] bg-[#fff4d4] px-1 py-0.5"
      >
        <dt>{row.label}</dt>
        <dd className="text-xs">{stats[row.key]}</dd>
      </div>
    ))}
  </dl>
);

export const MiracleCookingSelectionPanel = ({
  activeCandidate,
  candidates,
  noCandidateMessage,
  onClearParents,
  onSelectCandidate,
  onToggleParent,
  parentDisabledReason,
  playerSaveData,
  previewFailureMessage,
  selectedParentIds,
  selectedParents,
}: MiracleCookingSelectionPanelProps) => {
  const selectedMoveNames = Array.from(
    new Set(selectedParents.flatMap((food) => food.knownMoveIds)),
  ).map(getMoveName);
  const selectedBenefitNames = Array.from(
    new Set(selectedParents.flatMap((food) => food.knownBenefitIds)),
  ).map((skillId) => getSkillDefinition(skillId)?.name ?? skillId);
  const selectedModifierNames = Array.from(
    new Set(selectedParents.flatMap((food) => food.modifierIds)),
  ).map(getModifierName);
  const [detailFoodId, setDetailFoodId] = useState<FoodInstanceId | null>(null);
  const [seenSpecialCandidateKeys, setSeenSpecialCandidateKeys] = useState<readonly string[]>([]);

  const specialCandidateKeys = useMemo(
    () => candidates.filter((candidate) => isSpecialMiracleCookingKind(candidate.kind)).map(getCandidateKey),
    [candidates],
  );
  const newSpecialCandidateKey = specialCandidateKeys.find((key) => !seenSpecialCandidateKeys.includes(key)) ?? null;

  const detailFood = detailFoodId
    ? playerSaveData.ownedFoods.find((food) => food.instanceId === detailFoodId) ?? null
    : null;

  useEffect(() => {
    if (!detailFoodId) return undefined;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.repeat) return;
      if (event.key === "Escape" || event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        setDetailFoodId(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [detailFoodId]);

  return (
    <div className="relative grid min-h-0 gap-4 p-4 lg:grid-cols-[minmax(16rem,35%)_1fr]">
      <style jsx global>{`
        @keyframes specialCandidateFloat {
          0%, 100% {
            transform: translateY(0);
          }
          50% {
            transform: translateY(calc(var(--special-float, 4px) * -1));
          }
        }
        @keyframes specialCandidateIntro {
          0% {
            opacity: 0;
            transform: translate(-50%, -8px) scale(0.84);
          }
          22%, 78% {
            opacity: 1;
            transform: translate(-50%, 0) scale(1);
          }
          100% {
            opacity: 0;
            transform: translate(-50%, -4px) scale(0.96);
          }
        }
      `}</style>
      {newSpecialCandidateKey ? (
        <div
          key={newSpecialCandidateKey}
          className="pointer-events-none absolute left-1/2 top-5 z-10 rounded-full border-2 border-[#b4781e] bg-[#fff0b9] px-6 py-3 text-center text-lg font-black text-[#7a4a25] shadow-[0_0_30px_rgba(255,197,79,0.75)] animate-[specialCandidateIntro_1200ms_ease-out_1]"
          onAnimationEnd={() => {
            setSeenSpecialCandidateKeys((currentKeys) =>
              currentKeys.includes(newSpecialCandidateKey) ? currentKeys : [...currentKeys, newSpecialCandidateKey],
            );
          }}
        >
          <span className="block text-xs tracking-[0.24em]">キラン！</span>
          <span className="block">特殊配合！</span>
        </div>
      ) : null}

      <section className="grid min-h-0 grid-rows-[auto_1fr] rounded-[24px] border-2 border-[#d0a263] bg-[#fff9e6] p-3">
        <div className="pb-2">
          <h3 className="text-xl font-black">親フード一覧</h3>
          <p className="mt-1 text-xs font-bold text-[#7a4a25]">
            Lv.5以上の所持フードから選びます。
          </p>
        </div>
        <div className="min-h-0 overflow-y-auto pr-1">
          <div className="grid gap-2">
            {playerSaveData.ownedFoods.map((food) => {
              const { definition, portraitSrc } = createFoodPortraitView(food.foodId);
              const disabledReason = parentDisabledReason(food);
              const selected = selectedParentIds.includes(food.instanceId);
              const isParty = playerSaveData.partyInstanceIds.includes(food.instanceId);
              const foodName = getFoodInstanceName(food);

              return (
                <button
                  key={food.instanceId}
                  type="button"
                  disabled={disabledReason !== null && !selected}
                  onClick={() => {
                    if (selected) {
                      setDetailFoodId(food.instanceId);
                      return;
                    }
                    onToggleParent(food.instanceId);
                  }}
                  className={`grid grid-cols-[3.75rem_1fr] gap-2 rounded-[16px] border-2 p-2 text-left transition ${
                    selected
                      ? "border-[#31582f] bg-[#dff0c5] shadow-[0_3px_0_#31582f]"
                      : "border-[#d0a263] bg-[#fff4d4] hover:border-[#8a5a2c] disabled:opacity-50"
                  }`}
                >
                  <span className="flex h-14 w-14 items-center justify-center overflow-hidden rounded-[14px] border-2 border-[#d0a263] bg-[#fff9e6]">
                    <FoodPortrait
                      portraitSrc={portraitSrc}
                      alt={foodName}
                      size={88}
                      className="h-11 w-11 object-contain"
                    />
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-black">{foodName}</span>
                    <span className="mt-1 block text-xs font-bold text-[#7a4a25]">
                      Lv.{food.level} / {getFoodRankLabel(definition.rank)} / {getFoodSystemLabel(definition.system)}
                    </span>
                    <span className="mt-1 block">
                      <FoodBadges food={food} isParty={isParty} />
                    </span>
                    {disabledReason && !selected ? (
                      <span className="mt-1 block text-xs font-black text-[#8d2d1f]">{disabledReason}</span>
                    ) : null}
                    {selected ? (
                      <span className="mt-1 block text-[0.65rem] font-black text-[#31582f]">
                        クリックで詳細
                      </span>
                    ) : null}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <section className="grid min-h-0 grid-rows-[7.25rem_minmax(0,1fr)_3.75rem] gap-2">
        <section className="overflow-hidden rounded-[22px] border-2 border-[#d0a263] bg-[#fff9e6] p-2">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-base font-black">選択中の親フード</h3>
            <button
              type="button"
              className="rounded-full border-2 border-[#623716] bg-[#fff0b9] px-3 py-1 text-[0.65rem] font-black"
              onClick={onClearParents}
            >
              すべて外す
            </button>
          </div>
          <div className="mt-1.5 grid gap-1.5 xl:grid-cols-3">
            {[0, 1, 2].map((index) => {
              const food = selectedParents[index] ?? null;
              if (!food) {
                return (
                  <div
                    key={index}
                    className="flex min-h-14 items-center justify-center rounded-[14px] border-2 border-dashed border-[#d0a263] bg-[#fff4d4]/70 text-[0.7rem] font-black text-[#7a4a25]"
                  >
                    + 親を追加
                  </div>
                );
              }

              const { definition, portraitSrc } = createFoodPortraitView(food.foodId);
              const foodName = getFoodInstanceName(food);
              return (
                <button
                  key={food.instanceId}
                  type="button"
                  className="rounded-[16px] border-2 border-[#d0a263] bg-[#fff4d4] p-1.5 text-left transition hover:border-[#8a5a2c]"
                  onClick={() => setDetailFoodId(food.instanceId)}
                >
                  <div className="grid grid-cols-[3.25rem_1fr] gap-1.5">
                    <div className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-[12px] bg-[#fff9e6]">
                      <FoodPortrait
                        portraitSrc={portraitSrc}
                        alt={foodName}
                        size={80}
                        className="h-11 w-11 object-contain"
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-black">{foodName}</p>
                      <p className="mt-0.5 text-[0.68rem] font-bold text-[#7a4a25]">
                        Lv.{food.level} / {getFoodRankLabel(definition.rank)} / {getFoodSystemLabel(definition.system)}
                      </p>
                    </div>
                  </div>
                  <div className="mt-1.5">
                    <FoodStatsRow stats={food.stats} />
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        <section className="grid min-h-0 grid-rows-[auto_1fr] rounded-[24px] border-2 border-[#d0a263] bg-[#fff9e6] p-3">
          <div className="pb-1.5">
            <h3 className="text-xl font-black">生まれる可能性のあるフード</h3>
            {candidates.length === 0 ? (
              <p className="mt-2 rounded-[14px] bg-[#fff0b9] px-3 py-2 text-sm font-bold">{noCandidateMessage}</p>
            ) : null}
            {previewFailureMessage ? (
              <p className="mt-2 rounded-[14px] bg-[#ffd8c9] px-3 py-2 text-sm font-black text-[#8d2d1f]">{previewFailureMessage}</p>
            ) : null}
          </div>
          <div className="min-h-0 overflow-y-auto pr-1">
            <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
              {candidates.map((candidate) => {
                const { definition, portraitSrc } = createFoodPortraitView(candidate.resultFoodId);
                const selected = isSameCandidate(activeCandidate, candidate);
                const special = isSpecialMiracleCookingKind(candidate.kind);
                const candidateKey = getCandidateKey(candidate);
                return (
                  <button
                    key={candidateKey}
                    type="button"
                    className={`relative rounded-[18px] border-2 p-2 text-left transition ${
                      selected
                        ? "border-[#31582f] bg-[#dff0c5] shadow-[0_3px_0_#31582f]"
                        : special
                          ? "border-[#b4781e] bg-[#fff0b9] shadow-[0_3px_0_rgba(180,120,30,0.55)] hover:border-[#8a5a2c]"
                          : "border-[#d0a263] bg-[#fff4d4] hover:border-[#8a5a2c]"
                    } ${special ? "motion-safe:animate-[specialCandidateFloat_1.8s_ease-in-out_infinite]" : ""}`}
                    style={special ? { "--special-float": `${miracleCookingPresentationTokens.specialCombinationFloatPx}px` } as CSSProperties : undefined}
                    onClick={() => onSelectCandidate(candidate)}
                  >
                    {special ? (
                      <span
                        className="pointer-events-none absolute inset-0 rounded-[18px] opacity-70"
                        style={{ boxShadow: `0 0 ${miracleCookingPresentationTokens.specialCombinationGlowPx}px rgba(255,197,79,0.85)` }}
                      />
                    ) : null}
                    <span className="flex h-32 items-center justify-center overflow-hidden rounded-[16px] border-2 border-[#d0a263] bg-[#fff9e6]">
                      <FoodPortrait
                        portraitSrc={portraitSrc}
                        alt={definition.name}
                        size={168}
                        className="h-28 w-28 object-contain"
                      />
                    </span>
                    <span className="mt-1.5 block truncate text-sm font-black">{definition.name}</span>
                    <span className="mt-1 block rounded-full bg-[#fff9e6] px-2 py-0.5 text-center text-[0.68rem] font-black text-[#623716]">
                      {getMiracleCookingKindLabel(candidate.kind)}
                    </span>
                    {special ? (
                      <span className="mt-1 block rounded-full bg-[#ffe2a8] px-2 py-0.5 text-center text-[0.65rem] font-black text-[#7a4a25]">
                        特殊配合
                      </span>
                    ) : null}
                    <span className="mt-1 block text-[0.68rem] font-bold text-[#7a4a25]">
                      親{selectedParents.length}体 / {getFoodRankLabel(definition.rank)} / {getFoodSystemLabel(definition.system)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        <div className="rounded-[16px] border-2 border-[#d0a263] bg-[#fff9e6] px-3 py-2 text-xs font-bold text-[#7a4a25]">
          親フードの詳しい技・恩恵・修飾詞は、選択済みカードをクリックして確認できます。
          {selectedMoveNames.length + selectedBenefitNames.length + selectedModifierNames.length > 0 ? " 現在の親情報を集計済みです。" : ""}
        </div>
      </section>

      {detailFood ? (
        <FoodDetailDialog food={detailFood} onClose={() => setDetailFoodId(null)} />
      ) : null}
    </div>
  );
};

const FoodDetailDialog = ({
  food,
  onClose,
}: {
  food: FoodInstance;
  onClose: () => void;
}) => {
  const { definition, portraitSrc } = createFoodPortraitView(food.foodId);
  const foodName = getFoodInstanceName(food);
  const activeSkills = food.knownMoveIds
    .map((skillId) => getSkillDefinition(skillId))
    .filter((skill): skill is NonNullable<ReturnType<typeof getSkillDefinition>> => skill?.skillKind === "move");
  const passiveSkills = food.knownBenefitIds
    .map((skillId) => getSkillDefinition(skillId))
    .filter((skill): skill is NonNullable<ReturnType<typeof getSkillDefinition>> => skill?.skillKind === "benefit");
  const equippedSkills = food.equippedSkillIds
    .map((skillId) => getSkillDefinition(skillId))
    .filter((skill): skill is NonNullable<ReturnType<typeof getSkillDefinition>> => skill !== undefined);
  const modifierNames = food.modifierIds.map(getModifierName);

  return (
    <div
      data-cooking-overlay="parent-detail"
      className="absolute inset-0 z-20 flex items-center justify-center bg-[#1f160d]/55 p-4"
      onClick={onClose}
    >
      <section
        className="grid max-h-[min(42rem,100%)] grid-rows-[auto_1fr] overflow-hidden rounded-[24px] border-[4px] border-[#6b4424] bg-[#fff9e6] shadow-[0_8px_0_rgba(59,36,20,0.45)]"
        style={{ width: `min(${miracleCookingPresentationTokens.parentDetailWidthRem}rem, 100%)` }}
        onClick={(event) => event.stopPropagation()}
      >
        <header className="flex items-center justify-between gap-3 border-b-2 border-[#d0a263] bg-[#e7c178] px-4 py-3">
          <div>
            <p className="text-xs font-black tracking-[0.16em] text-[#7a4a25]">PARENT FOOD</p>
            <h3 className="text-2xl font-black">{foodName}</h3>
          </div>
          <button
            type="button"
            className="rounded-full border-2 border-[#623716] bg-[#fff0b9] px-4 py-1 text-sm font-black"
            onClick={onClose}
          >
            閉じる
          </button>
        </header>
        <div className="min-h-0 overflow-y-auto p-5">
          <div className="grid gap-5 md:grid-cols-[13rem_1fr]">
            <div className="rounded-[22px] border-2 border-[#d0a263] bg-[#fff4d4] p-4 text-center">
              <Image
                src={portraitSrc}
                alt={foodName}
                width={miracleCookingPresentationTokens.parentDetailPortraitSizePx}
                height={miracleCookingPresentationTokens.parentDetailPortraitSizePx}
                className="mx-auto h-44 w-44 object-contain"
                draggable={false}
              />
              <p className="mt-3 text-sm font-black">
                {getFoodRankLabel(definition.rank)} / {getFoodSystemLabel(definition.system)}
              </p>
              <p className="mt-1 text-sm font-bold text-[#7a4a25]">Lv.{food.level}</p>
            </div>
            <div className="grid content-start gap-3">
              <FoodStatsRow stats={food.stats} />
              <DetailList title="修飾詞" items={modifierNames} emptyLabel="修飾詞なし" />
              <DetailList title="習得済みActive" items={activeSkills.map((skill) => skill.name)} emptyLabel="Activeなし" />
              <DetailList title="習得済みPassive / Benefit" items={passiveSkills.map((skill) => skill.name)} emptyLabel="Passiveなし" />
              <DetailList title="現在装備中Skill" items={equippedSkills.map((skill) => skill.name)} emptyLabel="装備なし" />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

const DetailList = ({
  emptyLabel,
  items,
  title,
}: {
  emptyLabel: string;
  items: readonly string[];
  title: string;
}) => (
  <div className="rounded-[16px] border-2 border-[#d0a263] bg-[#fff4d4] p-3">
    <h4 className="text-sm font-black">{title}</h4>
    <div className="mt-2 flex flex-wrap gap-1.5">
      {items.length > 0 ? (
        items.map((item) => (
          <span key={item} className="rounded-full bg-[#fff9e6] px-2 py-1 text-xs font-bold">
            {item}
          </span>
        ))
      ) : (
        <span className="text-xs font-bold text-[#7a4a25]">{emptyLabel}</span>
      )}
    </div>
  </div>
);
