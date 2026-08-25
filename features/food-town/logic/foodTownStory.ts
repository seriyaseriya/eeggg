import type { DialogueDefinition } from "@/features/dialogue/logic/dialogueTypes";
import { applyDialogueOverride } from "@/features/dialogue/logic/dialogueOverrides";
import type { PlayerSaveData } from "@/features/save/types";

export type FoodTownStoryProgress =
  | "talk-to-mother"
  | "talk-to-mayor"
  | "ready-to-depart";

export type FoodTownStoryEventId =
  | "mother-intro"
  | "mother-repeat"
  | "mayor-departure"
  | "mayor-repeat"
  | "bakery-toast"
  | "researcher-greeting"
  | "inn-greeting"
  | "exit-locked"
  | "depart-for-sakura";

export type FoodTownStoryEventDefinition = DialogueDefinition & {
  id: FoodTownStoryEventId;
  speakerName: string;
  speakerRole: string;
  buttonLabel: string;
};

export const FOOD_TOWN_STORY_START_POSITION = [-7.7, 0, 5.35] as const;

export const FOOD_TOWN_STORY_OBJECTIVES: Record<FoodTownStoryProgress, string> = {
  "talk-to-mother": "お母さんと話そう",
  "talk-to-mayor": "町長さんの家へ行こう",
  "ready-to-depart": "サクラの町へ向かおう",
};

export const FOOD_TOWN_STORY_EVENTS: Record<FoodTownStoryEventId, FoodTownStoryEventDefinition> = {
  "mother-intro": {
    id: "mother-intro",
    speakerName: "お母さん",
    speakerRole: "お母さん",
    partnerCharacterId: "clock-madam",
    lines: [
      { speakerId: "clock-madam", text: "おはよう、タマゴゥ。\nよく眠れた？" },
      { speakerId: "hero-tamagou", text: "うん！\n今日は何をしようかな。" },
      { speakerId: "clock-madam", text: "町長さんが呼んでいたわ。\n今日は大事なお話があるみたいよ。" },
      { speakerId: "hero-tamagou", text: "町長さんが？\nすぐに行ってみるね！" },
      { speakerId: "clock-madam", text: "ええ。\n気をつけて行ってらっしゃい。" },
    ],
    buttonLabel: "町長の家へ行く",
  },
  "mother-repeat": {
    id: "mother-repeat",
    speakerName: "お母さん",
    speakerRole: "お母さん",
    partnerCharacterId: "clock-madam",
    lines: [
      { speakerId: "clock-madam", text: "町長さんを\nあまり待たせないようにね。" },
      { speakerId: "hero-tamagou", text: "うん、行ってきます！" },
    ],
    buttonLabel: "とじる",
  },
  "mayor-departure": {
    id: "mayor-departure",
    speakerName: "カレイの煮付け",
    speakerRole: "町長",
    partnerCharacterId: "simmered-flounder",
    lines: [
      { speakerId: "simmered-flounder", text: "よく来たね、タマゴゥ。\n君に頼みたいことがあるんだ。", reaction: "exclamation" },
      { speakerId: "hero-tamagou", text: "ぼくにできることですか？", reaction: "question" },
      { speakerId: "simmered-flounder", text: "サクラの町へ向かいなさい。\n広い世界を見てきてほしい。" },
      { speakerId: "hero-tamagou", text: "サクラの町……。\nぼく、行ってみたいです！" },
      { speakerId: "simmered-flounder", text: "さまざまな料理と出会えば、君はもっと強くなれる。" },
      { speakerId: "hero-tamagou", text: "分かりました。\n必ず成長して帰ってきます！" },
      { speakerId: "simmered-flounder", text: "うむ。\nサクラ街道は気をつけて進むんだよ。" },
    ],
    buttonLabel: "旅立つ準備をする",
  },
  "mayor-repeat": {
    id: "mayor-repeat",
    speakerName: "カレイの煮付け",
    speakerRole: "町長",
    partnerCharacterId: "simmered-flounder",
    lines: [
      { speakerId: "simmered-flounder", text: "サクラ街道では、\n周りをよく見て進むんだよ。" },
      { speakerId: "hero-tamagou", text: "はい、町長さん！" },
    ],
    buttonLabel: "とじる",
  },
  "bakery-toast": {
    id: "bakery-toast",
    speakerName: "トースト",
    speakerRole: "パン屋",
    partnerCharacterId: "toast",
    lines: [
      { speakerId: "toast", text: "いらっしゃい！\n焼きたてのパンはいかが？" },
      { speakerId: "hero-tamagou", text: "わあ、いいにおい！" },
      { speakerId: "toast", text: "旅に出るなら、\nしっかり食べていくんだよ。" },
    ],
    buttonLabel: "とじる",
  },
  "researcher-greeting": {
    id: "researcher-greeting",
    speakerName: "料理研究家",
    speakerRole: "料理研究家",
    partnerCharacterId: "matsutake-soup",
    lines: [
      { speakerId: "matsutake-soup", text: "料理研究の準備中です。\nまたあとで来てくださいね。" },
      { speakerId: "hero-tamagou", text: "うん、楽しみにしてる！" },
    ],
    buttonLabel: "とじる",
  },
  "inn-greeting": {
    id: "inn-greeting",
    speakerName: "宿屋の受付",
    speakerRole: "宿屋",
    partnerCharacterId: "pudding",
    lines: [
      { speakerId: "pudding", text: "宿屋はただいま準備中です。\nお部屋の用意ができたら声をかけますね。" },
      { speakerId: "hero-tamagou", text: "わかった、また来るね。" },
    ],
    buttonLabel: "とじる",
  },
  "exit-locked": {
    id: "exit-locked",
    speakerName: "タマゴゥ",
    speakerRole: "目的",
    partnerCharacterId: "simmered-flounder",
    lines: [{ speakerId: "hero-tamagou", text: "まだ町長さんに会いに行こう。" }],
    buttonLabel: "とじる",
  },
  "depart-for-sakura": {
    id: "depart-for-sakura",
    speakerName: "タマゴゥ",
    speakerRole: "旅立ち",
    partnerCharacterId: "simmered-flounder",
    lines: [{ speakerId: "hero-tamagou", text: "サクラの町へ向かおう。" }],
    buttonLabel: "レシピマップへ",
  },
};

export const getFoodTownStoryObjective = (progress: FoodTownStoryProgress) =>
  FOOD_TOWN_STORY_OBJECTIVES[progress];

export const getFoodTownStoryEvent = (eventId: FoodTownStoryEventId) =>
  applyDialogueOverride(FOOD_TOWN_STORY_EVENTS[eventId]);

export const canLeaveFoodTownForSakura = (progress: FoodTownStoryProgress) =>
  progress === "ready-to-depart";

export const getFoodTownStoryFacilityEvent = (
  progress: FoodTownStoryProgress,
  facilityId: string,
): FoodTownStoryEventId | null => {
  if (progress === "talk-to-mother" && facilityId === "hero_home") return "mother-intro";
  if (progress === "talk-to-mayor" && facilityId === "mayor_house") return "mayor-departure";
  return null;
};

export const getFoodTownIndoorNpcStoryEvent = (
  progress: FoodTownStoryProgress,
  facilityId: string,
): FoodTownStoryEventId | null => {
  if (facilityId === "hero_home") return progress === "talk-to-mother" ? "mother-intro" : "mother-repeat";
  if (facilityId === "mayor_house") return progress === "talk-to-mayor" ? "mayor-departure" : "mayor-repeat";
  if (facilityId === "bakery") return "bakery-toast";
  if (facilityId === "researcher") return "researcher-greeting";
  if (facilityId === "inn") return "inn-greeting";
  return null;
};

export const getNextFoodTownStoryProgressAfterEvent = (
  progress: FoodTownStoryProgress,
  eventId: FoodTownStoryEventId,
): FoodTownStoryProgress => {
  if (progress === "talk-to-mother" && eventId === "mother-intro") return "talk-to-mayor";
  if (progress === "talk-to-mayor" && eventId === "mayor-departure") return "ready-to-depart";
  return progress;
};

export const applyFoodTownStoryProgressToSaveData = ({
  progress,
  saveData,
}: {
  progress: FoodTownStoryProgress;
  saveData: PlayerSaveData;
}): PlayerSaveData => (
  saveData.foodTownStoryProgress === progress
    ? saveData
    : {
        ...saveData,
        foodTownStoryProgress: progress,
      }
);
