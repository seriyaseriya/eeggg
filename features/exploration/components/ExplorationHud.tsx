import type { ExplorationViewModel } from "@/features/exploration/logic/explorationTypes";

export const ExplorationHud = ({
  isFastForwarding,
  viewModel,
}: {
  isFastForwarding: boolean;
  viewModel: ExplorationViewModel;
}) => (
  <div className="pointer-events-none absolute inset-0 z-30 text-[#3b2414]">
    <section className="absolute left-4 top-4 rounded-[18px] border-[3px] border-[#6b4424] bg-[#fff4d4]/92 px-4 py-3 shadow-[0_5px_0_rgba(107,68,36,0.32)]">
      <p className="text-[11px] font-black tracking-[0.18em] text-[#90602d]">探索</p>
      <h1 className="text-lg font-black">{viewModel.areaName}</h1>
      <p className="mt-1 text-xs font-bold text-[#6d4a2d]">{viewModel.routeLabel}</p>
    </section>
    <section className="absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full border-[3px] border-[#6b4424] bg-[#fff4d4]/92 px-5 py-2 text-sm font-black shadow-[0_5px_0_rgba(107,68,36,0.32)]">
      {viewModel.statusLabel}
      {viewModel.canFastForward ? (
        <span className="ml-3 text-xs text-[#7b542f]">
          {isFastForwarding ? "早送り中" : "Enter / Spaceで早送り"}
        </span>
      ) : null}
    </section>
  </div>
);
