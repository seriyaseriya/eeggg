"use client";

import { useEffect, useState } from "react";

type DebugSakuraRoadMapId = "sakura-road-1" | "sakura-road-2" | "sakura-road-3";
type DebugEncounterId =
  | "sakura-road-normal-1"
  | "sakura-road-normal-2"
  | "sakura-road-midboss-conveyor-sushi";

type DebugSakuraStageMap = {
  id: string;
  label: string;
};

export type WorldDebugMenuProps = {
  onGoFoodTown: () => void;
  onGoRecipeMap: () => void;
  onGoSakuraRoadMap: (mapId: DebugSakuraRoadMapId) => void;
  onGoSakuraStageMap: (mapId: string) => void;
  onStartEncounter: (encounterId: DebugEncounterId) => void;
  sakuraStageMaps: readonly DebugSakuraStageMap[];
};

const isKeyboardInputTarget = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName) || target.isContentEditable);

const sakuraRoadMaps = [
  { id: "sakura-road-1", label: "サクラ街道 1" },
  { id: "sakura-road-2", label: "サクラ街道 2" },
  { id: "sakura-road-3", label: "サクラ街道 3" },
] as const;

const encounters = [
  { id: "sakura-road-normal-1", label: "Encounter 1" },
  { id: "sakura-road-normal-2", label: "Encounter 2" },
  { id: "sakura-road-midboss-conveyor-sushi", label: "Mid Boss" },
] as const;

export const WorldDebugMenu = ({
  onGoFoodTown,
  onGoRecipeMap,
  onGoSakuraRoadMap,
  onGoSakuraStageMap,
  onStartEncounter,
  sakuraStageMaps,
}: WorldDebugMenuProps) => {
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (process.env.NODE_ENV !== "development") return undefined;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.repeat || isKeyboardInputTarget(event.target) || event.key !== "F2") return;
      event.preventDefault();
      setIsOpen((current) => !current);
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  if (process.env.NODE_ENV !== "development") return null;

  return (
    <aside className="fixed right-4 top-4 z-[90] max-w-[280px] text-[#2f1c10]">
      <button
        type="button"
        onClick={() => setIsOpen((current) => !current)}
        className="rounded-full border-[3px] border-[#4d2b16] bg-[#ffe08a] px-4 py-2 text-xs font-black shadow-[0_4px_0_#4d2b16]"
      >
        TEST
      </button>
      {isOpen ? (
        <div className="mt-3 max-h-[calc(100vh-5rem)] overflow-y-auto rounded-[20px] border-[4px] border-[#6b4424] bg-[#fff4d4] p-4 shadow-[0_8px_0_rgba(79,49,25,0.45)]">
          <p className="text-xs font-black tracking-[0.16em] text-[#90602d]">開発用移動</p>
          <div className="mt-3 grid gap-2">
            <button type="button" onClick={onGoFoodTown} className="rounded-[12px] border-2 border-[#d0a263] bg-[#fff9e6] px-3 py-2 text-left text-sm font-black">
              フードタウン
            </button>
            <button type="button" onClick={onGoRecipeMap} className="rounded-[12px] border-2 border-[#d0a263] bg-[#fff9e6] px-3 py-2 text-left text-sm font-black">
              レシピマップ
            </button>
          </div>

          <p className="mt-4 text-xs font-black text-[#90602d]">サクラ街道</p>
          <div className="mt-2 grid gap-2">
            {sakuraRoadMaps.map((map) => (
              <button
                key={map.id}
                type="button"
                onClick={() => onGoSakuraRoadMap(map.id)}
                className="rounded-[12px] border-2 border-[#d0a263] bg-[#fff9e6] px-3 py-2 text-left text-sm font-black"
              >
                {map.label}
              </button>
            ))}
          </div>

          <p className="mt-4 text-xs font-black text-[#90602d]">サクラステージ</p>
          <div className="mt-2 grid gap-2">
            {sakuraStageMaps.map((map) => (
              <button
                key={map.id}
                type="button"
                onClick={() => onGoSakuraStageMap(map.id)}
                className="rounded-[12px] border-2 border-[#d0a263] bg-[#fff9e6] px-3 py-2 text-left text-sm font-black"
              >
                {map.label}
              </button>
            ))}
          </div>

          <p className="mt-4 text-xs font-black text-[#90602d]">Battle</p>
          <div className="mt-2 grid gap-2">
            {encounters.map((encounter) => (
              <button
                key={encounter.id}
                type="button"
                onClick={() => onStartEncounter(encounter.id)}
                className="rounded-[12px] border-2 border-[#31582f] bg-[#dff0c5] px-3 py-2 text-left text-sm font-black"
              >
                {encounter.label}: {encounter.id}
              </button>
            ))}
          </div>
          <p className="mt-3 text-xs font-bold leading-5 text-[#7a4a25]">
            F2で開閉できます。本番環境では表示されません。
          </p>
        </div>
      ) : null}
    </aside>
  );
};
