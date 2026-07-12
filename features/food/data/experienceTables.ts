import type { ExperienceTableDefinition } from "@/features/food/types";
import { experienceTableId } from "@/features/game/types/ids";

export const experienceTables = [
  {
    id: experienceTableId("early"),
    name: "early",
    cumulativeExperienceByLevel: [
      0, 18, 42, 72, 110, 156, 212, 278, 354, 442, 542, 654, 780, 920, 1074, 1242, 1424, 1620,
      1830, 2054, 2292, 2544, 2810, 3090, 3384, 3692, 4014, 4350, 4700, 5064,
    ],
  },
  {
    id: experienceTableId("normal"),
    name: "normal",
    cumulativeExperienceByLevel: [
      0, 24, 58, 102, 158, 226, 306, 398, 502, 618, 746, 886, 1038, 1202, 1378, 1566, 1766,
      1978, 2202, 2438, 2686, 2946, 3218, 3502, 3798, 4106, 4426, 4758, 5102, 5458,
    ],
  },
  {
    id: experienceTableId("late"),
    name: "late",
    cumulativeExperienceByLevel: [
      0, 32, 76, 134, 208, 298, 404, 526, 664, 818, 988, 1174, 1376, 1594, 1828, 2078, 2344,
      2626, 2924, 3238, 3568, 3914, 4276, 4654, 5048, 5458, 5884, 6326, 6784, 7258,
    ],
  },
] satisfies ExperienceTableDefinition[];

export const sampleExperienceTables = experienceTables;
