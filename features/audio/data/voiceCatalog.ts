import voiceCatalogSource from "@/features/audio/data/generated/voiceCatalog.json";
import type {
  BattleGenericVoiceEventKind,
  BattleGenericVoiceSetId,
  DialogueGenericVoiceSetId,
} from "@/features/audio/logic/voiceTypes";
import type { SkillId } from "@/features/game/types/ids";

type VoiceCatalog = {
  battle: {
    generic: Record<BattleGenericVoiceSetId, Partial<Record<BattleGenericVoiceEventKind, string[]>>>;
    skills: Record<string, string>;
  };
  dialogue: {
    explicit: Record<string, string>;
    generic: Record<DialogueGenericVoiceSetId, string[]>;
  };
};

export const voiceCatalog = voiceCatalogSource as VoiceCatalog;

export const getBattleGenericVoiceSrcs = (
  setId: BattleGenericVoiceSetId,
  eventKind: BattleGenericVoiceEventKind,
): readonly string[] => voiceCatalog.battle.generic[setId]?.[eventKind] ?? [];

export const getCommonSkillVoiceSrc = (skillIdValue: SkillId): string | undefined =>
  voiceCatalog.battle.skills[String(skillIdValue)];

export const hasCommonSkillVoice = (skillIdValue: SkillId): boolean =>
  getCommonSkillVoiceSrc(skillIdValue) !== undefined;

export const getDialogueGenericVoiceSrcs = (setId: DialogueGenericVoiceSetId): readonly string[] =>
  voiceCatalog.dialogue.generic[setId] ?? [];

export const getDialogueExplicitVoiceSrc = (voiceId: string): string | undefined =>
  voiceCatalog.dialogue.explicit[voiceId];
