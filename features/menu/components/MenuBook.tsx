"use client";

import {
  MenuPage,
  type MenuEncyclopediaPageData,
  type MenuFoodListPageData,
  type MenuFormationPageData,
  type MenuSavePageData,
} from "@/features/menu/components/MenuPage";
import { getMenuTabById, MenuTabs, type MenuTabId } from "@/features/menu/components/MenuTabs";

export type MenuBookProps = {
  currentTabId: MenuTabId;
  encyclopedia?: MenuEncyclopediaPageData;
  foodList?: MenuFoodListPageData;
  formation?: MenuFormationPageData;
  save?: MenuSavePageData;
  onClose: () => void;
  onSelectTab: (tabId: MenuTabId) => void;
};

export const MenuBook = ({
  currentTabId,
  encyclopedia,
  foodList,
  formation,
  onClose,
  onSelectTab,
  save,
}: MenuBookProps) => {
  const currentTab = getMenuTabById(currentTabId);

  return (
    <div
      className="absolute inset-0 z-50 flex items-center justify-center bg-[rgba(42,24,12,0.62)] px-4 py-6 text-[#3b2414]"
      role="dialog"
      aria-modal="true"
      aria-label="料理本メニュー"
    >
      <div className="relative w-full max-w-6xl rounded-[34px] border-[6px] border-[#5c371b] bg-[#815126] p-4 shadow-[0_16px_0_rgba(43,24,11,0.45)]">
        <div className="grid gap-3 rounded-[26px] border-[4px] border-[#3f2815] bg-[#c89145] p-3 lg:grid-cols-2">
          <MenuPage tab={currentTab} encyclopedia={encyclopedia} foodList={foodList} formation={formation} save={save} />
        </div>
        <button
          type="button"
          onClick={onClose}
          className="absolute right-5 top-5 rounded-full border-[3px] border-[#5f3a1f] bg-[#fff0b9] px-4 py-2 text-sm font-black shadow-[0_4px_0_#5f3a1f]"
        >
          とじる
        </button>
        <MenuTabs currentTabId={currentTabId} onSelectTab={onSelectTab} />
      </div>
    </div>
  );
};
