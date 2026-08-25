"use client";

import { useEffect, useRef, useState } from "react";
import type { AdventureDiaryViewModel } from "@/features/adventure-diary/logic/createAdventureDiaryViewModel";

export type AdventureDiaryPageData = AdventureDiaryViewModel;

export const AdventureDiaryPage = ({ diary }: { diary: AdventureDiaryPageData }) => {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const selectedButtonRef = useRef<HTMLButtonElement | null>(null);
  const selectedEntry = diary.entries[selectedIndex] ?? diary.entries[0] ?? null;

  useEffect(() => {
    selectedButtonRef.current?.scrollIntoView({ block: "nearest" });
  }, [selectedIndex]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.repeat) return;
      if (event.key === "ArrowUp") {
        event.preventDefault();
        setSelectedIndex((current) => Math.max(0, current - 1));
      }
      if (event.key === "ArrowDown") {
        event.preventDefault();
        setSelectedIndex((current) => Math.min(diary.entries.length - 1, current + 1));
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [diary.entries.length]);

  return (
    <div className="grid min-h-0 gap-4 lg:grid-cols-[22rem_1fr]">
      <section className="grid min-h-0 grid-rows-[auto_1fr] rounded-[18px] border-2 border-[#d0a263] bg-[#fff9e6] p-4">
        <div className="flex items-end justify-between gap-3">
          <div>
            <p className="text-xs font-black tracking-[0.18em] text-[#9b6a37]">{diary.chapterLabel}</p>
            <h2 className="mt-1 text-2xl font-black text-[#4f2c17]">冒険日記</h2>
          </div>
          <p className="rounded-full border-2 border-[#d0a263] bg-[#fff4d4] px-3 py-1 text-sm font-black">
            {diary.unlockedCount} / {diary.totalCount}
          </p>
        </div>
        <div className="mt-4 grid min-h-0 gap-2 overflow-y-auto pr-1">
          {diary.entries.map((entry, index) => (
            <button
              key={entry.id}
              ref={selectedIndex === index ? selectedButtonRef : undefined}
              type="button"
              onClick={() => setSelectedIndex(index)}
              className={`rounded-[14px] border-2 p-3 text-left text-sm font-black transition ${
                selectedIndex === index
                  ? "border-[#31582f] bg-[#dff0c5] ring-4 ring-[#ecffd8]"
                  : "border-[#d0a263] bg-[#fff4d4]"
              }`}
            >
              <span className="mr-2">{entry.unlocked ? "✓" : "？"}</span>
              {entry.title}
            </button>
          ))}
        </div>
      </section>
      <section className="min-h-0 overflow-y-auto rounded-[18px] border-2 border-[#d0a263] bg-[#fff9e6] p-5">
        {selectedEntry ? (
          <>
            <p className="text-xs font-black tracking-[0.18em] text-[#9b6a37]">
              {selectedEntry.unlocked ? "RECORD" : "LOCKED"}
            </p>
            <h3 className="mt-2 text-3xl font-black text-[#4f2c17]">{selectedEntry.title}</h3>
            <p className="mt-5 whitespace-pre-line rounded-[18px] border-2 border-[#d0a263] bg-[#fff4d4] p-5 text-base font-bold leading-8">
              {selectedEntry.body}
            </p>
            {!selectedEntry.unlocked && selectedEntry.hint ? (
              <p className="mt-4 rounded-[14px] bg-[#fff0b9] px-4 py-3 text-sm font-black text-[#7a4a25]">
                ヒント: {selectedEntry.hint}
              </p>
            ) : null}
          </>
        ) : null}
      </section>
    </div>
  );
};
