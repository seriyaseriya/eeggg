export type VoiceCue = {
  id: string;
  src: string;
  volume?: number;
};

export type BattleGenericVoiceSetId = "tamagou" | "basic" | "boss";
export type BattleGenericVoiceEventKind = "attack" | "battle-start" | "damage" | "ko" | "revive" | "victory";
export type DialogueGenericVoiceSetId = "tamagou" | "mob";
