import type { BattleLogViewModelEntry, BattleLogViewModelToken } from "@/features/battle/types";
import styles from "./BattleScreen.module.css";

const tokenClassName = (token: BattleLogViewModelToken) => {
  if (token.type === "combatant-name") return styles.logCombatantName;
  if (token.type === "move-name") return styles.logMoveName;
  if (token.type === "value") return styles.logValue;
  if (token.type === "emphasis") {
    return `${styles.logEmphasis} ${styles[`logEmphasis${token.emphasis}`]}`;
  }

  return styles.logText;
};

const BattleLogToken = ({ token }: { token: BattleLogViewModelToken }) => (
  <span
    className={tokenClassName(token)}
    data-emphasis={token.type === "emphasis" ? token.emphasis : undefined}
    data-token-type={token.type}
  >
    {token.text}
  </span>
);

const BattleLogLine = ({
  log,
  isNewest,
  age,
}: {
  log: BattleLogViewModelEntry;
  isNewest: boolean;
  age: number;
}) => (
  <p
    aria-label={log.plainText}
    className={`${styles.logLine} ${isNewest ? styles.logNewest : styles.logOlder}`}
    data-log-age={age}
  >
    {log.tokens.map((token, index) => (
      <BattleLogToken key={index} token={token} />
    ))}
  </p>
);

export const BattleLogPanel = ({
  canAdvance,
  logs,
  onAdvance,
}: {
  canAdvance: boolean;
  logs: readonly BattleLogViewModelEntry[];
  onAdvance: () => void;
}) => {
  if (logs.length === 0 && !canAdvance) return null;

  return (
    <section aria-label="バトルログ" className={styles.logPanel}>
      {logs.map((log, index) => (
        <BattleLogLine
          age={logs.length - index - 1}
          isNewest={index === logs.length - 1}
          key={log.key}
          log={log}
        />
      ))}
      {canAdvance ? (
        <button
          className={styles.logNextButton}
          onClick={(event) => {
            event.stopPropagation();
            onAdvance();
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === " ") {
              event.stopPropagation();
            }
          }}
          type="button"
        >
          つぎへ
        </button>
      ) : null}
    </section>
  );
};
