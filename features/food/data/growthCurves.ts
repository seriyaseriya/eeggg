import type { GrowthCurveDefinition } from "@/features/food/types";
import { growthCurveId } from "@/features/game/types/ids";

export const growthCurves = [
  {
    id: growthCurveId("early"),
    name: "early",
    cumulativeRateByLevel: [
      0, 0.06, 0.12, 0.18, 0.24, 0.3, 0.36, 0.41, 0.46, 0.51, 0.56, 0.61, 0.65, 0.69, 0.73,
      0.77, 0.8, 0.83, 0.86, 0.89, 0.91, 0.93, 0.95, 0.965, 0.975, 0.985, 0.992, 0.996,
      0.998, 1,
    ],
  },
  {
    id: growthCurveId("normal"),
    name: "normal",
    cumulativeRateByLevel: [
      0, 0.035, 0.07, 0.105, 0.14, 0.175, 0.21, 0.245, 0.28, 0.315, 0.35, 0.385, 0.42,
      0.455, 0.49, 0.525, 0.56, 0.595, 0.63, 0.665, 0.7, 0.735, 0.77, 0.805, 0.84, 0.875,
      0.91, 0.945, 0.975, 1,
    ],
  },
  {
    id: growthCurveId("late"),
    name: "late",
    cumulativeRateByLevel: [
      0, 0.01, 0.02, 0.035, 0.05, 0.07, 0.095, 0.125, 0.16, 0.2, 0.245, 0.295, 0.35,
      0.405, 0.465, 0.515, 0.56, 0.595, 0.62, 0.64, 0.67, 0.7, 0.735, 0.775, 0.82,
      0.86, 0.9, 0.94, 0.975, 1,
    ],
  },
] satisfies GrowthCurveDefinition[];

export const sampleGrowthCurves = growthCurves;
