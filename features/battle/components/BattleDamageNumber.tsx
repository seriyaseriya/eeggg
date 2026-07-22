import styles from "./BattleScreen.module.css";

export const BattleDamageNumber = ({ value }: { value: number }) => (
  <span aria-hidden="true" className={styles.damageNumber}>
    {value}
  </span>
);
