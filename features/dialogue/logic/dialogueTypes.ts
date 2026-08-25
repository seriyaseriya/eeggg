export type DialogueCharacterId =
  | "hero-tamagou"
  | "clock-madam"
  | "simmered-flounder"
  | "toast"
  | "curry"
  | "bread"
  | "egg-sandwich"
  | "fried-chicken"
  | "white-rice"
  | "pudding"
  | "milk"
  | "cheese"
  | "tomato"
  | "ramen"
  | "fried-egg"
  | "jelly"
  | "conveyor-sushi"
  | "matsutake-soup";

export type DialogueReaction = "exclamation" | "question" | "surprise";

export type DialogueLine = {
  speakerId: DialogueCharacterId;
  speakerName?: string;
  text: string;
  voiceId?: string;
  reaction?: DialogueReaction;
};

export type DialogueDefinition = {
  id: string;
  partnerCharacterId: DialogueCharacterId;
  lines: readonly DialogueLine[];
  buttonLabel?: string;
};
