import { getBattleSkillSeBinding } from "@/features/audio/data/battleSkillSeBindings";
import type { BattleSeCue, BattleSeId } from "@/features/audio/logic/battleSeTypes";
import type { RealtimeBattleEvent, RealtimeBattleState } from "@/features/battle-realtime/types";
import type { SkillId } from "@/features/game/types/ids";

const resultSeId = (status: RealtimeBattleState["result"]["status"]): BattleSeId | undefined => {
  if (status === "victory") return "victory";
  if (status === "defeat") return "defeat";
  if (status === "surrendered") return "surrender";
  return undefined;
};

const cue = (token: string, seId: BattleSeId): BattleSeCue => ({ id: token, seId });

const impactSeForSkill = (skillId: SkillId | undefined): BattleSeId =>
  getBattleSkillSeBinding(skillId)?.impactSeId ?? "hit-heavy";

const statusSeId = (statusId: string): BattleSeId | undefined => {
  const normalized = statusId.toLowerCase();
  if (normalized.includes("cleanse")) return "cleanse";
  if (normalized.includes("debuff") || normalized.includes("accuracydown") || normalized.includes("defensedown")) return "debuff";
  if (
    normalized.includes("buff") ||
    normalized.includes("attack") ||
    normalized.includes("defense") ||
    normalized.includes("evasion") ||
    normalized.includes("damageboost") ||
    normalized.includes("modifier")
  ) {
    return "buff";
  }
  return undefined;
};

const secondaryEffectSeId = (effectType: string): BattleSeId | undefined => {
  const normalized = effectType.toLowerCase();
  if (normalized.includes("deathprevention") || normalized.includes("death-prevention")) return "death-prevention";
  if (normalized.includes("revive")) return "revive";
  if (normalized.includes("drain")) return "drain";
  if (normalized.includes("gauge")) return "gauge-gain";
  if (normalized.includes("counter")) return "counter";
  if (normalized.includes("cleanse")) return "cleanse";
  if (normalized.includes("buff")) return normalized.includes("debuff") ? "debuff" : "buff";
  if (normalized.includes("heal")) return "heal";
  if (normalized.includes("sp")) return "sp-recover";
  if (normalized.includes("damage")) return "hit-heavy";
  return undefined;
};

export const createBattleSeCueFromEvent = (
  event: RealtimeBattleEvent,
  token: string,
): BattleSeCue | undefined => {
  if (event.type === "normalAttack" && event.evaded) return cue(token, "evade");
  if (event.type === "normalAttack" && event.hit) return cue(token, "hit-light");
  if (event.type === "realtimeDamage" && event.barrierAbsorbedDamage > 0) return cue(token, "barrier-hit");
  if (event.type === "realtimeDamage" && event.sourceSkillId && event.hpDamage > 0) {
    return cue(token, impactSeForSkill(event.sourceSkillId));
  }
  if (event.type === "realtimeBarrierEvent" && event.amount > 0) {
    if (event.eventKind === "break" || event.eventKind === "destroy") return cue(token, "barrier-break");
    if (event.eventKind === "steal") return cue(token, "barrier-gain");
    if (event.eventKind === "spend") return undefined;
  }
  if (event.type === "realtimeOverheal" && event.event.actualHeal > 0) return cue(token, "heal");
  if (event.type === "realtimeRegenerationTick" && event.recoveredHp > 0) return cue(token, "heal");
  if (event.type === "realtimeSpRecovered" && event.actualSpRecovered > 0) return cue(token, "sp-recover");
  if (event.type === "realtimeRegenerationTick" && event.recoveredSp > 0) return cue(token, "sp-recover");
  if (event.type === "realtimeStatusApplied") {
    const seId = statusSeId(event.statusId);
    return seId ? cue(token, seId) : undefined;
  }
  if (event.type === "realtimeFreezeStarted") return cue(token, "freeze");
  if (event.type === "realtimeTemperatureChanged" && event.shockTriggered) return cue(token, "shock");
  if (event.type === "realtimeTemperatureChanged" && event.actualChange > 0) return cue(token, "heat");
  if (event.type === "realtimeTemperatureChanged" && event.actualChange < 0) return cue(token, "cold-apply");
  if (event.type === "realtimeHeatTick" && event.damage > 0) return cue(token, "burn-tick");
  if (event.type === "realtimeSeedAdded" && event.actualAdded > 0) return cue(token, "seed-gain");
  if (event.type === "realtimeSeedConsumed" && event.actualConsumed > 0) return cue(token, "seed-consume");
  if (event.type === "realtimeEvadeTriggered") return cue(token, "evade");
  if (event.type === "realtimeDefeatIntercepted") return cue(token, "death-prevention");
  if (event.type === "realtimeSecondaryEffect") {
    const seId = secondaryEffectSeId(event.effectType);
    return seId ? cue(token, seId) : undefined;
  }
  return undefined;
};

export const createBattleResultSeCue = (
  status: RealtimeBattleState["result"]["status"],
  token: string,
): BattleSeCue | undefined => {
  const seId = resultSeId(status);
  return seId ? cue(token, seId) : undefined;
};
