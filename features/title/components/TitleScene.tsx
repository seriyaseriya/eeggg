"use client";

import Image from "next/image";
import { useCallback, useEffect, useState } from "react";
import {
  DeleteSaveDialog,
  OptionDialog,
  StartNewConfirmDialog,
} from "@/features/title/components/TitleDialogs";
import {
  OpeningController,
  type TitleOpeningStep,
} from "@/features/title/components/OpeningController";
import { SaveSelection } from "@/features/title/components/SaveSelection";
import {
  TITLE_IMAGE_DEFINITIONS,
  TITLE_IMAGE_INTRINSIC_SIZE,
} from "@/features/title/data/titleImageDefinitions";
import type { TitleMenuAction } from "@/features/title/components/TitleMenu";
import { useTitleSoundEffects } from "@/features/title/hooks/useTitleSoundEffects";
import type { TitleSaveAvailability } from "@/features/title/logic/titleTypes";

export type TitleSceneProps = {
  errorMessage: string | null;
  isProcessing: boolean;
  onContinue: () => void;
  onDeleteSave: () => void;
  onStartNew: () => void;
  saveAvailability: TitleSaveAvailability;
};

type TitleDialogState = "none" | "start-new-confirm" | "delete-save-step-1" | "delete-save-step-2" | "options";

const openingSeenStorageKey = "tamago-title-opening-seen";

const getSaveStatusText = (saveAvailability: TitleSaveAvailability) => {
  if (saveAvailability === "checking") return "セーブデータ確認中";
  if (saveAvailability === "available") return "冒険データあり";
  if (saveAvailability === "missing") return "冒険データなし";
  return "セーブデータを確認できません";
};

const getOpeningOpacity = (step: TitleOpeningStep, visibleFromStep: TitleOpeningStep) => {
  const order: Record<TitleOpeningStep, number> = {
    black: 0,
    book: 1,
    "open-book": 2,
    logo: 3,
    characters: 4,
    menu: 5,
  };
  return order[step] >= order[visibleFromStep] ? "opacity-100" : "opacity-0";
};

const TitleBackgroundImage = ({
  hasImageError,
  openingStep,
  onError,
}: {
  hasImageError: boolean;
  openingStep: TitleOpeningStep;
  onError: () => void;
}) => (
  <div className="absolute inset-0 overflow-hidden bg-[#d9a76a]">
    {!hasImageError ? (
      <Image
        src={TITLE_IMAGE_DEFINITIONS.background}
        alt="フードタウンと料理本のタイトル背景"
        fill
        sizes="100vw"
        priority
        onError={onError}
        className={[
          "object-cover object-center transition-all duration-1000",
          getOpeningOpacity(openingStep, "book"),
          openingStep === "open-book" ? "scale-[1.025]" : "scale-100",
        ].join(" ")}
      />
    ) : (
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_62%,#f4d69a_0_24%,#92bf73_25%_48%,#79a85f_49%_100%)]" />
    )}
    <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(36,22,12,0.08),rgba(36,22,12,0.16))]" />
  </div>
);

const FloatingFoodCard = ({
  className,
  label,
}: {
  className: string;
  label: string;
}) => (
  <div className={`absolute rounded-[24px] border-[4px] border-[#6b4424] bg-[#fff4d4] px-5 py-4 text-center text-base font-black text-[#5a3218] shadow-[0_7px_0_rgba(85,48,22,0.55)] ${className}`}>
    <div className="mx-auto mb-2 h-14 w-[4.5rem] rounded-full border-2 border-[#d0a263] bg-[#ffe5a3]" />
    {label}
  </div>
);

export const TitleScene = ({
  errorMessage,
  isProcessing,
  onContinue,
  onDeleteSave,
  onStartNew,
  saveAvailability,
}: TitleSceneProps) => {
  const playSound = useTitleSoundEffects();
  const [openingStep, setOpeningStep] = useState<TitleOpeningStep>("black");
  const [isOpeningComplete, setIsOpeningComplete] = useState(false);
  const [isOpeningSkipped, setIsOpeningSkipped] = useState(false);
  const [hasSeenOpening, setHasSeenOpening] = useState(
    () => typeof window !== "undefined" && window.localStorage.getItem(openingSeenStorageKey) === "true",
  );
  const [hasBackgroundImageError, setHasBackgroundImageError] = useState(false);
  const [hasLogoImageError, setHasLogoImageError] = useState(false);
  const [dialogState, setDialogState] = useState<TitleDialogState>("none");
  const isMenuActive = isOpeningComplete && dialogState === "none" && !isProcessing;

  const completeOpening = useCallback(() => {
    setIsOpeningComplete(true);
    window.localStorage.setItem(openingSeenStorageKey, "true");
    setHasSeenOpening(true);
  }, []);

  const skipOpening = useCallback(() => {
    if (!hasSeenOpening || isOpeningComplete) return;
    setIsOpeningSkipped(true);
    playSound("page-open");
  }, [hasSeenOpening, isOpeningComplete, playSound]);

  useEffect(() => {
    if (isOpeningComplete) return undefined;

    const handleSkipInput = (event: KeyboardEvent | MouseEvent) => {
      if (event instanceof KeyboardEvent) {
        if (!["Enter", " ", "Spacebar"].includes(event.key)) return;
      }
      event.preventDefault();
      skipOpening();
    };

    window.addEventListener("keydown", handleSkipInput);
    window.addEventListener("pointerdown", handleSkipInput);
    return () => {
      window.removeEventListener("keydown", handleSkipInput);
      window.removeEventListener("pointerdown", handleSkipInput);
    };
  }, [isOpeningComplete, skipOpening]);

  useEffect(() => {
    if (isOpeningComplete) return undefined;

    const intervalId = window.setInterval(() => {
      const gamepad = navigator.getGamepads().find((candidate) => candidate !== null);
      if (gamepad?.buttons.some((button) => button.pressed)) skipOpening();
    }, 140);

    return () => window.clearInterval(intervalId);
  }, [isOpeningComplete, skipOpening]);

  useEffect(() => {
    if (openingStep !== "book") return;
    playSound("title-open");
  }, [openingStep, playSound]);

  const handleSelectMenu = (action: TitleMenuAction) => {
    playSound("confirm");
    if (action === "new-game") {
      if (saveAvailability === "available") {
        setDialogState("start-new-confirm");
        return;
      }
      onStartNew();
      return;
    }
    if (action === "continue") {
      onContinue();
      return;
    }
    if (action === "delete-save") {
      setDialogState("delete-save-step-1");
      return;
    }
    setDialogState("options");
  };

  const closeDialog = () => {
    playSound("cancel");
    setDialogState("none");
  };

  return (
    <main className="relative min-h-screen overflow-hidden bg-black text-[#3b2414]">
      <OpeningController
        isSkipped={isOpeningSkipped}
        onComplete={completeOpening}
        onStepChange={setOpeningStep}
      />
      <TitleBackgroundImage
        hasImageError={hasBackgroundImageError}
        openingStep={openingStep}
        onError={() => setHasBackgroundImageError(true)}
      />
      <div className={`absolute inset-0 z-30 bg-black transition-opacity duration-700 ${openingStep === "black" ? "opacity-100" : "pointer-events-none opacity-0"}`} />
      <section className="relative z-20 min-h-screen px-4 py-4 sm:px-6">
        <div className={`absolute left-1/2 top-[3%] w-[min(64vw,46rem)] min-w-[20rem] -translate-x-1/2 transition-all duration-700 sm:top-[4%] ${getOpeningOpacity(openingStep, "logo")} ${openingStep === "logo" ? "translate-y-1" : "translate-y-0"}`}>
          {!hasLogoImageError ? (
            <Image
              src={TITLE_IMAGE_DEFINITIONS.logo}
              alt="タマゴゥ！"
              width={TITLE_IMAGE_INTRINSIC_SIZE.logo.width}
              height={TITLE_IMAGE_INTRINSIC_SIZE.logo.height}
              priority
              onError={() => setHasLogoImageError(true)}
              className="h-auto w-full object-contain drop-shadow-[0_8px_0_rgba(92,52,24,0.38)]"
            />
          ) : (
            <h1 className="text-center text-5xl font-black leading-none text-[#ffe08a] drop-shadow-[0_6px_0_#6b4424] sm:text-7xl">
              タマゴゥ！
            </h1>
          )}
        </div>

        <div className={`absolute left-1/2 top-[37%] h-[28%] w-[min(66rem,94vw)] -translate-x-1/2 transition-all duration-700 sm:top-[38%] ${getOpeningOpacity(openingStep, "characters")}`}>
          <FloatingFoodCard label="白ご飯" className="left-[7%] top-[18%] scale-105 rotate-[-5deg] sm:scale-125" />
          <FloatingFoodCard label="うどん" className="right-[8%] top-[19%] scale-105 rotate-[5deg] sm:scale-125" />
          <FloatingFoodCard label="たまご寿司" className="left-[22%] top-[58%] scale-90 rotate-[4deg] sm:scale-110" />
          <FloatingFoodCard label="トマト" className="right-[24%] top-[58%] scale-90 rotate-[-4deg] sm:scale-110" />
          <div className="absolute left-1/2 top-[3%] flex -translate-x-1/2 flex-col items-center">
            <div className="relative h-32 w-32 animate-[bounce_2.8s_ease-in-out_infinite] sm:h-44 sm:w-44">
              <Image
                src="/images/foods/hero/food_egg.png"
                alt="タマゴゥ"
                fill
                sizes="176px"
                className="object-contain drop-shadow-[0_10px_0_rgba(80,44,20,0.35)]"
                priority
              />
            </div>
          </div>
        </div>

        <div className={`absolute bottom-[5%] left-1/2 grid w-[min(45rem,88vw)] -translate-x-1/2 gap-3 transition-all duration-500 sm:bottom-[6%] md:grid-cols-[1fr_19rem] ${getOpeningOpacity(openingStep, "menu")}`}>
          <section className="rounded-[24px] border-[4px] border-[#6b4424] bg-[#fff4d4]/88 p-4 shadow-[0_7px_0_rgba(85,48,22,0.48)] backdrop-blur-[1px]">
            <p className="text-xs font-black tracking-[0.2em] text-[#90602d]">フードタウン</p>
            <p className="mt-2 text-xs font-bold leading-6 sm:text-sm">
              小さな料理たちが暮らす、あたたかい町から冒険が始まります。
            </p>
            <p className="mt-2 rounded-[14px] bg-[#fff9e6]/90 px-3 py-2 text-xs font-black sm:text-sm">
              {getSaveStatusText(saveAvailability)}
            </p>
            {errorMessage ? (
              <p className="mt-2 rounded-[14px] bg-[#ffd8c9] px-3 py-2 text-xs font-bold text-[#8d2d1f] sm:text-sm">
                {errorMessage}
              </p>
            ) : null}
          </section>
          <section className="rounded-[24px] border-[4px] border-[#6b4424] bg-[#fff4d4]/90 p-4 shadow-[0_7px_0_rgba(85,48,22,0.5)] backdrop-blur-[1px]">
            <SaveSelection
              isActive={isMenuActive}
              saveAvailability={saveAvailability}
              onCursorMove={() => playSound("cursor")}
              onSelect={handleSelectMenu}
            />
          </section>
        </div>
      </section>

      {dialogState === "start-new-confirm" ? (
        <StartNewConfirmDialog
          onCancel={closeDialog}
          onConfirm={() => {
            setDialogState("none");
            onStartNew();
          }}
        />
      ) : null}
      {dialogState === "delete-save-step-1" ? (
        <DeleteSaveDialog
          confirmStep={1}
          onCancel={closeDialog}
          onConfirm={() => {
            playSound("confirm");
            setDialogState("delete-save-step-2");
          }}
        />
      ) : null}
      {dialogState === "delete-save-step-2" ? (
        <DeleteSaveDialog
          confirmStep={2}
          onCancel={closeDialog}
          onConfirm={() => {
            setDialogState("none");
            onDeleteSave();
          }}
        />
      ) : null}
      {dialogState === "options" ? <OptionDialog onClose={closeDialog} /> : null}

      {isProcessing ? (
        <div className="absolute inset-0 z-[60] flex items-center justify-center bg-[#1b120c]/40">
          <div className="rounded-[24px] border-[4px] border-[#6b4424] bg-[#fff4d4] px-8 py-5 text-xl font-black shadow-[0_8px_0_rgba(85,48,22,0.55)]">
            料理本を準備中...
          </div>
        </div>
      ) : null}
    </main>
  );
};
