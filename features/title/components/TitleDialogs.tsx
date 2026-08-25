"use client";

import type React from "react";
import { useEffect } from "react";
import { AudioOptionsPanel } from "@/features/audio/components/AudioOptionsPanel";

type DialogAction = {
  label: string;
  variant: "primary" | "danger" | "secondary";
  onClick: () => void;
};

const TitleDialogShell = ({
  actions,
  children,
  title,
}: {
  actions: readonly DialogAction[];
  children: React.ReactNode;
  title: string;
}) => {
  const cancelAction = actions.find((action) => action.variant === "secondary");
  const confirmAction = actions.find((action) => action.variant !== "secondary");

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.repeat) return;
      if (event.key === "Escape") {
        event.preventDefault();
        cancelAction?.onClick();
        return;
      }
      if (event.key === "Enter" || event.key === " " || event.key === "Spacebar") {
        event.preventDefault();
        confirmAction?.onClick();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [cancelAction, confirmAction]);

  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center bg-[#1b120c]/55 px-6">
      <section className="w-full max-w-xl rounded-[28px] border-[5px] border-[#5b351b] bg-[#fff4d4] p-6 text-[#3b2414] shadow-[0_10px_0_rgba(63,36,17,0.55)]">
        <p className="text-xs font-black tracking-[0.2em] text-[#90602d]">料理本</p>
        <h2 className="mt-1 text-3xl font-black">{title}</h2>
        <div className="mt-4 rounded-[20px] border-2 border-[#d0a263] bg-[#fff9e6] p-4 text-base font-bold leading-8">
          {children}
        </div>
        <div className="mt-5 flex flex-wrap gap-3">
          {actions.map((action) => (
            <button
              key={action.label}
              type="button"
              onClick={action.onClick}
              className={[
                "min-h-11 rounded-full border-[3px] px-6 text-sm font-black shadow-[0_4px_0_rgba(85,48,22,0.75)]",
                action.variant === "danger" ? "border-[#6f2c20] bg-[#c8563c] text-[#fff4d4]" : "",
                action.variant === "primary" ? "border-[#31582f] bg-[#4f8d55] text-[#fff4d4]" : "",
                action.variant === "secondary" ? "border-[#623716] bg-[#fff0b9] text-[#3b2414]" : "",
              ].join(" ")}
            >
              {action.label}
            </button>
          ))}
        </div>
      </section>
    </div>
  );
};

export const StartNewConfirmDialog = ({
  onCancel,
  onConfirm,
}: {
  onCancel: () => void;
  onConfirm: () => void;
}) => (
  <TitleDialogShell
    title="はじめから"
    actions={[
      { label: "はい", variant: "danger", onClick: onConfirm },
      { label: "いいえ", variant: "secondary", onClick: onCancel },
    ]}
  >
    <p>現在の冒険データを上書きします。</p>
    <p>本当によろしいですか？</p>
  </TitleDialogShell>
);

export const DeleteSaveDialog = ({
  confirmStep,
  onCancel,
  onConfirm,
}: {
  confirmStep: 1 | 2;
  onCancel: () => void;
  onConfirm: () => void;
}) => (
  <TitleDialogShell
    title="データ削除"
    actions={[
      { label: confirmStep === 1 ? "削除する" : "本当に削除する", variant: "danger", onClick: onConfirm },
      { label: "いいえ", variant: "secondary", onClick: onCancel },
    ]}
  >
    {confirmStep === 1 ? (
      <>
        <p>本当に削除しますか？</p>
        <p>削除した冒険データは戻せません。</p>
      </>
    ) : (
      <>
        <p>最後の確認です。</p>
        <p>この冒険データを削除します。</p>
      </>
    )}
  </TitleDialogShell>
);

export const OptionDialog = ({ onClose }: { onClose: () => void }) => (
  <TitleDialogShell
    title="オプション"
    actions={[{ label: "とじる", variant: "secondary", onClick: onClose }]}
  >
    <AudioOptionsPanel />
  </TitleDialogShell>
);
