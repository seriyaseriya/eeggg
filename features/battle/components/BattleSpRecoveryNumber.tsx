import styles from "./BattleScreen.module.css";

export const BattleSpRecoveryNumber = ({ value }: { value: number }) => (
  <span aria-hidden="true" className={styles.spRecoveryNumber}>
    {value}
  </span>
);
