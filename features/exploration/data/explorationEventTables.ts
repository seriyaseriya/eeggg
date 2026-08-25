import type { ExplorationEventTableDefinition } from "@/features/exploration/logic/explorationTypes";

export const EXPLORATION_EVENT_TABLES = [
  {
    id: "area1-random-events",
    areaId: "exploration-area-1",
    entries: [
      { eventId: "area1-normal-battle", weight: 40 },
      { eventId: "area1-rare-battle", weight: 2 },
      { eventId: "area1-strong-battle", weight: 8 },
      { eventId: "area1-friend", weight: 5 },
      { eventId: "area1-fe", weight: 15 },
      { eventPoolId: "area1-nothing-events", weight: 30 },
    ],
  },
] as const satisfies readonly ExplorationEventTableDefinition[];
