"use client";

import {
  TitleMenu,
  type TitleMenuAction,
  type TitleMenuItem,
} from "@/features/title/components/TitleMenu";
import type { TitleSaveAvailability } from "@/features/title/logic/titleTypes";

export type SaveSelectionProps = {
  isActive: boolean;
  onCursorMove?: () => void;
  onSelect: (action: TitleMenuAction) => void;
  saveAvailability: TitleSaveAvailability;
};

const createTitleMenuItems = (saveAvailability: TitleSaveAvailability): readonly TitleMenuItem[] => [
  {
    action: "new-game",
    label: "はじめから",
    description: "新しい冒険を主人公の家から始めます。",
  },
  {
    action: "continue",
    label: "つづきから",
    description: saveAvailability === "available" ? "保存した冒険から再開します。" : "セーブデータがありません。",
    disabled: saveAvailability !== "available",
  },
  {
    action: "delete-save",
    label: "データ削除",
    description: saveAvailability === "available" ? "保存した冒険データを削除します。" : "削除できるデータがありません。",
    disabled: saveAvailability !== "available",
  },
  {
    action: "options",
    label: "オプション",
    description: "音量設定を確認します。",
  },
];

export const SaveSelection = ({
  isActive,
  onCursorMove,
  onSelect,
  saveAvailability,
}: SaveSelectionProps) => (
  <TitleMenu
    isActive={isActive}
    items={createTitleMenuItems(saveAvailability)}
    onCursorMove={onCursorMove}
    onSelect={onSelect}
  />
);
