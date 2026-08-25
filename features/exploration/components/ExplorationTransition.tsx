import type { ExplorationPhase } from "@/features/exploration/logic/explorationTypes";

export const ExplorationTransition = ({ phase }: { phase: ExplorationPhase }) => {
  const isVisible = phase === "entering" || phase === "leaving";
  return (
    <div
      aria-hidden="true"
      className={[
        "pointer-events-none absolute inset-0 z-50 bg-[#1e150f] transition-opacity duration-500",
        isVisible ? "opacity-100" : "opacity-0",
      ].join(" ")}
    />
  );
};
