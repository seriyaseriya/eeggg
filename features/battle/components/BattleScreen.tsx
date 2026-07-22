"use client";

import { useState, type KeyboardEvent } from "react";
import type {
  BattleActionSelection,
  BattleCombatantViewModel,
  BattleDefeatPenaltyViewModel,
  BattleLogViewModelEntry,
  BattleMoveViewModel,
  BattleRewardViewModel,
  BattleSelectableTargetMode,
  BattleViewModel,
} from "@/features/battle/types";
import { getSelectableTargets } from "@/features/battle/logic/getSelectableTargets";
import type { FoodInstanceId, MoveId } from "@/features/game/types/ids";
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

const combatantInitial = (name: string) => name.trim().slice(0, 1) || "食";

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
      role={isTargetable ? "button" : undefined}
      tabIndex={isTargetable ? -1 : undefined}
    >
      <div aria-label={`${combatant.name}の表示`} className={styles.characterToken} role="img">
        {targetVisualState === "selected" ? (
          <span aria-hidden="true" className={styles.targetCursor}>
            ▶
          </span>
        ) : null}
        {actorVisualState === "current" ? (
          <span aria-hidden="true" className={styles.actorCursor}>
            笆ｶ
          </span>
        ) : null}
        <span className={styles.characterFace}>{combatantInitial(combatant.name)}</span>
        <span className={styles.characterShadow} />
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
      setUiState({ mode: "move", selectedMoveIndex: 0 });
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

  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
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
      const moveCount = Math.max(availableMoves.length, 1);
      setUiState((current) =>
        current.mode === "move"
          ? { ...current, selectedMoveIndex: (current.selectedMoveIndex + offset + moveCount) % moveCount }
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

  return (
    <main className={styles.screen} onKeyDownCapture={handleKeyDown} tabIndex={0}>
      <div className={styles.skyWash} />
      <div className={styles.debugBadge} aria-hidden="true">
        DEV / phase: {viewModel.phase} / turn: {viewModel.turnNumber} / side: {viewModel.currentSide}
      </div>
      <div className={cameraLayerClassName}>
        <BattleActionOrderIndicator currentActor={commandActor} viewModel={viewModel} />

      <section aria-label="敵パーティ" className={`${styles.party} ${styles.enemyParty}`}>
        {viewModel.enemyCombatants.map((combatant) => (
          <BattleCombatant
            actionBadge={combatant.reservedActionLabel ?? undefined}
            actorVisualState={getActorVisualState(combatant, commandActor)}
            combatant={combatant}
            damageNumber={activeDamageNumber}
            healNumber={activeHealNumber}
            isCameraFocused={activeCameraCombatant?.instanceId === combatant.instanceId}
            isPresentedActor={activeAdvancedActorId === combatant.instanceId}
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

      <section aria-label="味方パーティ" className={`${styles.party} ${styles.playerParty}`}>
        {viewModel.playerCombatants.map((combatant) => (
          <BattleCombatant
            actionBadge={combatant.reservedActionLabel ?? undefined}
            actorVisualState={getActorVisualState(combatant, commandActor)}
            combatant={combatant}
            damageNumber={activeDamageNumber}
            healNumber={activeHealNumber}
            isCameraFocused={activeCameraCombatant?.instanceId === combatant.instanceId}
            isPresentedActor={activeAdvancedActorId === combatant.instanceId}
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
