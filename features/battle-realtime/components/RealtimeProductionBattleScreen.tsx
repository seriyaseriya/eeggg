"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import Image from "next/image";
import { BattleSePlayer } from "@/features/audio/components/BattleSePlayer";
import { VoicePlayer } from "@/features/audio/components/VoicePlayer";
import { battleVoiceMasterVolume } from "@/features/audio/data/voiceSettings";
import {
  createBattleVoiceCueForTransition,
  createBattleVoiceCueFromEvent,
} from "@/features/audio/logic/battleVoiceResolver";
import { createBattleResultSeCue, createBattleSeCueFromEvent } from "@/features/audio/logic/battleSeResolver";
import type { BattleSeCue } from "@/features/audio/logic/battleSeTypes";
import type { VoiceCue } from "@/features/audio/logic/voiceTypes";
import { BattleVfxPlayer } from "@/features/battle-vfx/components/BattleVfxPlayer";
import { getFormalSkillVisualEffectBindings } from "@/features/battle-vfx/logic/formalSkillVisualEffects";
import {
  getAllRealtimeSkillDefinitions,
  getRealtimeSkillDefinition,
  isActiveMoveSkillDefinition,
} from "@/features/battle-realtime/data/realtimeMoves";
import { advanceRealtimeBattle, surrenderRealtimeBattle } from "@/features/battle-realtime/logic/advanceRealtimeBattle";
import { applyBattleStartBenefits } from "@/features/battle-realtime/logic/realtimeBenefits";
import {
  resolveRealtimeBattleBackground,
} from "@/features/battle-realtime/logic/realtimeBattleBackground";
import { prepareRealtimeBattle, startRealtimeBattle } from "@/features/battle-realtime/logic/realtimeBattleState";
import type { RealtimeProductionBattleInput } from "@/features/battle-realtime/logic/realtimeProductionAdapter";
import { createRealtimeProductionCombatants } from "@/features/battle-realtime/logic/realtimeProductionAdapter";
import { getBarrierValue } from "@/features/battle-realtime/logic/realtimeBuildRuntime";
import { getColdLevel, isFrozen } from "@/features/battle-realtime/logic/realtimeResources";
import type {
  RealtimeBattleEvent,
  RealtimeBattleState,
  RealtimeCombatantState,
  RealtimeRng,
} from "@/features/battle-realtime/types";
import type { BattleRewardDefinition } from "@/features/battle/types";
import type { BattleBackgroundId } from "@/features/battle/data/battleBackgroundDefinitions";
import type { MoveVisualEffectTrigger } from "@/features/battle/types";
import type { FoodInstanceId } from "@/features/game/types/ids";
import type { SkillId } from "@/features/game/types/ids";
import styles from "./RealtimeProductionBattleScreen.module.css";

type ProductionBattleStage = "intro" | "benefits" | "running" | "finished";

export type RealtimeProductionBattleCompletionResult = {
  outcome: "victory" | "defeat" | "surrendered";
  battleId: string;
  elapsedMs: number;
  rewardDefinition?: BattleRewardDefinition;
};

export type RealtimeProductionBattleScreenProps = {
  backgroundId?: BattleBackgroundId;
  input: RealtimeProductionBattleInput;
  presentationTokenOverrides?: Partial<BattlePresentationTokens>;
  presentationPreviewLogDensity?: BattlePresentationPreviewLogDensity;
  presentationShowBattleLog?: boolean;
  presentationPreviewState?: BattlePresentationPreviewState;
  rewardDefinition?: BattleRewardDefinition;
  seed?: number;
  onBattleComplete?: (result: RealtimeProductionBattleCompletionResult) => void;
  onBattleResultAudioCue?: (cue: BattleSeCue) => void;
};

export type BattlePresentationTokens = {
  allyFoodSize: number;
  enemyFoodSize: number;
  bossFoodScale: number;
  allyLaneX: number;
  enemyLaneX: number;
  allyFirstY: number;
  enemyFirstY: number;
  allyVerticalGap: number;
  enemyVerticalGap: number;
  allyHudX: number;
  enemyHudX: number;
  hudFoodDistance: number;
  hudWidth: number;
  hpBarHeight: number;
  spBarHeight: number;
  actionGaugeHeight: number;
  statusSize: number;
  logWidth: number;
  logHeight: number;
  logRight: number;
  logBottom: number;
  woodPanelOpacity: number;
  battleFieldHorizontalPadding: number;
  battleFieldVerticalPadding: number;
  centerSkillToastX: number;
  centerSkillToastY: number;
  centerSkillToastWidth: number;
  passiveToastTop: number;
  backgroundDim: number;
};

export type BattlePresentationPreviewState = "normal" | "lowHp" | "barrier" | "temperature" | "freeze" | "seed" | "ko";
export type BattlePresentationPreviewLogDensity = "few" | "normal" | "many";

type ActiveVfx = {
  key: string;
  vfxId: string;
  anchorPoint: { x: number; y: number };
};

type FloatingTextTone = "damage" | "heal" | "sp" | "barrier" | "freeze" | "shock" | "seed" | "status";

type FloatingText = {
  id: string;
  targetId: FoodInstanceId;
  text: string;
  tone: FloatingTextTone;
  anchorPoint: { x: number; y: number };
  lane: number;
};

type BattleToastTone = "skill" | "enemySkill" | "passive" | "result";

type BattleToast = {
  id: string;
  title: string;
  subtitle?: string;
  tone: BattleToastTone;
};

type CombatantImpactTone = "hit" | "heal" | "barrier" | "freeze" | "seed" | "revive";

type CombatantImpact = {
  id: string;
  targetId: FoodInstanceId;
  tone: CombatantImpactTone;
};

const allSkillDefinitions = getAllRealtimeSkillDefinitions();
const MAX_VISIBLE_LOG_ENTRIES = 12;
const MAX_FLOATING_TEXTS = 14;
const MAX_ACTIVE_VFX = 8;
const MAX_SE_CUES = 24;
const RESULT_PRESENTATION_DELAY_MS = 900;
const TOAST_DURATION_MS = 1250;
const FLOATING_TEXT_DURATION_MS = 950;
const IMPACT_DURATION_MS = 360;

export const DEFAULT_BATTLE_PRESENTATION_TOKENS = {
  allyFoodSize: 176,
  enemyFoodSize: 170,
  bossFoodScale: 1.16,
  allyLaneX: 34,
  enemyLaneX: 34,
  allyFirstY: 13,
  enemyFirstY: 13,
  allyVerticalGap: 18,
  enemyVerticalGap: 18,
  allyHudX: 0,
  enemyHudX: 0,
  hudFoodDistance: 14,
  hudWidth: 198,
  hpBarHeight: 9,
  spBarHeight: 6,
  actionGaugeHeight: 3,
  statusSize: 0.68,
  logWidth: 320,
  logHeight: 156,
  logRight: 18,
  logBottom: 18,
  woodPanelOpacity: 0.84,
  battleFieldHorizontalPadding: 34,
  battleFieldVerticalPadding: 24,
  centerSkillToastX: 50,
  centerSkillToastY: 50,
  centerSkillToastWidth: 360,
  passiveToastTop: 20,
  backgroundDim: 0.06,
} as const satisfies BattlePresentationTokens;

const createBattlePresentationStyle = (
  tokens: BattlePresentationTokens,
  background: ReturnType<typeof resolveRealtimeBattleBackground>,
) => ({
  "--battle-background-image": `url(${background.imagePath})`,
  "--battle-background-fallback-image": `url(${background.fallbackImagePath})`,
  "--battle-background-position": background.position,
  "--battle-ally-food-size": `${tokens.allyFoodSize}px`,
  "--battle-enemy-food-size": `${tokens.enemyFoodSize}px`,
  "--battle-boss-food-scale": String(tokens.bossFoodScale),
  "--battle-ally-lane-x": `${tokens.allyLaneX}px`,
  "--battle-enemy-lane-x": `${tokens.enemyLaneX}px`,
  "--battle-ally-first-y": `${tokens.allyFirstY}%`,
  "--battle-enemy-first-y": `${tokens.enemyFirstY}%`,
  "--battle-ally-vertical-gap": `${tokens.allyVerticalGap}px`,
  "--battle-enemy-vertical-gap": `${tokens.enemyVerticalGap}px`,
  "--battle-ally-hud-x": `${tokens.allyHudX}px`,
  "--battle-enemy-hud-x": `${tokens.enemyHudX}px`,
  "--battle-hud-food-distance": `${tokens.hudFoodDistance}px`,
  "--battle-hud-width": `${tokens.hudWidth}px`,
  "--battle-hp-bar-height": `${tokens.hpBarHeight}px`,
  "--battle-sp-bar-height": `${tokens.spBarHeight}px`,
  "--battle-action-gauge-height": `${tokens.actionGaugeHeight}px`,
  "--battle-status-size": `${tokens.statusSize}rem`,
  "--battle-log-width": `${tokens.logWidth}px`,
  "--battle-log-height": `${tokens.logHeight}px`,
  "--battle-log-right": `${tokens.logRight}px`,
  "--battle-log-bottom": `${tokens.logBottom}px`,
  "--battle-wood-panel-opacity": String(tokens.woodPanelOpacity),
  "--battle-field-x-padding": `${tokens.battleFieldHorizontalPadding}px`,
  "--battle-field-y-padding": `${tokens.battleFieldVerticalPadding}px`,
  "--battle-center-skill-toast-x": `${tokens.centerSkillToastX}%`,
  "--battle-center-skill-toast-y": `${tokens.centerSkillToastY}%`,
  "--battle-center-skill-toast-width": `${tokens.centerSkillToastWidth}px`,
  "--battle-passive-toast-top": `${tokens.passiveToastTop}%`,
  "--battle-background-dim": String(tokens.backgroundDim),
}) as CSSProperties;

const createSeededRng = (seed: number): RealtimeRng => {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0x100000000;
  };
};

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));
const formatPercent = (value: number) => `${Math.round(clamp(value, 0, 1) * 100)}%`;
const formatSeconds = (ms: number) => `${(ms / 1000).toFixed(1)}s`;

const getCombatantName = (state: RealtimeBattleState, id: FoodInstanceId | undefined) =>
  id ? state.combatants.find((combatant) => combatant.instanceId === id)?.name ?? String(id) : "";

const getResultTitle = (status: RealtimeProductionBattleCompletionResult["outcome"]) => {
  if (status === "victory") return "Victory";
  if (status === "defeat") return "Defeat";
  if (status === "surrendered") return "Surrender";
  const exhaustive: never = status;
  throw new Error(`Unknown realtime battle result: ${exhaustive}`);
};

const getBattleKind = (input: RealtimeProductionBattleInput) => {
  const id = input.battleId.toLowerCase();
  if (input.battleType === "boss") return "Boss Battle";
  if (id.includes("prince") || id.includes("rival")) return "Rival Battle";
  if (id.includes("sushi")) return "Sushi Sparring";
  if (id.includes("strong")) return "Strong Enemy";
  return "Realtime Battle";
};

const getEventToken = (event: RealtimeBattleEvent, state: RealtimeBattleState, index: number) =>
  `${state.elapsedMs}-${index}-${event.type}`;

const describeEvent = (event: RealtimeBattleEvent, state: RealtimeBattleState) => {
  if (event.type === "normalAttack") {
    const target = event.targetId ? ` -> ${getCombatantName(state, event.targetId)}` : "";
    const result = event.evaded ? " evaded" : event.hit === false ? " missed" : "";
    return `Attack: ${getCombatantName(state, event.actorId)}${target}${result}`;
  }
  if (event.type === "activeMove") {
    const skill = event.moveId ? getRealtimeSkillDefinition(event.moveId) : undefined;
    const targets = event.targetIds.map((id) => getCombatantName(state, id)).join(" / ");
    if (event.skippedReason === "noCandidates") return `${getCombatantName(state, event.actorId)} had no usable Active Skill.`;
    if (event.skippedReason === "noValidTarget") return `${getCombatantName(state, event.actorId)} found no valid target.`;
    return `Skill: ${getCombatantName(state, event.actorId)} used ${skill?.name ?? event.moveId ?? "Skill"}${targets ? ` -> ${targets}` : ""}`;
  }
  if (event.type === "realtimeDamage") return `${getCombatantName(state, event.targetId)} took ${event.hpDamage} damage.`;
  if (event.type === "realtimeSpSpent") return `${getCombatantName(state, event.sourceCombatantId)} spent ${event.actualSpSpent} SP.`;
  if (event.type === "realtimeSpRecovered") return `${getCombatantName(state, event.targetId)} recovered ${event.actualSpRecovered} SP.`;
  if (event.type === "realtimeBarrierEvent") return `${getCombatantName(state, event.targetId)} Barrier ${event.eventKind} ${event.amount}.`;
  if (event.type === "benefitApplied") {
    const skill = getRealtimeSkillDefinition(event.skillId);
    return `Battle-start Benefit: ${getCombatantName(state, event.sourceCombatantId)} / ${skill?.name ?? event.skillId}`;
  }
  if (event.type === "realtimeStatusApplied") return `${getCombatantName(state, event.targetId)} gained a status.`;
  if (event.type === "realtimeStatusExtended") return `${getCombatantName(state, event.targetId)} extended a status.`;
  if (event.type === "realtimeStatusExpired") return `${getCombatantName(state, event.targetId)} lost a status.`;
  if (event.type === "realtimeRegenerationTick") {
    const parts = [
      event.recoveredHp > 0 ? `HP ${event.recoveredHp}` : null,
      event.recoveredSp > 0 ? `SP ${event.recoveredSp}` : null,
    ].filter(Boolean).join(" / ");
    return `${getCombatantName(state, event.targetId)} Regen ${parts}.`;
  }
  if (event.type === "realtimeTemperatureChanged") {
    return `${getCombatantName(state, event.targetId)} Temperature ${event.before} -> ${event.after}${event.freezeTriggered ? " / Freeze" : ""}${event.shockTriggered ? " / Shock" : ""}.`;
  }
  if (event.type === "realtimeTemperatureExpired") return `${getCombatantName(state, event.targetId)} Temperature reset.`;
  if (event.type === "realtimeHeatTick") return `${getCombatantName(state, event.targetId)} took ${event.damage} Heat damage.`;
  if (event.type === "realtimeFreezeStarted") return `${getCombatantName(state, event.targetId)} froze for ${formatSeconds(event.durationMs)}.`;
  if (event.type === "realtimeFreezeEnded") return `${getCombatantName(state, event.targetId)} thawed.`;
  if (event.type === "realtimeSeedAdded") return `${getCombatantName(state, event.targetId)} Seed +${event.actualAdded}.`;
  if (event.type === "realtimeSeedConsumed") return `${getCombatantName(state, event.targetId)} Seed -${event.actualConsumed}.`;
  if (event.type === "realtimeSeedExpired") return `${getCombatantName(state, event.targetId)} Seed expired.`;
  if (event.type === "realtimeOverheal") {
    const target = getCombatantName(state, event.event.targetCombatantId);
    return `${target} healed ${event.event.actualHeal}${event.event.overheal > 0 ? ` / overheal ${event.event.overheal}` : ""}.`;
  }
  if (event.type === "realtimeOvertimeChanged") return `Overtime x${event.damageTakenMultiplier.toFixed(2)}.`;
  if (event.type === "realtimeDefeatIntercepted") return `Defeat Intercepted: ${getCombatantName(state, event.sourceCombatantId)}.`;
  if (event.type === "realtimePassiveTriggered") {
    const skill = getRealtimeSkillDefinition(event.skillId);
    return `Passive Trigger: ${skill?.name ?? event.skillId}.`;
  }
  if (event.type === "realtimePassiveBlocked") return `Passive blocked: ${event.reason}.`;
  if (event.type === "realtimeSecondaryEffect") return `Secondary Effect: ${event.effectType}.`;
  if (event.type === "realtimeEvadeTriggered") return `${getCombatantName(state, event.actorId)} triggered an evade reaction.`;
  if (event.type === "realtimeTriggerPhase") return null;
  return null;
};

const toastFromEvent = (event: RealtimeBattleEvent, state: RealtimeBattleState, token: string): BattleToast | null => {
  if (event.type === "activeMove" && event.moveId && !event.skippedReason) {
    const skill = getRealtimeSkillDefinition(event.moveId);
    const targets = event.targetIds.map((id) => getCombatantName(state, id)).join(" / ");
    const actor = state.combatants.find((combatant) => combatant.instanceId === event.actorId);
    return {
      id: token,
      title: skill?.name ?? event.moveId,
      subtitle: `${getCombatantName(state, event.actorId)}${targets ? ` -> ${targets}` : ""}`,
      tone: actor?.side === "enemy" ? "enemySkill" : "skill",
    };
  }
  if (event.type === "benefitApplied") {
    const skill = getRealtimeSkillDefinition(event.skillId);
    return {
      id: token,
      title: skill?.name ?? event.skillId,
      subtitle: `Battle-start Benefit / ${getCombatantName(state, event.sourceCombatantId)}`,
      tone: "passive",
    };
  }
  if (event.type === "realtimePassiveTriggered") {
    const skill = getRealtimeSkillDefinition(event.skillId);
    return {
      id: token,
      title: skill?.name ?? event.skillId,
      subtitle: "Trigger Passive",
      tone: "passive",
    };
  }
  if (event.type === "realtimeDefeatIntercepted") {
    return {
      id: token,
      title: "Defeat Intercepted",
      subtitle: getCombatantName(state, event.sourceCombatantId),
      tone: "result",
    };
  }
  return null;
};

type FloatingTextDraft = Omit<FloatingText, "anchorPoint" | "lane">;

const floatingTextFromEvent = (event: RealtimeBattleEvent, state: RealtimeBattleState, token: string): FloatingTextDraft | null => {
  if (event.type === "realtimeDamage" && event.hpDamage > 0) {
    return { id: token, targetId: event.targetId, text: `-${event.hpDamage}`, tone: "damage" };
  }
  if (event.type === "realtimeHeatTick" && event.damage > 0) {
    return { id: token, targetId: event.targetId, text: `Heat -${event.damage}`, tone: "damage" };
  }
  if (event.type === "realtimeOverheal" && event.event.actualHeal > 0) {
    return { id: token, targetId: event.event.targetCombatantId, text: `+${event.event.actualHeal}`, tone: "heal" };
  }
  if (event.type === "realtimeSpRecovered" && event.actualSpRecovered > 0) {
    return { id: token, targetId: event.targetId, text: `SP +${event.actualSpRecovered}`, tone: "sp" };
  }
  if (event.type === "realtimeRegenerationTick" && (event.recoveredHp > 0 || event.recoveredSp > 0)) {
    const text = [event.recoveredHp > 0 ? `Regen +${event.recoveredHp}` : null, event.recoveredSp > 0 ? `SP +${event.recoveredSp}` : null]
      .filter(Boolean)
      .join(" / ");
    return { id: token, targetId: event.targetId, text, tone: event.recoveredHp > 0 ? "heal" : "sp" };
  }
  if (event.type === "realtimeBarrierEvent" && event.amount > 0) {
    return { id: token, targetId: event.targetId, text: `Barrier ${event.eventKind} ${event.amount}`, tone: "barrier" };
  }
  if (event.type === "realtimeTemperatureChanged" && event.shockTriggered) {
    return { id: token, targetId: event.targetId, text: "Shock", tone: "shock" };
  }
  if (event.type === "realtimeTemperatureChanged" && event.freezeTriggered) {
    return { id: token, targetId: event.targetId, text: "Freeze", tone: "freeze" };
  }
  if (event.type === "realtimeFreezeStarted") {
    return { id: token, targetId: event.targetId, text: "Freeze", tone: "freeze" };
  }
  if (event.type === "realtimeSeedAdded" && event.actualAdded > 0) {
    return { id: token, targetId: event.targetId, text: `Seed +${event.actualAdded}`, tone: "seed" };
  }
  if (event.type === "realtimeSeedConsumed" && event.actualConsumed > 0) {
    return { id: token, targetId: event.targetId, text: `Seed -${event.actualConsumed}`, tone: "seed" };
  }
  return null;
};

const impactFromEvent = (event: RealtimeBattleEvent, token: string): CombatantImpact | null => {
  if (event.type === "realtimeDamage" && event.hpDamage > 0) return { id: token, targetId: event.targetId, tone: "hit" };
  if (event.type === "realtimeHeatTick" && event.damage > 0) return { id: token, targetId: event.targetId, tone: "hit" };
  if (event.type === "realtimeOverheal" && event.event.actualHeal > 0) return { id: token, targetId: event.event.targetCombatantId, tone: "heal" };
  if (event.type === "realtimeBarrierEvent" && event.amount > 0) return { id: token, targetId: event.targetId, tone: "barrier" };
  if (event.type === "realtimeFreezeStarted") return { id: token, targetId: event.targetId, tone: "freeze" };
  if (event.type === "realtimeTemperatureChanged" && (event.freezeTriggered || event.shockTriggered)) {
    return { id: token, targetId: event.targetId, tone: "freeze" };
  }
  if (event.type === "realtimeSeedAdded" && event.actualAdded > 0) return { id: token, targetId: event.targetId, tone: "seed" };
  if (event.type === "realtimeSeedConsumed" && event.actualConsumed > 0) return { id: token, targetId: event.targetId, tone: "seed" };
  if (event.type === "realtimeSecondaryEffect" && event.effectType === "revive") {
    return { id: token, targetId: event.targetCombatantId, tone: "revive" };
  }
  return null;
};

const getEventVfxContext = (
  event: RealtimeBattleEvent,
): { skillId?: string; trigger: MoveVisualEffectTrigger; actorId?: FoodInstanceId; targetIds: FoodInstanceId[] } | undefined => {
  if (event.type === "activeMove" && event.moveId && !event.skippedReason) {
    return { skillId: event.moveId, trigger: "moveUsed", actorId: event.actorId, targetIds: event.targetIds };
  }
  if (event.type === "realtimeDamage" && event.sourceSkillId && event.hpDamage > 0) {
    return { skillId: event.sourceSkillId, trigger: "hit", actorId: event.sourceCombatantId, targetIds: [event.targetId] };
  }
  if (event.type === "realtimeHeatTick" && event.sourceSkillId && event.damage > 0) {
    return { skillId: event.sourceSkillId, trigger: "hit", actorId: event.sourceCombatantId, targetIds: [event.targetId] };
  }
  if (event.type === "realtimeOverheal" && event.event.sourceSkillId && event.event.actualHeal > 0) {
    return {
      skillId: event.event.sourceSkillId,
      trigger: "heal",
      actorId: event.event.sourceCombatantId,
      targetIds: [event.event.targetCombatantId],
    };
  }
  if (event.type === "realtimeSpRecovered" && event.sourceSkillId && event.actualSpRecovered > 0) {
    return { skillId: event.sourceSkillId, trigger: "buff", actorId: event.sourceCombatantId, targetIds: [event.targetId] };
  }
  if (event.type === "realtimeBarrierEvent" && event.sourceSkillId && event.amount > 0) {
    return { skillId: event.sourceSkillId, trigger: "barrier", actorId: event.sourceCombatantId, targetIds: [event.targetId] };
  }
  if (event.type === "realtimeSecondaryEffect" && event.effectType === "revive") {
    return { skillId: event.sourceSkillId, trigger: "revive", targetIds: [event.targetCombatantId] };
  }
  return undefined;
};

const getFloatingToneClassName = (tone: FloatingTextTone) => {
  if (tone === "damage") return styles["floating-damage"];
  if (tone === "heal") return styles["floating-heal"];
  if (tone === "sp") return styles["floating-sp"];
  if (tone === "barrier") return styles["floating-barrier"];
  if (tone === "freeze") return styles["floating-freeze"];
  if (tone === "shock") return styles["floating-shock"];
  if (tone === "seed") return styles["floating-seed"];
  return styles["floating-status"];
};

const getToastToneClassName = (tone: BattleToastTone) => {
  if (tone === "enemySkill") return styles["toast-enemySkill"];
  if (tone === "passive") return styles["toast-passive"];
  if (tone === "result") return styles["toast-result"];
  return styles["toast-skill"];
};

const getImpactClassName = (tone: CombatantImpactTone) => {
  if (tone === "hit") return styles["impact-hit"];
  if (tone === "heal") return styles["impact-heal"];
  if (tone === "barrier") return styles["impact-barrier"];
  if (tone === "freeze") return styles["impact-freeze"];
  if (tone === "seed") return styles["impact-seed"];
  return styles["impact-revive"];
};

type CombatantCardProps = {
  combatant: RealtimeCombatantState;
  impact?: CombatantImpact;
  previewState?: BattlePresentationPreviewState;
  registerCombatantElement: (id: FoodInstanceId, element: HTMLElement | null) => void;
};

const CombatantCard = ({ combatant, impact, previewState = "normal", registerCombatantElement }: CombatantCardProps) => {
  const barrier = previewState === "barrier" ? Math.max(getBarrierValue(combatant), combatant.maxHp * 0.35) : getBarrierValue(combatant);
  const heat = previewState === "temperature" && combatant.side === "enemy" ? 3 : Math.max(0, combatant.temperature.value);
  const cold = previewState === "temperature" && combatant.side === "player" ? 2 : getColdLevel(combatant);
  const frozen = previewState === "freeze" || isFrozen(combatant);
  const knockedOut = previewState === "ko" || combatant.knockedOut;
  const seedCount = previewState === "seed" ? Math.max(3, combatant.seeds.stacks.length) : combatant.seeds.stacks.length;
  const currentHp = previewState === "lowHp" ? Math.max(1, Math.round(combatant.maxHp * 0.24)) : combatant.currentHp;
  const isBossFood = combatant.side === "enemy" && combatant.partyIndex === 0;
  const combatantClassNames = [
    styles.combatant,
    combatant.side === "enemy" ? styles.enemyCombatant : styles.playerCombatant,
    isBossFood ? styles.bossCombatant : "",
    knockedOut ? styles.ko : "",
    frozen ? styles.frozen : "",
    impact ? getImpactClassName(impact.tone) : "",
  ].filter(Boolean).join(" ");

  const normalReady = combatant.normalAttackGauge >= 0.95;
  const moveReady = combatant.moveGauge >= 0.95;
  const hpPercent = combatant.maxHp > 0 ? formatPercent(currentHp / combatant.maxHp) : "0%";
  const spPercent = combatant.maxSp > 0 ? formatPercent(combatant.currentSp / combatant.maxSp) : "0%";

  return (
    <article
      className={combatantClassNames}
      ref={(element) => registerCombatantElement(combatant.instanceId, element)}
    >
      <div className={styles.foodSpriteFrame}>
        <Image alt="" className={styles.portrait} height={220} src={combatant.spritePath} unoptimized width={220} />
      </div>
      <div className={styles.combatantHud}>
        <div className={styles.combatantName}>
          <span>{combatant.name}</span>
          {knockedOut ? <span className={styles.koBadge}>KO</span> : null}
        </div>
        <div className={styles.meterLabel}><span>HP</span><span>{currentHp}/{combatant.maxHp}</span></div>
        <div className={`${styles.meter} ${styles.hpMeter}`}><div className={styles.meterFill} style={{ width: hpPercent }} /></div>
        <div className={styles.meterLabel}><span>SP</span><span>{combatant.currentSp}/{combatant.maxSp}</span></div>
        <div className={`${styles.meter} ${styles.spMeter}`}><div className={`${styles.meterFill} ${styles.spFill}`} style={{ width: spPercent }} /></div>
        <div className={styles.gaugeRow}>
          <div className={`${styles.meter} ${styles.actionMeter} ${frozen ? styles.pausedMeter : ""} ${normalReady ? styles.readyMeter : ""}`} aria-label="通常Gauge">
            <div className={`${styles.meterFill} ${styles.normalFill}`} style={{ width: formatPercent(combatant.normalAttackGauge) }} />
          </div>
          <div className={`${styles.meter} ${styles.actionMeter} ${frozen ? styles.pausedMeter : ""} ${moveReady ? styles.readyMeter : ""}`} aria-label="技Gauge">
            <div className={`${styles.meterFill} ${styles.moveFill}`} style={{ width: formatPercent(combatant.moveGauge) }} />
          </div>
        </div>
        <div className={styles.statusRow}>
          {barrier > 0 ? <span className={`${styles.statusBadge} ${styles.barrierBadge}`}>B {Math.round(barrier)}</span> : null}
          {heat > 0 ? <span className={`${styles.statusBadge} ${styles.heatBadge}`}>H {heat}</span> : null}
          {cold > 0 ? <span className={`${styles.statusBadge} ${styles.coldBadge}`}>C {cold}</span> : null}
          {frozen ? <span className={`${styles.statusBadge} ${styles.freezeBadge}`}>Freeze</span> : null}
          {seedCount > 0 ? <span className={`${styles.statusBadge} ${styles.seedBadge}`}>Seed {seedCount}</span> : null}
        </div>
      </div>
    </article>
  );
};

export const RealtimeProductionBattleScreen = ({
  backgroundId,
  input,
  onBattleComplete,
  onBattleResultAudioCue,
  presentationPreviewLogDensity = "normal",
  presentationShowBattleLog = false,
  presentationPreviewState = "normal",
  presentationTokenOverrides,
  rewardDefinition,
  seed = 191919,
}: RealtimeProductionBattleScreenProps) => {
  const presentationTokens = useMemo(
    () => ({ ...DEFAULT_BATTLE_PRESENTATION_TOKENS, ...presentationTokenOverrides }),
    [presentationTokenOverrides],
  );
  const battleBackground = useMemo(() => resolveRealtimeBattleBackground(input, backgroundId), [backgroundId, input]);
  const presentationStyle = useMemo(
    () => createBattlePresentationStyle(presentationTokens, battleBackground),
    [battleBackground, presentationTokens],
  );
  const combatantInputs = useMemo(() => createRealtimeProductionCombatants(input), [input]);
  const [stage, setStage] = useState<ProductionBattleStage>("intro");
  const [battleState, setBattleState] = useState<RealtimeBattleState>(() =>
    prepareRealtimeBattle({ battleType: input.battleType, combatants: combatantInputs }),
  );
  const [activeVfx, setActiveVfx] = useState<ActiveVfx[]>([]);
  const [floatingTexts, setFloatingTexts] = useState<FloatingText[]>([]);
  const [battleToast, setBattleToast] = useState<BattleToast | null>(null);
  const [combatantImpacts, setCombatantImpacts] = useState<CombatantImpact[]>([]);
  const [battleSeCues, setBattleSeCues] = useState<BattleSeCue[]>([]);
  const [battleVoiceCue, setBattleVoiceCue] = useState<VoiceCue | null>(null);
  const [benefitPresentationIndex, setBenefitPresentationIndex] = useState(0);
  const battlefieldRef = useRef<HTMLDivElement | null>(null);
  const combatantElementsRef = useRef(new Map<FoodInstanceId, HTMLElement>());
  const rngRef = useRef(createSeededRng(seed));
  const voiceRngRef = useRef(createSeededRng(seed ^ 0x9e3779b9));
  const frameRef = useRef<number | null>(null);
  const previousTimeRef = useRef<number | null>(null);
  const handledEventCountRef = useRef(0);
  const notifiedRef = useRef(false);
  const resultAudioNotifiedRef = useRef(false);
  const resultCompletionTimerRef = useRef<number | null>(null);
  const latestBattleCompleteRef = useRef(onBattleComplete);
  const latestBattleResultAudioCueRef = useRef(onBattleResultAudioCue);
  const latestRewardDefinitionRef = useRef(rewardDefinition);
  const previousGaugeReadyRef = useRef(new Map<FoodInstanceId, { normalAttack: boolean; move: boolean }>());
  const previousKnockoutRef = useRef<Map<FoodInstanceId, boolean> | null>(null);
  const battleVoiceCooldownsRef = useRef(new Map<FoodInstanceId, number>());

  useEffect(() => {
    latestBattleCompleteRef.current = onBattleComplete;
  }, [onBattleComplete]);

  useEffect(() => {
    latestBattleResultAudioCueRef.current = onBattleResultAudioCue;
  }, [onBattleResultAudioCue]);

  useEffect(() => {
    latestRewardDefinitionRef.current = rewardDefinition;
  }, [rewardDefinition]);

  useEffect(() => () => {
    if (resultCompletionTimerRef.current !== null) {
      window.clearTimeout(resultCompletionTimerRef.current);
      resultCompletionTimerRef.current = null;
    }
  }, []);

  const registerCombatantElement = useCallback((id: FoodInstanceId, element: HTMLElement | null) => {
    if (element) combatantElementsRef.current.set(id, element);
    else combatantElementsRef.current.delete(id);
  }, []);

  const resolveAnchorPoint = useCallback((anchor: "user" | "target" | "screen", actorId: FoodInstanceId, targetIds: readonly FoodInstanceId[]) => {
    const field = battlefieldRef.current;
    if (!field) return { x: 430, y: 300 };
    const fieldRect = field.getBoundingClientRect();
    if (anchor === "screen") return { x: fieldRect.width / 2, y: fieldRect.height / 2 };
    const id = anchor === "user" ? actorId : targetIds[0] ?? actorId;
    const element = combatantElementsRef.current.get(id);
    if (!element) return { x: fieldRect.width / 2, y: fieldRect.height / 2 };
    const rect = element.getBoundingClientRect();
    return {
      x: rect.left - fieldRect.left + rect.width / 2,
      y: rect.top - fieldRect.top + rect.height / 2,
    };
  }, []);

  const startRunning = useCallback(() => {
    setBattleState((current) => startRealtimeBattle({ state: current, rng: rngRef.current }));
    setStage("running");
  }, []);

  const beginBattle = useCallback(() => {
    setBattleState((current) => {
      const beforeEventCount = current.actionEvents.length;
      const withBenefits = applyBattleStartBenefits({ state: current, skillDefinitions: allSkillDefinitions });
      const benefitEventCount = withBenefits.actionEvents
        .slice(beforeEventCount)
        .filter((event) => event.type === "benefitApplied").length;
      setBenefitPresentationIndex(0);
      if (benefitEventCount === 0) {
        setStage("running");
        return startRealtimeBattle({ state: withBenefits, rng: rngRef.current });
      }
      setStage("benefits");
      return withBenefits;
    });
  }, []);

  const surrender = useCallback(() => {
    setBattleState((current) => surrenderRealtimeBattle(current));
    setStage("finished");
  }, []);

  const benefitPresentationEvents = useMemo(
    () => battleState.actionEvents.filter((event) => event.type === "benefitApplied"),
    [battleState.actionEvents],
  );

  useEffect(() => {
    if (stage !== "benefits" || battleState.result.status !== "ongoing") return undefined;
    if (benefitPresentationIndex >= benefitPresentationEvents.length) {
      startRunning();
      return undefined;
    }
    const timeoutId = window.setTimeout(() => {
      setBenefitPresentationIndex((current) => current + 1);
    }, 750);
    return () => window.clearTimeout(timeoutId);
  }, [battleState.result.status, benefitPresentationEvents.length, benefitPresentationIndex, stage, startRunning]);

  useEffect(() => {
    if (stage !== "running") {
      previousTimeRef.current = null;
      return undefined;
    }
    const tick = (now: number) => {
      const previous = previousTimeRef.current ?? now;
      previousTimeRef.current = now;
      setBattleState((current) => {
        const next = advanceRealtimeBattle({
          state: current,
          deltaMs: now - previous,
          rng: rngRef.current,
          skillDefinitions: allSkillDefinitions,
        });
        if (next.result.status !== "ongoing") setStage("finished");
        return next;
      });
      frameRef.current = requestAnimationFrame(tick);
    };
    frameRef.current = requestAnimationFrame(tick);
    return () => {
      if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
      frameRef.current = null;
    };
  }, [stage]);

  useEffect(() => {
    const newEvents = battleState.actionEvents.slice(handledEventCountRef.current);
    const startIndex = handledEventCountRef.current;
    handledEventCountRef.current = battleState.actionEvents.length;

    for (const [offset, event] of newEvents.entries()) {
      const token = getEventToken(event, battleState, startIndex + offset);
      const toast = toastFromEvent(event, battleState, token);
      if (toast) {
        setBattleToast(toast);
        window.setTimeout(() => {
          setBattleToast((current) => current?.id === toast.id ? null : current);
        }, TOAST_DURATION_MS);
      }

      const floatingText = floatingTextFromEvent(event, battleState, token);
      if (floatingText) {
        const lane = floatingTexts.length % 4;
        const baseAnchor = resolveAnchorPoint("target", floatingText.targetId, [floatingText.targetId]);
        const positionedText = {
          ...floatingText,
          lane,
          anchorPoint: {
            x: baseAnchor.x + (lane - 1.5) * 26,
            y: baseAnchor.y - lane * 10,
          },
        };
        setFloatingTexts((current) => [...current.slice(-(MAX_FLOATING_TEXTS - 1)), positionedText]);
        window.setTimeout(() => {
          setFloatingTexts((current) => current.filter((candidate) => candidate.id !== positionedText.id));
        }, FLOATING_TEXT_DURATION_MS);
      }

      const impact = impactFromEvent(event, token);
      if (impact) {
        setCombatantImpacts((current) => [...current.filter((candidate) => candidate.targetId !== impact.targetId), impact]);
        window.setTimeout(() => {
          setCombatantImpacts((current) => current.filter((candidate) => candidate.id !== impact.id));
        }, IMPACT_DURATION_MS);
      }

      const seCue = createBattleSeCueFromEvent(event, token);
      if (seCue) {
        setBattleSeCues((current) => [...current.slice(-(MAX_SE_CUES - 1)), seCue]);
      }

      const voiceCue = createBattleVoiceCueFromEvent({
        cooldowns: battleVoiceCooldownsRef.current,
        event,
        rng: voiceRngRef.current,
        state: battleState,
        token,
      });
      if (voiceCue) setBattleVoiceCue(voiceCue);

      const vfxContext = getEventVfxContext(event);
      if (!vfxContext?.skillId) continue;
      const skill = getRealtimeSkillDefinition(vfxContext.skillId as SkillId);
      if (!skill || !isActiveMoveSkillDefinition(skill)) continue;
      const bindings = getFormalSkillVisualEffectBindings(skill)
        .filter((binding) => binding.trigger === vfxContext.trigger);
      if (bindings.length === 0) continue;
      const visibleBindings = bindings.slice(0, 3);
      const actorId = vfxContext.actorId ?? vfxContext.targetIds[0];
      if (!actorId) continue;
      setActiveVfx((current) => [
        ...current.slice(-(MAX_ACTIVE_VFX - visibleBindings.length)),
        ...visibleBindings.map((binding, index) => ({
          key: `${token}-${binding.visualEffectId}-${index}`,
          vfxId: binding.visualEffectId,
          anchorPoint: resolveAnchorPoint(binding.anchor ?? "target", actorId, vfxContext.targetIds),
        })),
      ]);
    }
  }, [battleState, floatingTexts.length, resolveAnchorPoint]);

  useEffect(() => {
    if (stage !== "running" || battleState.result.status !== "ongoing") {
      previousGaugeReadyRef.current = new Map(
        battleState.combatants.map((combatant) => [
          combatant.instanceId,
          {
            normalAttack: combatant.normalAttackGauge >= 1,
            move: combatant.moveGauge >= 1,
          },
        ]),
      );
      return;
    }

    const cues: BattleSeCue[] = [];
    const nextSnapshot = new Map<FoodInstanceId, { normalAttack: boolean; move: boolean }>();
    for (const combatant of battleState.combatants) {
      const previous = previousGaugeReadyRef.current.get(combatant.instanceId) ?? { normalAttack: false, move: false };
      const current = {
        normalAttack: combatant.normalAttackGauge >= 1,
        move: combatant.moveGauge >= 1,
      };
      if (!combatant.knockedOut && current.normalAttack && !previous.normalAttack) {
        cues.push({ id: `gauge-ready-normal-${combatant.instanceId}-${battleState.elapsedMs}`, seId: "gauge-ready" });
      }
      if (!combatant.knockedOut && current.move && !previous.move) {
        cues.push({ id: `gauge-ready-move-${combatant.instanceId}-${battleState.elapsedMs}`, seId: "gauge-ready" });
      }
      nextSnapshot.set(combatant.instanceId, current);
    }
    previousGaugeReadyRef.current = nextSnapshot;
    if (cues.length === 0) return undefined;
    const timeoutId = window.setTimeout(() => {
      setBattleSeCues((current) => [...current.slice(-(MAX_SE_CUES - cues.length)), ...cues]);
    }, 0);
    return () => window.clearTimeout(timeoutId);
  }, [battleState.combatants, battleState.elapsedMs, battleState.result.status, stage]);

  useEffect(() => {
    const previousSnapshot = previousKnockoutRef.current;
    const nextSnapshot = new Map<FoodInstanceId, boolean>(
      battleState.combatants.map((combatant) => [combatant.instanceId, combatant.knockedOut]),
    );
    previousKnockoutRef.current = nextSnapshot;
    if (!previousSnapshot) return undefined;

    const cues: BattleSeCue[] = [];
    for (const combatant of battleState.combatants) {
      const wasKnockedOut = previousSnapshot.get(combatant.instanceId) ?? false;
      if (!wasKnockedOut && combatant.knockedOut) {
        const token = `ko-${combatant.instanceId}-${battleState.elapsedMs}`;
        cues.push({ id: token, seId: "ko" });
        const voiceCue = createBattleVoiceCueForTransition({
          combatant,
          cooldowns: battleVoiceCooldownsRef.current,
          eventKind: "ko",
          rng: voiceRngRef.current,
          state: battleState,
          token,
        });
        if (voiceCue) setBattleVoiceCue(voiceCue);
      }
      if (wasKnockedOut && !combatant.knockedOut && combatant.currentHp > 0) {
        const token = `revive-transition-${combatant.instanceId}-${battleState.elapsedMs}`;
        cues.push({ id: token, seId: "revive" });
        const voiceCue = createBattleVoiceCueForTransition({
          combatant,
          cooldowns: battleVoiceCooldownsRef.current,
          eventKind: "revive",
          rng: voiceRngRef.current,
          state: battleState,
          token,
        });
        if (voiceCue) setBattleVoiceCue(voiceCue);
      }
    }
    if (cues.length === 0) return undefined;
    const timeoutId = window.setTimeout(() => {
      setBattleSeCues((current) => [...current.slice(-(MAX_SE_CUES - cues.length)), ...cues]);
    }, 0);
    return () => window.clearTimeout(timeoutId);
  }, [battleState]);

  useEffect(() => {
    if (battleState.result.status === "ongoing" || notifiedRef.current) return undefined;
    const outcome = battleState.result.status;
    const toast = {
      id: `result-${input.battleId}-${battleState.elapsedMs}`,
      title: getResultTitle(outcome),
      subtitle: "Battle result confirmed",
      tone: "result" as const,
    };
    setBattleToast(toast);
    const resultCue = createBattleResultSeCue(outcome, toast.id);
    if (resultCue && !resultAudioNotifiedRef.current) {
      resultAudioNotifiedRef.current = true;
      latestBattleResultAudioCueRef.current?.(resultCue);
    }
    setActiveVfx([]);
    if (resultCompletionTimerRef.current === null) {
      resultCompletionTimerRef.current = window.setTimeout(() => {
        resultCompletionTimerRef.current = null;
        if (notifiedRef.current) return;
        notifiedRef.current = true;
        latestBattleCompleteRef.current?.({
          outcome,
          battleId: input.battleId,
          elapsedMs: battleState.elapsedMs,
          rewardDefinition: latestRewardDefinitionRef.current,
        });
      }, RESULT_PRESENTATION_DELAY_MS);
    }
    return undefined;
  }, [battleState.elapsedMs, battleState.result.status, input.battleId]);

  const playerCombatants = battleState.combatants.filter((combatant) => combatant.side === "player");
  const enemyCombatants = battleState.combatants.filter((combatant) => combatant.side === "enemy");
  const describedEvents = battleState.actionEvents
    .map((event) => describeEvent(event, battleState))
    .filter((entry): entry is string => Boolean(entry));
  const previewEvents = presentationPreviewLogDensity === "many"
    ? [
      "Preview: Skill burst -> Target",
      "Preview: Damage / Heal / Barrier",
      "Preview: Freeze / Shock / Seed",
      "Preview: Passive trigger",
    ]
    : [];
  const logLimit = presentationPreviewLogDensity === "few" ? 4 : MAX_VISIBLE_LOG_ENTRIES;
  const visibleEvents = [...describedEvents, ...previewEvents]
    .slice(-logLimit)
    .reverse();
  const canBegin = stage === "intro" && battleState.phase === "ready";
  const canSurrender = battleState.result.status === "ongoing" && (stage === "intro" || stage === "benefits" || stage === "running");
  const currentBenefitEvent = stage === "benefits" ? benefitPresentationEvents[benefitPresentationIndex] : undefined;
  const currentBenefitSkill = currentBenefitEvent?.type === "benefitApplied"
    ? getRealtimeSkillDefinition(currentBenefitEvent.skillId)
    : undefined;
  const battleKind = getBattleKind(input);
  const isBossPresentation = battleKind === "Boss Battle";

  return (
    <main className={styles.root}>
      <div className={styles.shell}>
        <header className={`${styles.header} ${isBossPresentation ? styles.bossHeader : ""}`}>
          <div>
            <div className={styles.battleKind}>{battleKind}</div>
            <h1 className={styles.title}>Battle</h1>
            <div className={styles.subtle}>{battleBackground.label} / {Math.floor(battleState.elapsedMs / 1000)}s</div>
          </div>
          <div className={styles.buttonRow}>
            <button className={`${styles.button} ${styles.primary}`} disabled={!canBegin} onClick={beginBattle} type="button">Battle Start</button>
            <button className={`${styles.button} ${styles.danger}`} disabled={!canSurrender} onClick={surrender} type="button">Surrender</button>
          </div>
        </header>

        <section
          className={`${styles.battlefield} ${isBossPresentation ? styles.bossBattlefield : ""}`}
          ref={battlefieldRef}
          style={presentationStyle}
        >
          <div className={styles.fieldDimmer} />
          {stage === "intro" ? (
            <div className={styles.centerOverlay}>
              <strong>Ready</strong>
            </div>
          ) : null}
          {stage === "benefits" ? (
            <div className={styles.centerOverlay}>
              <strong>{currentBenefitSkill?.name ?? "Battle-start Benefit"}</strong>
              <div className={styles.subtle}>Benefit {Math.min(benefitPresentationIndex + 1, benefitPresentationEvents.length)} / {benefitPresentationEvents.length}</div>
              <div className={styles.subtle}>Gauge and clock are paused.</div>
            </div>
          ) : null}
          {stage === "finished" ? (
            <div className={`${styles.centerOverlay} ${styles.resultOverlay}`}>
              <strong>{battleState.result.status === "ongoing" ? "Battle" : getResultTitle(battleState.result.status)}</strong>
            </div>
          ) : null}
          {battleToast ? (
            <div className={`${styles.skillToast} ${getToastToneClassName(battleToast.tone)}`}>
              <strong>{battleToast.title}</strong>
              {battleToast.subtitle ? <span>{battleToast.subtitle}</span> : null}
            </div>
          ) : null}
          <div className={`${styles.party} ${styles.enemyParty}`}>
            {enemyCombatants.map((combatant) => (
              <CombatantCard
                combatant={combatant}
                impact={combatantImpacts.find((impact) => impact.targetId === combatant.instanceId)}
                key={combatant.instanceId}
                previewState={presentationPreviewState}
                registerCombatantElement={registerCombatantElement}
              />
            ))}
          </div>
          <div className={`${styles.party} ${styles.playerParty}`}>
            {playerCombatants.map((combatant) => (
              <CombatantCard
                combatant={combatant}
                impact={combatantImpacts.find((impact) => impact.targetId === combatant.instanceId)}
                key={combatant.instanceId}
                previewState={presentationPreviewState}
                registerCombatantElement={registerCombatantElement}
              />
            ))}
          </div>
          <div className={styles.vfxLayer}>
            {activeVfx.map((vfx) => (
              <BattleVfxPlayer
                anchorPoint={vfx.anchorPoint}
                key={vfx.key}
                onComplete={() => setActiveVfx((current) => current.filter((candidate) => candidate.key !== vfx.key))}
                playKey={vfx.key}
                vfxId={vfx.vfxId}
              />
            ))}
          </div>
          <div className={styles.floatingLayer}>
            {floatingTexts.map((entry) => (
              <span
                className={`${styles.floatingText} ${getFloatingToneClassName(entry.tone)}`}
                key={entry.id}
                style={{ left: entry.anchorPoint.x, top: entry.anchorPoint.y }}
              >
                {entry.text}
              </span>
            ))}
          </div>
          {presentationShowBattleLog ? (
            <section className={styles.logPanel} aria-label="Battle Log">
              <h2 className={styles.logTitle}>Battle Log</h2>
              <div className={styles.logList}>
                {visibleEvents.length > 0
                  ? visibleEvents.map((entry, index) => <div className={styles.logEntry} key={`${entry}-${index}`}>{entry}</div>)
                  : <div className={styles.logEntry}>Waiting for battle events.</div>}
              </div>
            </section>
          ) : null}
          <BattleSePlayer cues={battleSeCues} />
          <VoicePlayer cue={battleVoiceCue} masterVolume={battleVoiceMasterVolume} />
        </section>
      </div>
    </main>
  );
};
