import Image from "next/image";
import type { FoodStats } from "@/features/food/types";
import type { MiracleCookingResultViewModel } from "@/features/cooking/logic/createMiracleCookingResultViewModel";

export type MiracleCookingResultPanelProps = {
  result: MiracleCookingResultViewModel;
};

const statRows: readonly { key: keyof FoodStats; label: string }[] = [
  { key: "hp", label: "HP" },
  { key: "attack", label: "攻撃" },
  { key: "defense", label: "防御" },
  { key: "sp", label: "SP" },
];

const hasAnyStatBonus = (stats: FoodStats) =>
  statRows.some((row) => stats[row.key] > 0);

export const MiracleCookingResultPanel = ({
  result,
}: MiracleCookingResultPanelProps) => (
  <div className="grid min-h-0 gap-4 overflow-y-auto p-5 lg:grid-cols-[0.9fr_1.1fr]">
    <section className="flex flex-col items-center justify-center rounded-[24px] border-2 border-[#d0a263] bg-[#fff9e6] p-5 text-center">
      <p className="text-2xl font-black">{result.childName}が誕生した！</p>
      <div className="mt-5 rounded-[24px] border-2 border-[#d0a263] bg-[#fff4d4] p-5">
        <Image
          src={result.spritePath}
          alt={result.childName}
          width={220}
          height={220}
          className="h-40 w-40 object-contain"
        />
      </div>
      <h3 className="mt-4 text-3xl font-black">{result.childName}</h3>
      {result.isHeroInherited ? (
        <p className="mt-3 rounded-[16px] bg-[#dff0c5] px-4 py-2 text-sm font-black text-[#31582f]">
          主人公の力を引き継いだ！
        </p>
      ) : null}
      {result.grantedModifierName ? (
        <p className="mt-3 rounded-[16px] bg-[#ffe2a8] px-4 py-2 text-sm font-black text-[#7a4a25]">
          修飾詞「{result.grantedModifierName}」が付いた！
        </p>
      ) : null}
      {result.isNewDiscovery ? (
        <p className="mt-3 rounded-[16px] bg-[#dcecff] px-4 py-2 text-sm font-black text-[#284c7a]">
          図鑑に新しく登録された！
        </p>
      ) : null}
    </section>

    <section className="grid min-h-0 gap-4">
      {hasAnyStatBonus(result.inheritedStatBonuses) ? (
        <div className="rounded-[22px] border-2 border-[#d0a263] bg-[#fff9e6] p-4">
          <h4 className="text-lg font-black">受け継いだ力</h4>
          <div className="mt-3 grid gap-2">
            {statRows
              .filter((row) => result.inheritedStatBonuses[row.key] > 0)
              .map((row) => (
                <dl
                  key={row.key}
                  className="grid grid-cols-[5rem_1fr] rounded-[14px] border-2 border-[#d0a263] bg-[#fff4d4] px-3 py-2 text-sm font-bold"
                >
                  <dt className="font-black">{row.label}</dt>
                  <dd>+{result.inheritedStatBonuses[row.key]}</dd>
                </dl>
              ))}
          </div>
        </div>
      ) : null}

      {result.inheritedMoveNames.length > 0 ? (
        <div className="rounded-[22px] border-2 border-[#d0a263] bg-[#fff9e6] p-4">
          <h4 className="text-lg font-black">覚えている技</h4>
          <ul className="mt-3 grid gap-2">
            {result.inheritedMoveNames.map((moveName) => (
              <li
                key={moveName}
                className="rounded-[14px] border-2 border-[#d0a263] bg-[#fff4d4] px-3 py-2 text-sm font-bold"
              >
                {moveName}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  </div>
);
