import type { DialogueDefinition } from "@/features/dialogue/logic/dialogueTypes";
import { applyDialogueOverride } from "@/features/dialogue/logic/dialogueOverrides";

export type FoodTownDialogueId =
  | "food-town-postman-fried-chicken"
  | "food-town-resident-white-rice"
  | "food-town-resident-pudding"
  | "food-town-resident-milk"
  | "food-town-resident-cheese"
  | "food-town-resident-tomato"
  | "food-town-resident-ramen"
  | "food-town-resident-fried-egg"
  | "food-town-resident-jelly";

export const FOOD_TOWN_DIALOGUES: Record<FoodTownDialogueId, DialogueDefinition> = {
  "food-town-postman-fried-chicken": {
    id: "food-town-postman-fried-chicken",
    partnerCharacterId: "fried-chicken",
    lines: [
      { speakerId: "fried-chicken", text: "今日もあつあつの荷物を届けているよ。" },
      { speakerId: "hero-tamagou", text: "町のみんなを支えているんだね。" },
    ],
  },
  "food-town-resident-white-rice": {
    id: "food-town-resident-white-rice",
    partnerCharacterId: "white-rice",
    lines: [
      { speakerId: "white-rice", text: "今日もほかほかだよ。" },
      { speakerId: "hero-tamagou", text: "いいにおいだね！" },
    ],
  },
  "food-town-resident-pudding": {
    id: "food-town-resident-pudding",
    partnerCharacterId: "pudding",
    lines: [
      { speakerId: "pudding", text: "ひなたぼっこにちょうどいい町だね。" },
      { speakerId: "hero-tamagou", text: "ここにいると、ほっとするよ。" },
    ],
  },
  "food-town-resident-milk": {
    id: "food-town-resident-milk",
    partnerCharacterId: "milk",
    lines: [
      { speakerId: "milk", text: "中央の釜は、いつ見てもわくわくするね。" },
      { speakerId: "hero-tamagou", text: "どんな料理が生まれるのかな。" },
    ],
  },
  "food-town-resident-cheese": {
    id: "food-town-resident-cheese",
    partnerCharacterId: "cheese",
    lines: [
      { speakerId: "cheese", text: "パン屋の香りにつられてしまうんだ。" },
      { speakerId: "hero-tamagou", text: "焼きたての香りって強いよね。" },
    ],
  },
  "food-town-resident-tomato": {
    id: "food-town-resident-tomato",
    partnerCharacterId: "tomato",
    lines: [
      { speakerId: "tomato", text: "出口の先には広い世界があるんだって。" },
      { speakerId: "hero-tamagou", text: "少しどきどきするね。" },
    ],
  },
  "food-town-resident-ramen": {
    id: "food-town-resident-ramen",
    partnerCharacterId: "ramen",
    lines: [
      { speakerId: "ramen", text: "いい香りがするだろ？" },
      { speakerId: "hero-tamagou", text: "うん。歩いているだけでお腹が鳴りそう。" },
    ],
  },
  "food-town-resident-fried-egg": {
    id: "food-town-resident-fried-egg",
    partnerCharacterId: "fried-egg",
    lines: [
      { speakerId: "fried-egg", text: "主人公の家は落ち着く場所だね。" },
      { speakerId: "hero-tamagou", text: "帰ってくると、ほっとするんだ。" },
    ],
  },
  "food-town-resident-jelly": {
    id: "food-town-resident-jelly",
    partnerCharacterId: "jelly",
    lines: [
      { speakerId: "jelly", text: "ぷるんと歩くと楽しいよ。" },
      { speakerId: "hero-tamagou", text: "見ているだけで楽しくなるよ。" },
    ],
  },
};

export const getFoodTownDialogue = (dialogueId: FoodTownDialogueId) =>
  applyDialogueOverride(FOOD_TOWN_DIALOGUES[dialogueId]);
