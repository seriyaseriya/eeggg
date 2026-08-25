import {
  DIALOGUE_PORTRAIT_DEFINITIONS as COMMON_DIALOGUE_PORTRAIT_DEFINITIONS,
  resolveDialoguePortrait,
  type DialoguePortraitDefinition,
} from "@/features/portraits/logic/foodPortraitDefinitions";
import type { DialogueCharacterId } from "@/features/dialogue/logic/dialogueTypes";

export type { DialoguePortraitDefinition };

export const DIALOGUE_PORTRAIT_DEFINITIONS = COMMON_DIALOGUE_PORTRAIT_DEFINITIONS;

export const getDialoguePortraitDefinition = (characterId: DialogueCharacterId): DialoguePortraitDefinition =>
  resolveDialoguePortrait(characterId);
