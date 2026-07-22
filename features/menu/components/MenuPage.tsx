"use client";

import Image from "next/image";
import type { FoodId, FoodInstanceId } from "@/features/game/types/ids";
import type { MenuTabDefinition } from "@/features/menu/components/MenuTabs";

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

export type MenuFoodListItemViewModel = {
  instanceId: FoodInstanceId;
  name: string;
  level: number;
  rank: string;
  system: string;
  spritePath: string;
  isPartyMember: boolean;
  isCursor: boolean;
};

export type MenuFoodDetailViewModel = MenuFoodListItemViewModel & {
  experience: number;
  hp: number;
  attack: number;
  defense: number;
  sp: number;
  knownMoveNames: readonly string[];
  miracleCookingCount: number;
};

export type MenuFoodListPageData = {
  foods: readonly MenuFoodListItemViewModel[];
  detail: MenuFoodDetailViewModel | null;
  isDetailOpen: boolean;
  onOpenDetail: (instanceId: FoodInstanceId) => void;
  onSetCursorIndex: (index: number) => void;
};

export type MenuEncyclopediaItemViewModel = {
  foodId: FoodId;
  encyclopediaNo: number;
  name: string;
  spritePath: string;
  isDiscovered: boolean;
  isCursor: boolean;
};

export type MenuEncyclopediaDetailViewModel = {
  foodId: FoodId;
  encyclopediaNo: number;
  name: string;
  spritePath: string;
  rank: string;
  system: string;
  description: string;
  normalRecipeName: string | null;
};

export type MenuEncyclopediaPageData = {
  foods: readonly MenuEncyclopediaItemViewModel[];
  detail: MenuEncyclopediaDetailViewModel | null;
  discoveredCount: number;
  totalCount: number;
  isDetailOpen: boolean;
  onOpenDetail: (foodId: FoodId) => void;
  onSetCursorIndex: (index: number) => void;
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

export type MenuPageProps = {
  encyclopedia?: MenuEncyclopediaPageData;
  foodList?: MenuFoodListPageData;
  formation?: MenuFormationPageData;
  save?: MenuSavePageData;
  tab: MenuTabDefinition;
};

const pageClassName =
  "flex min-h-[22rem] flex-col rounded-[18px] border-2 border-[#d1a467] bg-[#fff8dc] p-5 shadow-inner";

const FoodPortrait = ({ name, spritePath }: { name: string; spritePath: string }) => (
  <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-[18px] border-2 border-[#d0a263] bg-[#fff1bd]">
    <Image src={spritePath} alt={name} width={64} height={64} className="h-full w-full object-contain" />
  </div>
);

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

const FoodListPage = ({ foodList }: { foodList: MenuFoodListPageData }) => (
  <>
    <section className={pageClassName}>
      <p className="text-xs font-black tracking-[0.18em] text-[#9b6a37]">フード</p>
      <h2 className="mt-2 text-3xl font-black text-[#4f2c17]">フード一覧</h2>
      <div className="mt-5 grid max-h-[30rem] gap-3 overflow-auto pr-1">
        {foodList.foods.map((food, index) => (
          <button
            key={food.instanceId}
            type="button"
            onClick={() => foodList.onOpenDetail(food.instanceId)}
            onMouseEnter={() => foodList.onSetCursorIndex(index)}
            className={`flex items-center gap-3 rounded-[16px] border-2 p-3 text-left text-sm font-bold transition ${
              food.isCursor ? "border-[#31582f] bg-[#dff0c5] ring-4 ring-[#ffd36a]" : "border-[#d0a263] bg-[#fff4d4]"
            }`}
          >
            <FoodPortrait name={food.name} spritePath={food.spritePath} />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-base font-black text-[#4f2c17]">
                {food.isPartyMember ? "★" : ""}{food.name}
              </span>
              <span className="mt-1 block text-xs text-[#7a4a25]">Lv.{food.level} / {food.rank} / {food.system}</span>
            </span>
          </button>
        ))}
      </div>
    </section>
    <section className={pageClassName}>
      <p className="text-xs font-black tracking-[0.18em] text-[#9b6a37]">詳細</p>
      <h2 className="mt-2 text-3xl font-black text-[#4f2c17]">フード詳細</h2>
      {foodList.detail ? (
        <article className="mt-5 grid gap-4">
          <div className="flex items-center gap-4 rounded-[18px] border-2 border-[#d0a263] bg-[#fff4d4] p-4">
            <FoodPortrait name={foodList.detail.name} spritePath={foodList.detail.spritePath} />
            <div>
              <h3 className="text-2xl font-black">{foodList.detail.name}</h3>
              <p className="mt-1 text-sm font-bold text-[#7a4a25]">Lv.{foodList.detail.level} / {foodList.detail.rank} / {foodList.detail.system}</p>
              {foodList.detail.isPartyMember ? <p className="mt-2 text-sm font-black text-[#31582f]">パーティ中</p> : null}
            </div>
          </div>
          <dl className="grid grid-cols-[auto_1fr_auto_1fr] gap-x-3 gap-y-2 rounded-[18px] border-2 border-[#d0a263] bg-[#fff9e6] p-4 text-sm font-bold">
            <dt>経験値</dt><dd>{foodList.detail.experience}</dd>
            <dt>ミラクル調理回数</dt><dd>{foodList.detail.miracleCookingCount}</dd>
            <dt>HP</dt><dd>{foodList.detail.hp}</dd>
            <dt>攻撃</dt><dd>{foodList.detail.attack}</dd>
            <dt>防御</dt><dd>{foodList.detail.defense}</dd>
            <dt>SP</dt><dd>{foodList.detail.sp}</dd>
          </dl>
          <div className="rounded-[18px] border-2 border-[#d0a263] bg-[#fff9e6] p-4">
            <h4 className="text-base font-black">覚えている技</h4>
            {foodList.detail.knownMoveNames.length > 0 ? (
              <ul className="mt-3 grid gap-2 text-sm font-bold">
                {foodList.detail.knownMoveNames.map((moveName) => <li key={moveName} className="rounded-[12px] bg-[#fff1bd] px-3 py-2">{moveName}</li>)}
              </ul>
            ) : (
              <p className="mt-3 text-sm font-bold text-[#7a4a25]">まだ技を覚えていません。</p>
            )}
          </div>
        </article>
      ) : (
        <p className="mt-5 rounded-[16px] border-2 border-dashed border-[#d0a263] bg-[#fff1bd] px-4 py-8 text-center text-sm font-black text-[#7a4a25]">
          左の一覧からフードを選ぶと詳細を確認できます。
        </p>
      )}
    </section>
  </>
);

const EncyclopediaPage = ({ encyclopedia }: { encyclopedia: MenuEncyclopediaPageData }) => (
  <>
    <section className={pageClassName}>
      <p className="text-xs font-black tracking-[0.18em] text-[#9b6a37]">図鑑</p>
      <div className="mt-2 flex items-end justify-between gap-3">
        <h2 className="text-3xl font-black text-[#4f2c17]">図鑑</h2>
        <p className="rounded-full border-2 border-[#d0a263] bg-[#fff1bd] px-3 py-1 text-sm font-black">
          {encyclopedia.discoveredCount} / {encyclopedia.totalCount}
        </p>
      </div>
      <div className="mt-5 grid max-h-[30rem] gap-3 overflow-auto pr-1">
        {encyclopedia.foods.map((food, index) => (
          <button
            key={food.foodId}
            type="button"
            onClick={() => encyclopedia.onOpenDetail(food.foodId)}
            onMouseEnter={() => encyclopedia.onSetCursorIndex(index)}
            className={`flex items-center gap-3 rounded-[16px] border-2 p-3 text-left text-sm font-bold transition ${
              food.isCursor ? "border-[#31582f] bg-[#dff0c5] ring-4 ring-[#ffd36a]" : "border-[#d0a263] bg-[#fff4d4]"
            }`}
          >
            {food.isDiscovered ? (
              <FoodPortrait name={food.name} spritePath={food.spritePath} />
            ) : (
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-[18px] border-2 border-[#d0a263] bg-[#e0cda4] text-lg font-black">？？？</div>
            )}
            <span className="min-w-0 flex-1">
              <span className="block text-xs font-black text-[#8a5d30]">No.{food.encyclopediaNo}</span>
              <span className="block truncate text-base font-black text-[#4f2c17]">{food.isDiscovered ? food.name : "？？？"}</span>
            </span>
          </button>
        ))}
      </div>
    </section>
    <section className={pageClassName}>
      <p className="text-xs font-black tracking-[0.18em] text-[#9b6a37]">詳細</p>
      <h2 className="mt-2 text-3xl font-black text-[#4f2c17]">図鑑詳細</h2>
      {encyclopedia.detail ? (
        <article className="mt-5 grid gap-4">
          <div className="flex items-center gap-4 rounded-[18px] border-2 border-[#d0a263] bg-[#fff4d4] p-4">
            <FoodPortrait name={encyclopedia.detail.name} spritePath={encyclopedia.detail.spritePath} />
            <div>
              <p className="text-sm font-black text-[#8a5d30]">No.{encyclopedia.detail.encyclopediaNo}</p>
              <h3 className="text-2xl font-black">{encyclopedia.detail.name}</h3>
              <p className="mt-1 text-sm font-bold text-[#7a4a25]">{encyclopedia.detail.rank} / {encyclopedia.detail.system}</p>
            </div>
          </div>
          <p className="rounded-[18px] border-2 border-[#d0a263] bg-[#fff9e6] p-4 text-sm font-bold leading-7">
            {encyclopedia.detail.description}
          </p>
          <div className="rounded-[18px] border-2 border-[#d0a263] bg-[#fff9e6] p-4 text-sm font-bold">
            <p className="text-base font-black">通常調理レシピ</p>
            <p className="mt-2">{encyclopedia.detail.normalRecipeName ?? "なし"}</p>
          </div>
        </article>
      ) : (
        <p className="mt-5 rounded-[16px] border-2 border-dashed border-[#d0a263] bg-[#fff1bd] px-4 py-12 text-center text-3xl font-black text-[#7a4a25]">
          ？？？
        </p>
      )}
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

export const MenuPage = ({ encyclopedia, foodList, formation, save, tab }: MenuPageProps) => {
  if (tab.id === "formation" && formation) return <FormationPage formation={formation} />;
  if (tab.id === "foods" && foodList) return <FoodListPage foodList={foodList} />;
  if (tab.id === "encyclopedia" && encyclopedia) return <EncyclopediaPage encyclopedia={encyclopedia} />;
  if (tab.id === "save" && save) return <SavePage save={save} />;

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
