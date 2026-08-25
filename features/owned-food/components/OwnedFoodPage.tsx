"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type {
  OwnedFoodDetailViewModel,
  OwnedFoodListItemViewModel,
  OwnedFoodListViewModel,
} from "@/features/owned-food/logic/createOwnedFoodViewModel";
import type { FoodInstanceId } from "@/features/game/types/ids";
import { MAX_FOOD_NICKNAME_LENGTH } from "@/features/food/logic/ownedFoodDisplayName";

export type OwnedFoodPageData = OwnedFoodListViewModel & {
  isDetailOpen: boolean;
  onCloseDetail: () => void;
  onOpenDetail: (instanceId: FoodInstanceId) => void;
  onRenameFood: (instanceId: FoodInstanceId, nickname: string) => void;
  onSetCursorIndex: (index: number) => void;
};

export type OwnedFoodPageProps = {
  foodList: OwnedFoodPageData;
  pageClassName: string;
};

const statRows = [
  ["hp", "HP"],
  ["attack", "Attack"],
  ["defense", "Defense"],
  ["sp", "SP"],
] as const;

const FoodPortrait = ({
  className = "h-16 w-16 rounded-[18px]",
  name,
  portraitSrc,
}: {
  className?: string;
  name: string;
  portraitSrc: string;
}) => (
  <div className={`flex shrink-0 items-center justify-center overflow-hidden border-2 border-[#d0a263] bg-[#fff1bd] ${className}`}>
    <Image src={portraitSrc} alt={name} width={180} height={180} className="h-full w-full object-contain" draggable={false} />
  </div>
);

const StatusBadge = ({ children }: { children: string }) => (
  <span className="rounded-full border-2 border-[#d0a263] bg-[#fff1bd] px-2 py-0.5 text-[0.68rem] font-black text-[#4f2c17]">
    {children}
  </span>
);

const FoodListItem = ({
  food,
  index,
  onOpenDetail,
  onSetCursorIndex,
}: {
  food: OwnedFoodListItemViewModel;
  index: number;
  onOpenDetail: (instanceId: FoodInstanceId) => void;
  onSetCursorIndex: (index: number) => void;
}) => {
  const buttonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (food.isSelected) buttonRef.current?.scrollIntoView({ block: "nearest" });
  }, [food.isSelected]);

  return (
    <button
      ref={buttonRef}
      type="button"
      onClick={() => onOpenDetail(food.instanceId)}
      onMouseEnter={() => onSetCursorIndex(index)}
      className={`flex items-center gap-3 rounded-[16px] border-2 p-3 text-left transition ${
        food.isSelected ? "border-[#31582f] bg-[#dff0c5] ring-4 ring-[#ffd36a]" : "border-[#d0a263] bg-[#fff4d4]"
      }`}
    >
      <FoodPortrait name={food.displayName} portraitSrc={food.portraitSrc} />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-base font-black text-[#4f2c17]">{food.displayName}</span>
        <span className="mt-1 block text-xs font-bold text-[#7a4a25]">
          {food.foodName} / Lv.{food.level}
        </span>
        <span className="mt-2 flex flex-wrap gap-1">
          {food.modifierName !== "修飾詞なし" ? <StatusBadge>{food.modifierName}</StatusBadge> : null}
          {food.isHero ? <StatusBadge>主人公</StatusBadge> : null}
          {food.isInParty ? <StatusBadge>編成中</StatusBadge> : null}
        </span>
      </span>
    </button>
  );
};

const LabelList = ({ empty, items, title }: { empty: string; items: readonly string[]; title: string }) => (
  <section className="rounded-[18px] border-2 border-[#d0a263] bg-[#fff9e6] p-4">
    <h4 className="text-base font-black">{title}</h4>
    {items.length > 0 ? (
      <ul className="mt-3 flex flex-wrap gap-2 text-sm font-bold">
        {items.map((item) => (
          <li key={item} className="rounded-full bg-[#fff1bd] px-3 py-1">
            {item}
          </li>
        ))}
      </ul>
    ) : (
      <p className="mt-3 text-sm font-bold text-[#7a4a25]">{empty}</p>
    )}
  </section>
);

const RenameModal = ({
  detail,
  onCancel,
  onConfirm,
}: {
  detail: OwnedFoodDetailViewModel;
  onCancel: () => void;
  onConfirm: (nickname: string) => void;
}) => {
  const [value, setValue] = useState(detail.displayName);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onCancel();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onCancel]);

  return (
    <div className="absolute inset-0 z-30 grid place-items-center bg-[#1f160d]/55 p-4">
      <form
        className="w-[min(26rem,100%)] rounded-[22px] border-[4px] border-[#6b4424] bg-[#fff9e6] p-5 shadow-[0_8px_0_rgba(59,36,20,0.45)]"
        onSubmit={(event) => {
          event.preventDefault();
          onConfirm(value);
        }}
      >
        <h4 className="text-xl font-black">名前を変える</h4>
        <p className="mt-2 text-sm font-bold text-[#7a4a25]">空欄にすると正式名へ戻ります。</p>
        <input
          autoFocus
          maxLength={MAX_FOOD_NICKNAME_LENGTH}
          value={value}
          onChange={(event) => setValue(event.currentTarget.value)}
          className="mt-4 min-h-11 w-full rounded-[14px] border-2 border-[#d0a263] bg-[#fff4d4] px-3 text-base font-bold"
        />
        <div className="mt-5 flex justify-end gap-3">
          <button type="button" onClick={onCancel} className="min-h-10 rounded-full border-2 border-[#623716] bg-[#fff0b9] px-4 text-sm font-black">
            キャンセル
          </button>
          <button type="submit" className="min-h-10 rounded-full border-2 border-[#31582f] bg-[#4f8d55] px-4 text-sm font-black text-[#fff4d4]">
            決定
          </button>
        </div>
      </form>
    </div>
  );
};

const FoodDetailModal = ({
  detail,
  onClose,
  onRename,
}: {
  detail: OwnedFoodDetailViewModel;
  onClose: () => void;
  onRename: (nickname: string) => void;
}) => {
  const [renaming, setRenaming] = useState(false);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.repeat || renaming) return;
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose, renaming]);

  return (
    <div className="absolute inset-0 z-20 grid place-items-center bg-[#1f160d]/55 p-4" onClick={onClose}>
      <article
        className="relative grid max-h-[min(42rem,100%)] w-[min(42rem,100%)] grid-rows-[auto_1fr] overflow-hidden rounded-[24px] border-[4px] border-[#6b4424] bg-[#fff9e6] shadow-[0_8px_0_rgba(59,36,20,0.45)]"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="flex items-center justify-between gap-3 border-b-2 border-[#d0a263] bg-[#e7c178] px-5 py-4">
          <div>
            <p className="text-xs font-black tracking-[0.18em] text-[#7a4a25]">FOOD DETAIL</p>
            <h3 className="text-2xl font-black">{detail.displayName}</h3>
          </div>
          <button type="button" onClick={onClose} className="rounded-full border-2 border-[#623716] bg-[#fff0b9] px-4 py-1 text-sm font-black">
            閉じる
          </button>
        </header>
        <div className="min-h-0 overflow-y-auto p-5">
          <div className="grid gap-5 md:grid-cols-[13rem_1fr]">
            <div className="rounded-[22px] border-2 border-[#d0a263] bg-[#fff4d4] p-4 text-center">
              <FoodPortrait className="mx-auto h-48 w-48 rounded-[28px]" name={detail.displayName} portraitSrc={detail.portraitSrc} />
              <p className="mt-3 text-sm font-black">{detail.foodName}</p>
              <p className="mt-1 text-sm font-bold text-[#7a4a25]">
                No.{detail.encyclopediaNumber} / {detail.rankLabel} / {detail.systemLabel}
              </p>
              <p className="mt-1 text-sm font-bold text-[#7a4a25]">Lv.{detail.level}</p>
              <button type="button" onClick={() => setRenaming(true)} className="mt-4 min-h-10 rounded-full border-2 border-[#31582f] bg-[#fff8dc] px-4 text-sm font-black">
                名前を変える
              </button>
            </div>
            <div className="grid content-start gap-3">
              <dl className="grid grid-cols-2 gap-2 text-sm font-black">
                {statRows.map(([stat, label]) => (
                  <div key={stat} className="rounded-[14px] border-2 border-[#d0a263] bg-[#fff4d4] px-3 py-2">
                    <dt>{label}</dt>
                    <dd className="text-xl">{detail.finalStats[stat]}</dd>
                  </div>
                ))}
              </dl>
              <LabelList title="修飾詞" items={[detail.modifier.name]} empty="修飾詞なし" />
              <LabelList title="習得済みActive" items={detail.activeSkillNames} empty="Active Skillなし" />
              <LabelList title="習得済みPassive / Benefit" items={detail.passiveSkillNames} empty="Passiveなし" />
              <LabelList title="現在装備中Skill" items={detail.equippedSkillNames} empty="装備なし" />
            </div>
          </div>
        </div>
        {renaming ? (
          <RenameModal
            detail={detail}
            onCancel={() => setRenaming(false)}
            onConfirm={(nickname) => {
              onRename(nickname);
              setRenaming(false);
            }}
          />
        ) : null}
      </article>
    </div>
  );
};

export const OwnedFoodPage = ({ foodList, pageClassName }: OwnedFoodPageProps) => (
  <section className={`${pageClassName} relative lg:col-span-2`}>
    <div className="flex items-end justify-between gap-3">
      <div>
        <p className="text-xs font-black tracking-[0.18em] text-[#9b6a37]">仲間</p>
        <h2 className="mt-1 text-3xl font-black text-[#4f2c17]">フード一覧</h2>
      </div>
      <p className="rounded-full border-2 border-[#d0a263] bg-[#fff1bd] px-3 py-1 text-sm font-black">
        {foodList.foods.length}体
      </p>
    </div>
    <div className="mt-5 grid min-h-0 gap-3 overflow-y-auto pr-1 md:grid-cols-2 xl:grid-cols-3">
      {foodList.foods.map((food, index) => (
        <FoodListItem
          key={food.instanceId}
          food={food}
          index={index}
          onOpenDetail={foodList.onOpenDetail}
          onSetCursorIndex={foodList.onSetCursorIndex}
        />
      ))}
    </div>
    {foodList.isDetailOpen && foodList.detail ? (
      <FoodDetailModal
        detail={foodList.detail}
        onClose={foodList.onCloseDetail}
        onRename={(nickname) => foodList.onRenameFood(foodList.detail!.instanceId, nickname)}
      />
    ) : null}
  </section>
);
