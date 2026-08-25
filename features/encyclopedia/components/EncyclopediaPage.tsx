"use client";

import Image from "next/image";
import { useCallback, useEffect, useMemo, useState } from "react";
import type {
  EncyclopediaDetailViewModel,
  EncyclopediaListItemViewModel,
  EncyclopediaPageViewModel,
} from "@/features/encyclopedia/logic/createEncyclopediaViewModel";
import type { FoodId } from "@/features/game/types/ids";

export type EncyclopediaPageData = EncyclopediaPageViewModel & {
  isDetailOpen: boolean;
  onCloseDetail: () => void;
  onOpenDetail: (foodId: FoodId) => void;
  onSetCursorIndex: (index: number) => void;
};

export type EncyclopediaPageProps = {
  encyclopedia: EncyclopediaPageData;
  pageClassName: string;
};

const PAGE_SIZE = 15;
const UNKNOWN_LABEL = "？？？";

const statsLabels = [
  ["hp", "HP"],
  ["attack", "Attack"],
  ["defense", "Defense"],
  ["sp", "SP"],
] as const;

const FoodImage = ({
  className = "h-24 w-24",
  food,
}: {
  className?: string;
  food: Pick<EncyclopediaListItemViewModel | EncyclopediaDetailViewModel, "isSilhouette" | "portraitAlt" | "portraitSrc">;
}) => (
  <Image
    src={food.portraitSrc}
    alt={food.portraitAlt}
    width={220}
    height={220}
    className={`${className} object-contain ${food.isSilhouette ? "brightness-0 opacity-45" : ""}`}
    draggable={false}
  />
);

const DetailList = ({ title, values }: { title: string; values: readonly string[] | typeof UNKNOWN_LABEL }) => (
  <section className="rounded-[18px] border-2 border-[#d0a263] bg-[#fff9e6] p-4">
    <h4 className="text-base font-black">{title}</h4>
    {values === UNKNOWN_LABEL ? (
      <p className="mt-3 text-sm font-black text-[#7a4a25]">{UNKNOWN_LABEL}</p>
    ) : values.length > 0 ? (
      <ul className="mt-3 flex flex-wrap gap-2 text-sm font-bold">
        {values.map((value) => (
          <li key={value} className="rounded-full bg-[#fff1bd] px-3 py-1">
            {value}
          </li>
        ))}
      </ul>
    ) : (
      <p className="mt-3 text-sm font-bold text-[#7a4a25]">なし</p>
    )}
  </section>
);

const DetailModal = ({ detail, onClose }: { detail: EncyclopediaDetailViewModel; onClose: () => void }) => {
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
        className="grid max-h-[min(42rem,100%)] w-[min(42rem,100%)] grid-rows-[auto_1fr] overflow-hidden rounded-[24px] border-[4px] border-[#6b4424] bg-[#fff9e6] shadow-[0_8px_0_rgba(59,36,20,0.45)]"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="flex items-center justify-between gap-3 border-b-2 border-[#d0a263] bg-[#e7c178] px-5 py-4">
          <div>
            <p className="text-xs font-black tracking-[0.18em] text-[#7a4a25]">No.{detail.encyclopediaNo}</p>
            <h3 className="text-3xl font-black">{detail.name}</h3>
          </div>
          <button type="button" onClick={onClose} className="rounded-full border-2 border-[#623716] bg-[#fff0b9] px-4 py-1 text-sm font-black">
            閉じる
          </button>
        </header>
        <div className="min-h-0 overflow-y-auto p-5">
          <div className="grid gap-5 md:grid-cols-[15rem_1fr]">
            <div className="rounded-[22px] border-2 border-[#d0a263] bg-[#fff4d4] p-4 text-center">
              <FoodImage className="mx-auto h-56 w-56" food={detail} />
              <p className="mt-3 text-sm font-black">
                {detail.rank} / {detail.system}
              </p>
            </div>
            <div className="grid content-start gap-3">
              <p className="rounded-[18px] border-2 border-[#d0a263] bg-[#fff4d4] p-4 text-sm font-bold leading-7">
                {detail.description}
              </p>
              <dl className="grid grid-cols-2 gap-2 text-sm font-black">
                {statsLabels.map(([stat, label]) => (
                  <div key={stat} className="rounded-[14px] border-2 border-[#d0a263] bg-[#fff4d4] px-3 py-2">
                    <dt>{label}</dt>
                    <dd>{detail.stats === UNKNOWN_LABEL ? UNKNOWN_LABEL : detail.stats[stat]}</dd>
                  </div>
                ))}
              </dl>
              <DetailList title="習得可能Skill" values={detail.moveNames} />
              <DetailList title="修飾詞" values={detail.modifierNames} />
            </div>
          </div>
        </div>
      </article>
    </div>
  );
};

export const EncyclopediaPage = ({ encyclopedia, pageClassName }: EncyclopediaPageProps) => {
  const [pageIndex, setPageIndex] = useState(0);
  const totalPages = Math.max(1, Math.ceil(encyclopedia.foods.length / PAGE_SIZE));
  const pageFoods = useMemo(
    () => encyclopedia.foods.slice(pageIndex * PAGE_SIZE, pageIndex * PAGE_SIZE + PAGE_SIZE),
    [encyclopedia.foods, pageIndex],
  );

  const onPreviousPage = useCallback(() => setPageIndex((current) => Math.max(0, current - 1)), []);
  const onNextPage = useCallback(() => setPageIndex((current) => Math.min(totalPages - 1, current + 1)), [totalPages]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.repeat || encyclopedia.isDetailOpen) return;
      if (event.key === "ArrowLeft" || event.key === "PageUp") {
        event.preventDefault();
        onPreviousPage();
      }
      if (event.key === "ArrowRight" || event.key === "PageDown") {
        event.preventDefault();
        onNextPage();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [encyclopedia.isDetailOpen, onNextPage, onPreviousPage]);

  return (
    <section className={`${pageClassName} relative lg:col-span-2`}>
      <div className="flex items-end justify-between gap-3">
        <div>
          <p className="text-xs font-black tracking-[0.18em] text-[#9b6a37]">図鑑</p>
          <h2 className="mt-1 text-3xl font-black text-[#4f2c17]">フード図鑑</h2>
        </div>
        <p className="rounded-full border-2 border-[#d0a263] bg-[#fff1bd] px-3 py-1 text-sm font-black">
          {encyclopedia.discoveredCount} / {encyclopedia.totalCount}
        </p>
      </div>
      <div className="mt-5 grid flex-1 grid-cols-5 grid-rows-3 gap-3">
        {pageFoods.map((food, index) => (
          <button
            key={food.foodId}
            type="button"
            onMouseEnter={() => encyclopedia.onSetCursorIndex(pageIndex * PAGE_SIZE + index)}
            onClick={() => encyclopedia.onOpenDetail(food.foodId)}
            className={`grid min-h-0 place-items-center rounded-[18px] border-2 bg-[#fff4d4] p-2 transition ${
              food.isCursor ? "border-[#31582f] ring-4 ring-[#ffd36a]" : "border-[#d0a263]"
            }`}
          >
            <span className="text-xs font-black text-[#8a5d30]">No.{food.encyclopediaNo}</span>
            <FoodImage food={food} className="h-24 w-24" />
          </button>
        ))}
      </div>
      <div className="mt-4 flex items-center justify-center gap-4">
        <button type="button" onClick={onPreviousPage} disabled={pageIndex <= 0} className="min-h-10 rounded-full border-2 border-[#623716] bg-[#fff0b9] px-4 text-sm font-black disabled:opacity-50">
          前ページ
        </button>
        <p className="text-sm font-black">
          {pageIndex + 1} / {totalPages}
        </p>
        <button type="button" onClick={onNextPage} disabled={pageIndex >= totalPages - 1} className="min-h-10 rounded-full border-2 border-[#623716] bg-[#fff0b9] px-4 text-sm font-black disabled:opacity-50">
          次ページ
        </button>
      </div>
      {encyclopedia.isDetailOpen && encyclopedia.detail ? (
        <DetailModal detail={encyclopedia.detail} onClose={encyclopedia.onCloseDetail} />
      ) : null}
    </section>
  );
};
