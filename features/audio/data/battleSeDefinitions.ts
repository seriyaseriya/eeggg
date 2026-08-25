import type { BattleSeDefinition, BattleSeId } from "@/features/audio/logic/battleSeTypes";

export const battleSeMasterVolume = 0.72;
export const battleSeMasterGain = 2.55;

export const battleSeIds = [
  "barrier-break",
  "barrier-gain",
  "barrier-hit",
  "buff",
  "burn-tick",
  "cleanse",
  "cold-apply",
  "counter",
  "death-prevention",
  "debuff",
  "defeat",
  "drain",
  "evade",
  "explosion-large",
  "explosion-small",
  "freeze",
  "gauge-gain",
  "gauge-ready",
  "heal",
  "heat",
  "hit-heavy",
  "hit-light",
  "ko",
  "pierce",
  "revive",
  "seed-consume",
  "seed-gain",
  "shock",
  "slash",
  "sp-recover",
  "surrender",
  "victory",
  "water-hit",
] as const satisfies readonly BattleSeId[];

const createBattleSeDefinition = (
  id: BattleSeId,
  options: Omit<BattleSeDefinition, "id" | "src">,
): BattleSeDefinition => ({
  id,
  src: `/audio/se/battle/${id}.mp3`,
  ...options,
});

export const battleSeDefinitions = [
  createBattleSeDefinition("barrier-break", { volume: 0.58, cooldownMs: 180, maxConcurrent: 2 }),
  createBattleSeDefinition("barrier-gain", { volume: 0.5, cooldownMs: 120, maxConcurrent: 3 }),
  createBattleSeDefinition("barrier-hit", { volume: 0.44, cooldownMs: 90, maxConcurrent: 3 }),
  createBattleSeDefinition("buff", { volume: 0.44, cooldownMs: 140, maxConcurrent: 3 }),
  createBattleSeDefinition("burn-tick", { volume: 0.3, cooldownMs: 240, maxConcurrent: 2 }),
  createBattleSeDefinition("cleanse", { volume: 0.48, cooldownMs: 160, maxConcurrent: 2 }),
  createBattleSeDefinition("cold-apply", { volume: 0.44, cooldownMs: 140, maxConcurrent: 3 }),
  createBattleSeDefinition("counter", { volume: 0.46, cooldownMs: 140, maxConcurrent: 2 }),
  createBattleSeDefinition("death-prevention", { volume: 0.62, cooldownMs: 500, maxConcurrent: 1 }),
  createBattleSeDefinition("debuff", { volume: 0.42, cooldownMs: 140, maxConcurrent: 3 }),
  createBattleSeDefinition("defeat", { volume: 0.62, cooldownMs: 1000, maxConcurrent: 1 }),
  createBattleSeDefinition("drain", { volume: 0.46, cooldownMs: 180, maxConcurrent: 2 }),
  createBattleSeDefinition("evade", { volume: 0.36, cooldownMs: 120, maxConcurrent: 3 }),
  createBattleSeDefinition("explosion-large", { volume: 0.54, cooldownMs: 220, maxConcurrent: 2 }),
  createBattleSeDefinition("explosion-small", { volume: 0.5, cooldownMs: 160, maxConcurrent: 3 }),
  createBattleSeDefinition("freeze", { volume: 0.5, cooldownMs: 260, maxConcurrent: 2 }),
  createBattleSeDefinition("gauge-gain", { volume: 0.36, cooldownMs: 160, maxConcurrent: 2 }),
  createBattleSeDefinition("gauge-ready", { volume: 0.32, cooldownMs: 500, maxConcurrent: 2 }),
  createBattleSeDefinition("heal", { volume: 0.44, cooldownMs: 140, maxConcurrent: 3 }),
  createBattleSeDefinition("heat", { volume: 0.38, cooldownMs: 140, maxConcurrent: 3 }),
  createBattleSeDefinition("hit-heavy", { volume: 0.48, cooldownMs: 95, maxConcurrent: 4 }),
  createBattleSeDefinition("hit-light", { volume: 0.36, cooldownMs: 70, maxConcurrent: 4 }),
  createBattleSeDefinition("ko", { volume: 0.5, cooldownMs: 320, maxConcurrent: 2 }),
  createBattleSeDefinition("pierce", { volume: 0.46, cooldownMs: 95, maxConcurrent: 3 }),
  createBattleSeDefinition("revive", { volume: 0.58, cooldownMs: 320, maxConcurrent: 2 }),
  createBattleSeDefinition("seed-consume", { volume: 0.42, cooldownMs: 130, maxConcurrent: 2 }),
  createBattleSeDefinition("seed-gain", { volume: 0.32, cooldownMs: 120, maxConcurrent: 3 }),
  createBattleSeDefinition("shock", { volume: 0.56, cooldownMs: 260, maxConcurrent: 2 }),
  createBattleSeDefinition("slash", { volume: 0.44, cooldownMs: 85, maxConcurrent: 3 }),
  createBattleSeDefinition("sp-recover", { volume: 0.4, cooldownMs: 140, maxConcurrent: 3 }),
  createBattleSeDefinition("surrender", { volume: 0.54, cooldownMs: 1000, maxConcurrent: 1 }),
  createBattleSeDefinition("victory", { volume: 0.62, cooldownMs: 1000, maxConcurrent: 1 }),
  createBattleSeDefinition("water-hit", { volume: 0.46, cooldownMs: 120, maxConcurrent: 3 }),
] as const satisfies readonly BattleSeDefinition[];

export const battleSeDefinitionsById = new Map<BattleSeId, BattleSeDefinition>(
  battleSeDefinitions.map((definition) => [definition.id, definition]),
);

export const battleSeIdSet = new Set<BattleSeId>(battleSeIds);

export const isBattleSeId = (id: string): id is BattleSeId => battleSeIdSet.has(id as BattleSeId);

export const getBattleSeDefinition = (id: BattleSeId | undefined) =>
  id ? battleSeDefinitionsById.get(id) : undefined;
