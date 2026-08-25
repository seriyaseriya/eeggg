import type {
  BattleCombatantState,
  BattleLogEntry,
  BattleLogViewModelEntry,
  BattleLogViewModelToken,
  MoveDefinition,
  StatStageTarget,
} from "@/features/battle/types";
import { createBattleLogPresentationCue } from "@/features/battle/logic/createBattleLogPresentationCue";
import type { FoodInstanceId, MoveId } from "@/features/game/types/ids";

const assertNever = (value: never): never => {
  throw new RangeError(`Unhandled battle log entry: ${String(value)}`);
};

const copyLogEntry = (entry: BattleLogEntry): BattleLogEntry =>
  entry.type === "move-used"
    ? {
        ...entry,
        targetIds: [...entry.targetIds],
      }
    : { ...entry };

const text = (value: string): BattleLogViewModelToken => ({
  type: "text",
  text: value,
});

const emphasis = (
  value: string,
  tone: Extract<BattleLogViewModelToken, { type: "emphasis" }>["emphasis"],
): BattleLogViewModelToken => ({
  type: "emphasis",
  text: value,
  emphasis: tone,
});

const valueToken = (value: number): BattleLogViewModelToken => ({
  type: "value",
  value,
  text: String(value),
});

const statLabel = (stat: StatStageTarget) => {
  if (stat === "attack") return "こうげき";
  if (stat === "defense") return "ぼうぎょ";
  return assertNever(stat);
};

const tokensToPlainText = (tokens: readonly BattleLogViewModelToken[]) =>
  tokens.map((token) => token.text).join("");

const buildCombatantNameLookup = (combatants: readonly BattleCombatantState[]) => {
  const lookup = new Map<FoodInstanceId, string>();
  for (const combatant of combatants) {
    lookup.set(combatant.instanceId, combatant.name);
  }
  return lookup;
};

const buildMoveNameLookup = (moveDefinitions: readonly MoveDefinition[]) => {
  const lookup = new Map<MoveId, string>();
  for (const moveDefinition of moveDefinitions) {
    lookup.set(moveDefinition.id, moveDefinition.name);
  }
  return lookup;
};

const combatantNameToken = (
  combatantNamesById: ReadonlyMap<FoodInstanceId, string>,
  combatantId: FoodInstanceId,
): BattleLogViewModelToken => {
  const name = combatantNamesById.get(combatantId);
  if (!name) {
    throw new RangeError(`Combatant not found for battle log: ${combatantId}`);
  }

  return {
    type: "combatant-name",
    combatantId,
    text: name,
  };
};

const moveNameToken = (
  moveNamesById: ReadonlyMap<MoveId, string>,
  moveId: MoveId,
): BattleLogViewModelToken => {
  const name = moveNamesById.get(moveId);
  if (!name) {
    throw new RangeError(`MoveDefinition not found for battle log: ${moveId}`);
  }

  return {
    type: "move-name",
    moveId,
    text: name,
  };
};

const createTokens = ({
  entry,
  combatantNamesById,
  moveNamesById,
}: {
  entry: BattleLogEntry;
  combatantNamesById: ReadonlyMap<FoodInstanceId, string>;
  moveNamesById: ReadonlyMap<MoveId, string>;
}): BattleLogViewModelToken[] => {
  switch (entry.type) {
    case "attack-started":
      return [combatantNameToken(combatantNamesById, entry.actorId), text("のこうげき！")];
    case "move-used":
      return [
        combatantNameToken(combatantNamesById, entry.actorId),
        text("は"),
        moveNameToken(moveNamesById, entry.moveId),
        text("をつかった！"),
      ];
    case "damage":
      return [
        combatantNameToken(combatantNamesById, entry.targetId),
        text("に"),
        valueToken(entry.value),
        text("ダメージ！"),
      ];
    case "heal":
      return [
        combatantNameToken(combatantNamesById, entry.targetId),
        text("は"),
        valueToken(entry.value),
        text("かいふくした！"),
      ];
    case "sp-recovered":
      return [
        combatantNameToken(combatantNamesById, entry.targetId),
        text("のSPが"),
        valueToken(entry.value),
        text("かいふくした！"),
      ];
    case "barrier-started":
      return [combatantNameToken(combatantNamesById, entry.targetId), text(" barrier "), valueToken(entry.value)];
    case "barrier-absorbed":
      return [combatantNameToken(combatantNamesById, entry.targetId), text(" barrier absorbed "), valueToken(entry.value)];
    case "hp-drained":
      return [combatantNameToken(combatantNamesById, entry.actorId), text(" drained "), valueToken(entry.value)];
    case "recoil-damage":
      return [combatantNameToken(combatantNamesById, entry.targetId), text(" recoil "), valueToken(entry.value)];
    case "cleansed":
      return [combatantNameToken(combatantNamesById, entry.targetId), text(" cleansed")];
    case "regeneration-heal":
      return [combatantNameToken(combatantNamesById, entry.targetId), text(" regenerated "), valueToken(entry.value)];
    case "revived":
      return [combatantNameToken(combatantNamesById, entry.targetId), text(" revived "), valueToken(entry.value)];
    case "evasion-up-started":
      return [
        combatantNameToken(combatantNamesById, entry.targetId),
        text("は攻撃をよけやすくなった！"),
      ];
    case "evasion-up-duration-refreshed":
      return [
        combatantNameToken(combatantNamesById, entry.targetId),
        text("の回避効果がつづいた！"),
      ];
    case "evasion-up-expired":
      return [
        combatantNameToken(combatantNamesById, entry.targetId),
        text("の回避効果が切れた！"),
      ];
    case "stat-stage-changed":
      return [
        combatantNameToken(combatantNamesById, entry.targetId),
        text(`の${statLabel(entry.stat)}が`),
        text(entry.nextStage > entry.previousStage ? "上がった！" : "下がった！"),
      ];
    case "stat-stage-duration-refreshed":
      return [
        combatantNameToken(combatantNamesById, entry.targetId),
        text(`の${statLabel(entry.stat)}${entry.stage > 0 ? "アップ" : "ダウン"}効果がつづいた！`),
      ];
    case "stat-stage-expired":
      return [
        combatantNameToken(combatantNamesById, entry.targetId),
        text(`の${statLabel(entry.stat)}が元にもどった！`),
      ];
    case "guard-started":
      return [combatantNameToken(combatantNamesById, entry.actorId), text("はぼうぎょの姿勢をとった！")];
    case "rest-started":
      return [combatantNameToken(combatantNamesById, entry.targetId), text("はひとやすみした！")];
    case "rest-recovered":
      return [combatantNameToken(combatantNamesById, entry.targetId), text("は元気になった！")];
    case "miss":
      return [text("しかし、"), combatantNameToken(combatantNamesById, entry.actorId), text("の攻撃は外れた！")];
    case "evaded":
      return [combatantNameToken(combatantNamesById, entry.targetId), text("は攻撃をよけた！")];
    case "no-effect":
      return entry.targetId
        ? [combatantNameToken(combatantNamesById, entry.targetId), text("には効果がなかった")]
        : [text("効果がなかった")];
    case "critical":
      return [combatantNameToken(combatantNamesById, entry.targetId), text("に"), emphasis("会心の一撃！", "strong")];
    case "super-effective":
      return [emphasis("ばつぐんだ！", "positive")];
    case "not-very-effective":
      return [emphasis("いまひとつのようだ…", "negative")];
    case "battle-start":
      return [text("バトルがはじまった！")];
    case "turn-start":
      return [valueToken(entry.turnNumber), text("ターン目！")];
    case "turn-end":
      return [valueToken(entry.turnNumber), text("ターン目がおわった！")];
    case "victory":
      return [emphasis("ぼくらの勝ち！", "positive")];
    case "defeat":
      return [emphasis("勝負には負けてしまった…", "negative")];
    case "surrendered":
      return [text("今回はここまでにしよう")];
    default:
      return assertNever(entry);
  }
};

export const createBattleLogViewModelEntry = ({
  entry,
  index,
  combatants,
  moveDefinitions,
}: {
  entry: BattleLogEntry;
  index: number;
  combatants: readonly BattleCombatantState[];
  moveDefinitions: readonly MoveDefinition[];
}): BattleLogViewModelEntry => {
  const combatantNamesById = buildCombatantNameLookup(combatants);
  const moveNamesById = buildMoveNameLookup(moveDefinitions);
  const tokens = createTokens({
    entry,
    combatantNamesById,
    moveNamesById,
  });
  const plainText = tokensToPlainText(tokens);

  return {
    key: `${index}:${entry.type}`,
    type: entry.type,
    label: plainText,
    tokens: tokens.map((token) => ({ ...token })),
    plainText,
    presentation: { ...createBattleLogPresentationCue(entry) },
    entry: copyLogEntry(entry),
  };
};

export const createBattleLogViewModelEntries = ({
  entries,
  combatants,
  moveDefinitions,
}: {
  entries: readonly BattleLogEntry[];
  combatants: readonly BattleCombatantState[];
  moveDefinitions: readonly MoveDefinition[];
}): BattleLogViewModelEntry[] =>
  entries.map((entry, index) =>
    createBattleLogViewModelEntry({
      entry,
      index,
      combatants,
      moveDefinitions,
    }),
  );
