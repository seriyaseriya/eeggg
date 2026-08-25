import type { BattleLogEntry, BattleLogPresentationCue } from "@/features/battle/types";

const assertNever = (value: never): never => {
  throw new RangeError(`Unhandled battle log presentation cue: ${String(value)}`);
};

export const createBattleLogPresentationCue = (entry: BattleLogEntry): BattleLogPresentationCue => {
  switch (entry.type) {
    case "attack-started":
      return {
        kind: "focus-actor",
        actorId: entry.actorId,
      };
    case "move-used":
      return {
        kind: "focus-actor",
        actorId: entry.actorId,
        moveId: entry.moveId,
      };
    case "damage":
      return {
        kind: "damage",
        targetId: entry.targetId,
        value: entry.value,
      };
    case "heal":
      return {
        kind: "heal",
        targetId: entry.targetId,
        value: entry.value,
      };
    case "sp-recovered":
      return {
        kind: "sp-recovery",
        targetId: entry.targetId,
        value: entry.value,
      };
    case "barrier-started":
    case "barrier-absorbed":
    case "cleansed":
    case "revived":
      return {
        kind: "status-change",
        targetId: entry.targetId,
        status: "guard",
        change: entry.type === "barrier-absorbed" ? "refreshed" : "started",
      };
    case "hp-drained":
    case "regeneration-heal":
      return {
        kind: "heal",
        targetId: entry.type === "hp-drained" ? entry.actorId : entry.targetId,
        value: entry.value,
      };
    case "recoil-damage":
      return {
        kind: "damage",
        targetId: entry.targetId,
        value: entry.value,
      };
    case "evasion-up-started":
      return {
        kind: "status-change",
        targetId: entry.targetId,
        status: "evasion",
        change: "started",
      };
    case "evasion-up-duration-refreshed":
      return {
        kind: "status-change",
        targetId: entry.targetId,
        status: "evasion",
        change: "refreshed",
      };
    case "evasion-up-expired":
      return {
        kind: "status-change",
        targetId: entry.targetId,
        status: "evasion",
        change: "expired",
      };
    case "stat-stage-changed":
      return {
        kind: "status-change",
        targetId: entry.targetId,
        status: entry.stat,
        change: entry.nextStage > entry.previousStage ? "increased" : "decreased",
      };
    case "stat-stage-duration-refreshed":
      return {
        kind: "status-change",
        targetId: entry.targetId,
        status: entry.stat,
        change: "refreshed",
      };
    case "stat-stage-expired":
      return {
        kind: "status-change",
        targetId: entry.targetId,
        status: entry.stat,
        change: "expired",
      };
    case "guard-started":
      return {
        kind: "status-change",
        targetId: entry.actorId,
        status: "guard",
        change: "started",
      };
    case "rest-started":
      return {
        kind: "status-change",
        targetId: entry.targetId,
        status: "rest",
        change: "started",
      };
    case "rest-recovered":
      return {
        kind: "status-change",
        targetId: entry.targetId,
        status: "rest",
        change: "recovered",
      };
    case "miss":
      return {
        kind: "miss",
        targetId: entry.targetId,
      };
    case "evaded":
      return {
        kind: "evaded",
        targetId: entry.targetId,
      };
    case "no-effect":
      return entry.targetId
        ? {
            kind: "no-effect",
            targetId: entry.targetId,
          }
        : {
            kind: "no-effect",
          };
    case "critical":
      return {
        kind: "critical",
        targetId: entry.targetId,
      };
    case "super-effective":
      return {
        kind: "effectiveness",
        effectiveness: "super-effective",
      };
    case "not-very-effective":
      return {
        kind: "effectiveness",
        effectiveness: "not-very-effective",
      };
    case "victory":
      return {
        kind: "battle-result",
        result: "victory",
      };
    case "defeat":
      return {
        kind: "battle-result",
        result: "defeat",
      };
    case "surrendered":
      return {
        kind: "none",
      };
    case "battle-start":
    case "turn-start":
    case "turn-end":
      return {
        kind: "none",
      };
    default:
      return assertNever(entry);
  }
};
