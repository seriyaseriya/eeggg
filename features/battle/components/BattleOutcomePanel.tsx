import type { BattleDefeatPenaltyViewModel } from "@/features/battle/types";
import styles from "./BattleScreen.module.css";

export type BattleOutcome = "victory" | "defeat";

export const BattleOutcomePanel = ({
  defeatPenaltyViewModel = null,
  errorMessage = null,
  isSaving = false,
  outcome,
  onContinue,
  onShowResult,
}: {
  defeatPenaltyViewModel?: BattleDefeatPenaltyViewModel | null;
  errorMessage?: string | null;
  isSaving?: boolean;
  outcome: BattleOutcome;
  onContinue?: () => void;
  onShowResult?: () => void;
}) => (
  <section aria-label={outcome === "victory" ? "勝利" : "敗北"} className={styles.outcomePanel}>
    <div className={styles.outcomeBoard} data-outcome={outcome}>
      <p className={styles.outcomeKicker}>{outcome === "victory" ? "BATTLE WON" : "BATTLE FINISHED"}</p>
      <h2 className={styles.outcomeTitle}>
        {outcome === "victory" ? "ぼくらの勝ち！" : "勝負には負けてしまった…"}
      </h2>
      <p className={styles.outcomeText}>
        {outcome === "victory"
          ? "料理たちは胸を張って、次の冒険へ進めそうです。"
          : "ひと呼吸おいて、また挑みましょう。"}
      </p>
      {outcome === "defeat" && defeatPenaltyViewModel ? (
        <dl className={styles.resultList}>
          <div className={styles.resultRow}>
            <dt>{defeatPenaltyViewModel.lostFe.label}</dt>
            <dd>{defeatPenaltyViewModel.lostFe.displayValue}</dd>
          </div>
        </dl>
      ) : null}
      {errorMessage ? <p className={styles.resultError}>{errorMessage}</p> : null}
      {outcome === "victory" && onShowResult ? (
        <button className={styles.outcomeButton} onClick={onShowResult} type="button">
          リザルトを見る
        </button>
      ) : null}
      {outcome === "defeat" && onContinue ? (
        <button className={styles.outcomeButton} disabled={isSaving} onClick={onContinue} type="button">
          つぎへ
        </button>
      ) : null}
    </div>
  </section>
);
