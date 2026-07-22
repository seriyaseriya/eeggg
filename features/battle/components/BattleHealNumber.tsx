import styles from "./BattleScreen.module.css";

export const BattleHealNumber = ({ value }: { value: number }) => (
  <span aria-hidden="true" className={styles.healNumber}>
    {value}
  </span>
);
