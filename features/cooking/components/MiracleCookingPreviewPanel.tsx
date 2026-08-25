import Image from "next/image";
import { MiracleCookingStatsPanel } from "@/features/cooking/components/MiracleCookingStatsPanel";
import { getMiracleCookingKindLabel } from "@/features/cooking/logic/miracleCookingDisplayLabels";
import { foodCatalog } from "@/features/food/data/foods";
import { getFoodRankLabel, getFoodSystemLabel } from "@/features/food/logic/foodDisplayLabels";
import type { FoodId, FoodInstance, FoodInstanceId, FoodMasterSkeleton } from "@/features/food/types";
import { resolveFoodPortrait } from "@/features/portraits/logic/resolveFoodPortrait";
import type { MiracleCookingPreview } from "@/features/save/logic/createMiracleCookingPreview";

export type MiracleCookingPreviewPanelProps = {
  preview: MiracleCookingPreview;
  ownedFoods: readonly FoodInstance[];
};

const getFoodDefinition = (foodId: FoodId): FoodMasterSkeleton => {
  const definition = foodCatalog.find((food) => food.id === foodId);
  if (!definition) throw new RangeError(`FoodDefinition not found: ${foodId}.`);
  return definition;
};

const getOwnedFoodName = (
  instanceId: FoodInstanceId,
  ownedFoods: readonly FoodInstance[],
) => {
  const food = ownedFoods.find((ownedFood) => ownedFood.instanceId === instanceId);
  if (!food) return "空き";
  return food.isHero ? food.heroName : getFoodDefinition(food.foodId).name;
};

const getParentLabel = (
  parent: MiracleCookingPreview["consumedParents"][number],
) => {
  const definition = getFoodDefinition(parent.foodId);
  return {
    name: definition.name,
    rank: getFoodRankLabel(definition.rank),
    system: getFoodSystemLabel(definition.system),
  };
};

export const MiracleCookingPreviewPanel = ({
  ownedFoods,
  preview,
}: MiracleCookingPreviewPanelProps) => {
  const resultDefinition = getFoodDefinition(preview.resultFoodId);
  const resultPortrait = resolveFoodPortrait(resultDefinition.id, resultDefinition.name);

  return (
    <div className="grid min-h-0 gap-4 overflow-y-auto p-5 lg:grid-cols-[1fr_1fr_1fr]">
      <section className="rounded-[22px] border-2 border-[#d0a263] bg-[#fff9e6] p-4">
        <h3 className="text-lg font-black">使用する親フード</h3>
        <div className="mt-3 grid gap-2">
          {preview.consumedParents.map((parent) => {
            const label = getParentLabel(parent);
            return (
              <article
                key={parent.instanceId}
                className="rounded-[14px] border-2 border-[#d0a263] bg-[#fff4d4] px-3 py-2 text-sm font-bold"
              >
                <p className="font-black">{label.name}</p>
                <p className="mt-1 text-xs text-[#7a4a25]">
                  Lv.{parent.level} / {label.rank} / {label.system}
                  {parent.isInParty ? " / パーティ中" : ""}
                  {parent.isHero ? " / 主人公" : ""}
                </p>
                <p className="mt-2 text-xs font-black text-[#8d2d1f]">調理後にいなくなります。</p>
              </article>
            );
          })}
        </div>
      </section>

      <section className="rounded-[22px] border-2 border-[#d0a263] bg-[#fff9e6] p-4">
        <h3 className="text-lg font-black">生まれるフード</h3>
        <div className="mt-3 overflow-hidden rounded-[18px] border-2 border-[#d0a263] bg-[#fff4d4] p-3">
          <Image
            src={resultPortrait.portraitSrc}
            alt={resultDefinition.name}
            width={160}
            height={160}
            className="mx-auto h-28 w-28 object-contain"
            draggable={false}
          />
          <p className="mt-2 text-center text-2xl font-black">{resultDefinition.name}</p>
          <p className="mt-1 text-center text-xs font-bold text-[#7a4a25]">
            {getMiracleCookingKindLabel(preview.kind)} / {getFoodRankLabel(resultDefinition.rank)} / {getFoodSystemLabel(resultDefinition.system)}
          </p>
        </div>
        <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 rounded-[18px] border-2 border-[#d0a263] bg-[#fff4d4] p-3 text-sm font-bold">
          <dt>Lv</dt><dd>{preview.resultLevel}</dd>
          <dt>EXP</dt><dd>{preview.resultExperience}</dd>
          <dt>調理回数</dt><dd>{preview.child.miracleCookingCount}</dd>
        </dl>
        {preview.willInheritHeroIdentity ? (
          <p className="mt-3 rounded-[14px] bg-[#dff0c5] px-3 py-2 text-sm font-black text-[#31582f]">
            主人公情報を引き継ぎます。
            {preview.child.heroName ? ` 名前: ${preview.child.heroName}` : ""}
          </p>
        ) : null}
      </section>

      <section className="grid gap-4">
        <MiracleCookingStatsPanel
          baseStats={preview.baseStats}
          inheritedStatBonuses={preview.inheritedStatBonuses}
          totalStats={preview.totalStats}
        />
        <div className="rounded-[18px] border-2 border-[#d0a263] bg-[#fff9e6] p-4">
          <h4 className="text-base font-black">パーティ変化</h4>
          <div className="mt-3 grid gap-3 text-sm font-bold">
            <div>
              <p className="text-xs font-black text-[#7a4a25]">調理前</p>
              <ol className="mt-1 grid gap-1">
                {preview.partyPreview.currentPartyFoodInstanceIds.map((instanceId, index) => (
                  <li key={instanceId} className="rounded-[12px] bg-[#fff4d4] px-3 py-2">
                    {index + 1}. {getOwnedFoodName(instanceId, ownedFoods)}
                  </li>
                ))}
              </ol>
            </div>
            <div>
              <p className="text-xs font-black text-[#7a4a25]">調理後</p>
              <ol className="mt-1 grid gap-1">
                {preview.partyPreview.nextPartySlots.map((slot, index) => {
                  const label =
                    slot.type === "child"
                      ? resultDefinition.name
                      : slot.type === "food"
                        ? getOwnedFoodName(slot.instanceId, ownedFoods)
                        : "空き";
                  return (
                    <li key={`${slot.type}:${index}`} className="rounded-[12px] bg-[#fff4d4] px-3 py-2">
                      {index + 1}. {label}
                    </li>
                  );
                })}
              </ol>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
