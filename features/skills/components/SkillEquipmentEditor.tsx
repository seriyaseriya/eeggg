"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { miracleCookingPresentationTokens } from "@/features/cooking/components/miracleCookingPresentationTokens";
import type { FoodInstance, FoodInstanceId } from "@/features/food/types";
import type { SkillId } from "@/features/game/types/ids";
import {
  getKnownSkillIds,
  getValidEquippedSkillIds,
  MAX_EQUIPPED_SKILL_COUNT,
} from "@/features/skills/logic/skillEquipment";
import {
  getSkillDefinition,
  isActiveMoveSkillDefinition,
  isPassiveBenefitSkillDefinition,
} from "@/features/skills/logic/skillDefinitions";
import type { SkillDefinition } from "@/features/skills/types";

const emptySkillIds: readonly SkillId[] = [];

export type SkillEquipmentFoodViewModel = {
  instanceId: FoodInstanceId;
  displayName: string;
  foodName: string;
  level: number;
  isParty: boolean;
};

export type SkillEquipmentEditorProps = {
  foods: readonly SkillEquipmentFoodViewModel[];
  selectedFood: FoodInstance | null;
  selectedFoodName: string;
  onSelectFood: (instanceId: FoodInstanceId) => void;
  onEquipSkill: (skillId: SkillId, slotIndex: number) => void;
  onUnequipSkill: (skillId: SkillId) => void;
  isProcessing?: boolean;
};

const kindLabel = (skill: SkillDefinition | undefined) => {
  if (!skill) return "不明";
  return skill.skillKind === "move" ? "技" : "恩恵";
};

const describeSkill = (skill: SkillDefinition | undefined) => {
  if (!skill) return "Skill Masterに存在しないIDです。";
  if (isActiveMoveSkillDefinition(skill)) {
    return `SP ${skill.spCost} / target ${skill.target} / role ${skill.role}`;
  }
  if (isPassiveBenefitSkillDefinition(skill)) {
    return `${skill.description} / target ${skill.target ?? "effect"}`;
  }
  return "";
};

const formatSkillDetailRows = (skill: SkillDefinition | undefined): readonly { label: string; value: string }[] => {
  if (!skill) return [{ label: "状態", value: "Skill Masterに存在しません。" }];
  const rows = [{ label: "種別", value: kindLabel(skill) }];
  if ("tierLabel" in skill) rows.push({ label: "ランク", value: skill.tierLabel });
  if ("rankLabel" in skill) rows.push({ label: "ランク", value: skill.rankLabel });
  if ("foodGroupLabel" in skill) rows.push({ label: "系統", value: skill.foodGroupLabel });
  if ("spCost" in skill && typeof skill.spCost === "number") rows.push({ label: "SP消費", value: String(skill.spCost) });
  if ("accuracy" in skill && typeof skill.accuracy === "number") rows.push({ label: "命中率", value: `${Math.round(skill.accuracy * 100)}%` });
  if ("individualCooldownSeconds" in skill && typeof skill.individualCooldownSeconds === "number") {
    rows.push({ label: "Cooldown", value: `${skill.individualCooldownSeconds}秒` });
  }
  if ("targetQuery" in skill && skill.targetQuery) rows.push({ label: "対象", value: JSON.stringify(skill.targetQuery) });
  if ("effects" in skill && Array.isArray(skill.effects)) rows.push({ label: "効果", value: skill.effects.map((effect) => effect.type).join(" / ") || "なし" });
  if ("passiveTriggers" in skill && Array.isArray(skill.passiveTriggers)) {
    rows.push({ label: "発動条件", value: skill.passiveTriggers.map((trigger) => trigger.trigger).join(" / ") || "なし" });
  }
  if ("description" in skill && typeof skill.description === "string") rows.push({ label: "説明", value: skill.description });
  return rows;
};

const SkillDetailDialog = ({
  onClose,
  skill,
}: {
  onClose: () => void;
  skill: SkillDefinition | undefined;
}) => {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.repeat) return;
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  return (
    <div className="absolute inset-0 z-20 grid place-items-center bg-[#1f160d]/55 p-4" onClick={onClose}>
      <article
        className="max-h-[min(38rem,100%)] w-[min(38rem,100%)] overflow-y-auto rounded-[24px] border-[4px] border-[#6b4424] bg-[#fff9e6] p-5 shadow-[0_8px_0_rgba(59,36,20,0.45)]"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-black tracking-[0.18em] text-[#7a4a25]">SKILL DETAIL</p>
            <h3 className="mt-1 text-3xl font-black">{skill?.name ?? "不明なSkill"}</h3>
          </div>
          <button type="button" onClick={onClose} className="rounded-full border-2 border-[#623716] bg-[#fff0b9] px-4 py-1 text-sm font-black">
            閉じる
          </button>
        </div>
        <dl className="mt-5 grid gap-3 text-sm font-bold">
          {formatSkillDetailRows(skill).map((row) => (
            <div key={row.label} className="grid gap-1 rounded-[14px] border-2 border-[#d0a263] bg-[#fff4d4] px-4 py-3">
              <dt className="font-black text-[#7a4a25]">{row.label}</dt>
              <dd className="break-words">{row.value}</dd>
            </div>
          ))}
        </dl>
      </article>
    </div>
  );
};

const sortKnownSkillIds = (
  knownSkillIds: readonly SkillId[],
  equippedSkillIds: readonly SkillId[],
) =>
  [...knownSkillIds].sort((left, right) => {
    const leftEquipped = equippedSkillIds.includes(left) ? 0 : 1;
    const rightEquipped = equippedSkillIds.includes(right) ? 0 : 1;
    if (leftEquipped !== rightEquipped) return leftEquipped - rightEquipped;
    const leftSkill = getSkillDefinition(left);
    const rightSkill = getSkillDefinition(right);
    const leftKind = leftSkill?.skillKind === "move" ? 0 : leftSkill?.skillKind === "benefit" ? 1 : 2;
    const rightKind = rightSkill?.skillKind === "move" ? 0 : rightSkill?.skillKind === "benefit" ? 1 : 2;
    if (leftKind !== rightKind) return leftKind - rightKind;
    return (leftSkill?.name ?? left).localeCompare(rightSkill?.name ?? right, "ja");
  });

export const SkillEquipmentEditor = ({
  foods,
  isProcessing = false,
  onEquipSkill,
  onSelectFood,
  onUnequipSkill,
  selectedFood,
  selectedFoodName,
}: SkillEquipmentEditorProps) => {
  const [selectedSlotIndex, setSelectedSlotIndex] = useState(0);
  const [detailSkillId, setDetailSkillId] = useState<SkillId | null>(null);
  const selectedFoodButtonRef = useRef<HTMLButtonElement | null>(null);

  const equippedSkillIds = selectedFood ? getValidEquippedSkillIds(selectedFood) : emptySkillIds;
  const knownSkillIds = useMemo(
    () => selectedFood ? sortKnownSkillIds(getKnownSkillIds(selectedFood), equippedSkillIds) : [],
    [equippedSkillIds, selectedFood],
  );

  useEffect(() => {
    selectedFoodButtonRef.current?.scrollIntoView({ block: "nearest" });
  }, [selectedFood?.instanceId]);

  const handleSkillClick = (skillId: SkillId) => {
    if (!selectedFood || isProcessing) return;
    if (equippedSkillIds.includes(skillId)) {
      onUnequipSkill(skillId);
      return;
    }
    onEquipSkill(skillId, selectedSlotIndex);
  };

  return (
    <div className="relative grid min-h-0 gap-4 lg:grid-cols-[18rem_1fr]">
      <section className="grid min-h-0 grid-rows-[auto_1fr] rounded-[18px] border-2 border-[#d0a263] bg-[#fff9e6] p-3">
        <div>
          <p className="text-xs font-black tracking-[0.18em] text-[#9b6a37]">対象フード</p>
          <h3 className="mt-1 text-xl font-black text-[#4f2c17]">フードを選択</h3>
        </div>
        <div
          className="mt-3 grid min-h-0 gap-2 overflow-y-auto pr-1"
          style={{ maxHeight: `${miracleCookingPresentationTokens.skillFoodListMaxHeightRem}rem` }}
        >
          {foods.map((food) => {
            const selected = selectedFood?.instanceId === food.instanceId;
            return (
              <button
                key={food.instanceId}
                ref={selected ? selectedFoodButtonRef : undefined}
                type="button"
                onClick={() => onSelectFood(food.instanceId)}
                className={`rounded-[14px] border-2 p-3 text-left text-sm font-bold transition ${
                  selected
                    ? "border-[#31582f] bg-[#dff0c5] ring-4 ring-[#ecffd8]"
                    : "border-[#d0a263] bg-[#fff4d4] hover:border-[#8a5a2c]"
                }`}
              >
                <span className="block truncate text-base font-black">{food.displayName}</span>
                <span className="mt-1 block text-xs text-[#7a4a25]">
                  {food.foodName} / Lv.{food.level}{food.isParty ? " / Party" : ""}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <section className="grid min-h-0 gap-4 rounded-[18px] border-2 border-[#d0a263] bg-[#fff9e6] p-4">
        {selectedFood ? (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-black tracking-[0.18em] text-[#9b6a37]">Skill Equipment</p>
                <h3 className="mt-1 text-2xl font-black text-[#4f2c17]">{selectedFoodName}</h3>
              </div>
              <p className="rounded-full border-2 border-[#d0a263] bg-[#fff4d4] px-3 py-1 text-xs font-black">
                {equippedSkillIds.length}/{MAX_EQUIPPED_SKILL_COUNT}
              </p>
            </div>

            <div className="grid gap-2 sm:grid-cols-4">
              {Array.from({ length: MAX_EQUIPPED_SKILL_COUNT }, (_, index) => {
                const skillId = equippedSkillIds[index] ?? null;
                const skill = skillId ? getSkillDefinition(skillId) : undefined;
                return (
                  <button
                    key={index}
                    type="button"
                    onClick={() => setSelectedSlotIndex(index)}
                    className={`min-h-24 rounded-[14px] border-2 p-3 text-left transition ${
                      selectedSlotIndex === index
                        ? "border-[#31582f] bg-[#dff0c5] ring-4 ring-[#ecffd8]"
                        : "border-[#d0a263] bg-[#fff4d4]"
                    }`}
                  >
                    <span className="text-xs font-black text-[#7a4a25]">Slot {index + 1}</span>
                    {skillId ? (
                      <>
                        <span className="mt-1 block text-sm font-black">{skill?.name ?? skillId}</span>
                        <span className="mt-2 inline-block rounded-full bg-[#fff9e6] px-2 py-0.5 text-[0.65rem] font-black">
                          {kindLabel(skill)}
                        </span>
                      </>
                    ) : (
                      <span className="mt-3 block text-sm font-black text-[#8a5d30]">空き</span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="grid min-h-0 grid-rows-[auto_1fr] rounded-[16px] border-2 border-[#d0a263] bg-[#fff4d4] p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-base font-black">習得済みSkill</h4>
                <p className="text-xs font-bold text-[#7a4a25]">装備中、技、恩恵の順に表示します。</p>
              </div>
              <div className="mt-3 grid max-h-[26rem] gap-2 overflow-y-auto pr-1">
                {knownSkillIds.map((skillId) => {
                  const skill = getSkillDefinition(skillId);
                  const equipped = equippedSkillIds.includes(skillId);
                  const unknown = !skill;
                  return (
                    <div
                      key={skillId}
                      className={`grid gap-2 rounded-[14px] border-2 p-3 sm:grid-cols-[1fr_auto] ${
                        equipped ? "border-[#31582f] bg-[#dff0c5]" : "border-[#d0a263] bg-[#fff9e6]"
                      } ${unknown ? "opacity-70" : ""}`}
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="truncate text-sm font-black">{skill?.name ?? skillId}</span>
                          <span className="rounded-full bg-[#fff4d4] px-2 py-0.5 text-[0.65rem] font-black">
                            {kindLabel(skill)}
                          </span>
                          {equipped ? (
                            <span className="rounded-full bg-[#31582f] px-2 py-0.5 text-[0.65rem] font-black text-[#fff4d4]">
                              装備中
                            </span>
                          ) : null}
                        </div>
                        <p className="mt-1 text-xs font-bold text-[#7a4a25]">{describeSkill(skill)}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setDetailSkillId(skillId)}
                          disabled={unknown}
                          className="min-h-9 rounded-full border-2 border-[#623716] bg-[#fff8dc] px-3 text-xs font-black disabled:opacity-60"
                        >
                          詳細
                        </button>
                        {equipped ? (
                          <button
                            type="button"
                            onClick={() => onUnequipSkill(skillId)}
                            disabled={isProcessing}
                            className="min-h-9 rounded-full border-2 border-[#623716] bg-[#fff0b9] px-3 text-xs font-black disabled:opacity-60"
                          >
                            外す
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleSkillClick(skillId)}
                            disabled={isProcessing || unknown}
                            className="min-h-9 rounded-full border-2 border-[#31582f] bg-[#4f8d55] px-3 text-xs font-black text-[#fff4d4] disabled:opacity-60"
                          >
                            Slot {selectedSlotIndex + 1}へ装備
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
                {knownSkillIds.length === 0 ? (
                  <p className="rounded-[14px] border-2 border-dashed border-[#d0a263] bg-[#fff9e6] px-4 py-6 text-center text-sm font-black text-[#7a4a25]">
                    習得済みSkillがありません。
                  </p>
                ) : null}
              </div>
            </div>
          </>
        ) : (
          <p className="rounded-[14px] border-2 border-dashed border-[#d0a263] bg-[#fff4d4] px-4 py-8 text-center text-sm font-black text-[#7a4a25]">
            フードを選択してください。
          </p>
        )}
      {detailSkillId ? (
        <SkillDetailDialog
          skill={getSkillDefinition(detailSkillId)}
          onClose={() => setDetailSkillId(null)}
        />
      ) : null}
      </section>
    </div>
  );
};
