import type { BattleRewardViewModel } from "@/features/battle/types";
import styles from "./BattleScreen.module.css";

export type BattleResultPanelProps = {
  errorMessage?: string | null;
  isSaving?: boolean;
  onContinue?: () => void;
  rewardViewModel: BattleRewardViewModel;
};

const statRows = [
  { key: "hp", label: "HP" },
  { key: "attack", label: "攻撃" },
  { key: "defense", label: "防御" },
  { key: "sp", label: "SP" },
] as const;

export const BattleResultPanel = ({
  errorMessage = null,
  isSaving = false,
  onContinue,
  rewardViewModel,
}: BattleResultPanelProps) => (
  <section aria-label="バトルリザルト" className={styles.resultPanel}>
    <div className={styles.resultBoard}>
      <p className={styles.outcomeKicker}>BATTLE RESULT</p>
      <h2 className={styles.outcomeTitle}>今日の記録</h2>
      <dl className={styles.resultList}>
        <div className={styles.resultRow}>
          <dt>{rewardViewModel.experience.label}</dt>
          <dd>{rewardViewModel.experience.displayValue}</dd>
        </div>
        <div className={styles.resultRow}>
          <dt>{rewardViewModel.fe.label}</dt>
          <dd>{rewardViewModel.fe.displayValue}</dd>
        </div>
      </dl>
      {rewardViewModel.growthResults.length > 0 ? (
        <div className={styles.resultGrowthList}>
          {rewardViewModel.growthResults.map((growthResult) => {
            const visibleStatRows = statRows.filter(
              (row) => growthResult.statIncreases[row.key] > 0,
            );

            return (
              <article className={styles.resultGrowthCard} key={growthResult.instanceId}>
                <h3 className={styles.resultGrowthName}>{growthResult.foodName}</h3>
                <dl className={styles.resultGrowthRows}>
                  <div className={styles.resultGrowthRow}>
                    <dt>{growthResult.experienceGained.label}</dt>
                    <dd>{growthResult.experienceGained.displayValue}</dd>
                  </div>
                  {growthResult.level.leveledUp && growthResult.level.displayValue ? (
                    <div className={styles.resultGrowthRow}>
                      <dt>Lv</dt>
                      <dd>{growthResult.level.displayValue}</dd>
                    </div>
                  ) : null}
                  {visibleStatRows.map((row) => (
                    <div className={styles.resultGrowthRow} key={row.key}>
                      <dt>{row.label}</dt>
                      <dd>+{growthResult.statIncreases[row.key]}</dd>
                    </div>
                  ))}
                </dl>
                {growthResult.learnedMoveNames.length > 0 ? (
                  <ul className={styles.resultLearnedMoveList}>
                    {growthResult.learnedMoveNames.map((moveName) => (
                      <li key={moveName}>「{moveName}」を覚えた！</li>
                    ))}
                  </ul>
                ) : null}
              </article>
            );
          })}
        </div>
      ) : null}
      {errorMessage ? <p className={styles.resultError}>{errorMessage}</p> : null}
      {onContinue ? (
        <button className={styles.outcomeButton} disabled={isSaving} onClick={onContinue} type="button">
          つぎへ
        </button>
      ) : null}
    </div>
  </section>
);
