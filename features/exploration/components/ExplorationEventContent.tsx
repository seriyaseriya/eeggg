import type { ExplorationEventViewModel } from "@/features/exploration/logic/explorationTypes";

const iconByEventType = {
  "normal-battle": "!",
  "rare-battle": "*",
  "strong-battle": "!!",
  friend: "♪",
  fe: "FE",
  nothing: "...",
  "fixed-arrival": "→",
} as const satisfies Record<ExplorationEventViewModel["eventType"], string>;

export const ExplorationEventContent = ({ viewModel }: { viewModel: ExplorationEventViewModel }) => (
  <>
    <div className="mx-auto grid h-20 w-20 place-items-center rounded-full border-[4px] border-[#6b4424] bg-[#fff0b9] text-2xl font-black text-[#7a4a25] shadow-[0_6px_0_rgba(107,68,36,0.35)]">
      {iconByEventType[viewModel.eventType]}
    </div>
    <p className="mt-4 text-xs font-black tracking-[0.22em] text-[#90602d]">{viewModel.typeLabel}</p>
    <h2 className="mt-2 text-3xl font-black text-[#4f2b16]">{viewModel.title}</h2>
    <p className="mx-auto mt-4 max-w-[38rem] rounded-[20px] bg-[#fff9e6] px-6 py-5 text-base font-bold leading-8 text-[#4a2f1d]">
      {viewModel.presentationPhase === "result" ? viewModel.resultText : viewModel.description}
    </p>
  </>
);
