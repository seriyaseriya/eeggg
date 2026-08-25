export type BattleSeId =
  | "barrier-break"
  | "barrier-gain"
  | "barrier-hit"
  | "buff"
  | "burn-tick"
  | "cleanse"
  | "cold-apply"
  | "counter"
  | "death-prevention"
  | "debuff"
  | "defeat"
  | "drain"
  | "evade"
  | "explosion-large"
  | "explosion-small"
  | "freeze"
  | "gauge-gain"
  | "gauge-ready"
  | "heal"
  | "heat"
  | "hit-heavy"
  | "hit-light"
  | "ko"
  | "pierce"
  | "revive"
  | "seed-consume"
  | "seed-gain"
  | "shock"
  | "slash"
  | "sp-recover"
  | "surrender"
  | "victory"
  | "water-hit";

export type BattleSeDefinition = {
  id: BattleSeId;
  src: string;
  volume: number;
  cooldownMs: number;
  maxConcurrent: number;
};

export type BattleSeCue = {
  id: string;
  seId: BattleSeId;
};
