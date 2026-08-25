import dialogueOverridesJson from "@/features/dialogue/data/dialogueOverrides.json";
import type { DialogueDefinition, DialogueLine } from "@/features/dialogue/logic/dialogueTypes";

export type DialogueLineOverride = DialogueLine;

export type DialogueOverrideDefinition = {
  speakerName?: string;
  lines?: readonly DialogueLineOverride[];
};

export type DialogueOverrideMap = Record<string, DialogueOverrideDefinition>;

export const DIALOGUE_OVERRIDES = dialogueOverridesJson as DialogueOverrideMap;

export const applyDialogueOverride = <T extends DialogueDefinition>(dialogue: T): T => {
  const override = DIALOGUE_OVERRIDES[dialogue.id];
  if (!override) return dialogue;

  return {
    ...dialogue,
    ...(override.speakerName && "speakerName" in dialogue ? { speakerName: override.speakerName } : {}),
    lines: override.lines ?? dialogue.lines,
  };
};
