"use client";

import type { StageClearDefinition, StageClearResult } from "@/features/stage-clear/logic/stageClearDefinition";

const stageClearAriaLabel = "\u30b9\u30c6\u30fc\u30b8\u30af\u30ea\u30a2";
const clearedBossLabel = "\u52dd\u5229\u3057\u305f\u76f8\u624b";
const clearedMapLabel = "\u30af\u30ea\u30a2\u5730\u70b9";
const returningLabel = "\u623b\u3063\u3066\u3044\u307e\u3059...";

export const StageClearScreen = ({
  definition,
  isReturning = false,
  onReturn,
  result,
}: {
  definition: StageClearDefinition;
  isReturning?: boolean;
  onReturn: () => void;
  result: StageClearResult;
}) => (
  <section className="absolute inset-0 z-50 flex items-center justify-center bg-[#1d0f16]/72 px-6 text-[#3b2414]" aria-label={stageClearAriaLabel}>
    <div className="w-full max-w-2xl rounded-[32px] border-[5px] border-[#6b4424] bg-[#fff4d4] p-7 text-center shadow-[0_10px_0_rgba(107,68,36,0.55)]">
      <p className="text-sm font-black tracking-[0.24em] text-[#90602d]">STAGE CLEAR</p>
      <h1 className="mt-2 text-4xl font-black text-[#8d2d48]">{definition.title}</h1>
      <div className="mt-5 rounded-[22px] border-2 border-[#d0a263] bg-[#fff9e6] p-5 text-lg font-black leading-9">
        <p>{definition.body}</p>
        <p>{definition.subtitle}</p>
      </div>
      <dl className="mx-auto mt-4 grid max-w-md grid-cols-[auto_1fr] gap-x-4 gap-y-2 rounded-[18px] border-2 border-[#d0a263] bg-[#f7ddb0] p-4 text-left text-sm font-black">
        <dt className="text-[#7a4a25]">{clearedBossLabel}</dt>
        <dd>{definition.clearedBossName}</dd>
        <dt className="text-[#7a4a25]">{clearedMapLabel}</dt>
        <dd>{result.clearedMapId}</dd>
      </dl>
      <button
        type="button"
        disabled={isReturning}
        onClick={onReturn}
        className="mt-6 min-h-12 rounded-full border-[3px] border-[#31582f] bg-[#4f8d55] px-8 text-base font-black text-[#fff4d4] shadow-[0_5px_0_#31582f] disabled:opacity-60"
      >
        {isReturning ? returningLabel : definition.returnButtonLabel}
      </button>
    </div>
  </section>
);
