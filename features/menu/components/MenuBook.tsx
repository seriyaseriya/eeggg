"use client";

import { useEffect, useRef } from "react";
import type { AdventureDiaryPageData } from "@/features/adventure-diary/components/AdventureDiaryPage";
import { useMenuSoundEffects } from "@/features/audio/hooks/useMenuSoundEffects";
import {
  MenuPage,
  type MenuEncyclopediaPageData,
  type MenuFoodListPageData,
  type MenuFormationPageData,
  type MenuRecipeMapPageData,
  type MenuSavePageData,
  type MenuSkillEquipmentPageData,
} from "@/features/menu/components/MenuPage";
import { getMenuTabById, MenuTabs, type MenuTabId } from "@/features/menu/components/MenuTabs";
import { menuPresentationTokens } from "@/features/menu/logic/menuPresentationTokens";

export type MenuBookProps = {
  currentTabId: MenuTabId;
  adventureDiary?: AdventureDiaryPageData;
  encyclopedia?: MenuEncyclopediaPageData;
  foodList?: MenuFoodListPageData;
  formation?: MenuFormationPageData;
  recipeMap?: MenuRecipeMapPageData;
  save?: MenuSavePageData;
  skills?: MenuSkillEquipmentPageData;
  onClose: () => void;
  onSelectTab: (tabId: MenuTabId) => void;
};

export const MenuBook = ({
  adventureDiary,
  currentTabId,
  encyclopedia,
  foodList,
  formation,
  onClose,
  onSelectTab,
  recipeMap,
  save,
  skills,
}: MenuBookProps) => {
  const currentTab = getMenuTabById(currentTabId);
  const playMenuSe = useMenuSoundEffects();
  const previousTabRef = useRef<MenuTabId | null>(null);

  useEffect(() => {
    playMenuSe("menu-open");
  }, [playMenuSe]);

  useEffect(() => {
    if (previousTabRef.current !== null && previousTabRef.current !== currentTabId) {
      playMenuSe("menu-page");
    }
    previousTabRef.current = currentTabId;
  }, [currentTabId, playMenuSe]);

  const closeWithSe = () => {
    playMenuSe("menu-close");
    onClose();
  };

  return (
    <div
      className="absolute inset-0 z-50 flex items-center justify-center bg-[rgba(42,24,12,0.62)] px-4 py-6 text-[#3b2414]"
      role="dialog"
      aria-modal="true"
      aria-label="料理本メニュー"
    >
      <div
        className="relative w-full rounded-[34px] border-[6px] border-[#5c371b] bg-[#815126] p-4 shadow-[0_16px_0_rgba(43,24,11,0.45)]"
        style={{
          maxWidth: `${menuPresentationTokens.menuWidthRem}rem`,
          height: `min(${menuPresentationTokens.menuHeightRem}rem, calc(100vh - 3rem))`,
        }}
      >
        <div
          className="grid h-full min-h-0 gap-3 overflow-hidden rounded-[26px] border-[4px] border-[#3f2815] bg-[#c89145] p-3 motion-safe:animate-[menu-page-in_180ms_ease-out] lg:grid-cols-2"
          style={{ animationDuration: `${menuPresentationTokens.pageTransitionDurationMs}ms` }}
        >
          <style>{`
            @keyframes menu-page-in {
              from { opacity: 0; transform: translateX(0.5rem); }
              to { opacity: 1; transform: translateX(0); }
            }
          `}</style>
          <MenuPage
            key={currentTabId}
            adventureDiary={adventureDiary}
            tab={currentTab}
            encyclopedia={encyclopedia}
            foodList={foodList}
            formation={formation}
            recipeMap={recipeMap}
            save={save}
            skills={skills}
          />
        </div>
        <button
          type="button"
          onClick={closeWithSe}
          className="absolute right-5 top-5 rounded-full border-[3px] border-[#5f3a1f] bg-[#fff0b9] px-4 py-2 text-sm font-black shadow-[0_4px_0_#5f3a1f]"
        >
          とじる
        </button>
        <MenuTabs currentTabId={currentTabId} onSelectTab={onSelectTab} />
      </div>
    </div>
  );
};
