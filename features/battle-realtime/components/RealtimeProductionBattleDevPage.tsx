"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  DEFAULT_BATTLE_PRESENTATION_TOKENS,
  RealtimeProductionBattleScreen,
  type BattlePresentationPreviewLogDensity,
  type BattlePresentationPreviewState,
  type BattlePresentationTokens,
} from "@/features/battle-realtime/components/RealtimeProductionBattleScreen";
import { realtimeBattleBackgroundIds } from "@/features/battle-realtime/logic/realtimeBattleBackground";
import { createDevRealtimeProductionBattleInput } from "@/features/battle-realtime/logic/realtimeProductionAdapter";
import { getBattleBackgroundDefinition, type BattleBackgroundId } from "@/features/battle/data/battleBackgroundDefinitions";
import styles from "./RealtimeProductionBattleScreen.module.css";

type DevScenario = "one-vs-one" | "three-vs-one" | "three-vs-three" | "passive-heavy";

export const RealtimeProductionBattleDevPage = () => {
  const [scenario, setScenario] = useState<DevScenario>("three-vs-three");
  const [backgroundId, setBackgroundId] = useState<BattleBackgroundId>("area-1-grassland");
  const [previewLogDensity, setPreviewLogDensity] = useState<BattlePresentationPreviewLogDensity>("normal");
  const [previewState, setPreviewState] = useState<BattlePresentationPreviewState>("normal");
  const [seed, setSeed] = useState(191919);
  const [tokenOverrides, setTokenOverrides] = useState<Partial<BattlePresentationTokens>>({});
  const input = useMemo(() => createDevRealtimeProductionBattleInput(scenario), [scenario]);
  const tokens = { ...DEFAULT_BATTLE_PRESENTATION_TOKENS, ...tokenOverrides };
  const updateToken = (key: keyof BattlePresentationTokens, value: number) => {
    setTokenOverrides((current) => ({ ...current, [key]: value }));
  };

  return (
    <div className={styles.devRoot}>
      <header className={styles.devPanel}>
        <div>
          <h1 className={styles.title}>Realtime Production Battle Preview</h1>
          <div className={styles.subtle}>Background / composition / presentation tokens.</div>
        </div>
        <div className={styles.devControlGrid}>
          <label className={styles.field}>
            Composition
            <select className={styles.select} onChange={(event) => setScenario(event.target.value as DevScenario)} value={scenario}>
              <option value="one-vs-one">1v1</option>
              <option value="three-vs-one">3v1 boss</option>
              <option value="three-vs-three">3v3</option>
              <option value="passive-heavy">Passive 4</option>
            </select>
          </label>
          <label className={styles.field}>
            Background
            <select className={styles.select} onChange={(event) => setBackgroundId(event.target.value as BattleBackgroundId)} value={backgroundId}>
              {realtimeBattleBackgroundIds.map((id) => {
                const definition = getBattleBackgroundDefinition(id);
                return <option key={id} value={id}>{definition.label}</option>;
              })}
            </select>
          </label>
          <label className={styles.field}>
            Seed
            <input className={styles.select} onChange={(event) => setSeed(Number(event.target.value))} type="number" value={seed} />
          </label>
          <label className={styles.field}>
            State sample
            <select className={styles.select} onChange={(event) => setPreviewState(event.target.value as BattlePresentationPreviewState)} value={previewState}>
              <option value="normal">Normal</option>
              <option value="lowHp">Low HP</option>
              <option value="barrier">Barrier</option>
              <option value="temperature">Heat / Cold</option>
              <option value="freeze">Freeze</option>
              <option value="seed">Seed</option>
              <option value="ko">KO</option>
            </select>
          </label>
          <label className={styles.field}>
            Log density
            <select className={styles.select} onChange={(event) => setPreviewLogDensity(event.target.value as BattlePresentationPreviewLogDensity)} value={previewLogDensity}>
              <option value="few">Few</option>
              <option value="normal">Normal</option>
              <option value="many">Many</option>
            </select>
          </label>
          <label className={styles.field}>
            Food scale
            <input className={styles.select} max={240} min={120} onChange={(event) => updateToken("allyFoodSize", Number(event.target.value))} type="range" value={tokens.allyFoodSize} />
          </label>
          <label className={styles.field}>
            Enemy scale
            <input className={styles.select} max={240} min={120} onChange={(event) => updateToken("enemyFoodSize", Number(event.target.value))} type="range" value={tokens.enemyFoodSize} />
          </label>
          <label className={styles.field}>
            HUD width
            <input className={styles.select} max={280} min={170} onChange={(event) => updateToken("hudWidth", Number(event.target.value))} type="range" value={tokens.hudWidth} />
          </label>
          <label className={styles.field}>
            Enemy X
            <input className={styles.select} max={120} min={10} onChange={(event) => updateToken("enemyLaneX", Number(event.target.value))} type="range" value={tokens.enemyLaneX} />
          </label>
          <label className={styles.field}>
            Ally X
            <input className={styles.select} max={120} min={10} onChange={(event) => updateToken("allyLaneX", Number(event.target.value))} type="range" value={tokens.allyLaneX} />
          </label>
          <label className={styles.field}>
            Vertical gap
            <input className={styles.select} max={44} min={4} onChange={(event) => {
              updateToken("allyVerticalGap", Number(event.target.value));
              updateToken("enemyVerticalGap", Number(event.target.value));
            }} type="range" value={tokens.allyVerticalGap} />
          </label>
          <label className={styles.field}>
            HUD distance
            <input className={styles.select} max={34} min={4} onChange={(event) => updateToken("hudFoodDistance", Number(event.target.value))} type="range" value={tokens.hudFoodDistance} />
          </label>
          <label className={styles.field}>
            Skill toast Y
            <input className={styles.select} max={68} min={34} onChange={(event) => updateToken("centerSkillToastY", Number(event.target.value))} type="range" value={tokens.centerSkillToastY} />
          </label>
          <label className={styles.field}>
            Skill toast width
            <input className={styles.select} max={520} min={240} onChange={(event) => updateToken("centerSkillToastWidth", Number(event.target.value))} type="range" value={tokens.centerSkillToastWidth} />
          </label>
          <label className={styles.field}>
            Background dim
            <input className={styles.select} max={0.36} min={0} onChange={(event) => updateToken("backgroundDim", Number(event.target.value))} step={0.02} type="range" value={tokens.backgroundDim} />
          </label>
          <Link className={styles.button} href="/dev/realtime-battle-lab">Battle Lab</Link>
        </div>
      </header>
      <RealtimeProductionBattleScreen
        backgroundId={backgroundId}
        input={input}
        key={`${scenario}-${seed}-${backgroundId}`}
        presentationPreviewLogDensity={previewLogDensity}
        presentationPreviewState={previewState}
        presentationShowBattleLog
        presentationTokenOverrides={tokenOverrides}
        rewardDefinition={{ partyExperience: 120, earnedFe: 60 }}
        seed={seed}
      />
    </div>
  );
};
