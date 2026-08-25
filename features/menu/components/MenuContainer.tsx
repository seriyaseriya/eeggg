"use client";

import { MenuBook } from "@/features/menu/components/MenuBook";
import type { AdventureDiaryPageData } from "@/features/adventure-diary/components/AdventureDiaryPage";
import type { MenuEncyclopediaPageData, MenuFoodListPageData, MenuFormationPageData, MenuRecipeMapPageData, MenuSavePageData, MenuSkillEquipmentPageData } from "@/features/menu/components/MenuPage";
import type { MenuTabId } from "@/features/menu/components/MenuTabs";

export type MenuContainerProps = {
  currentTabId: MenuTabId;
  adventureDiary?: AdventureDiaryPageData;
  encyclopedia?: MenuEncyclopediaPageData;
  foodList?: MenuFoodListPageData;
  formation?: MenuFormationPageData;
  save?: MenuSavePageData;
  recipeMap?: MenuRecipeMapPageData;
  skills?: MenuSkillEquipmentPageData;
  isOpen: boolean;
  onClose: () => void;
  onSelectTab: (tabId: MenuTabId) => void;
};

export const MenuContainer = ({
  currentTabId,
  adventureDiary,
  encyclopedia,
  foodList,
  formation,
  isOpen,
  onClose,
  onSelectTab,
  recipeMap,
  save,
  skills,
}: MenuContainerProps) => {
  if (!isOpen) return null;

  return (
    <MenuBook
      currentTabId={currentTabId}
      adventureDiary={adventureDiary}
      encyclopedia={encyclopedia}
      foodList={foodList}
      formation={formation}
      onClose={onClose}
      onSelectTab={onSelectTab}
      recipeMap={recipeMap}
      save={save}
      skills={skills}
    />
  );
};
