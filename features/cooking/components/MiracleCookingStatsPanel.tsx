import type { FoodStats } from "@/features/food/types";

const statRows = [
  { key: "hp", label: "HP" },
  { key: "attack", label: "攻撃" },
  { key: "defense", label: "防御" },
  { key: "sp", label: "SP" },
] as const;

export type MiracleCookingStatsPanelProps = {
  baseStats: FoodStats;
  inheritedStatBonuses: FoodStats;
  totalStats: FoodStats;
};

export const MiracleCookingStatsPanel = ({
  baseStats,
  inheritedStatBonuses,
  totalStats,
}: MiracleCookingStatsPanelProps) => (
  <div className="rounded-[18px] border-2 border-[#d0a263] bg-[#fff9e6] p-4">
    <h4 className="text-base font-black">誕生時の能力</h4>
    <div className="mt-3 grid gap-2">
      {statRows.map((row) => (
        <dl
          key={row.key}
          className="grid grid-cols-[4rem_1fr_1fr_1fr] items-center gap-2 rounded-[14px] border-2 border-[#d0a263] bg-[#fff4d4] px-3 py-2 text-sm font-bold"
        >
          <dt className="font-black">{row.label}</dt>
          <dd>基礎 {baseStats[row.key]}</dd>
          <dd>継承 +{inheritedStatBonuses[row.key]}</dd>
          <dd>合計 {totalStats[row.key]}</dd>
        </dl>
      ))}
    </div>
  </div>
);
