import type { RecipeId } from "@/features/game/types/ids";
import { recipeId } from "@/features/game/types/ids";
import type { PlayerSaveData } from "@/features/save/types";

export type SakuraTownStoryProgress =
  | "arrival"
  | "meet-mayor"
  | "investigate-sacred-tree"
  | "go-shrine"
  | "collect-three-sushi"
  | "report-sacred-tree-revival"
  | "go-castle"
  | "challenge-premium-sushi"
  | "go-port";

export const SAKURA_TOWN_STORY_EVENT_IDS = [
  "sakura-town-prince-ra-first-meeting",
  "sakura-town-arrival-guide",
  "sakura-town-mayor-request",
  "sakura-town-sacred-tree-investigation",
  "sakura-town-shrine-visit",
  "sakura-town-omikuji",
  "sakura-town-sacred-tree-offering",
  "sakura-town-mayor-castle-call",
  "sakura-town-premium-sushi-audience",
] as const;

export type SakuraTownStoryEventId = (typeof SAKURA_TOWN_STORY_EVENT_IDS)[number];

export const SAKURA_TOWN_PREMIUM_SUSHI_FLAG_IDS = [
  "sakuraTown.premiumSushi.tuna",
  "sakuraTown.premiumSushi.egg",
  "sakuraTown.premiumSushi.salmonRoe",
] as const;

export type SakuraTownPremiumSushiFlagId = (typeof SAKURA_TOWN_PREMIUM_SUSHI_FLAG_IDS)[number];

export const SAKURA_TOWN_PHASE3_FLAG_IDS = {
  sacredTreeOffered: "sakuraTown.event.sacredTreeOffered",
  sacredTreeRevived: "sakuraTown.event.sacredTreeRevived",
  castleGateOpened: "sakuraTown.event.castleGateOpened",
  premiumSushiAudience: "sakuraTown.event.premiumSushiAudience",
  premiumSushi500FeReceived: "sakuraTown.reward.premiumSushi500Fe",
  premiumSushiDefeated: "sakuraTown.event.premiumSushiDefeated",
  mozzarellaIntroductionLetter: "sakuraTown.reward.mozzarellaIntroductionLetter",
  chickenRecipe: "sakuraTown.reward.chickenRecipe",
  portUnlocked: "sakuraTown.location.portUnlocked",
} as const;

export const SAKURA_TOWN_CHICKEN_RECIPE_ID: RecipeId = recipeId("recipe_food_chicken");

export const SAKURA_TOWN_PREMIUM_SUSHI_BOSS_ENCOUNTER_ID = "sakura-stage-boss-premium-sushi";
export const SAKURA_TOWN_PREMIUM_SUSHI_BOSS_GATE_ID = "boss-room";
export const SAKURA_TOWN_PORT_LOCATION_ID = "port";
export const SAKURA_TOWN_PRINCE_RA_NPC_ID = "sakura-entrance-prince-ra";
export const SAKURA_TOWN_PRINCE_RA_FIRST_MEETING_EVENT_ID = "sakura-town-prince-ra-first-meeting";
export const SAKURA_TOWN_PRINCE_RA_FIRST_BATTLE_ENCOUNTER_ID = "sakura-town-prince-ra-first-battle";
export const SAKURA_TOWN_PRINCE_RA_FIRST_MEETING_FLAG_ID = "rival.princeRa.sakuraFirstMeetingCompleted";
export const SAKURA_TOWN_PRINCE_RA_VICTORY_DIALOGUE_ID = "sakura-town-prince-ra-first-battle-victory";
export const SAKURA_TOWN_PRINCE_RA_DEFEAT_DIALOGUE_ID = "sakura-town-prince-ra-first-battle-defeat";

export const SAKURA_TOWN_PREMIUM_SUSHI_VICTORY_BY_NPC_ID: Readonly<Record<string, SakuraTownPremiumSushiFlagId>> = {
  "sakura-town-conveyor-sushi-shopkeeper": "sakuraTown.premiumSushi.tuna",
  "sakura-town-egg-sushi-challenger": "sakuraTown.premiumSushi.egg",
  "sakura-town-salmon-roe-sushi-challenger": "sakuraTown.premiumSushi.salmonRoe",
} as const;

const EVENT_FLAGS = {
  "sakura-town-prince-ra-first-meeting": SAKURA_TOWN_PRINCE_RA_FIRST_MEETING_FLAG_ID,
  "sakura-town-arrival-guide": "sakuraTown.event.arrivalGuide",
  "sakura-town-mayor-request": "sakuraTown.event.mayorRequest",
  "sakura-town-sacred-tree-investigation": "sakuraTown.event.sacredTreeInvestigation",
  "sakura-town-shrine-visit": "sakuraTown.event.shrineVisit",
  "sakura-town-omikuji": "sakuraTown.event.omikuji",
  "sakura-town-sacred-tree-offering": SAKURA_TOWN_PHASE3_FLAG_IDS.sacredTreeOffered,
  "sakura-town-mayor-castle-call": "sakuraTown.event.mayorCastleCall",
  "sakura-town-premium-sushi-audience": SAKURA_TOWN_PHASE3_FLAG_IDS.premiumSushiAudience,
} as const satisfies Record<SakuraTownStoryEventId, string>;

const OBJECTIVE_FLAGS = {
  "meet-mayor": "sakuraTown.objective.meetMayor",
  "investigate-sacred-tree": "sakuraTown.objective.investigateSacredTree",
  "go-shrine": "sakuraTown.objective.goShrine",
  "collect-three-sushi": "sakuraTown.objective.collectThreeSushi",
  "report-sacred-tree-revival": "sakuraTown.objective.reportSacredTreeRevival",
  "go-castle": "sakuraTown.objective.goCastle",
  "challenge-premium-sushi": "sakuraTown.objective.challengePremiumSushi",
  "go-port": "sakuraTown.objective.goPort",
} as const satisfies Record<Exclude<SakuraTownStoryProgress, "arrival">, string>;

const NEXT_PROGRESS_BY_EVENT = {
  "sakura-town-prince-ra-first-meeting": "meet-mayor",
  "sakura-town-arrival-guide": "arrival",
  "sakura-town-mayor-request": "investigate-sacred-tree",
  "sakura-town-sacred-tree-investigation": "go-shrine",
  "sakura-town-shrine-visit": "go-shrine",
  "sakura-town-omikuji": "collect-three-sushi",
  "sakura-town-sacred-tree-offering": "report-sacred-tree-revival",
  "sakura-town-mayor-castle-call": "go-castle",
  "sakura-town-premium-sushi-audience": "challenge-premium-sushi",
} as const satisfies Record<SakuraTownStoryEventId, SakuraTownStoryProgress>;

const isSakuraTownStoryEventId = (eventId: string): eventId is SakuraTownStoryEventId =>
  (SAKURA_TOWN_STORY_EVENT_IDS as readonly string[]).includes(eventId);

const isSakuraTownPremiumSushiFlagId = (flagId: string): flagId is SakuraTownPremiumSushiFlagId =>
  (SAKURA_TOWN_PREMIUM_SUSHI_FLAG_IDS as readonly string[]).includes(flagId);

const addUniqueString = (values: readonly string[], value: string): string[] =>
  values.includes(value) ? [...values] : [...values, value];

export const hasAllSakuraTownPremiumSushiFlags = (saveData: PlayerSaveData | null): boolean =>
  getCompletedSakuraTownPremiumSushiFlagIds(saveData).length === SAKURA_TOWN_PREMIUM_SUSHI_FLAG_IDS.length;

export const getSakuraTownStoryProgress = (saveData: PlayerSaveData | null): SakuraTownStoryProgress => {
  const flags = saveData?.storyProgress.flags ?? {};
  if (flags[SAKURA_TOWN_PHASE3_FLAG_IDS.premiumSushiDefeated]) return "go-port";
  if (flags[SAKURA_TOWN_PHASE3_FLAG_IDS.premiumSushiAudience]) return "challenge-premium-sushi";
  if (flags[SAKURA_TOWN_PHASE3_FLAG_IDS.castleGateOpened]) return "go-castle";
  if (flags[SAKURA_TOWN_PHASE3_FLAG_IDS.sacredTreeRevived]) return "report-sacred-tree-revival";
  if (flags[EVENT_FLAGS["sakura-town-omikuji"]]) return "collect-three-sushi";
  if (flags[EVENT_FLAGS["sakura-town-sacred-tree-investigation"]]) return "go-shrine";
  if (flags[EVENT_FLAGS["sakura-town-mayor-request"]]) return "investigate-sacred-tree";
  if (flags[SAKURA_TOWN_PRINCE_RA_FIRST_MEETING_FLAG_ID]) return "meet-mayor";
  return "arrival";
};

export const getSakuraTownStoryObjective = (
  progress: SakuraTownStoryProgress,
  saveData: PlayerSaveData | null = null,
): string | null => {
  switch (progress) {
    case "arrival":
    case "meet-mayor":
      return "住宅街にいる町長に会おう。";
    case "investigate-sacred-tree":
      return "御神木の様子を調べよう。";
    case "go-shrine":
      return "御神木の先祖が祀られている神社へ行こう。";
    case "collect-three-sushi":
      return getSakuraTownPremiumSushiObjective(saveData);
    case "report-sacred-tree-revival":
      return "町長に御神木の復活を報告しよう。";
    case "go-castle":
      return "城主・特上寿司に会うため、サクラ城へ行こう。";
    case "challenge-premium-sushi":
      return "特上寿司との手合わせに勝利しよう。";
    case "go-port":
      return "港からモッツァレラタウン地方へ向かおう。";
  }
};

export const getCompletedSakuraTownPremiumSushiFlagIds = (
  saveData: PlayerSaveData | null,
): readonly SakuraTownPremiumSushiFlagId[] => {
  const flags = saveData?.storyProgress.flags ?? {};
  return SAKURA_TOWN_PREMIUM_SUSHI_FLAG_IDS.filter((flagId) => flags[flagId]);
};

export const getSakuraTownPremiumSushiObjective = (saveData: PlayerSaveData | null): string => {
  const acquiredCount = getCompletedSakuraTownPremiumSushiFlagIds(saveData).length;
  const remainingCount = SAKURA_TOWN_PREMIUM_SUSHI_FLAG_IDS.length - acquiredCount;
  if (remainingCount <= 0) return "最高のスシが3種類揃った。御神木に供えよう。";
  return remainingCount === SAKURA_TOWN_PREMIUM_SUSHI_FLAG_IDS.length
    ? "最高のスシを3種類集めよう。"
    : `最高のスシをあと${remainingCount}種類集めよう。`;
};

export const getCompletedSakuraTownStoryEventIds = (saveData: PlayerSaveData | null): readonly SakuraTownStoryEventId[] => {
  const flags = saveData?.storyProgress.flags ?? {};
  return SAKURA_TOWN_STORY_EVENT_IDS.filter((eventId) => flags[EVENT_FLAGS[eventId]]);
};

export const getCompletedSakuraTownStoryFlagIds = (saveData: PlayerSaveData | null): readonly string[] => {
  const flags = saveData?.storyProgress.flags ?? {};
  return Object.entries(flags)
    .filter(([, isCompleted]) => isCompleted)
    .map(([flagId]) => flagId);
};

export const applySakuraTownStoryEvent = ({
  eventId,
  saveData,
}: {
  eventId: string;
  saveData: PlayerSaveData;
}): PlayerSaveData => {
  if (!isSakuraTownStoryEventId(eventId)) return saveData;

  const nextProgress = NEXT_PROGRESS_BY_EVENT[eventId];
  const nextFlags = {
    ...saveData.storyProgress.flags,
    [EVENT_FLAGS[eventId]]: true,
  };

  if (eventId === "sakura-town-sacred-tree-offering") {
    nextFlags[SAKURA_TOWN_PHASE3_FLAG_IDS.sacredTreeRevived] = true;
  }
  if (eventId === "sakura-town-mayor-castle-call") {
    nextFlags[SAKURA_TOWN_PHASE3_FLAG_IDS.castleGateOpened] = true;
  }
  if (eventId === "sakura-town-premium-sushi-audience") {
    nextFlags[SAKURA_TOWN_PHASE3_FLAG_IDS.premiumSushi500FeReceived] = true;
  }

  for (const objectiveFlag of Object.values(OBJECTIVE_FLAGS)) {
    nextFlags[objectiveFlag] = false;
  }
  if (nextProgress !== "arrival") {
    nextFlags[OBJECTIVE_FLAGS[nextProgress]] = true;
  }

  return {
    ...saveData,
    fe:
      eventId === "sakura-town-premium-sushi-audience" &&
      !saveData.storyProgress.flags[SAKURA_TOWN_PHASE3_FLAG_IDS.premiumSushi500FeReceived]
        ? saveData.fe + 500
        : saveData.fe,
    storyProgress: {
      ...saveData.storyProgress,
      flags: nextFlags,
      currentChapter: "sakura-town",
    },
  };
};

export const applySakuraTownPremiumSushiVictory = ({
  npcId,
  saveData,
}: {
  npcId: string;
  saveData: PlayerSaveData;
}): PlayerSaveData => {
  const flagId = SAKURA_TOWN_PREMIUM_SUSHI_VICTORY_BY_NPC_ID[npcId];
  if (!flagId || !isSakuraTownPremiumSushiFlagId(flagId)) return saveData;
  if (saveData.storyProgress.flags[flagId]) return saveData;

  return {
    ...saveData,
    storyProgress: {
      ...saveData.storyProgress,
      flags: {
        ...saveData.storyProgress.flags,
        [flagId]: true,
      },
      currentChapter: "sakura-town",
    },
  };
};

export const applySakuraTownPrinceRaFirstMeetingComplete = ({
  saveData,
}: {
  saveData: PlayerSaveData;
}): PlayerSaveData => {
  if (saveData.storyProgress.flags[SAKURA_TOWN_PRINCE_RA_FIRST_MEETING_FLAG_ID]) return saveData;
  const nextFlags: Record<string, boolean> = {
    ...saveData.storyProgress.flags,
    [SAKURA_TOWN_PRINCE_RA_FIRST_MEETING_FLAG_ID]: true,
  };

  for (const objectiveFlag of Object.values(OBJECTIVE_FLAGS)) {
    nextFlags[objectiveFlag] = false;
  }
  nextFlags[OBJECTIVE_FLAGS["meet-mayor"]] = true;

  return {
    ...saveData,
    storyProgress: {
      ...saveData.storyProgress,
      currentChapter: "sakura-town",
      flags: nextFlags,
    },
  };
};

export const applySakuraTownPremiumSushiBossVictoryFlags = ({
  saveData,
}: {
  saveData: PlayerSaveData;
}): PlayerSaveData => {
  if (saveData.storyProgress.flags[SAKURA_TOWN_PHASE3_FLAG_IDS.premiumSushiDefeated]) return saveData;

  const nextFlags: Record<string, boolean> = {
    ...saveData.storyProgress.flags,
    [SAKURA_TOWN_PHASE3_FLAG_IDS.premiumSushiDefeated]: true,
    [SAKURA_TOWN_PHASE3_FLAG_IDS.mozzarellaIntroductionLetter]: true,
    [SAKURA_TOWN_PHASE3_FLAG_IDS.chickenRecipe]: true,
    [SAKURA_TOWN_PHASE3_FLAG_IDS.portUnlocked]: true,
  };

  for (const objectiveFlag of Object.values(OBJECTIVE_FLAGS)) {
    nextFlags[objectiveFlag] = false;
  }
  nextFlags[OBJECTIVE_FLAGS["go-port"]] = true;

  return {
    ...saveData,
    recipeMapProgress: {
      ...saveData.recipeMapProgress,
      unlockedLocationIds: addUniqueString(saveData.recipeMapProgress.unlockedLocationIds, SAKURA_TOWN_PORT_LOCATION_ID),
    },
    storyProgress: {
      ...saveData.storyProgress,
      flags: nextFlags,
      currentChapter: "sakura-town",
    },
  };
};
