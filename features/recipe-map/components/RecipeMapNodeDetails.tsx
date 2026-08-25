import type { RecipeMapNodeViewModel } from "@/features/recipe-map/logic/recipeMapTypes";

export const RecipeMapNodeDetails = ({ node }: { node: RecipeMapNodeViewModel }) => (
  <aside className="absolute inset-x-[7%] bottom-[5%] z-20 rounded-[1.4rem] border-[3px] border-[#6b4424] bg-[#fff4d4]/96 p-4 text-[#3b2414] shadow-[0_5px_0_rgba(107,68,36,0.38)] lg:inset-x-[14%]">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div>
        <p className="text-[0.68rem] font-black tracking-[0.16em] text-[#90602d]">
          {node.nodeTypeLabel} / {node.stateLabel}
        </p>
        <h2 className="mt-1 text-xl font-black sm:text-2xl">{node.displayName}</h2>
      </div>
      <p className="rounded-full border-2 border-[#8b5527] bg-[#f3cf82] px-4 py-2 text-xs font-black">
        {node.isTravelable ? "決定：出発する" : node.state === "current" ? "現在地" : node.isSelectable ? "選択中" : "まだ選べない"}
      </p>
    </div>
    <p className="mt-3 rounded-[1rem] bg-[#fff9e6] px-4 py-3 text-sm font-bold leading-7">
      {node.description}
    </p>
  </aside>
);
