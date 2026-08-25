"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import type {
  BattleActionSelection,
  BattleCombatantViewModel,
  BattleDefeatPenaltyViewModel,
  BattleLogViewModelEntry,
  BattleMoveViewModel,
  BattleRewardViewModel,
  BattleSelectableTargetMode,
  BattleViewModel,
  MoveVisualEffectTrigger,
} from "@/features/battle/types";
import { BATTLE_BACKGROUND_DEFINITION } from "@/features/battle/data/battleBackgroundDefinitions";
import { getSelectableTargets } from "@/features/battle/logic/getSelectableTargets";
import { getBattleVfxDefinition } from "@/features/battle-vfx/data/battleVfxDefinitions";
import { BattleVfxPlayer, preloadBattleVfxFrames } from "@/features/battle-vfx/components/BattleVfxPlayer";
import { getMoveVisualEffectBindings } from "@/features/battle-vfx/logic/moveVisualEffects";
import type { BattleVfxAnchorPoint, BattleVfxDefinition } from "@/features/battle-vfx/types";
import type { FoodInstanceId, MoveId } from "@/features/game/types/ids";
import { FOOD_PORTRAIT_FALLBACK_SRC, resolveFoodPortrait } from "@/features/portraits/logic/foodPortraitDefinitions";
import { BattleDamageNumber } from "./BattleDamageNumber";
import { BattleHealNumber } from "./BattleHealNumber";
import { BattleLogPanel } from "./BattleLogPanel";
import { BattleOutcomePanel } from "./BattleOutcomePanel";
import { BattleResultPanel } from "./BattleResultPanel";
import { BattleSpRecoveryNumber } from "./BattleSpRecoveryNumber";
import {
  getDamageNumberPresentation,
  type DamageNumberPresentation,
} from "./getDamageNumberPresentation";
import {
  getHealNumberPresentation,
  type HealNumberPresentation,
} from "./getHealNumberPresentation";
import {
  getSpRecoveryNumberPresentation,
  type SpRecoveryNumberPresentation,
} from "./getSpRecoveryNumberPresentation";
import {
  getBattleAdvancedActorId,
  getBattleCameraPresentation,
  type BattleCameraPresentation,
} from "./getBattleCameraPresentation";
import {
  getBattleResultPresentation,
  type BattleResultPresentation,
} from "./getBattleResultPresentation";
import styles from "./BattleScreen.module.css";

export type BattleScreenProps = {
  viewModel: BattleViewModel;
  battleDefeatPenaltyViewModel?: BattleDefeatPenaltyViewModel | null;
  battleRewardViewModel?: BattleRewardViewModel | null;
  battleRewardSaveError?: string | null;
  canAdvanceBattle: boolean;
  currentLog?: BattleLogViewModelEntry;
  isSavingBattleReward?: boolean;
  postBattleView?: "battle" | "outcome" | "result" | "completed";
  receivedBattleCompletionResult?: boolean;
  visibleLogs: readonly BattleLogViewModelEntry[];
  onActionSelect?: (action: BattleActionSelection) => void;
  onAdvanceBattle: () => void;
  onCompleteBattleDefeat?: () => void;
  onCompleteBattleResult?: () => void;
  onFinishBattle?: () => void;
  onRoundExecute?: () => void;
  onShowBattleResult?: () => void;
  onSurrender?: (actorId: FoodInstanceId) => void;
  onUndoLastAction?: () => void;
};

const isBattleDevelopmentUiEnabled = process.env.NODE_ENV === "development";

type BattleMenuCommand = "attack" | "guard" | "move" | "surrender";
type TargetCommand = "attack" | "move";
type ConfirmableCommand = BattleMenuCommand;

type BattleSelectionUiState =
  | {
      mode: "command";
      selectedMenuIndex: number;
    }
  | {
      mode: "move";
      selectedMoveIndex: number;
    }
  | {
      mode: "target";
      command: TargetCommand;
      moveId?: MoveId;
      selectedTargetIndex: number;
      targetIds: FoodInstanceId[];
      targetMode: BattleSelectableTargetMode;
    }
  | {
      mode: "confirmed";
      actorId?: FoodInstanceId;
      command: ConfirmableCommand;
      moveId?: MoveId;
      selectedConfirmIndex?: 0 | 1;
      targetIds: FoodInstanceId[];
    };

type TargetVisualState = "candidate" | "selected" | "dimmed" | "none";
type ActorVisualState = "current" | "waiting" | "none";
type BattleKeyboardEvent = Pick<KeyboardEvent, "key" | "preventDefault" | "repeat" | "stopPropagation" | "target">;

type ActiveBattleVfx = {
  key: string;
  definition: BattleVfxDefinition;
  anchorPoint: BattleVfxAnchorPoint;
};

const getVisualEffectTriggerForLog = (log: BattleLogViewModelEntry | undefined): MoveVisualEffectTrigger | null => {
  switch (log?.entry.type) {
    case "move-used":
      return "moveUsed";
    case "damage":
      return "hit";
    case "heal":
    case "hp-drained":
    case "regeneration-heal":
      return "heal";
    case "barrier-started":
      return "barrier";
    case "revived":
      return "revive";
    case "stat-stage-changed":
      return log.entry.nextStage > log.entry.previousStage ? "buff" : "debuff";
    case "stat-stage-duration-refreshed":
    case "evasion-up-started":
    case "evasion-up-duration-refreshed":
    case "guard-started":
    case "cleansed":
      return "buff";
    default:
      return null;
  }
};

const getTargetIdsForVisualEffectLog = (
  log: BattleLogViewModelEntry,
  moveContext: Extract<BattleLogViewModelEntry["entry"], { type: "move-used" }>,
): FoodInstanceId[] => {
  switch (log.entry.type) {
    case "move-used":
      return [...log.entry.targetIds];
    case "damage":
    case "heal":
    case "sp-recovered":
    case "barrier-started":
    case "barrier-absorbed":
    case "recoil-damage":
    case "cleansed":
    case "regeneration-heal":
    case "revived":
    case "evasion-up-started":
    case "evasion-up-duration-refreshed":
    case "evasion-up-expired":
    case "stat-stage-changed":
    case "stat-stage-duration-refreshed":
    case "stat-stage-expired":
    case "rest-started":
    case "rest-recovered":
    case "miss":
    case "evaded":
    case "critical":
      return [log.entry.targetId];
    case "hp-drained":
      return [log.entry.actorId];
    default:
      return [...moveContext.targetIds];
  }
};

const findMoveUsedContext = (
  currentLog: BattleLogViewModelEntry | undefined,
  logs: readonly BattleLogViewModelEntry[],
) => {
  if (!currentLog) return null;
  const currentIndex = logs.findIndex((log) => log.key === currentLog.key);
  if (currentIndex < 0) return null;
  for (let index = currentIndex; index >= 0; index -= 1) {
    const entry = logs[index].entry;
    if (entry.type === "move-used") return entry;
    if (entry.type === "attack-started" || entry.type === "turn-start" || entry.type === "battle-start") return null;
  }
  return null;
};

const commandLabels = [
  { command: "attack", label: "こうげき" },
  { command: "guard", label: "ぼうぎょ" },
  { command: "move", label: "わざ" },
  { command: "surrender", label: "こうさん" },
] satisfies { command: BattleMenuCommand; label: string }[];

const attributeLabels: Record<BattleMoveViewModel["attribute"], string> = {
  heat: "熱",
  cold: "冷",
  grass: "草",
  none: "無",
};

const moveDisabledReasonLabels: Record<NonNullable<BattleMoveViewModel["disabledReason"]>, string> = {
  sp: "SP不足",
  oncePerBattle: "使用済み",
  cooldown: "再使用待ち",
};

const commandMessages: Record<BattleMenuCommand, string> = {
  attack: "こうげき対象を選びます。",
  guard: "ぼうぎょします。",
  move: "わざを選びます。",
  surrender: "こうさんします。",
};

const commandDisplayNames: Record<BattleMenuCommand, string> = {
  attack: "通常攻撃",
  guard: "ぼうぎょ",
  move: "わざ",
  surrender: "こうさん",
};

const stageLabel = (label: string, value: number, remainingTurns: number) => {
  if (value > 0) return `${label}アップ +${value} あと${remainingTurns}ターン`;
  if (value < 0) return `${label}ダウン ${value} あと${remainingTurns}ターン`;
  return null;
};

const statusLabels = (combatant: BattleCombatantViewModel) => {
  const labels = [
    combatant.isResting ? `ひとやすみ あと${combatant.remainingRestTurns}ターン` : null,
    combatant.isGuarding ? "ぼうぎょ中" : null,
    combatant.hasEvasionUp ? `回避アップ あと${combatant.evasionUpRemainingTurns}ターン` : null,
    stageLabel("攻撃", combatant.attackStage, combatant.attackStageRemainingTurns),
    stageLabel("防御", combatant.defenseStage, combatant.defenseStageRemainingTurns),
  ].filter((label): label is string => Boolean(label));

  return labels.length > 0 ? labels : ["通常"];
};

const findCombatant = (viewModel: BattleViewModel, instanceId: FoodInstanceId) =>
  [...viewModel.playerCombatants, ...viewModel.enemyCombatants].find(
    (combatant) => combatant.instanceId === instanceId,
  );

const findMove = (actor: BattleCombatantViewModel | undefined, moveId: MoveId | undefined) =>
  moveId ? actor?.knownMoves.find((move) => move.id === moveId) : undefined;

const getCameraFocusedCombatant = (viewModel: BattleViewModel, presentation: BattleCameraPresentation) =>
  presentation.type === "neutral" ? undefined : findCombatant(viewModel, presentation.combatantId);

const getCommandActor = (viewModel: BattleViewModel) =>
  viewModel.playerCombatants.find((combatant) => combatant.isCurrentCommandActor);

const getCommandIndexOffset = (currentIndex: number, offset: number, canSurrender: boolean) => {
  const commandCount = commandLabels.length;
  let nextIndex = currentIndex;

  for (let steps = 0; steps < commandCount; steps += 1) {
    nextIndex = (nextIndex + offset + commandCount) % commandCount;
    if (commandLabels[nextIndex].command !== "surrender" || canSurrender) return nextIndex;
  }

  return currentIndex;
};

type BattleKeyboardAction = "confirm" | "move-down" | "move-left" | "move-right" | "move-up" | "none";

const getBattleKeyboardAction = (key: string): BattleKeyboardAction => {
  if (key === "Enter" || key === " " || key === "Spacebar") return "confirm";
  if (key === "ArrowUp" || key.toLowerCase() === "w") return "move-up";
  if (key === "ArrowDown" || key.toLowerCase() === "s") return "move-down";
  if (key === "ArrowLeft" || key.toLowerCase() === "a") return "move-left";
  if (key === "ArrowRight" || key.toLowerCase() === "d") return "move-right";
  return "none";
};

const isBattleKeyboardInputTarget = (target: EventTarget | null) => {
  if (!(target instanceof HTMLElement)) return false;

  const tagName = target.tagName.toLowerCase();
  return (
    tagName === "input" ||
    tagName === "textarea" ||
    tagName === "select" ||
    target.isContentEditable
  );
};

const getTargetVisualState = (
  combatantId: FoodInstanceId,
  uiState: BattleSelectionUiState,
): TargetVisualState => {
  if (uiState.mode !== "target") return "none";
  const targetIndex = uiState.targetIds.indexOf(combatantId);
  if (targetIndex < 0) return "dimmed";
  return targetIndex === uiState.selectedTargetIndex ? "selected" : "candidate";
};

const getSelectedCommand = (uiState: BattleSelectionUiState): BattleMenuCommand => {
  if (uiState.mode === "command") return commandLabels[uiState.selectedMenuIndex].command;
  if (uiState.mode === "move") return "move";
  return uiState.command;
};

const getActorVisualState = (
  combatant: BattleCombatantViewModel,
  currentActor: BattleCombatantViewModel | undefined,
): ActorVisualState => {
  if (combatant.side !== "player" || combatant.isResting) return "none";
  if (currentActor?.instanceId === combatant.instanceId) return "current";
  if (combatant.reservedActionLabel) return "none";
  return "waiting";
};

const BattleStatusTag = ({ label }: { label: string }) => (
  <span className={styles.statusTag}>{label}</span>
);

const RatioBar = ({
  current,
  label,
  max,
  ratio,
  tone,
}: {
  current: number;
  label: string;
  max: number;
  ratio: number;
  tone: "hp" | "sp";
}) => (
  <div className={styles.ratioRow}>
    <div className={styles.ratioText}>
      <span>{label}</span>
      <span>
        {current}/{max}
      </span>
    </div>
    <div
      aria-label={`${label} ${current}/${max}`}
      aria-valuemax={max}
      aria-valuemin={0}
      aria-valuenow={current}
      className={styles.ratioTrack}
      role="meter"
    >
      <span
        className={`${styles.ratioFill} ${tone === "hp" ? styles.hpFill : styles.spFill}`}
        style={{ width: `${ratio * 100}%` }}
      />
    </div>
  </div>
);

const BattleCombatant = ({
  actionBadge,
  actorVisualState,
  combatant,
  damageNumber,
  healNumber,
  isCameraFocused,
  isPresentedActor,
  elementRef,
  onTargetSelect,
  resultPresentation,
  spRecoveryNumber,
  targetVisualState,
}: {
  actionBadge?: string;
  actorVisualState: ActorVisualState;
  combatant: BattleCombatantViewModel;
  damageNumber?: DamageNumberPresentation | null;
  healNumber?: HealNumberPresentation | null;
  isCameraFocused: boolean;
  isPresentedActor: boolean;
  elementRef?: (element: HTMLElement | null) => void;
  onTargetSelect?: () => void;
  resultPresentation?: BattleResultPresentation | null;
  spRecoveryNumber?: SpRecoveryNumberPresentation | null;
  targetVisualState: TargetVisualState;
}) => {
  const isTargetable = targetVisualState === "candidate" || targetVisualState === "selected";
  const shouldShowDamageNumber = damageNumber?.targetId === combatant.instanceId;
  const shouldShowHealNumber = healNumber?.targetId === combatant.instanceId;
  const shouldShowSpRecoveryNumber = spRecoveryNumber?.targetId === combatant.instanceId;
  const activeResultPresentation =
    resultPresentation?.targetId === combatant.instanceId ? resultPresentation : null;
  const resultClassName = activeResultPresentation
    ? (styles[
        `result${activeResultPresentation.kind === "sp-recovery" ? "spRecovery" : activeResultPresentation.kind}`
      ] ?? "")
    : "";
  const portrait = resolveFoodPortrait(combatant.foodId, combatant.name);
  const [failedPortraitSrc, setFailedPortraitSrc] = useState<string | null>(null);
  const portraitSrc = failedPortraitSrc === portrait.portraitSrc ? FOOD_PORTRAIT_FALLBACK_SRC : portrait.portraitSrc;

  return (
    <article
      aria-label={`${combatant.name} レベル${combatant.level}`}
      aria-selected={targetVisualState === "selected" ? true : undefined}
      className={`${styles.combatant} ${styles[combatant.side]} ${styles[`slot${combatant.partyIndex}`]} ${
        combatant.isResting ? styles.resting : ""
      } ${targetVisualState !== "none" ? styles[`target${targetVisualState}`] : ""} ${
        actorVisualState !== "none" ? styles[`actor${actorVisualState}`] : ""
      } ${isPresentedActor ? styles.presentationActor : ""} ${isCameraFocused ? styles.cameraFocusedCombatant : ""} ${resultClassName}`}
      onClick={isTargetable ? onTargetSelect : undefined}
      ref={elementRef}
      role={isTargetable ? "button" : undefined}
      tabIndex={isTargetable ? -1 : undefined}
    >
      <div aria-label={`${combatant.name}の表示`} className={styles.characterToken} role="img">
        <div className={styles.characterPortraitLayer}>
          {targetVisualState === "selected" ? (
            <span aria-hidden="true" className={styles.targetCursor}>
              ▶
            </span>
          ) : null}
          <Image
            src={portraitSrc}
            alt={combatant.name}
            fill
            sizes="12vw"
            className={styles.characterPortrait}
            draggable={false}
            onError={() => {
              if (portraitSrc === FOOD_PORTRAIT_FALLBACK_SRC) return;
              setFailedPortraitSrc(portrait.portraitSrc);
            }}
          />
        </div>
      </div>
      {shouldShowDamageNumber ? <BattleDamageNumber value={damageNumber.value} /> : null}
      {shouldShowHealNumber ? <BattleHealNumber value={healNumber.value} /> : null}
      {shouldShowSpRecoveryNumber ? <BattleSpRecoveryNumber value={spRecoveryNumber.value} /> : null}
      {activeResultPresentation?.text ? (
        <span className={styles.resultTextReaction}>{activeResultPresentation.text}</span>
      ) : null}

      <div className={styles.statusBoard}>
        {actionBadge ? <span className={styles.actionBadge}>決定: {actionBadge}</span> : null}
        <div className={styles.nameLine}>
          <span className={styles.foodName}>{combatant.name}</span>
          <span className={styles.level}>Lv {combatant.level}</span>
        </div>
        <RatioBar current={combatant.hp.current} label="HP" max={combatant.hp.max} ratio={combatant.hp.ratio} tone="hp" />
        <RatioBar current={combatant.sp.current} label="SP" max={combatant.sp.max} ratio={combatant.sp.ratio} tone="sp" />
        <div className={styles.statusList}>
          {statusLabels(combatant).map((label) => (
            <BattleStatusTag key={label} label={label} />
          ))}
        </div>
      </div>
    </article>
  );
};

const BattleActionOrderIndicator = ({
  currentActor,
  viewModel,
}: {
  currentActor: BattleCombatantViewModel | undefined;
  viewModel: BattleViewModel;
}) => {
  const order = [...viewModel.playerCombatants, ...viewModel.enemyCombatants].filter(
    (combatant) => !combatant.isResting,
  );

  return (
    <section aria-label="行動順" className={styles.actionOrder}>
      {order.map((combatant, index) => {
        const isCurrent = currentActor?.instanceId === combatant.instanceId;
        const isReserved = Boolean(combatant.reservedActionLabel);

        return (
          <div
            className={`${styles.orderChip} ${isCurrent ? styles.orderCurrent : ""} ${
              isReserved ? styles.orderDone : ""
            }`}
            key={combatant.instanceId}
          >
            <span aria-hidden="true" className={styles.orderMarker}>
              {isCurrent ? "▶" : " "}
            </span>
            <span>
              {combatant.side === "player" ? `味方${combatant.partyIndex + 1}` : `敵${combatant.partyIndex + 1}`}
            </span>
            {index < order.length - 1 ? (
              <span aria-hidden="true" className={styles.orderArrow}>
                →
              </span>
            ) : null}
          </div>
        );
      })}
    </section>
  );
};

const BattleMovePanel = ({
  moves,
  selectedMoveIndex,
  onBack,
  onMoveSelect,
}: {
  moves: readonly BattleMoveViewModel[];
  selectedMoveIndex: number;
  onBack: () => void;
  onMoveSelect: (index: number) => void;
}) => (
  <section aria-label="わざ一覧" className={styles.movePanel}>
    <div className={styles.panelHeader}>
      <span>わざ</span>
      <button className={styles.backButton} onClick={onBack} type="button">
        もどる
      </button>
    </div>
    <div className={styles.moveList} role="listbox">
      {moves.length > 0 ? (
        moves.slice(0, 4).map((move, index) => (
          <button
            aria-selected={selectedMoveIndex === index}
            className={`${styles.moveButton} ${selectedMoveIndex === index ? styles.selectedButton : ""}`}
            disabled={!move.isUsable}
            key={move.id}
            onClick={() => onMoveSelect(index)}
            role="option"
            type="button"
          >
            <span className={styles.moveName}>{move.name}</span>
            <span className={styles.moveMeta}>SP {move.spCost}</span>
            <span className={styles.moveMeta}>{attributeLabels[move.attribute]}</span>
            <span className={styles.moveMeta}>命中 {move.accuracy}%</span>
            {move.powerLabel ? <span className={styles.moveMeta}>{move.powerLabel}</span> : null}
            {!move.isUsable && move.disabledReason ? (
              <span className={styles.moveMeta}>
                {moveDisabledReasonLabels[move.disabledReason]}
                {move.disabledReason === "cooldown" && move.cooldownRemainingTurns
                  ? ` ${move.cooldownRemainingTurns}`
                  : ""}
              </span>
            ) : null}
          </button>
        ))
      ) : (
        <p className={styles.emptyMoves}>使えるわざがありません。</p>
      )}
    </div>
  </section>
);

const BattleTargetPanel = ({
  selectedTargetIndex,
  targetIds,
  onBack,
}: {
  selectedTargetIndex: number;
  targetIds: readonly FoodInstanceId[];
  onBack: () => void;
}) => (
  <section aria-label="対象選択" className={styles.targetPanel}>
    <div className={styles.panelHeader}>
      <span>{targetIds.length > 0 ? "対象を選んでください" : "対象がいません"}</span>
      <button className={styles.backButton} onClick={onBack} type="button">
        もどる
      </button>
    </div>
    <p className={styles.targetHint}>
      {targetIds.length > 0
        ? `候補 ${Math.min(selectedTargetIndex + 1, targetIds.length)} / ${targetIds.length}`
        : "この行動で選べる対象がいません。"}
    </p>
  </section>
);

const ConfirmedSelectionPanel = ({
  canExecuteRound,
  isAllPlayerActionsReserved,
  uiState,
  viewModel,
  onBack,
  onNext,
}: {
  canExecuteRound: boolean;
  isAllPlayerActionsReserved: boolean;
  uiState: Extract<BattleSelectionUiState, { mode: "confirmed" }>;
  viewModel: BattleViewModel;
  onBack: () => void;
  onNext: () => void;
}) => {
  const actor = uiState.actorId ? findCombatant(viewModel, uiState.actorId) : undefined;
  const move = findMove(actor, uiState.moveId);
  const targetNames = uiState.targetIds
    .map((targetId) => findCombatant(viewModel, targetId)?.name)
    .filter((name): name is string => Boolean(name));
  const actionName = uiState.command === "move" ? move?.name ?? "わざ" : commandDisplayNames[uiState.command];

  return (
    <section aria-label="決定した行動" className={styles.confirmedPanel}>
      <div className={styles.panelHeader}>
        <span>決定した行動</span>
        <button className={styles.backButton} onClick={onBack} type="button">
          選びなおす
        </button>
      </div>
      <div className={styles.confirmedSummary}>
        {uiState.command === "surrender" ? (
          <p>こうさんしますか？</p>
        ) : uiState.command === "guard" ? (
          <p>ぼうぎょ</p>
        ) : uiState.command === "attack" ? (
          <>
            <p>通常攻撃</p>
            {targetNames.length > 0 ? <p>対象：{targetNames.join("、")}</p> : null}
          </>
        ) : (
          <>
            <p>技：{actionName}</p>
            {targetNames.length > 0 ? <p>対象：{targetNames.join("、")}</p> : null}
          </>
        )}
      </div>
      {uiState.command === "surrender" ? (
        <div className={styles.confirmButtonRow}>
          <button
            className={`${styles.nextButton} ${uiState.selectedConfirmIndex === 0 ? styles.selectedButton : ""}`}
            onClick={onBack}
            type="button"
          >
            いいえ
          </button>
          <button
            className={`${styles.nextButton} ${uiState.selectedConfirmIndex !== 0 ? styles.selectedButton : ""}`}
            onClick={onNext}
            type="button"
          >
            はい
          </button>
        </div>
      ) : (
        <button
          className={styles.nextButton}
          disabled={isAllPlayerActionsReserved && !canExecuteRound}
          onClick={onNext}
          type="button"
        >
          {isAllPlayerActionsReserved ? (canExecuteRound ? "予約を確定" : "ログ再生中") : "次のフードへ"}
        </button>
      )}
    </section>
  );
};

const BattleCommandPanel = ({
  availableMoves,
  canExecuteRound,
  hasCurrentActor,
  isAllPlayerActionsReserved,
  selectedCommand,
  uiState,
  viewModel,
  onBackToCommand,
  onCommandSelect,
  onMoveSelect,
  onNextFromConfirmed,
}: {
  availableMoves: readonly BattleMoveViewModel[];
  canExecuteRound: boolean;
  hasCurrentActor: boolean;
  isAllPlayerActionsReserved: boolean;
  selectedCommand: BattleMenuCommand;
  uiState: BattleSelectionUiState;
  viewModel: BattleViewModel;
  onBackToCommand: () => void;
  onCommandSelect: (index: number) => void;
  onMoveSelect: (index: number) => void;
  onNextFromConfirmed: () => void;
}) => {
  if (uiState.mode === "move") {
    return (
      <section aria-label="コマンド選択" className={styles.commandShell}>
        <p className={styles.selectionHint}>わざを選択中。Escまたはもどるでコマンドへ戻ります。</p>
        <BattleMovePanel
          moves={availableMoves}
          onBack={onBackToCommand}
          onMoveSelect={onMoveSelect}
          selectedMoveIndex={uiState.selectedMoveIndex}
        />
      </section>
    );
  }

  if (uiState.mode === "target") {
    return (
      <section aria-label="コマンド選択" className={styles.commandShell}>
        <p className={styles.selectionHint}>対象を選択中。Enterまたは対象クリックで決定します。</p>
        <BattleTargetPanel
          onBack={onBackToCommand}
          selectedTargetIndex={uiState.selectedTargetIndex}
          targetIds={uiState.targetIds}
        />
      </section>
    );
  }

  if (uiState.mode === "confirmed") {
    return (
      <section aria-label="コマンド選択" className={styles.commandShell}>
        <p className={styles.selectionHint}>行動はまだ実行されません。選択内容だけを確認しています。</p>
        <ConfirmedSelectionPanel
          canExecuteRound={canExecuteRound}
          isAllPlayerActionsReserved={isAllPlayerActionsReserved}
          onBack={onBackToCommand}
          onNext={onNextFromConfirmed}
          uiState={uiState}
          viewModel={viewModel}
        />
      </section>
    );
  }

  return (
    <section aria-label="コマンド選択" className={styles.commandShell}>
      <p className={styles.selectionHint}>{commandMessages[selectedCommand]}</p>
      <div className={styles.commandPanel}>
        {commandLabels.map((command, index) => {
          const disabled =
            !canExecuteRound ||
            !hasCurrentActor ||
            isAllPlayerActionsReserved ||
            (command.command === "surrender" && !viewModel.canSurrender);
          const selected = uiState.selectedMenuIndex === index;

          return (
            <button
              aria-pressed={selected}
              className={`${styles.commandButton} ${selected ? styles.selectedButton : ""}`}
              disabled={disabled}
              key={command.command}
              onClick={() => onCommandSelect(index)}
              type="button"
            >
              <span aria-hidden="true" className={styles.cursorMark}>
                {selected ? "▶" : ""}
              </span>
              {command.label}
            </button>
          );
        })}
      </div>
    </section>
  );
};

export const BattleScreen = ({
  viewModel,
  battleDefeatPenaltyViewModel = null,
  battleRewardViewModel = null,
  battleRewardSaveError = null,
  canAdvanceBattle,
  currentLog,
  isSavingBattleReward = false,
  postBattleView = "battle",
  receivedBattleCompletionResult = false,
  visibleLogs,
  onActionSelect,
  onAdvanceBattle,
  onCompleteBattleDefeat,
  onCompleteBattleResult,
  onFinishBattle,
  onRoundExecute,
  onShowBattleResult,
  onSurrender,
  onUndoLastAction,
}: BattleScreenProps) => {
  const [uiState, setUiState] = useState<BattleSelectionUiState>({
    mode: "command",
    selectedMenuIndex: 0,
  });
  const screenElementRef = useRef<HTMLElement | null>(null);
  const combatantElementRefs = useRef(new Map<FoodInstanceId, HTMLElement>());
  const [activeBattleVfx, setActiveBattleVfx] = useState<ActiveBattleVfx[]>([]);
  const commandActor = getCommandActor(viewModel);
  const availableMoves = commandActor?.knownMoves.slice(0, 4) ?? [];
  const selectedCommand = getSelectedCommand(uiState);
  const battleOutcome =
    viewModel.result.status === "victory" || viewModel.result.status === "defeat" ? viewModel.result.status : null;
  const activeLogPresentation = currentLog?.presentation;
  const activeDamageNumber = getDamageNumberPresentation(activeLogPresentation);
  const activeHealNumber = getHealNumberPresentation(activeLogPresentation);
  const activeSpRecoveryNumber = getSpRecoveryNumberPresentation(activeLogPresentation);
  const activeResultPresentation = getBattleResultPresentation(activeLogPresentation);
  const activeResultPresentationKey = currentLog?.key;
  const activeCameraPresentation = getBattleCameraPresentation(activeLogPresentation);
  const activeCameraCombatant = getCameraFocusedCombatant(viewModel, activeCameraPresentation);
  const activeAdvancedActorId = getBattleAdvancedActorId(activeLogPresentation);
  const cameraLayerClassName = `${styles.cameraLayer} ${
    activeCameraCombatant?.side === "player"
      ? styles.cameraFocusPlayer
      : activeCameraCombatant?.side === "enemy"
        ? styles.cameraFocusEnemy
        : ""
  }`;
  const activePlayerIds = viewModel.playerCombatants
    .filter((combatant) => !combatant.isResting)
    .map((combatant) => combatant.instanceId);
  const isAllPlayerActionsReserved =
    activePlayerIds.length > 0 &&
    activePlayerIds.every((instanceId) =>
      viewModel.playerActionReservations.some((reservation) => reservation.actorId === instanceId),
    );

  const setCombatantElementRef = useCallback(
    (combatantId: FoodInstanceId) => (element: HTMLElement | null) => {
      if (element) combatantElementRefs.current.set(combatantId, element);
      else combatantElementRefs.current.delete(combatantId);
    },
    [],
  );

  const completeActiveBattleVfx = useCallback(() => {
    setActiveBattleVfx([]);
  }, []);

  const getVfxAnchorPoint = useCallback(
    (
      anchor: BattleVfxDefinition["defaultAnchor"],
      actorId: FoodInstanceId,
      targetIds: readonly FoodInstanceId[],
    ): BattleVfxAnchorPoint => {
      const screenElement = screenElementRef.current;
      if (!screenElement) return { x: 0, y: 0 };

      const screenRect = screenElement.getBoundingClientRect();
      const anchorCombatantId = anchor === "screen" ? undefined : anchor === "user" ? actorId : targetIds[0] ?? actorId;
      const anchorElement = anchorCombatantId ? combatantElementRefs.current.get(anchorCombatantId) : undefined;

      if (!anchorElement) {
        return {
          x: screenRect.width / 2,
          y: screenRect.height * 0.44,
        };
      }

      const anchorRect = anchorElement.getBoundingClientRect();
      return {
        x: anchorRect.left - screenRect.left + anchorRect.width / 2,
        y: anchorRect.top - screenRect.top + anchorRect.height * 0.42,
      };
    },
    [],
  );

  const confirmSelection = (command: ConfirmableCommand, targetIds: FoodInstanceId[] = [], moveId?: MoveId) => {
    if (commandActor) {
      const action =
        command === "attack"
          ? ({
              command: "attack",
              actorId: commandActor.instanceId,
              targetId: targetIds[0],
            } satisfies BattleActionSelection)
          : command === "move"
            ? ({
                command: "move",
                actorId: commandActor.instanceId,
                moveId: moveId as MoveId,
                targetIds,
              } satisfies BattleActionSelection)
            : command === "guard"
              ? ({
                  command: "guard",
                  actorId: commandActor.instanceId,
                } satisfies BattleActionSelection)
              : ({
                  command: "surrender",
                  actorId: commandActor.instanceId,
                } satisfies BattleActionSelection);

      if (command !== "surrender") {
        onActionSelect?.(action);
      }
    }

    setUiState({
      mode: "confirmed",
      actorId: commandActor?.instanceId,
      command,
      moveId,
      selectedConfirmIndex: command === "surrender" ? 1 : undefined,
      targetIds,
    });
  };

  const openTargetSelection = (command: TargetCommand, moveId?: MoveId) => {
    if (!commandActor) return;

    const targets = getSelectableTargets(
      viewModel,
      command === "attack"
        ? { command: "attack", actorId: commandActor.instanceId }
        : { command: "move", actorId: commandActor.instanceId, moveId: moveId as MoveId },
    );

    if (!targets.requiresTargetSelection) {
      confirmSelection(command, targets.targetIds, moveId);
      return;
    }

    setUiState({
      mode: "target",
      command,
      moveId,
      selectedTargetIndex: 0,
      targetIds: targets.targetIds,
      targetMode: targets.mode,
    });
  };

  const selectCommand = (index: number) => {
    if (canAdvanceBattle) return;
    if (!commandActor) return;

    const command = commandLabels[index];
    if (command.command === "surrender" && !viewModel.canSurrender) return;

    if (command.command === "move") {
      setUiState({
        mode: "move",
        selectedMoveIndex: Math.max(0, availableMoves.findIndex((move) => move.isUsable)),
      });
      return;
    }

    if (command.command === "attack") {
      openTargetSelection("attack");
      return;
    }

    confirmSelection(command.command);
  };

  const selectMove = (index: number) => {
    const move = availableMoves[index];
    if (!move) return;
    if (!move.isUsable) return;
    openTargetSelection("move", move.id);
  };

  const confirmCurrentTarget = () => {
    if (uiState.mode !== "target") return;
    const targetId = uiState.targetIds[uiState.selectedTargetIndex];
    const targetIds = uiState.targetMode === "single" && targetId ? [targetId] : uiState.targetIds;
    confirmSelection(uiState.command, targetIds, uiState.moveId);
  };

  const confirmTargetId = (targetId: FoodInstanceId) => {
    if (uiState.mode !== "target") return;
    const targetIds = uiState.targetMode === "single" ? [targetId] : uiState.targetIds;
    confirmSelection(uiState.command, targetIds, uiState.moveId);
  };

  const backToCommand = () => {
    setUiState({ mode: "command", selectedMenuIndex: 0 });
  };

  const goToNextActionSelection = () => {
    if (uiState.mode === "confirmed" && uiState.command === "surrender") {
      if (uiState.actorId) onSurrender?.(uiState.actorId);
      backToCommand();
      return;
    }

    if (isAllPlayerActionsReserved) {
      if (canAdvanceBattle) return;
      onRoundExecute?.();
      backToCommand();
      return;
    }

    backToCommand();
  };

  const backOneStep = () => {
    if (uiState.mode === "move") {
      backToCommand();
      return;
    }

    if (uiState.mode === "confirmed") {
      if (uiState.command !== "surrender") onUndoLastAction?.();
      backToCommand();
      return;
    }

    if (uiState.mode === "target") {
      setUiState(uiState.command === "move" ? { mode: "move", selectedMoveIndex: 0 } : { mode: "command", selectedMenuIndex: 0 });
    }
  };

  const handleKeyDown = (event: BattleKeyboardEvent) => {
    if (isBattleKeyboardInputTarget(event.target)) return;

    if (event.key === "Escape") {
      if (event.repeat) return;
      if (uiState.mode !== "command") {
        event.preventDefault();
        event.stopPropagation();
        backOneStep();
      } else {
        event.preventDefault();
        event.stopPropagation();
        onUndoLastAction?.();
      }
      return;
    }

    const keyboardAction = getBattleKeyboardAction(event.key);
    if (keyboardAction === "none") return;

    event.preventDefault();
    event.stopPropagation();

    if (event.repeat) return;

    if (keyboardAction === "confirm") {
      if (postBattleView === "completed") {
        onFinishBattle?.();
        return;
      }

      if (postBattleView === "result") {
        onCompleteBattleResult?.();
        return;
      }

      if (postBattleView === "outcome") {
        if (battleOutcome === "victory") {
          onShowBattleResult?.();
        } else if (battleOutcome === "defeat") {
          onCompleteBattleDefeat?.();
        }
        return;
      }

      if (canAdvanceBattle) {
        onAdvanceBattle();
        return;
      }

      if (uiState.mode === "move") {
        selectMove(uiState.selectedMoveIndex);
        return;
      }

      if (uiState.mode === "target") {
        confirmCurrentTarget();
        return;
      }

      if (uiState.mode === "command") {
        selectCommand(uiState.selectedMenuIndex);
        return;
      }

      if (uiState.mode === "confirmed") {
        if (uiState.command === "surrender" && uiState.selectedConfirmIndex === 0) {
          backOneStep();
        } else {
          goToNextActionSelection();
        }
      }
      return;
    }

    if (postBattleView !== "battle" || canAdvanceBattle) return;

    const offset = keyboardAction === "move-down" || keyboardAction === "move-right" ? 1 : -1;

    if (uiState.mode === "move") {
      const usableMoveIndexes = availableMoves
        .map((move, index) => (move.isUsable ? index : -1))
        .filter((index) => index >= 0);
      const moveCount = Math.max(usableMoveIndexes.length, 1);
      setUiState((current) =>
        current.mode === "move"
          ? {
              ...current,
              selectedMoveIndex:
                usableMoveIndexes[
                  (Math.max(0, usableMoveIndexes.indexOf(current.selectedMoveIndex)) + offset + moveCount) %
                    moveCount
                ] ?? current.selectedMoveIndex,
            }
          : current,
      );
      return;
    }

    if (uiState.mode === "confirmed" && uiState.command === "surrender") {
      setUiState((current) =>
        current.mode === "confirmed" && current.command === "surrender"
          ? { ...current, selectedConfirmIndex: current.selectedConfirmIndex === 0 ? 1 : 0 }
          : current,
      );
      return;
    }

    if (uiState.mode === "target") {
      const targetCount = Math.max(uiState.targetIds.length, 1);
      setUiState((current) =>
        current.mode === "target"
          ? { ...current, selectedTargetIndex: (current.selectedTargetIndex + offset + targetCount) % targetCount }
          : current,
      );
      return;
    }

    if (uiState.mode === "command") {
      setUiState((current) =>
        current.mode === "command"
          ? {
              ...current,
              selectedMenuIndex: getCommandIndexOffset(current.selectedMenuIndex, offset, viewModel.canSurrender),
            }
          : current,
      );
    }
  };

  useEffect(() => {
    window.addEventListener("keydown", handleKeyDown, { capture: true });
    return () => window.removeEventListener("keydown", handleKeyDown, { capture: true });
  });

  useEffect(() => {
    const trigger = getVisualEffectTriggerForLog(currentLog);
    if (!currentLog || !trigger) return undefined;

    const moveContext = findMoveUsedContext(currentLog, viewModel.logs);
    if (!moveContext) return undefined;
    const actor = findCombatant(viewModel, moveContext.actorId);
    const move = findMove(actor, moveContext.moveId);
    const targetIds = getTargetIdsForVisualEffectLog(currentLog, moveContext);
    const nextVfx = getMoveVisualEffectBindings(move)
      .filter((binding) => binding.trigger === trigger)
      .map((binding, index) => {
        const definition = getBattleVfxDefinition(binding.visualEffectId);
        if (!definition) return null;
        const anchor = binding.anchor ?? definition.defaultAnchor;
        return {
          key: `${currentLog.key}:${index}:${binding.visualEffectId}`,
          definition,
          anchorPoint: getVfxAnchorPoint(anchor, moveContext.actorId, targetIds),
        } satisfies ActiveBattleVfx;
      })
      .filter((vfx): vfx is ActiveBattleVfx => Boolean(vfx));

    if (nextVfx.length < 1) return undefined;
    nextVfx.forEach((vfx) => preloadBattleVfxFrames(vfx.definition));
    const animationFrameId = requestAnimationFrame(() => {
      setActiveBattleVfx(nextVfx);
    });
    return () => cancelAnimationFrame(animationFrameId);
  }, [currentLog, getVfxAnchorPoint, viewModel]);

  return (
    <main
      className={styles.screen}
      style={{
        "--battle-background-image": `url(${BATTLE_BACKGROUND_DEFINITION.imagePath})`,
        "--battle-background-fallback-image": `url(${BATTLE_BACKGROUND_DEFINITION.fallbackImagePath})`,
        "--battle-background-position": BATTLE_BACKGROUND_DEFINITION.position,
      } as CSSProperties}
      ref={screenElementRef}
      tabIndex={-1}
    >
      <div className={styles.skyWash} />
      {isBattleDevelopmentUiEnabled ? (
        <div className={styles.debugBadge} aria-hidden="true">
          DEV / phase: {viewModel.phase} / turn: {viewModel.turnNumber} / side: {viewModel.currentSide}
        </div>
      ) : null}
      <div className={cameraLayerClassName}>
        {isBattleDevelopmentUiEnabled ? (
          <BattleActionOrderIndicator currentActor={commandActor} viewModel={viewModel} />
        ) : null}

      <section
        aria-label="敵パーティ"
        className={`${styles.party} ${styles.enemyParty} ${styles[`count${viewModel.enemyCombatants.length}`] ?? ""}`}
      >
        {viewModel.enemyCombatants.map((combatant) => (
          <BattleCombatant
            actionBadge={combatant.reservedActionLabel ?? undefined}
            actorVisualState={getActorVisualState(combatant, commandActor)}
            combatant={combatant}
            damageNumber={activeDamageNumber}
            healNumber={activeHealNumber}
            isCameraFocused={activeCameraCombatant?.instanceId === combatant.instanceId}
            isPresentedActor={activeAdvancedActorId === combatant.instanceId}
            elementRef={setCombatantElementRef(combatant.instanceId)}
            key={
              activeResultPresentation?.targetId === combatant.instanceId
                ? `${combatant.instanceId}:${activeResultPresentationKey}`
                : combatant.instanceId
            }
            onTargetSelect={
              getTargetVisualState(combatant.instanceId, uiState) === "candidate" ||
              getTargetVisualState(combatant.instanceId, uiState) === "selected"
                ? () => confirmTargetId(combatant.instanceId)
                : undefined
            }
            resultPresentation={activeResultPresentation}
            spRecoveryNumber={activeSpRecoveryNumber}
            targetVisualState={getTargetVisualState(combatant.instanceId, uiState)}
          />
        ))}
      </section>

      <div className={styles.centerSpace} aria-hidden="true">
        <span />
      </div>

      <section
        aria-label="味方パーティ"
        className={`${styles.party} ${styles.playerParty} ${styles[`count${viewModel.playerCombatants.length}`] ?? ""}`}
      >
        {viewModel.playerCombatants.map((combatant) => (
          <BattleCombatant
            actionBadge={combatant.reservedActionLabel ?? undefined}
            actorVisualState={getActorVisualState(combatant, commandActor)}
            combatant={combatant}
            damageNumber={activeDamageNumber}
            healNumber={activeHealNumber}
            isCameraFocused={activeCameraCombatant?.instanceId === combatant.instanceId}
            isPresentedActor={activeAdvancedActorId === combatant.instanceId}
            elementRef={setCombatantElementRef(combatant.instanceId)}
            key={
              activeResultPresentation?.targetId === combatant.instanceId
                ? `${combatant.instanceId}:${activeResultPresentationKey}`
                : combatant.instanceId
            }
            onTargetSelect={
              getTargetVisualState(combatant.instanceId, uiState) === "candidate" ||
              getTargetVisualState(combatant.instanceId, uiState) === "selected"
                ? () => confirmTargetId(combatant.instanceId)
                : undefined
            }
            resultPresentation={activeResultPresentation}
            spRecoveryNumber={activeSpRecoveryNumber}
            targetVisualState={getTargetVisualState(combatant.instanceId, uiState)}
          />
        ))}
      </section>
      </div>

      {activeBattleVfx.map((vfx) => (
        <BattleVfxPlayer
          anchorPoint={vfx.anchorPoint}
          definition={vfx.definition}
          key={vfx.key}
          onComplete={completeActiveBattleVfx}
          playKey={vfx.key}
        />
      ))}

      <div className={styles.lowerUi}>
        <BattleLogPanel canAdvance={canAdvanceBattle} logs={visibleLogs} onAdvance={onAdvanceBattle} />
        {postBattleView === "completed" ? (
          <section aria-label="バトル終了" className={styles.resultPanel}>
            <div className={styles.resultBoard}>
              <p className={styles.outcomeKicker}>BATTLE COMPLETE</p>
              <h2 className={styles.outcomeTitle}>
                {receivedBattleCompletionResult ? "バトル終了結果を受け取りました" : "バトル終了！"}
              </h2>
              {!receivedBattleCompletionResult && onFinishBattle ? (
                <button className={styles.outcomeButton} onClick={onFinishBattle} type="button">
                  バトルを終える
                </button>
              ) : null}
            </div>
          </section>
        ) : postBattleView === "result" ? (
          battleRewardViewModel ? (
            <BattleResultPanel
              errorMessage={battleRewardSaveError}
              isSaving={isSavingBattleReward}
              onContinue={onCompleteBattleResult}
              rewardViewModel={battleRewardViewModel}
            />
          ) : null
        ) : postBattleView === "outcome" ? (
          battleOutcome ? (
            <BattleOutcomePanel
              defeatPenaltyViewModel={battleDefeatPenaltyViewModel}
              errorMessage={battleRewardSaveError}
              isSaving={isSavingBattleReward}
              onContinue={onCompleteBattleDefeat}
              onShowResult={onShowBattleResult}
              outcome={battleOutcome}
            />
          ) : null
        ) : (
          <BattleCommandPanel
            availableMoves={availableMoves}
            canExecuteRound={!canAdvanceBattle}
            hasCurrentActor={Boolean(commandActor)}
            isAllPlayerActionsReserved={isAllPlayerActionsReserved}
            onBackToCommand={backOneStep}
            onCommandSelect={selectCommand}
            onMoveSelect={selectMove}
            onNextFromConfirmed={goToNextActionSelection}
            selectedCommand={selectedCommand}
            uiState={uiState}
            viewModel={viewModel}
          />
        )}
      </div>
    </main>
  );
};
