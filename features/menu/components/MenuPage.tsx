"use client";

import { AdventureDiaryPage, type AdventureDiaryPageData } from "@/features/adventure-diary/components/AdventureDiaryPage";
import { EncyclopediaPage, type EncyclopediaPageData } from "@/features/encyclopedia/components/EncyclopediaPage";
import { MenuOptionsPanel } from "@/features/menu/components/MenuOptionsPanel";
import { OwnedFoodPage, type OwnedFoodPageData } from "@/features/owned-food/components/OwnedFoodPage";
import {
  SkillEquipmentEditor,
  type SkillEquipmentEditorProps,
} from "@/features/skills/components/SkillEquipmentEditor";
import type { FoodInstanceId } from "@/features/game/types/ids";
import type { MenuTabDefinition } from "@/features/menu/components/MenuTabs";
import { RECIPE_MAP_DEFINITION, createRecipeMapViewModel, type RecipeMapNodeId } from "@/features/recipe-map";
import type { RecipeMapProgressSnapshot } from "@/features/recipe-map/logic/recipeMapTypes";

export type MenuFormationFoodViewModel = {
  instanceId: FoodInstanceId;
  name: string;
  level: number;
  hp: number;
  sp: number;
  rank: string;
  system: string;
  isSelected: boolean;
  isCursor: boolean;
};

export type MenuFormationPageData = {
  partyFoods: readonly MenuFormationFoodViewModel[];
  ownedFoods: readonly MenuFormationFoodViewModel[];
  errorMessage: string | null;
  isProcessing: boolean;
  onSave: () => void;
  onSelectFood: (instanceId: FoodInstanceId) => void;
  onSetCursorIndex: (index: number) => void;
};

export type MenuFoodListPageData = OwnedFoodPageData;

export type MenuEncyclopediaPageData = EncyclopediaPageData;

export type MenuRecipeMapPageData = {
  progress: RecipeMapProgressSnapshot;
  onWarp: (nodeId: RecipeMapNodeId) => void;
};

export type MenuSavePageData = {
  canSave: boolean;
  isProcessing: boolean;
  locationLabel: string;
  message: string | null;
  status: "idle" | "saving" | "success" | "error";
  unavailableReason: string | null;
  onSave: () => void;
};

export type MenuSkillEquipmentPageData = SkillEquipmentEditorProps;

export type MenuPageProps = {
  adventureDiary?: AdventureDiaryPageData;
  encyclopedia?: MenuEncyclopediaPageData;
  foodList?: MenuFoodListPageData;
  formation?: MenuFormationPageData;
  recipeMap?: MenuRecipeMapPageData;
  save?: MenuSavePageData;
  skills?: MenuSkillEquipmentPageData;
  tab: MenuTabDefinition;
};

const pageClassName =
  "flex min-h-0 flex-col rounded-[18px] border-2 border-[#d1a467] bg-[#fff8dc] p-5 shadow-inner";

const FoodSummaryCard = ({
  food,
  index,
  onSelectFood,
  onSetCursorIndex,
}: {
  food: MenuFormationFoodViewModel;
  index: number;
  onSelectFood: (instanceId: FoodInstanceId) => void;
  onSetCursorIndex: (index: number) => void;
}) => (
  <button
    type="button"
    onClick={() => onSelectFood(food.instanceId)}
    onMouseEnter={() => onSetCursorIndex(index)}
    className={`rounded-[16px] border-2 p-3 text-left text-sm font-bold transition ${
      food.isSelected ? "border-[#31582f] bg-[#dff0c5]" : "border-[#d0a263] bg-[#fff4d4]"
    } ${food.isCursor ? "ring-4 ring-[#ffd36a]" : ""}`}
  >
    <div className="flex items-start justify-between gap-3">
      <div>
        <p className="text-base font-black text-[#4f2c17]">{food.name}</p>
        <p className="mt-1 text-xs font-black text-[#8a5d30]">Lv.{food.level}</p>
      </div>
      <span className="rounded-full border-2 border-[#d0a263] bg-[#fff9e6] px-2 py-1 text-xs font-black">
        {food.isSelected ? "選択中" : "待機"}
      </span>
    </div>
    <dl className="mt-3 grid grid-cols-[auto_1fr_auto_1fr] gap-x-2 gap-y-1 text-xs">
      <dt>HP</dt>
      <dd>{food.hp}</dd>
      <dt>SP</dt>
      <dd>{food.sp}</dd>
      <dt>ランク</dt>
      <dd>{food.rank}</dd>
      <dt>系統</dt>
      <dd>{food.system}</dd>
    </dl>
  </button>
);

const FormationPage = ({ formation }: { formation: MenuFormationPageData }) => (
  <>
    <section className={pageClassName}>
      <p className="text-xs font-black tracking-[0.18em] text-[#9b6a37]">パーティ</p>
      <h2 className="mt-2 text-3xl font-black text-[#4f2c17]">現在パーティ</h2>
      <p className="mt-3 text-sm font-bold leading-7 text-[#7a4a25]">
        所持フードから、1〜3体を選んで保存できます。
      </p>
      <ol className="mt-5 grid gap-3">
        {formation.partyFoods.map((food, index) => (
          <li key={food.instanceId} className="rounded-[16px] border-2 border-[#d0a263] bg-[#f4dca8] p-3 text-sm font-bold">
            <p className="text-xs font-black text-[#8a5d30]">{index + 1}体目</p>
            <div className="mt-1 flex items-center justify-between gap-3">
              <span className="text-lg font-black">{food.name}</span>
              <span>Lv.{food.level}</span>
            </div>
            <p className="mt-1 text-xs">HP {food.hp} / SP {food.sp}</p>
          </li>
        ))}
      </ol>
      {formation.partyFoods.length === 0 ? (
        <p className="mt-5 rounded-[16px] border-2 border-dashed border-[#d0a263] bg-[#fff1bd] px-4 py-6 text-center text-sm font-black text-[#7a4a25]">
          まだ選択されていません。
        </p>
      ) : null}
      <div className="mt-auto pt-5">
        {formation.errorMessage ? (
          <p className="mb-3 rounded-[14px] bg-[#ffd8c9] px-3 py-2 text-sm font-black text-[#8d2d1f]">
            {formation.errorMessage}
          </p>
        ) : null}
        <button
          type="button"
          onClick={formation.onSave}
          disabled={formation.isProcessing}
          className="min-h-11 w-full rounded-full border-[3px] border-[#31582f] bg-[#4f8d55] px-5 text-base font-black text-[#fff4d4] shadow-[0_4px_0_#31582f] disabled:opacity-60"
        >
          編成を保存
        </button>
      </div>
    </section>
    <section className={pageClassName}>
      <p className="text-xs font-black tracking-[0.18em] text-[#9b6a37]">所持フード</p>
      <h2 className="mt-2 text-3xl font-black text-[#4f2c17]">所持フード</h2>
      <div className="mt-5 grid max-h-[28rem] gap-3 overflow-auto pr-1">
        {formation.ownedFoods.map((food, index) => (
          <FoodSummaryCard
            key={food.instanceId}
            food={food}
            index={index}
            onSelectFood={formation.onSelectFood}
            onSetCursorIndex={formation.onSetCursorIndex}
          />
        ))}
      </div>
    </section>
  </>
);

const SavePage = ({ save }: { save: MenuSavePageData }) => (
  <>
    <section className={pageClassName}>
      <p className="text-xs font-black tracking-[0.18em] text-[#9b6a37]">セーブ</p>
      <h2 className="mt-2 text-3xl font-black text-[#4f2c17]">セーブ</h2>
      <p className="mt-4 rounded-[18px] border-2 border-[#d0a263] bg-[#fff9e6] p-4 text-sm font-bold leading-7">
        現在の探索位置と最新のセーブデータを保存します。
      </p>
    </section>
    <section className={`${pageClassName} justify-between`}>
      <div>
        <p className="text-xs font-black tracking-[0.18em] text-[#9b6a37]">現在地</p>
        <h3 className="mt-2 rounded-[18px] border-2 border-[#d0a263] bg-[#fff4d4] p-4 text-2xl font-black text-[#4f2c17]">
          {save.locationLabel}
        </h3>
        {save.unavailableReason ? (
          <p className="mt-4 rounded-[14px] bg-[#ffd8c9] px-3 py-2 text-sm font-black text-[#8d2d1f]">
            {save.unavailableReason}
          </p>
        ) : null}
        {save.message ? (
          <p
            className={`mt-4 rounded-[14px] px-3 py-2 text-sm font-black ${
              save.status === "error" ? "bg-[#ffd8c9] text-[#8d2d1f]" : "bg-[#dff0c5] text-[#31582f]"
            }`}
          >
            {save.message}
          </p>
        ) : null}
      </div>
      <button
        type="button"
        onClick={save.onSave}
        disabled={!save.canSave || save.isProcessing}
        className="mt-6 min-h-12 w-full rounded-full border-[3px] border-[#31582f] bg-[#4f8d55] px-5 text-base font-black text-[#fff4d4] shadow-[0_4px_0_#31582f] disabled:opacity-60"
      >
        {save.isProcessing ? "セーブ中..." : "ここでセーブ"}
      </button>
    </section>
  </>
);

const SkillPage = ({ skills }: { skills: MenuSkillEquipmentPageData }) => (
  <section className={`${pageClassName} lg:col-span-2`}>
    <SkillEquipmentEditor {...skills} />
  </section>
);

const OptionsPage = () => (
  <section className={`${pageClassName} lg:col-span-2`}>
    <p className="text-xs font-black tracking-[0.18em] text-[#9b6a37]">オプション</p>
    <h2 className="mt-2 text-3xl font-black text-[#4f2c17]">オプション</h2>
    <div className="mt-5 min-h-0">
      <MenuOptionsPanel />
    </div>
  </section>
);

const RecipeMapWarpPage = ({ recipeMap }: { recipeMap: MenuRecipeMapPageData }) => {
  const viewModel = createRecipeMapViewModel({
    definition: RECIPE_MAP_DEFINITION,
    progress: recipeMap.progress,
    selectedNodeId: recipeMap.progress.currentNodeId,
  });

  return (
    <section className={`${pageClassName} lg:col-span-2`}>
      <p className="text-xs font-black tracking-[0.18em] text-[#9b6a37]">レシピマップ</p>
      <h2 className="mt-2 text-3xl font-black text-[#4f2c17]">ワープ</h2>
      <div className="mt-5 grid gap-3 overflow-y-auto pr-1 sm:grid-cols-3">
        {viewModel.nodes.filter((node) => node.warpAllowed).map((node) => {
          const canWarp = viewModel.warpNodeIds.includes(node.id);
          return (
            <button
              key={node.id}
              type="button"
              disabled={!canWarp}
              onClick={() => {
                if (canWarp && window.confirm(`${node.displayName}へ移動しますか？`)) recipeMap.onWarp(node.id);
              }}
              className={`min-h-28 rounded-[18px] border-2 p-4 text-left transition ${
                canWarp ? "border-[#31582f] bg-[#dff0c5]" : "border-[#d0a263] bg-[#fff4d4] opacity-60"
              }`}
            >
              <span className="block text-lg font-black">{canWarp ? node.displayName : "？？？"}</span>
              <span className="mt-2 block text-xs font-bold text-[#7a4a25]">{canWarp ? "ワープ" : "ワープ不可"}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
};

export const MenuPage = ({ adventureDiary, encyclopedia, foodList, formation, recipeMap, save, skills, tab }: MenuPageProps) => {
  if (tab.id === "formation" && formation) return <FormationPage formation={formation} />;
  if (tab.id === "skills" && skills) return <SkillPage skills={skills} />;
  if (tab.id === "foods" && foodList) return <OwnedFoodPage foodList={foodList} pageClassName={pageClassName} />;
  if (tab.id === "encyclopedia" && encyclopedia) return <EncyclopediaPage encyclopedia={encyclopedia} pageClassName={pageClassName} />;
  if (tab.id === "adventure-log" && adventureDiary) return <section className={`${pageClassName} lg:col-span-2`}><AdventureDiaryPage diary={adventureDiary} /></section>;
  if (tab.id === "recipe-map" && recipeMap) return <RecipeMapWarpPage recipeMap={recipeMap} />;
  if (tab.id === "save" && save) return <SavePage save={save} />;
  if (tab.id === "options") return <OptionsPage />;

  return (
    <>
      <section className={pageClassName}>
        <p className="text-xs font-black tracking-[0.24em] text-[#9b6a37]">料理本</p>
        <h1 className="mt-2 text-4xl font-black text-[#563018]">料理本メニュー</h1>
        <p className="mt-5 text-sm font-bold leading-7 text-[#7a4a25]">
          右側のしおりからページを選べます。EscまたはMで料理本を閉じます。
        </p>
      </section>
      <section className={`${pageClassName} justify-between`}>
        <div>
          <p className="text-xs font-black tracking-[0.18em] text-[#9b6a37]">料理本メニュー</p>
          <h2 className="mt-2 text-3xl font-black text-[#4f2c17]">{tab.label}</h2>
          <p className="mt-5 rounded-[16px] border-2 border-dashed border-[#d0a263] bg-[#fff1bd] px-4 py-8 text-center text-lg font-black text-[#7a4a25]">
            準備中
          </p>
        </div>
      </section>
    </>
  );
};
