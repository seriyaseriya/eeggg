"use client";

import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import { foodCatalog } from "@/features/food/data/foods";
import { foodInstanceId, saveId } from "@/features/game/types/ids";
import type { PlayerSaveData } from "@/features/save/types";
import { localStorageAdapter } from "@/features/save/storage/localStorageAdapter";
import {
  continuePlayerSave,
  hasLoadablePlayerSave,
  startNewPlayerSave,
} from "@/features/save/storage/titleSaveActions";

type SaveAvailability = "checking" | "available" | "missing" | "error";

const homeActions = ["探索", "ミラクル調理", "フード一覧", "セーブ"] as const;
const defaultHeroName = "タマゴゥ！";

const createBrowserId = (prefix: string) => {
  if (!globalThis.crypto?.randomUUID) {
    throw new Error("ブラウザのID生成機能を利用できません。");
  }

  return `${prefix}_${globalThis.crypto.randomUUID()}`;
};

const getUserFacingErrorMessage = (fallbackMessage: string) => (error: unknown) =>
  error instanceof Error ? fallbackMessage : fallbackMessage;

export default function Home() {
  const [screen, setScreen] = useState<"title" | "home">("title");
  const [saveAvailability, setSaveAvailability] = useState<SaveAvailability>("checking");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [activeSaveData, setActiveSaveData] = useState<PlayerSaveData | null>(null);

  useEffect(() => {
    let isCancelled = false;

    queueMicrotask(() => {
      if (isCancelled) return;

      try {
        const hasSaveData = hasLoadablePlayerSave({
          storage: localStorageAdapter,
        });

        setSaveAvailability(hasSaveData ? "available" : "missing");
        setErrorMessage(null);
      } catch {
        setSaveAvailability("error");
        setErrorMessage("セーブデータの読み込みに失敗しました。");
      }
    });

    return () => {
      isCancelled = true;
    };
  }, []);

  const heroFoodInstance = activeSaveData?.ownedFoods.find(
    (food) => food.instanceId === activeSaveData.heroInstanceId,
  );
  const heroFoodDefinition = useMemo(
    () => foodCatalog.find((food) => food.id === heroFoodInstance?.foodId),
    [heroFoodInstance?.foodId],
  );

  const isChecking = saveAvailability === "checking";
  const canStartNew = saveAvailability === "missing" && !isProcessing;
  const canContinue = saveAvailability === "available" && !isProcessing;

  const handleStartNew = () => {
    if (!canStartNew) return;

    setIsProcessing(true);
    setErrorMessage(null);

    try {
      const saveData = startNewPlayerSave({
        storage: localStorageAdapter,
        createInitialSaveInput: () => {
          const createdAt = new Date().toISOString();

          return {
            saveId: saveId(createBrowserId("save")),
            heroName: defaultHeroName,
            createdAt,
            heroInstanceId: foodInstanceId(createBrowserId("food_instance_hero")),
          };
        },
      });

      setActiveSaveData(saveData);
      setSaveAvailability("available");
      setScreen("home");
    } catch (error) {
      setSaveAvailability("error");
      setErrorMessage(getUserFacingErrorMessage("新しいゲームの作成に失敗しました。")(error));
    } finally {
      setIsProcessing(false);
    }
  };

  const handleContinue = () => {
    if (!canContinue) return;

    setIsProcessing(true);
    setErrorMessage(null);

    try {
      const saveData = continuePlayerSave({
        storage: localStorageAdapter,
      });

      if (saveData === null) {
        setSaveAvailability("missing");
        setErrorMessage("セーブデータが見つかりませんでした。");
        return;
      }

      setActiveSaveData(saveData);
      setScreen("home");
    } catch {
      setSaveAvailability("error");
      setErrorMessage("セーブデータの読み込みに失敗しました。");
    } finally {
      setIsProcessing(false);
    }
  };

  if (screen === "home") {
    return (
      <main className="min-h-screen overflow-hidden bg-[#f8efd9] text-[#3d2a1b]">
        <div className="mx-auto flex min-h-screen w-full max-w-6xl flex-col px-5 py-5 sm:px-8 lg:px-10">
          <header className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-bold text-[#9b4b2f]">タマゴゥ！</p>
              <h1 className="text-2xl font-black sm:text-4xl">ホーム</h1>
            </div>
            <div className="rounded-full border-2 border-[#77442a] bg-[#fff8df] px-4 py-2 text-sm font-bold shadow-[0_4px_0_#77442a]">
              図鑑 {activeSaveData?.discoveredFoodIds.length ?? 0}/{foodCatalog.length}
            </div>
          </header>

          <section className="grid flex-1 items-center gap-6 py-6 lg:grid-cols-[1.05fr_0.95fr]">
            <div className="relative flex min-h-[390px] items-center justify-center rounded-[42px] border-4 border-[#77442a] bg-[#fff8df] shadow-[0_12px_0_#77442a]">
              <div className="absolute left-6 top-6 rounded-full bg-[#ffd66b] px-4 py-2 text-sm font-black text-[#6d3c1f]">
                相棒フード
              </div>
              <Image
                src="/tamagou-hero.svg"
                alt="タマゴゥ！"
                width={520}
                height={520}
                priority
                className="h-auto w-[min(82vw,460px)] drop-shadow-[0_18px_0_rgba(119,68,42,0.22)]"
              />
            </div>

            <div className="flex flex-col gap-5">
              <div className="rounded-[28px] border-4 border-[#77442a] bg-[#fffdf3] p-5 shadow-[0_8px_0_#77442a]">
                <p className="text-sm font-bold text-[#9b4b2f]">現在のフード</p>
                <h2 className="mt-1 text-4xl font-black">
                  {heroFoodInstance?.isHero ? heroFoodInstance.heroName : defaultHeroName}
                </h2>
                <div className="mt-4 grid grid-cols-2 gap-3 text-sm font-bold">
                  <span className="rounded-2xl bg-[#f7cf62] px-4 py-3">
                    種類 {heroFoodDefinition?.name ?? "たまご"}
                  </span>
                  <span className="rounded-2xl bg-[#a6d98b] px-4 py-3">
                    Lv {heroFoodInstance?.level ?? 1}
                  </span>
                </div>
              </div>

              <nav className="grid grid-cols-2 gap-4" aria-label="ホームメニュー">
                {homeActions.map((action) => (
                  <button
                    key={action}
                    type="button"
                    className="min-h-24 rounded-[28px] border-4 border-[#77442a] bg-[#fff8df] px-4 text-xl font-black shadow-[0_8px_0_#77442a] transition hover:-translate-y-1 hover:bg-[#ffe28a] hover:shadow-[0_12px_0_#77442a] active:translate-y-1 active:shadow-[0_4px_0_#77442a]"
                  >
                    {action}
                  </button>
                ))}
              </nav>
            </div>
          </section>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen overflow-hidden bg-[#f8efd9] text-[#3d2a1b]">
      <section className="mx-auto grid min-h-screen w-full max-w-6xl items-center gap-6 px-5 py-8 sm:px-8 lg:grid-cols-[0.95fr_1.05fr] lg:px-10">
        <div className="order-2 flex flex-col items-center text-center lg:order-1 lg:items-start lg:text-left">
          <p className="rounded-full bg-[#ffd66b] px-5 py-2 text-sm font-black text-[#6d3c1f] shadow-[0_4px_0_#b86b35]">
            料理を育てて、新しい料理を発見する育成RPG
          </p>
          <h1 className="mt-5 text-6xl font-black leading-none sm:text-8xl">タマゴゥ！</h1>
          <p className="mt-5 max-w-xl text-lg font-bold leading-8 text-[#6d3c1f]">
            フードたちと出会い、育てて、ミラクル調理で図鑑を広げよう。
          </p>

          <div className="mt-8 w-full max-w-md rounded-[28px] border-4 border-[#77442a] bg-[#fffdf3] p-4 shadow-[0_8px_0_#77442a]">
            <p className="text-sm font-bold text-[#6d3c1f]">
              {isChecking
                ? "セーブデータを確認しています..."
                : saveAvailability === "available"
                  ? "セーブデータがあります。"
                  : saveAvailability === "missing"
                    ? "セーブデータはまだありません。"
                    : "セーブデータを確認できませんでした。"}
            </p>
            {errorMessage ? (
              <p className="mt-3 rounded-2xl bg-[#ffe1d6] px-4 py-3 text-sm font-bold text-[#8f2f20]">
                {errorMessage}
              </p>
            ) : null}
            {saveAvailability === "available" ? (
              <p className="mt-3 text-xs font-bold text-[#8a6245]">
                新しく始めるには、今後追加予定のセーブ削除機能が必要です。
              </p>
            ) : null}
          </div>

          <div className="mt-6 flex w-full max-w-md flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={handleStartNew}
              disabled={!canStartNew}
              className="min-h-16 flex-1 rounded-full border-4 border-[#77442a] bg-[#ffb84d] px-8 text-xl font-black text-[#3d2a1b] shadow-[0_8px_0_#77442a] transition enabled:hover:-translate-y-1 enabled:hover:bg-[#ffd66b] enabled:hover:shadow-[0_12px_0_#77442a] enabled:active:translate-y-1 enabled:active:shadow-[0_4px_0_#77442a] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isProcessing ? "処理中..." : "はじめから"}
            </button>
            <button
              type="button"
              onClick={handleContinue}
              disabled={!canContinue}
              className="min-h-16 flex-1 rounded-full border-4 border-[#77442a] bg-[#fff8df] px-8 text-xl font-black text-[#3d2a1b] shadow-[0_8px_0_#77442a] transition enabled:hover:-translate-y-1 enabled:hover:bg-[#ffe28a] enabled:hover:shadow-[0_12px_0_#77442a] enabled:active:translate-y-1 enabled:active:shadow-[0_4px_0_#77442a] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isProcessing ? "処理中..." : "つづきから"}
            </button>
          </div>
        </div>

        <div className="order-1 flex items-center justify-center lg:order-2">
          <div className="relative flex aspect-square w-[min(88vw,560px)] items-center justify-center rounded-full bg-[#fff8df] shadow-[inset_0_-18px_0_#f0d99b,0_18px_0_#77442a]">
            <Image
              src="/tamagou-hero.svg"
              alt="タマゴゥ！"
              width={560}
              height={560}
              priority
              className="h-auto w-[78%] drop-shadow-[0_18px_0_rgba(119,68,42,0.22)]"
            />
          </div>
        </div>
      </section>
    </main>
  );
}
