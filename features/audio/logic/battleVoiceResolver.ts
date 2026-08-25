import {
  getBattleGenericVoiceSrcs,
  getCommonSkillVoiceSrc,
} from "@/features/audio/data/voiceCatalog";
import {
  battleGenericAttackVoiceChance,
  battleGenericVoiceCooldownMs,
} from "@/features/audio/data/voiceSettings";
import type { VoiceCue } from "@/features/audio/logic/voiceTypes";
import type {
  RealtimeBattleEvent,
  RealtimeBattleState,
  RealtimeCombatantState,
  RealtimeRng,
} from "@/features/battle-realtime/types";
import type { FoodInstanceId } from "@/features/game/types/ids";

export type BattleVoiceCooldownState = Map<FoodInstanceId, number>;

const pick = (values: readonly string[], rng: RealtimeRng): string | undefined => {
  if (values.length === 0) return undefined;
  return values[Math.min(values.length - 1, Math.floor(rng() * values.length))];
};

export const getBattleGenericVoiceSetId = (
  combatant: RealtimeCombatantState,
  state: RealtimeBattleState,
): "tamagou" | "basic" | "boss" | undefined => {
  if (combatant.isHero) return "tamagou";
  if (state.battleType === "boss" && combatant.side === "enemy") return "boss";
  if (combatant.foodRank === "basic") return "basic";
  return undefined;
};

const canPlayCombatantVoice = ({
  combatantId,
  cooldowns,
  nowMs,
}: {
  combatantId: FoodInstanceId;
  cooldowns: BattleVoiceCooldownState;
  nowMs: number;
}) => {
  const previous = cooldowns.get(combatantId) ?? -Infinity;
  if (nowMs - previous < battleGenericVoiceCooldownMs) return false;
  cooldowns.set(combatantId, nowMs);
  return true;
};

const createGenericCue = ({
  combatant,
  cooldowns,
  eventKind,
  rng,
  state,
  token,
}: {
  combatant: RealtimeCombatantState;
  cooldowns: BattleVoiceCooldownState;
  eventKind: "attack" | "ko" | "revive";
  rng: RealtimeRng;
  state: RealtimeBattleState;
  token: string;
}): VoiceCue | undefined => {
  const setId = getBattleGenericVoiceSetId(combatant, state);
  if (!setId) return undefined;
  const src = pick(getBattleGenericVoiceSrcs(setId, eventKind), rng);
  if (!src) return undefined;
  if (!canPlayCombatantVoice({ combatantId: combatant.instanceId, cooldowns, nowMs: state.elapsedMs })) return undefined;
  return src ? { id: `${token}-voice-${setId}-${eventKind}`, src } : undefined;
};

export const createBattleVoiceCueFromEvent = ({
  cooldowns,
  event,
  rng,
  state,
  token,
}: {
  cooldowns: BattleVoiceCooldownState;
  event: RealtimeBattleEvent;
  rng: RealtimeRng;
  state: RealtimeBattleState;
  token: string;
}): VoiceCue | undefined => {
  if (event.type === "activeMove" && event.moveId && !event.skippedReason) {
    const src = getCommonSkillVoiceSrc(event.moveId);
    return src ? { id: `${token}-skill-voice-${event.moveId}`, src } : undefined;
  }

  if (event.type === "normalAttack") {
    if (rng() >= battleGenericAttackVoiceChance) return undefined;
    const combatant = state.combatants.find((candidate) => candidate.instanceId === event.actorId);
    return combatant
      ? createGenericCue({ combatant, cooldowns, eventKind: "attack", rng, state, token })
      : undefined;
  }

  return undefined;
};

export const createBattleVoiceCueForTransition = ({
  combatant,
  cooldowns,
  eventKind,
  rng,
  state,
  token,
}: {
  combatant: RealtimeCombatantState;
  cooldowns: BattleVoiceCooldownState;
  eventKind: "ko" | "revive";
  rng: RealtimeRng;
  state: RealtimeBattleState;
  token: string;
}): VoiceCue | undefined =>
  createGenericCue({ combatant, cooldowns, eventKind, rng, state, token });
