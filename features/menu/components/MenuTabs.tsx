"use client";

export const menuTabDefinitions = [
  { id: "formation", label: "編成", accentClassName: "bg-[#d65a48]" },
  { id: "skills", label: "スキル装備", accentClassName: "bg-[#4f8d55]" },
  { id: "foods", label: "フード一覧", accentClassName: "bg-[#d99a42]" },
  { id: "encyclopedia", label: "図鑑", accentClassName: "bg-[#5d78b7]" },
  { id: "adventure-log", label: "冒険日記", accentClassName: "bg-[#4d9a72]" },
  { id: "recipe-map", label: "レシピマップ", accentClassName: "bg-[#6aa35a]" },
  { id: "memos", label: "メモ一覧", accentClassName: "bg-[#8d66b3]" },
  { id: "save", label: "セーブ", accentClassName: "bg-[#4f8d8a]" },
  { id: "options", label: "オプション", accentClassName: "bg-[#b68a45]" },
] as const;

export type MenuTabId = (typeof menuTabDefinitions)[number]["id"];
export type MenuTabDefinition = (typeof menuTabDefinitions)[number];

export const getMenuTabById = (tabId: MenuTabId): MenuTabDefinition => {
  const tab = menuTabDefinitions.find((definition) => definition.id === tabId);
  if (!tab) return menuTabDefinitions[0];
  return tab;
};

export const getNextMenuTabId = (currentTabId: MenuTabId, direction: -1 | 1): MenuTabId => {
  const currentIndex = menuTabDefinitions.findIndex((tab) => tab.id === currentTabId);
  const safeCurrentIndex = currentIndex < 0 ? 0 : currentIndex;
  const nextIndex = (safeCurrentIndex + direction + menuTabDefinitions.length) % menuTabDefinitions.length;
  return menuTabDefinitions[nextIndex].id;
};

export type MenuTabsProps = {
  currentTabId: MenuTabId;
  onSelectTab: (tabId: MenuTabId) => void;
};

export const MenuTabs = ({ currentTabId, onSelectTab }: MenuTabsProps) => (
  <nav className="absolute -right-24 top-10 grid w-28 gap-2" aria-label="料理本のしおり">
    {menuTabDefinitions.map((tab) => {
      const selected = currentTabId === tab.id;
      return (
        <button
          key={tab.id}
          type="button"
          onClick={() => onSelectTab(tab.id)}
          className={`min-h-12 rounded-r-[18px] border-[3px] border-l-0 border-[#5f3a1f] px-3 text-left text-sm font-black shadow-[0_4px_0_rgba(72,43,20,0.35)] transition ${tab.accentClassName} ${
            selected ? "translate-x-1 text-[#fff8dc] ring-4 ring-[#ffe08a]" : "text-[#3b2414] opacity-85 hover:translate-x-1"
          }`}
          aria-current={selected ? "page" : undefined}
        >
          {tab.label}
        </button>
      );
    })}
  </nav>
);
