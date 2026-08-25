import type { ExplorationEventViewModel } from "@/features/exploration/logic/explorationTypes";

export const ExplorationEventChoiceList = ({
  viewModel,
  onSelectChoice,
}: {
  viewModel: ExplorationEventViewModel;
  onSelectChoice: (choiceIndex: number) => void;
}) => (
  <div className="mt-6 grid gap-3 sm:grid-cols-[repeat(auto-fit,minmax(12rem,1fr))]">
    {viewModel.choices.map((choice, index) => (
      <button
        key={choice.id}
        type="button"
        className={[
          "min-h-12 rounded-full border-[3px] px-5 text-sm font-black shadow-[0_4px_0_rgba(98,55,22,0.7)] transition",
          index === viewModel.selectedChoiceIndex
            ? "border-[#623716] bg-[#f4b85e] text-[#3b2414] -translate-y-0.5"
            : "border-[#9c6a36] bg-[#fff0b9] text-[#6b4424]",
        ].join(" ")}
        onClick={() => onSelectChoice(index)}
      >
        {choice.label}
      </button>
    ))}
  </div>
);
