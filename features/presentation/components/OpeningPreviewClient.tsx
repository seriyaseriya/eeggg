"use client";

import { useState } from "react";
import { BgmController } from "@/features/audio/components/BgmController";
import { OpeningPresentation } from "@/features/presentation/components/OpeningPresentation";
import { CHAPTER1_OPENING_DEFINITION } from "@/features/presentation/logic/openingPresentation";

export function OpeningPreviewClient() {
  const [playKey, setPlayKey] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);

  return (
    <main className="min-h-screen bg-[#120d12] text-white">
      <BgmController bgmId={isPlaying ? CHAPTER1_OPENING_DEFINITION.audio.bgmId : null} />
      <div className="mx-auto flex min-h-screen w-full max-w-6xl flex-col gap-5 px-6 py-6">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.3em] text-white/45">Opening Preview</p>
            <h1 className="mt-2 text-2xl font-semibold">第1章オープニング紙芝居</h1>
          </div>
          <button
            type="button"
            className="rounded-md border border-white/20 bg-white/10 px-4 py-2 text-sm font-semibold text-white transition hover:bg-white/20"
            onClick={() => {
              setPlayKey((current) => current + 1);
              setIsPlaying(true);
            }}
          >
            Replay
          </button>
        </header>
        <section className="relative min-h-[640px] flex-1 overflow-hidden rounded-lg border border-white/15 bg-black shadow-2xl">
          {isPlaying ? (
            <OpeningPresentation
              key={playKey}
              definition={CHAPTER1_OPENING_DEFINITION}
              onComplete={() => setIsPlaying(false)}
            />
          ) : (
            <div className="flex h-full min-h-[640px] items-center justify-center text-white/65">
              Preview complete
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
