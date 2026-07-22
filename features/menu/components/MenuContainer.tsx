"use client";

import { MenuBook } from "@/features/menu/components/MenuBook";
import type { MenuEncyclopediaPageData, MenuFoodListPageData, MenuFormationPageData, MenuSavePageData } from "@/features/menu/components/MenuPage";
import type { MenuTabId } from "@/features/menu/components/MenuTabs";

export type MenuContainerProps = {
  currentTabId: MenuTabId;
  encyclopedia?: MenuEncyclopediaPageData;
  foodList?: MenuFoodListPageData;
  formation?: MenuFormationPageData;
  save?: MenuSavePageData;
  isOpen: boolean;
  onClose: () => void;
  onSelectTab: (tabId: MenuTabId) => void;
};

export const MenuContainer = ({
  currentTabId,
  encyclopedia,
  foodList,
  formation,
  isOpen,
  onClose,
  onSelectTab,
  save,
}: MenuContainerProps) => {
  if (!isOpen) return null;

  return (
    <MenuBook
      currentTabId={currentTabId}
      encyclopedia={encyclopedia}
      foodList={foodList}
      formation={formation}
      onClose={onClose}
      onSelectTab={onSelectTab}
      save={save}
    />
  );
};
