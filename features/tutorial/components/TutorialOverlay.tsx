"use client";

import { useState } from "react";

export type TutorialPage = {
  title: string;
  body: string;
};

export type TutorialOverlayProps = {
  pages: readonly TutorialPage[];
  onComplete: () => void;
};

export const TutorialOverlay = ({ pages, onComplete }: TutorialOverlayProps) => {
  const [pageIndex, setPageIndex] = useState(0);
  const page = pages[pageIndex] ?? pages[0];
  const isLastPage = pageIndex >= pages.length - 1;

  if (!page) return null;

  const advance = () => {
    if (isLastPage) {
      onComplete();
      return;
    }
    setPageIndex((current) => current + 1);
  };

  return (
    <div className="absolute inset-0 z-[80] grid place-items-center bg-[#2b1a10]/35 p-5 text-[#3b2414]">
      <section className="w-[min(32rem,94%)] rounded-[24px] border-[4px] border-[#6b4424] bg-[#fff4d4] p-5 shadow-[0_8px_0_rgba(107,68,36,0.45)]">
        <p className="text-xs font-black tracking-[0.18em] text-[#90602d]">チュートリアル</p>
        <h2 className="mt-2 text-2xl font-black">{page.title}</h2>
        <p className="mt-4 whitespace-pre-line rounded-[16px] bg-[#fff9e6] p-4 text-sm font-bold leading-7">
          {page.body}
        </p>
        <div className="mt-5 flex items-center justify-between gap-3">
          <span className="text-xs font-black text-[#90602d]">
            {pageIndex + 1} / {pages.length}
          </span>
          <button
            type="button"
            onClick={advance}
            className="min-h-11 rounded-full border-[3px] border-[#31582f] bg-[#4f8d55] px-6 text-sm font-black text-[#fff4d4] shadow-[0_4px_0_#31582f]"
          >
            {isLastPage ? "閉じる" : "次へ"}
          </button>
        </div>
      </section>
    </div>
  );
};
