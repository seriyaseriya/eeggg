"use client";

import type { RecipeMapNodeViewModel } from "@/features/recipe-map/logic/recipeMapTypes";
import { RecipeMapPlayerMarker } from "@/features/recipe-map/components/RecipeMapPlayerMarker";

const nodeTypeMarks = {
  town: "町",
  exploration: "旅",
  branch: "分",
  "side-dungeon": "寄",
  port: "港",
} as const;

const stateClassNames = {
  current: "border-[#6b4424] bg-[#fff4d4] text-[#3b2414] shadow-[0_5px_0_rgba(107,68,36,0.42)] scale-105",
  visited: "border-[#7b512d] bg-[#f3dca5] text-[#3b2414] shadow-[0_4px_0_rgba(107,68,36,0.32)]",
  unlocked: "border-[#9a5b2d] bg-[#ffe9ad] text-[#3b2414] shadow-[0_5px_0_rgba(154,91,45,0.42)] hover:-translate-y-1 hover:brightness-105",
  locked: "border-[#bda785] bg-[#e7d2ac]/70 text-[#8b7354] opacity-70",
} as const;

export const RecipeMapNode = ({
  isSelected,
  node,
  onSelect,
}: {
  isSelected: boolean;
  node: RecipeMapNodeViewModel;
  onSelect: (nodeId: RecipeMapNodeViewModel["id"]) => void;
}) => (
  <button
    type="button"
    aria-pressed={isSelected}
    disabled={!node.isSelectable}
    onClick={() => onSelect(node.id)}
    className={`absolute z-10 flex h-[4.8rem] w-[7.2rem] -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-[1.4rem] border-[3px] px-2 text-center transition duration-200 ${stateClassNames[node.state]} ${isSelected ? "ring-[4px] ring-[#d78c44]/70" : ""}`}
    style={{
      left: `${node.position.xPercent}%`,
      top: `${node.position.yPercent}%`,
    }}
  >
    {node.showCurrentMarker ? <RecipeMapPlayerMarker /> : null}
    <span className="absolute -left-2 -top-2 rounded-full border-2 border-[#6b4424] bg-[#fff9e6] px-2 py-1 text-[10px] font-black text-[#5a361c]">
      {node.state === "locked" ? "鍵" : nodeTypeMarks[node.nodeType]}
    </span>
    <span className="text-[0.72rem] font-black leading-tight sm:text-[0.78rem]">{node.displayName}</span>
    <span className="mt-1 text-[0.62rem] font-black opacity-75">{node.stateLabel}</span>
    {node.state === "visited" ? <span className="absolute -right-2 -bottom-2 rounded-full bg-[#7a4a25] px-2 py-1 text-[10px] text-[#fff4d4]">済</span> : null}
  </button>
);
