import type { ExperienceTableDefinition } from "@/features/food/types";
import { experienceTableId } from "@/features/game/types/ids";

export const experienceTables = [
  {
    id: experienceTableId("early"),
    name: "early",
    cumulativeExperienceByLevel: [
      0, 18, 45, 86, 147, 238, 375, 580, 888, 1349, 2041, 3079, 4636, 6971, 10474, 15729,
      23611, 35434, 53169, 79771, 119674, 179529, 269311, 403984, 605993, 909007, 1363528,
      2045310, 3067982, 4601990,
    ],
  },
  {
    id: experienceTableId("normal"),
    name: "normal",
    cumulativeExperienceByLevel: [
      0, 24, 60, 114, 195, 317, 499, 772, 1182, 1797, 2720, 4104, 6180, 9294, 13965, 20971,
      31480, 47244, 70890, 106359, 159563, 239369, 359078, 538642, 807988, 1212007, 1818035,
      2727077, 4090640, 6135985,
    ],
  },
  {
    id: experienceTableId("late"),
    name: "late",
    cumulativeExperienceByLevel: [
      0, 32, 80, 152, 260, 422, 665, 1030, 1577, 2397, 3627, 5472, 8240, 12392, 18620, 27962,
      41975, 62994, 94522, 141815, 212754, 319162, 478774, 718192, 1077320, 1616012, 2424049,
      3636105, 5454189, 8181315,
    ],
  },
] satisfies ExperienceTableDefinition[];

export const sampleExperienceTables = experienceTables;
