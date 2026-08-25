# タマゴゥ！ Unique Skill Master

**Document:** `UNIQUE_SKILL_MASTER.md`  
**Version:** 1.0  
**Status:** 正式Master / 監査後修正版  
**Scope:** Unique Skill 135件 / Food 123体  

---

# 1. 設計原則

- Unique Skillは「そのFoodを採用する理由そのもの」とする。
- 黄金ランクを除き、Unique Skillは原則 **高Lv習得**。入手難易度が高いため、基本ランクFoodのUniqueでも高い完成度を持たせる。
- **基本・人気・高級ランクのUniqueに完全な上位互換を作らない。** 終盤でも条件・編成・敵・Build次第で基本ランクUniqueが採用候補になることを必須とする。
- 高級ランクは単体完成度を上げるが、特定条件でのみ最強候補になる専門特化を積極採用する。
- 黄金ランクのみ完全上位互換・複数Mechanic統合・Rule Change・効果盛り盛りを許容する。
- Leader / Party Synergyを重視し、同系統Party・混成Party・役割連携・他Food Triggerを幅広く用意する。
- Commonで薄かった Counter / Evasion、On-SP-Spend、Barrier Break、SP使い切り、純粋RegenをUniqueで補完する。

## 1.1 Skill種別比

- 技：**81件**
- 恩恵：**54件**
- **技60% / 恩恵40%**

## 1.2 ランク別Skill件数

| Foodランク | Unique Skill件数 | 習得 |
|---|---:|---|
| 基本 | 31 | 高Lv |
| 人気 | 53 | 高Lv |
| 高級 | 27 | 高Lv |
| 黄金 | 18 | 各Food Lv1 + 高Lv |
| 黄金上層 | 6 | 各Food Lv1 + 高Lv |
| **合計** | **135** |  |

---

# 2. Unique共通Engine Rule

## 2.1 partyAura / ownerEffect / ownerTrigger

- Unique恩恵は必要に応じて `partyAura` / `ownerEffect` / `ownerTrigger` / `ruleOverride` にEffect Nodeを分離する。
- **同一Unique Skill ID由来の `partyAura` はParty内で重複しない。** 1つだけ有効。
- 異なるUnique Leader / partyAura同士は通常どおり重複可能。
- 同一SkillのownerEffect / ownerTriggerは各装備者ごとに独立して有効。

## 2.2 ruleOverride

- 同種Ruleについて **最も強い1つのみ有効**。Temperature Shock threshold低下やSeed最大Stack拡張を複数重ねない。

## 2.3 Effect Chain / 0秒Loop Guard

- 各Root Actionに `effectChainId` を付与。
- Secondary Eventの因果祖先に同じPassive instanceが存在する場合、その枝では同Passiveを再発火させない。
- 別Hit / 別Branchからの正常なTriggerは許可。
- Safety Guard：Effect chain depth 32、1 Root ActionあたりSecondary Event 512件。

## 2.4 Repeat

- RepeatMoveはSecondary execution。追加SP/Gauge cycle消費なし、Skill使用回数・usageScalingに数えず、Repeat生成元を再Triggerしない。
- Repeat内のHit / Heal / Debuff / Heat / Seed等は通常Eventを発生し、他Passiveは反応可能。

## 2.5 Heal / Overheal / Drain

- Healは `rawHealAmount` / `actualHeal` / `overheal` に分離。
- Drainは `drainPotential` / `actualHeal` / `overheal` に分離。
- 「実回復した時」はactualHeal>0のみ。Overheal専用Triggerはoverhealを参照。

## 2.6 SP Spend

- On-SP-Spendはbase costではなく `actualSpSpent` を参照。SP Cost最低0。
- `レンチン大爆発！` は `spCostMode=allCurrent` でSP Cost Reduction対象外。

## 2.7 Barrier Event

- `barrierBreak`：敵Damage / 敵EffectによりBarrierが0になる。
- `barrierSpend`：自身Skill CostとしてBarrierを消費。Barrier Break Trigger対象外。
- `barrierDestroy`：敵Skillによる直接破壊。0になった場合はBarrier Break扱い。

## 2.8 Seed Harvest Snapshot

- Harvest開始時に消費対象SeedをSnapshot。処理中に再付与されたSeedは同じHarvestでは消費せず、次回以降へ残す。

## 2.9 Gauge再Ready / Action

- 技使用時は技Gaugeを0%へReset後、使用後Gauge増加を適用。
- 同一timestampで再Readyした場合は元からReadyだったCombatantの後ろへ追加。同じGaugeは1timestampにつき再Ready1回まで。
- 通常攻撃Action数とHit数は別カウント。
- SP / Target / HP / 気絶 / Stack / cooldown / Auto-use条件はAction Set処理直前に再評価。

## 2.10 Revive / Defeat処理順

1. Damage処理  
2. HP0以下判定  
3. Death Prevention判定  
4. 防げなければ気絶  
5. On-Faint Trigger  
6. Immediate Revive Trigger  
7. Action Set終了  
8. 勝敗判定  
9. 本来敗北ならDefeat Interception  
10. それもなければ敗北確定

- ReviveはBattle-start eventではない。開始時恩恵や開始時Gauge randomは復活時に再発動しない。
- Battle中持続しているpartyAuraは復活後も通常どおり適用。

## 2.11 Food系統なし

- キングオブフード / ニンゲン等の「なし」はSpecific系統条件には該当しない。
- Diversity条件では `none` を1つの特殊系統として数える。

---

# 3. Unique Skill Master

## 3.1 基本

| Food ID | Food | 系統 | 習得 | Skill | 種別 | 大分類 | SP | 命中 | Target / Auto-use | Realtime Effect |
|---:|---|---|---|---|---|---|---:|---:|---|---|
| 001 | **ぱん** | パン | 高Lv | **今まで食ったパンの枚数を覚えているのか？** | 恩恵 | Barrier Break / Leader | — | — | Battle開始時 | 味方のパン系統の最大HP+15%。味方のBarrierがBreakするたび「パンの枚数」+1。3枚ごとにBarrier/最大HP比が最も低い生存味方へ最大HP10%Barrier。枚数はBattle中蓄積・上限なし。 |
| 002 | **食パン** | パン | 高Lv | **２枚目イケメン** | 恩恵 | Barrier・防御 / Leader | — | — | Battle開始時 | Battle開始時、味方全員に最大HP12%Barrier。各味方について、そのBattleで最初にBarrier Breakされた1回だけ、BreakしたBarrier量の60%を即時再展開。パン系統なら100%再展開。 |
| 003 | **トースト** | パン | 高Lv | **こんがりアタック** | 技 | Heat / Barrier Break | 9 | 95% | Barrierを持つ敵を優先 | 2.40倍Damage + Heat 2。Targetの最大HP20%分までBarrierを直接焼却。この焼却はDefense・Damage Reduction・Barrier Damage倍率の影響を受けない。実際に焼却したBarrier量の50%相当を追加Damage。 |
| 011 | **白ご飯** | ご飯 | 高Lv | **日本の米は世界一** | 恩恵 | 通常攻撃 / Leader | — | — | Battle開始時 | 味方全員の通常攻撃Damage+6%。ご飯系統はさらに+12%。味方全体で通常攻撃15Actionごとに味方全員のSPを最大SP5%回復。 |
| 012 | **酢飯** | ご飯 | 高Lv | **うちわウィンド** | 技 | Evasion / Debuff | 10 | 95% / Target | 敵全体 | 敵全体へ0.80倍Damage + 10秒Accuracy-15% + 10秒通常攻撃CT+0.08秒。味方全体へ10秒Evasion+10%。効果中に味方が回避成功すると、その味方の通常攻撃Gauge/技Gaugeを各+5%。 |
| 013 | **チャーハン** | ご飯 | 高Lv | **業火の中華鍋** | 技 | Heat / On-SP-Spend | 11 | 90% / Target | 敵全体 | 敵全体へ1.40倍Damage + Heat 2。使用後10秒間、味方が技でSPを消費するたび、そのSkillが狙った敵へチャーハンから0.25倍必中Secondary Damage + Heat 1。敵Targetを持たないSkillならランダム敵。Trigger ICD0.5秒。 |
| 025 | **うどん** | 麺 | 高Lv | **格さんうどん** | 技 | SP使い切り / Drain | 9 | 100% | ランダムな生存敵 | 2.40倍Damage + 50%Drain。このSkillのactualSpSpentによって自身SPがちょうど0になった場合、4.00倍Damage + 100%Drainへ変化し、使用後最大SP10%回復。 |
| 026 | **ラーメン** | 麺 | 高Lv | **秘伝のスープ** | 恩恵 | On-SP-Spend / Regen / Party Engine | — | — | Battle開始時 | 味方全員のactualSpSpentを累計し、累計15SP消費ごとにHP割合最低の生存味方へ5秒「秘伝のスープ」（1秒ごと最大HP4%回復）。最後のSPを麺系統が消費した場合、Regen対象のSPを最大SP5%追加回復。 |
| 027 | **パスタ** | 麺 | 高Lv | **アルデンテ** | 技 | Counter / 防御 | 8 | 100% | 自身 | 10秒Damage Reduction+18%、Defense+12%。効果中に敵からDamageを受けるたび攻撃者へ0.60倍必中Counter（ICD0.8秒）。自身にBarrierがある状態ならCounter 0.90倍。 |
| 036 | **鶏肉** | 肉 | 高Lv | **良かったこの距離で～** | 技 | Interrupt / Gauge Control | 8 | 95% | 現在の技Gaugeが最も高い敵 | 2.30倍Damage。Targetの技Gauge80%以上なら3.50倍Damage + Targetの通常攻撃Gauge-25% + 技Gauge-25%。技Gauge80%以上の敵を強く優先。 |
| 037 | **豚肉** | 肉 | 高Lv | **ポークチョップ** | 恩恵 | Barrier Break / Leader | — | — | Battle開始時 | 味方全員が敵Barrierへ与えるDamage+15%。肉系統は+25%。味方が敵BarrierをBreakすると、Breakさせた味方のSP+2 + 8秒Damage+10%。 |
| 038 | **牛肉** | 肉 | 高Lv | **猛牛突進** | 技 | Risk / Low HP | 10 | 90% | HP割合が最も高い敵 | 3.20倍Damage + Defense Ignore25%。使用後自身は最大HP10%を失う（1HP未満にならない）。自身HP50%以下なら4.50倍、HP25%以下ならDefense Ignore50%。 |
| 049 | **おさかな** | 魚介 | 高Lv | **魚心あれば水心** | 技 | 回復 / Link | 9 | 100% | 自身以外でHP割合が最も低い味方 | 自身とTargetを各最大HP20%回復し、10秒「水心」でLink。片方がHP回復を受けるとactualHealの30%をもう片方にも回復。Overhealはコピーしない。 |
| 050 | **貝** | 魚介 | 高Lv | **パールショット** | 技 | Barrier Break / Barrier Steal | 9 | 95% | Barrierを持つ敵を優先 | 2.20倍Damage + Defense Ignore20%。TargetのBarrierを最大HP25%分まで直接破壊し、実際に破壊したBarrier量の50%をBarrier/最大HP比が最も低い味方のBarrierとして奪取。 |
| 051 | **エビ** | 魚介 | 高Lv | **エビ反り** | 恩恵 | Evasion / Counter / Leader | — | — | Battle開始時 | partyAura：魚介系統の味方Evasion+6%。ownerEffect：自身さらにEvasion+6%。ownerTrigger：自身が回避すると攻撃者へ1.00倍Counter + 技Gauge+15%。他の味方が回避すると自身技Gauge+4%。各Trigger ICD1秒。 |
| 064 | **やさい** | 野菜 | 高Lv | **大猿化** | 技 | Transformation / Seed | 10 | 100% | 自身 | 12秒Damage+20%、Defense+15%、通常攻撃Damage+20%。通常攻撃命中時TargetへSeed 1。効果終了時、自身最大HP15%を失う（1HP未満にならない）。 |
| 065 | **トマト** | 野菜 | 高Lv | **リコピンパワー** | 恩恵 | 純粋Regen / Leader | — | — | Battle開始時 | 味方全員は5秒間Damageを受けていない状態になると1秒ごとに最大HP2%回復するRegenを開始。Damageを受けると停止し、再び5秒無被Damageで再開。野菜系統は3%/秒。 |
| 066 | **ニンニク** | 野菜 | 高Lv | **にんにくマシマシ** | 技 | On-SP-Spend / Burst Preparation | 9 | 100% | 自身 | 10秒Damage+15%。効果中、自身以外の味方がactualSpSpent>0になるたび「マシマシ」+1（最大5）。次に自身が敵へDamageを与える技を使用した時、1StackにつきそのSkill Damage+12%して全消費。 |
| 067 | **キノコ** | 野菜 | 高Lv | **ベニテングショット** | 技 | Random Debuff / Debuff Payoff | 8 | 95% | Debuff種類が最も少ない敵を優先 | 1.80倍Damage。Attack-15%/10秒、Defense-15%/10秒、Accuracy-18%/10秒、1.50倍必中追加Damageから異なる2つをランダム発動。発動前からTargetにDebuff3種類以上ならさらに0.80倍追加Damage。 |
| 068 | **オリーブ** | 野菜 | 高Lv | **オイルスプラッシュ** | 恩恵 | Evasion / Mixed Party Leader | — | — | Battle開始時 | partyAura：Party内の異なる料理系統1種類につき味方全員Evasion+2%、最大3種類=+6%。ownerTrigger：味方が回避成功すると、その味方へ6秒Damage+6%。同Skill再発動はduration延長。 |
| 069 | **ハーブ** | 野菜 | 高Lv | **おハーブですわ～** | 恩恵 | 純粋Regen / Party Leader | — | — | Battle開始時 | 味方全員は常時1秒ごとに最大HP1.2%回復。野菜系統は2.0%/秒。このRegenは他Regenと併存可能。 |
| 082 | **牛乳** | 乳製品 | 高Lv | **ミルクごくごく** | 技 | 純粋Regen / 自己維持 | 8 | 100% | 自身 / HP75%以下 | 即時最大HP25%回復 + 6秒間1秒ごと最大HP5%Regen + 同期間Damage Reduction+10%。 |
| 083 | **バター** | 乳製品 | 高Lv | **butterダンス** | 恩恵 | Evasion / SP / Counter Engine | — | — | Battle開始時 | 自身Evasion+10%。回避成功時SP+3 + 技Gauge+12%。回避した攻撃が技だった場合、攻撃者へ0.80倍Counter。Trigger ICD0.8秒。 |
| 084 | **チーズ** | 乳製品 | 高Lv | **チー牛のいかり** | 技 | Low HP Finisher | 9 | 90% | ランダムな生存敵 | 自身HP50%超：2.60倍、25～50%：3.80倍、25%以下：5.00倍。HP25%以下ではTargetのDamage Reductionを20%分無視。 |
| 085 | **生クリーム** | 乳製品 | 高Lv | **意外とぬるい** | 技 | Debuff / Anti-Heal / Dispel | 11 | 90% / Target | 敵全体 | 敵全体へ0.80倍Damage。各TargetからHeal/Regen/Defense系の一時Buffを1つ解除し、10秒Attack-10%、Defense-10%、Heal量-30%。さらに現在のRegen残りdurationを50%短縮。解除対象は一時Buffのみ。 |
| 095 | **タマゴ** | タマゴ | 高Lv | **レンチン大爆発！** | 技 | SP使い切り / Heat / Heavy | allCurrent | 90% / Target | 敵全体 / 現在SP8以上 | spCostMode=allCurrent。SP Cost Reductionの対象外で、発動時の現在SPをすべて消費。敵全体へ1.20倍 + actualSpSpent×0.10倍Damage + Heat 2。使用後自身は最大HP15%Damage（1HP未満にならない）。 |
| 096 | **目玉焼き** | タマゴ | 高Lv | **味付け戦争** | 技 | Random Mode / Party Synergy | 10 | 95% / Target | 敵全体 | 基本1.80倍Damage。醤油：Defense-15%/10秒、塩：2.80倍Damage、ソース：Attack-15%/10秒のいずれか。Partyにご飯がいれば醤油Weight、肉がいればソースWeight、タマゴがもう1体いれば塩Weight上昇。 |
| 097 | **ゆで卵** | タマゴ | 高Lv | **美肌のススメ** | 技 | Cleanse / Recovery | 9 | 100% | Debuff数が最も多い味方を優先 | 最大HP30%回復 + Debuffすべて解除 + 最大HP10%Barrier。解除したDebuff1種類につきTarget技Gauge+6%、最大30%。Debuffを持つ味方がいる場合に強く優先。 |
| 109 | **ゼリー** | スイーツ | 高Lv | **ぷるぷるバリア** | 恩恵 | Barrier Break / Party Defense | — | — | Battle開始時 | 味方のBarrierがBreakされた時、0.5秒後にそのBreakで失ったBarrier量の25%を再Barrier化。TargetごとICD8秒。Barrier BreakによってTargetが気絶した場合は発動しない。 |
| 110 | **チョコレート** | スイーツ | 高Lv | **カカオエフェクト** | 技 | On-SP-Spend / SP Support | 6 | 100% | 現在SPが最も高い味方を優先 | 10秒Damage+10%。Targetが技でSPを消費した時、actualSpSpentの30%を即時還元。 |
| 111 | **フルーツ盛り合わせ** | スイーツ | 高Lv | **フルーツバスケット** | 恩恵 | Mixed Party Leader / 回復 | — | — | Battle開始時 | Party内の異なる料理系統1種類につき味方全員最大HP+4%、Heal Received+4%、最大3種類=各+12%。3種類すべて異なる場合、10秒ごとにHP割合最低の味方を最大HP5%回復しDebuff1つ解除。 |

## 3.2 人気

| Food ID | Food | 系統 | 習得 | Skill | 種別 | 大分類 | SP | 命中 | Target / Auto-use | Realtime Effect |
|---:|---|---|---|---|---|---|---:|---:|---|---|
| 004 | **フィッシュバーガー** | パン | 高Lv | **スケソウダラショット！** | 技 | Cold / Barrier | 10 | 95% | Cold状態の敵を優先 | 2.40倍Damage + Cold 2。発動前からTargetがCold状態なら、Barrier/最大HP比が最も低い味方へ最大HP12%Barrier。 |
| 005 | **チョコドーナツ** | パン | 高Lv | **ドーナツホール** | 恩恵 | Barrier Break / Overheal | — | — | Battle開始時 | 味方のBarrierがBreakされた時、その味方へ6秒Heal Received+15%、Overheal Event量+25%。その期間中にOverhealが発生すると技Gauge+10%。TargetごとICD6秒。 |
| 006 | **ピザ** | パン | 高Lv | **ピッツァ・マルゲリータ** | 技 | Heat / Heal / Buff | 11 | 95% | ランダムな生存敵 | 敵へ2.20倍Damage + Heat 1。同時にHP割合最低の味方へ最大HP15%回復 + 8秒Defense+10%。回復Targetが野菜または乳製品なら技Gauge+10%。 |
| 007 | **ハンバーガー** | パン | 高Lv | **バーガーキングダム** | 恩恵 | Mixed Leader | — | — | Battle開始時 | partyAura：パン系統最大HP+12%、肉系統Damage+10%。Partyにパンと肉が両方存在する場合、味方全員通常攻撃Damage+8%、Barrier獲得量+8%。自身はパンとして判定。 |
| 014 | **チキンライス** | ご飯 | 高Lv | **プロレスドロップキック！** | 技 | Assist Attack | 10 | 90% | ランダムな生存敵 | 2.50倍Damage。命中時、自身以外でAttackが最も高い生存味方が0.80倍Assist Attack。AssistはSecondary DamageでSP/Gauge消費なし。Assist者が肉またはタマゴなら1.05倍。 |
| 015 | **牛丼** | ご飯 | 高Lv | **つゆだく大波** | 技 | 全体攻撃 / SP | 11 | 90% / Target | 敵全体 | 敵全体へ1.25倍Damage。命中敵1体につき「つゆ」1。使用後、つゆ1につきHP割合最低の味方のSPを最大SP3%回復。 |
| 016 | **回転寿司** | ご飯 | 高Lv | **超速トレイン** | 恩恵 | Party Gauge Engine | — | — | Battle開始時 | 全生存味方がそれぞれ1Action Set以上行うと1周完成。1周ごとに味方全員の通常攻撃Gauge+8%、技Gauge+5%。発動後、各味方の周回フラグをReset。 |
| 017 | **たまご寿司** | ご飯 | 高Lv | **寿司屋の実力は玉子でわかる** | 恩恵 | ご飯＋タマゴ Leader | — | — | Battle開始時 | ご飯系統・タマゴ系統の技Damage+8%、通常攻撃Damage+8%。Partyに両系統が存在する場合、ご飯系統が通常攻撃するとタマゴ系統の技Gauge+2%、タマゴ系統が技使用するとご飯系統の通常攻撃Gauge+5%。Trigger ICD0.5秒。 |
| 018 | **カレー** | ご飯 | 高Lv | **おかわりもいいぞ！** | 技 | Repeat Setup | 8 | 100% | 自身 | 8秒「おかわり」。この期間中に自身が次に使用した別の技1回を45% potencyでRepeatし効果終了。individual CD12秒。Repeatは共通Repeat Ruleに従う。 |
| 019 | **チーズカレー** | ご飯 | 高Lv | **チーズ＆スパイス！** | 恩恵 | Temperature Shock Leader | — | — | Battle開始時 | 味方がTemperature Shockを発生させるたび、HP割合最低の味方を最大HP5%回復、発生者SP+2、8秒Damage+8%。Shock Trigger ICD1秒。Partyに乳製品＋野菜の両方が存在する場合、Temperature付与量を持つ味方全員Damage+5%。 |
| 020 | **カツカレー** | ご飯 | 高Lv | **必勝！勝つカレー** | 技 | Comeback Party Buff | 12 | 100% | 味方全体 / 味方1体以上HP60%以下 | 12秒Damage+15%、Defense+12%、SP回復量+15%。発動時HP40%以下の味方はさらに技Gauge+25%。 |
| 028 | **クリームパスタ** | 麺 | 高Lv | **濃厚クリームシュート** | 技 | Damage / Cold / Heal | 10 | 95% | ランダムな生存敵 | 2.30倍Damage + Cold 1。HP割合最低の味方を最大HP18%回復。Partyに乳製品がいる場合、回復Targetへ最大HP8%Barrierも付与。 |
| 029 | **カルボナーラ** | 麺 | 高Lv | **黒胡椒ボルケーノ** | 技 | Heat / Debuff | 11 | 90% | ランダムな生存敵 | 2.70倍Damage + Heat 2 + 10秒Accuracy-12%。PartyにタマゴがいればHeatさらに+1、乳製品がいればDefense-8%/10秒も追加。 |
| 030 | **豚骨ラーメン** | 麺 | 高Lv | **カタメ濃いめ多め！！！** | 恩恵 | 麺＋肉 Leader | — | — | Battle開始時 | partyAura：麺系統最大SP+12%、肉系統HP吸収量+15%。Partyに両系統が存在する場合、味方がHP吸収でactualHeal>0になるたびその味方SP+1。ICD1秒。 |
| 031 | **ペペロンチーノ** | 麺 | 高Lv | **ぺぺぺぺぺぺぺぺっぺぺえっ** | 恩恵 | On-SP-Spend / Burst | — | — | Battle開始時 | 味方がactualSpSpent>0になるたび自身に「ペペ」1（最大8）。自身が次に攻撃技を使用した時全消費。1Stackにつき0.12倍必中追加Damage + 25%でHeat 1。 |
| 039 | **唐揚げ** | 肉 | 高Lv | **レモンかけといたよ。** | 技 | Cleanse / Risk Support | 8 | 100% | Debuffを持つ味方を優先 | Target HP20%回復 + Debuff2つ解除 + 8秒Damage+12%。ただしTargetがBuff3つ以上なら、最も残りdurationの短い一時Buffを1つ解除してしまう。 |
| 040 | **トンカツ** | 肉 | 高Lv | **ソースボルケーノ** | 技 | Heat / Defense Break | 11 | 90% | Defenseが最も高い敵を優先 | 2.80倍Damage + Heat 2 + 10秒Defense-15%。TargetにBarrierがある場合Barrierへ与えるDamage+50%。 |
| 041 | **合い挽きハンバーグ** | 肉 | 高Lv | **ハンバーーーーーーーーーーーーーーーーーーーグ** | 技 | Charge Heavy | 12 | 90% | ランダムな生存敵 | このSkillが使用可能になってから使われずに技Gauge cycleを消費した回数を「伸ばし」Stackとして保持（最大5）。基本2.60倍 + 1Stackにつき+0.55倍、最大5.35倍。発動後Reset。 |
| 042 | **ハーブチキン** | 肉 | 高Lv | **ハーブの祝福** | 恩恵 | 肉＋野菜 Leader | — | — | Battle開始時 | partyAura：肉系統Heal Received+12%、野菜系統Damage+10%。Partyに肉＋野菜が両方いる場合、味方が新しいBuffを受けた時そのTargetを最大HP3%回復。ICD1秒。 |
| 043 | **バンバンジー** | 肉 | 高Lv | **ユーリンチー！ホイコーロー！バンバンジー！** | 技 | 3Hit Composite | 12 | 90% / Hit | ランダムな生存敵 | 3Hit：①0.90倍 + 命中時自身SP+2、②0.90倍 + Heat 1、③1.20倍 + 8秒Defense-10%。3Hitすべて命中で自身技Gauge+20%。 |
| 044 | **ステーキ** | 肉 | 高Lv | **ウェルダンファイア** | 技 | Heat Finisher | 13 | 85% | Heat 3以上を優先 | 基本3.20倍。TargetのHeatをすべて消費し、1Heatにつき+0.45倍。Heat5なら5.45倍。Heat5を完全消費した場合、自身へ10秒Damage+15%。 |
| 045 | **デミグラスハンバーグ** | 肉 | 高Lv | **肉汁デミグラスボンバー** | 恩恵 | Damage Taken / Charge Engine | — | — | Battle開始時 | 自身がDamageを受けるたび「肉汁」1（最大6）。自身が次に攻撃技を使用した時全消費。1肉汁につきSkill Damage+5%、HP Drain+4%。 |
| 052 | **エビのアヒージョ** | 魚介 | 高Lv | **エビージョ** | 技 | Heat / Evasion Counter | 10 | 95% | ランダムな生存敵 | 2.20倍Damage + Heat 1。使用後8秒Evasion+10%。回避成功時、攻撃者へ0.75倍必中Counter + Heat 1。ICD1秒。 |
| 053 | **クラムチャウダー** | 魚介 | 高Lv | **あったかチャウダー** | 恩恵 | Emergency Regen | — | — | Battle開始時 | 味方がHP50%未満になった時、その味方へ5秒間1秒ごと最大HP4%Regen。TargetごとICD10秒。乳製品または魚介系統なら5%/秒。 |
| 054 | **カニ** | 魚介 | 高Lv | **カニ食べ行こう！** | 技 | Party Gauge | 11 | 100% | 味方全体 | 全生存味方の通常攻撃Gauge+45%。魚介系統はさらに技Gauge+15%。Gauge再Ready Ruleに従う。 |
| 055 | **海鮮スープ** | 魚介 | 高Lv | **濃厚魚介エキス** | 恩恵 | Seafood Leader | — | — | Battle開始時 | partyAura：魚介系統最大SP+10%、Temperature付与を持つSkillのDamage+10%。魚介以外はSP回復量+8%。魚介がTemperatureを実際に変化させるたびHP割合最低の味方を最大HP2%回復。ICD1秒。 |
| 056 | **白身魚のキッシュ** | 魚介 | 高Lv | **白身包囲網** | 技 | AoE Control / Barrier | 12 | 90% / Target | 敵全体 | 敵全体へ1.10倍Damage + Cold 1 + 技Gauge-12%。命中敵1体につきBarrier/最大HP比最低の味方へ最大HP4%Barrier。 |
| 057 | **ガンバス・アル・アヒージョ** | 魚介 | 高Lv | **ガンバス・アル・アヒージョ** | 技 | Heat MultiHit / SP | 12 | 90% / Hit | Heatが最も高い敵を優先 | 0.70倍×4Hit。各命中Hit30%でHeat 1。4Hitすべて命中で自身SP+4。発動前TargetがHeat5なら最終Hitのみ1.30倍。 |
| 058 | **カレイの煮付け** | 魚介 | 高Lv | **カレイなる町長** | 恩恵 | Party Leader | — | — | Battle開始時 | partyAura：味方全員Max HP+8%、Heal Received+8%。自身と異なる料理系統の味方はDamage+6%。Party3体すべて異系統なら自身もDamage+12%。 |
| 059 | **フカヒレスープ** | 魚介 | 高Lv | **とろみの極み** | 技 | Slow / Cold Payoff | 11 | 90% / Target | 敵全体 | 10秒通常攻撃CT+0.10秒、技CT+0.20秒。Cold状態TargetはさらにEvasion-10%。Freeze中TargetはDamageなしで現在Freeze duration+0.3秒（Boss Control倍率適用）。 |
| 070 | **筑前煮** | 野菜 | 高Lv | **筑前魂** | 恩恵 | Cooperative Sustain | — | — | Battle開始時 | 味方が自分以外の味方をHeal/Barrier/Buffのいずれかで支援した時、支援側と被支援側の両方へ6秒Defense+6%。両者の料理系統が異なる場合、両者HPを最大HP2%回復。ICD1秒。 |
| 071 | **フィッシュアンドチップス** | 野菜 | 高Lv | **紳士の揚げ物** | 技 | Fish＋Vegetable Hybrid / Shock | 11 | 95% | ランダムな生存敵 | 2.50倍Damage。TargetがHeat側ならCold 2、Cold側ならHeat 2、0ならHeat 1を付与。Temperature Shock発生時、自身へ最大HP12%Barrier。 |
| 072 | **スペシャルスパイス** | 野菜 | 高Lv | **スパイス中毒** | 恩恵 | Heat Party Engine | — | — | Battle開始時 | 味方がHeatを実際に付与するたび自身に「スパイス」1（最大10）。5Stack以上で自身Damage+15%、10Stackで技CT-0.20秒。Heatが10秒間一度も付与されなければ全Stack消失。 |
| 073 | **肉野菜炒め** | 野菜 | 高Lv | **肉も野菜も食え！** | 技 | Mixed Party Buff | 11 | 100% | 味方全体 | 10秒Damage+10%、Defense+10%。Partyに肉がいればDamage+16%、野菜がいればDefense+16%、両方いれば味方全員最大HP10%回復。 |
| 074 | **ポトフ** | 野菜 | 高Lv | **あったかポトフ** | 技 | Heal / Regen | 12 | 100% | 味方全体 / 味方2体以上HP80%未満または1体HP45%未満 | 味方全体最大HP15%即時回復 + 6秒間1秒ごと最大HP3%Regen。対象がCold状態ならColdを1減少。 |
| 075 | **松茸のお吸い物** | 野菜 | 高Lv | **土瓶蒸しの香り** | 恩恵 | Buff Leader | — | — | Battle開始時 | partyAura：味方全員Buff duration+12%。味方が新しいBuffを受けるたび、その味方の技Gauge+4% + 最大HP2%回復。ICD1秒。 |
| 086 | **バターソース** | 乳製品 | 高Lv | **背徳のソース** | 恩恵 | On-SP-Spend | — | — | Battle開始時 | 味方が1回のSkillでactualSpSpent>=10になると、その味方へ最大HP8%Barrier + 8秒Damage+8%。乳製品系統ならさらにSP+2。Trigger ICD1秒。 |
| 087 | **チーズフォンデュ** | 乳製品 | 高Lv | **チーズの沼** | 技 | Control | 11 | 90% / Target | 敵全体 | 敵全体へCold 1 + 10秒通常攻撃CT+0.10秒 + 10秒技CT+0.15秒。発動前Cold3以上の敵はさらに技Gauge-15%。 |
| 088 | **ホタテのバター焼き** | 乳製品 | 高Lv | **ホタテバタースメル** | 恩恵 | Seafood＋Dairy Leader | — | — | Battle開始時 | partyAura：魚介系統Damage+10%、乳製品系統Heal量+12%。Partyに両系統が存在する場合、味方全員がTemperature状態の敵へ与えるDamage+8%。自身は乳製品として判定。 |
| 089 | **チーズダッカルビ** | 乳製品 | 高Lv | **チーズマグマ** | 技 | Heat / Shock | 12 | 90% | Coldが最も深い敵を優先 | 2.80倍Damage + Heat 3。発動前TargetがCold状態ならTemperature Shock Damage+30%。Heat状態だった場合はTemperature timer更新 + 10秒Defense-12%。 |
| 090 | **オランデーズソース** | 乳製品 | 高Lv | **黄金のソース** | 技 | Heal / SP Support | 10 | 100% | HP割合最低の味方 | Target最大HP30%回復 + 10秒Damage+10%。Targetが次にSkillでSPを消費した時、actualSpSpentの40%を即時還元し効果終了。 |
| 098 | **たまごサンド** | タマゴ | 高Lv | **たまごぎっしり** | 恩恵 | Bread＋Egg Leader | — | — | Battle開始時 | partyAura：パン系統Barrier獲得量+12%、タマゴ系統の技Gauge増加Effect+15%。Partyに両系統がいる場合、Barrierを獲得した味方の技Gauge+4%。ICD1秒。 |
| 099 | **TKG** | タマゴ | 高Lv | **TKG！TKG！** | 技 | 通常攻撃 / Rice＋Egg | 9 | 95% / Hit | ランダムな生存敵 | 0.80倍×3Hit。使用後自身通常攻撃Gauge+40%。Partyにご飯系統がいる場合、そのご飯系統全員の通常攻撃Gauge+15%。3Hit全命中時、自身SP+2。 |
| 100 | **ポーチドエッグ** | タマゴ | 高Lv | **ポーチドダイブ** | 技 | Defense Ignore / Overheal | 10 | 95% | Defenseが最も低い敵を優先 | 2.60倍Damage + Defense Ignore30%。自身HP100%なら、このSkillで与えたDamageの15%をOverheal Eventとして直接生成する（実Healを経ない）。 |
| 101 | **ハムエッグ** | タマゴ | 高Lv | **ハムエッグモーニング** | 恩恵 | Breakfast Leader | — | — | Battle開始時 | partyAura：Party内にパンがいれば味方全員最大HP+6%、肉がいればDamage+6%、タマゴがいれば技CT-0.08秒。3系統すべて揃うとBattle開始時に味方全員の通常攻撃Gauge/技Gauge+15%。 |
| 102 | **オムライス** | タマゴ | 高Lv | **おいしくな～れ♡** | 技 | Ally Skill Amplifier | 10 | 100% | 自身以外で技Gaugeが最も高い味方 | Targetへ8秒「おいしくな～れ♡」。Targetが次に使用する技1回のDamage/Heal/Barrier量+30%、Debuff/Buff duration+20%。発動後終了。 |
| 103 | **月見バーガー** | タマゴ | 高Lv | **月が綺麗ですね** | 技 | Control / Barrier | 12 | 90% | 技Gaugeが最も高い敵 | 2.20倍Damage。命中するとTargetの通常攻撃Gauge/技Gaugeを1.0秒完全停止。自身とHP割合最低の味方へ最大HP10%Barrier。BossはControl倍率適用。 |
| 112 | **プリン** | スイーツ | 高Lv | **プリンプルリン** | 技 | Evasion / Heal | 9 | 100% | 自身 | 最大HP20%回復 + 8秒Evasion+15%。回避成功時、自身を最大HP4%回復。ICD1秒。 |
| 113 | **ケーキ** | スイーツ | 高Lv | **ハッピーバースデー！** | 恩恵 | Death Prevention / Party Support | — | — | Battle開始時 | Battle中、各味方につき1回のみ。HPが0になるDamageを受けた時、気絶せずHP1で耐える。その直後、最大HP15%回復 + SP最大値10%回復 + 6秒Damage Reduction+20%。追加HP条件は付けない。 |
| 114 | **パイ** | スイーツ | 高Lv | **π** | 技 | Mathematical Heavy | 10 | 95% | ランダムな生存敵 | 3.14倍Damage。使用後、通常攻撃Gauge+14%、技Gauge+14%。使用後SPが3以下なら追加0.314倍必中Damage。 |
| 115 | **フルーツゼリー** | スイーツ | 高Lv | **ぷるぷるフルーツ** | 恩恵 | Barrier Sustain | — | — | Battle開始時 | 味方のBarrierがDamageを吸収するたび、実際にBarrierが吸収したDamageの15%分HP回復。TargetごとICD0.5秒。Barrier BreakしたHitでも発動。 |
| 116 | **プリンアラモード** | スイーツ | 高Lv | **ア・ラ・モード！** | 技 | Random Support Mode | 11 | 100% | 味方全体 | 以下から異なる2種類をランダム選択：プリン=味方全体HP15%回復、フルーツ=10秒Damage+12%、クリーム=最大HP12%Barrier、チェリー=SP最大値8%回復。 |
| 117 | **チョコケーキ** | スイーツ | 高Lv | **濃厚カカオの誘惑** | 技 | Anti-SP / SP Steal | 10 | 90% | 現在SPが最も高い敵 | 2.00倍Damage。10秒TargetのActive Skill SP Cost+25%。期間中TargetがSPを消費するとactualSpSpentの20%を自身SPとして回復。ICD0.5秒。 |

## 3.3 高級

| Food ID | Food | 系統 | 習得 | Skill | 種別 | 大分類 | SP | 命中 | Target / Auto-use | Realtime Effect |
|---:|---|---|---|---|---|---|---:|---:|---|---|
| 008 | **ピッツァマルゲリータ** | パン | 高Lv | **ナポリの誇り** | 技 | Heat / Party Synergy | 13 | 90% / Target | 敵全体 | 敵全体へ1.60倍Damage + Heat 1。Partyに野菜がいればHeatさらに+1、乳製品がいれば味方全体HP15%回復、野菜＋乳製品の両方がいればさらに敵全体10秒Defense-15% + 味方全体最大HP12%Barrier。 |
| 009 | **クロカンブッシュ** | パン | 高Lv | **シュークリームタワー** | 恩恵 | Barrier Leader / 超蓄積 | — | — | Battle開始時 | partyAura：味方はBarrierが最大HP50%以上ならDamage Reduction+10%、最大HP100%以上ならさらにDamage Reduction+10% + Damage+15%。Barrier Break時、1秒後その味方へ最大HP10%Barrier。TargetごとICD5秒。 |
| 021 | **ビーフシチュー** | ご飯 | 高Lv | **コトコトじっくり** | 恩恵 | Long Battle Snowball | — | — | Battle開始時 | 15秒ごとに味方全員へ「旨味」1Stack、上限なし。1StackにつきBattle終了までDamage+2%、Heal量+2%、Barrier獲得量+2%。Stack獲得時、味方全体HP5%回復。 |
| 022 | **国産和牛肉寿司** | ご飯 | 高Lv | **炙り和牛の極み** | 技 | Anti-Defense / 条件Heavy | 15 | 85% | Defenseが最も高い敵を優先 | 4.00倍Damage + Defense Ignore35%。発動前TargetがHeat状態かつDefense Debuff状態なら6.20倍Damage + Defense Ignore60%。 |
| 023 | **いくら寿司** | ご飯 | 高Lv | **宝石の軍艦** | 技 | Emergency SP Support | 13 | 90% / Target | 敵全体 | 敵全体へ1.20倍Damage。命中敵1体につき味方全員SPを最大SP3%回復。発動時、生存味方全員SP25%以下なら、さらに味方全員SP+25% + 技Gauge+20%。individual CD15秒。 |
| 032 | **太郎系ラーメン** | 麺 | 高Lv | **ニンニク入れますか** | 技 | Risk Buff / High SP | 10 | 100% | 自身 | 10秒Damage+25%、通常攻撃CT-0.15秒、HP吸収量+15%。効果中Active Skill SP Cost+25%。発動時SP80%以上なら技Damage+20%。自身HP40%以下ならHP吸収量さらに+20%。 |
| 033 | **カニのクリームパスタ** | 麺 | 高Lv | **カニクリームの海** | 技 | AoE Drain / Overheal | 13 | 90% / Target | 敵全体 | 敵全体へ1.40倍Damage。与えた総Damageの12%を味方全体へ均等Healとして分配。このHealで発生したOverhealは50%をBarrierへ変換。 |
| 034 | **ポルチーニパスタ** | 麺 | 高Lv | **キングオブフォレスト** | 恩恵 | 麺＋野菜 Engine | — | — | Battle開始時 | 野菜系統がSeedを消費するたび、その味方SP+2。麺系統がSPを回復するたび、HP割合最低の味方を最大HP2%回復。Partyに麺＋野菜が両方いれば、Seed累計5個消費ごとに味方全員技Gauge+10%。 |
| 046 | **シャトーブリアン** | 肉 | 高Lv | **シャトーブリアン** | 技 | Perfect Condition Heavy | 16 | 85% | ランダムな生存敵 | 4.80倍Damage + Defense Ignore30%。発動時HP100%・Debuffなし・SP50%以上をすべて満たすと7.20倍Damage + Defense Ignore50%。 |
| 047 | **北京ダック** | 肉 | 高Lv | **皇帝の晩餐** | 恩恵 | Buff Sharing Leader | — | — | Battle開始時 | 味方が新しいBuffを獲得すると、Buffを持っていない別の生存味方1体へ元Effectの50%効果量・同durationでコピー。コピーBuffはこの恩恵を再Triggerしない。味方全体で異なるBuffを合計5種類以上保持中、味方全員Damage+12%。 |
| 060 | **ロブスターのグリル** | 魚介 | 高Lv | **ロブスターテルミドール** | 技 | Heat / Barrier Break | 15 | 85% | Barrierを持つ敵を強く優先 | 3.80倍Damage + Heat 2 + Barrier Damage+100%。BarrierをBreakした場合、TargetへHeatさらに+2 + 自身技Gauge+30%。 |
| 061 | **サーモンアンクルート** | 魚介 | 高Lv | **サーモン・アン・クルート！** | 恩恵 | 魚介＋パン Leader | — | — | Battle開始時 | partyAura：魚介系統Damage+10%、パン系統Barrier獲得量+15%。魚介系統がBarrierを持つ状態でDamageを受けると攻撃者へ0.40倍必中Counter。そのHitでBarrier Breakなら1.20倍Counter。ICD1秒。 |
| 062 | **ビスク** | 魚介 | 高Lv | **甲殻類濃縮砲** | 技 | Debuff Finisher | 15 | 85% | 異なるDebuff数が最も多い敵 | 3.50倍 + 異なるDebuff1種類につき+0.60倍、最大6種類=7.10倍。Defense Debuffが含まれている場合Defense Ignore30%。 |
| 076 | **マッシュルーム・ペルシャード** | 野菜 | 高Lv | **マッシュルーム・ペルシャード** | 技 | Seed Spread / Debuff | 12 | 90% | Seedが最も多い敵を優先 | 2.30倍Damage + 10秒Defense-12%。TargetがSeed5ならSeedを消費せず、他の全生存敵へSeed 2をコピーし、自身技Gauge+20%。 |
| 077 | **ラタトゥイユ** | 野菜 | 高Lv | **プロヴァンスの風** | 恩恵 | Cleanse / Regen Leader | — | — | Battle開始時 | 味方がDebuffを解除するたび、その味方へ6秒間1秒ごと最大HP3%Regen。一度に2個以上解除なら4%/秒。3個以上解除ならさらにSP最大値10%回復。 |
| 078 | **香草焼き** | 野菜 | 高Lv | **ハーブインフェルノ** | 技 | Buff Cash-out / Heat | 14 | 90% / Target | 敵全体 | 敵全体へ1.40倍Damage + Heat 2。発動時の味方Partyが持つ異なるBuff種類数1種類につきDamage+0.20倍、最大8種類=全体3.00倍。8種類達成時Temperature付与量+1。 |
| 079 | **トリュフスライス** | 野菜 | 高Lv | **ダークダイヤモンド** | 恩恵 | Anti-Tank Leader | — | — | Battle開始時 | 敵がBarrierあり/Defense Buffあり/Damage Reduction Buffありの各条件を満たすごとに、その敵への味方全体Damage+10%。3条件すべてならDamage+30% + Defense Ignore20%。 |
| 080 | **野菜のキッシュ** | 野菜 | 高Lv | **ベジタブルインパクト** | 技 | Maximum Harvest | 14 | 90% | Seedが最も多い敵 / Seed3以上 | 基本2.00倍。発動開始時に消費対象SeedをSnapshotし、そのSeedをすべて消費。1Seedにつき+0.65倍Damage + HP割合最低の味方を最大HP4%回復 + Barrier/最大HP比最低の味方へ最大HP3%Barrier。Seed5なら5.25倍 + 20%Heal + 15%Barrier。 |
| 091 | **チョコチーズケーキ** | 乳製品 | 高Lv | **極・濃厚スウィート** | 恩恵 | 乳製品＋スイーツ Leader | — | — | Battle開始時 | partyAura：乳製品Debuff duration+15%、スイーツHeal量+15%。乳製品が敵へDebuffを新規付与するとHP割合最低の味方を最大HP3%回復。スイーツがOverhealを発生させるとランダム敵へ8秒Defense-5%。ICD1秒。 |
| 092 | **アスパラガス・オランデーズソース** | 乳製品 | 高Lv | **アスパラガス・オランデーズソース** | 技 | Cleanse / Vegetable-Dairy Support | 13 | 100% | 味方全体 / 味方合計Debuff2個以上または2体以上HP70%未満 | 味方全員HP20%回復 + Debuff1つ解除。野菜系統は10秒Buff効果量+12%、乳製品系統は10秒Heal量+15%。Partyに両系統がいれば味方全体最大HP10%Barrier。 |
| 093 | **フェットチーネ・アルフレード** | 乳製品 | 高Lv | **フェットチーネ・アルフレード** | 恩恵 | 麺＋乳製品 SP-Heal Loop | — | — | Battle開始時 | 麺または乳製品の味方がactualSpSpent累計10SPごとに、その味方を最大HP6%回復。麺または乳製品の味方がactualHeal累計最大HP20%分ごとにSP+2。別カウンターで管理。 |
| 104 | **クロックマダム** | タマゴ | 高Lv | **ボンジュール、マダム** | 技 | Breakfast Party | 13 | 100% | 味方全体 | 基本：味方全体HP20%回復 + 最大HP10%Barrier。PartyにパンがいればBarrier18%、肉がいれば10秒Damage+15%、タマゴが2体以上なら技Gauge+15%。パン＋肉＋タマゴすべて揃う場合、全効果 + SP最大値8%回復。 |
| 105 | **松茸の茶碗蒸し** | タマゴ | 高Lv | **秋、香る** | 恩恵 | タマゴ＋野菜 Sustain Leader | — | — | Battle開始時 | partyAura：タマゴ・野菜系統Regen量+20%。Party内でRegenが1Tick発生するたび、そのTargetの技Gauge+2%（同Target ICD1秒）。そのTickがOverhealになった場合SP+1。 |
| 106 | **ビーフシチュー・オムライス** | タマゴ | 高Lv | **ＤＲＥＡＭ** | 技 | 三系統 Dream Combo | 15 | 90% / Enemy Target | 敵全体＋味方全体 | 基本：敵全体1.80倍Damage + 味方全体HP15%回復。Partyにご飯がいれば敵Damage+0.40倍、肉がいれば味方全体10秒Damage+12%、タマゴが2体以上なら味方全体技Gauge+15%。ご飯＋肉＋タマゴすべて揃う場合、敵全体3.00倍 + 味方全体HP25%回復 + Damage+18% + 技Gauge+25%。 |
| 107 | **エッグベネディクト** | タマゴ | 高Lv | **レボリューション** | 技 | Debuff Reversal | 14 | 100% | 味方全体 / 味方合計Debuff2個以上 | 味方全員のDebuffをすべて解除。解除したDebuffごとにTargetへ8秒：Attack Down解除→Attack+10%、Defense Down→Defense+10%、Accuracy Down→Evasion+8%、CT増加→技CT-0.15秒、Heal量低下→Heal量+15%、その他→Damage+6%。1Targetから3種類以上解除で技Gauge+30%。 |
| 118 | **ザッハトルテ** | スイーツ | 高Lv | **キング・ザッハトルテ** | 技 | High-HP Party Support | 14 | 100% | 味方全体 | 味方全員HP25%回復 + 10秒Damage+15%。発動直前に生存味方全員HP80%以上ならHeal35%、このSkillのOverhealを100%Barrier化、Buff duration15秒、技Gauge+15%。 |
| 119 | **パンナコッタ** | スイーツ | 高Lv | **なんてこった！パンナコッタ** | 恩恵 | Catastrophe Revive | — | — | Battle開始時 | Battle中1回。自身が生存しており、自身以外の味方2体が同時に気絶状態になった時、自動発動。気絶2体をHP30%で復活 + SP最大値15%回復 + 最大HP15%Barrier + 8秒Damage Reduction+20%。復活Gaugeは0%。 |

## 3.4 黄金

| Food ID | Food | 系統 | 習得 | Skill | 種別 | 大分類 | SP | 命中 | Target / Auto-use | Realtime Effect |
|---:|---|---|---|---|---|---|---:|---:|---|---|
| 010 | **ビーフウェリントン** | パン | Lv1 | **黄金のパイ包み** | 技 | Heavy / Barrier / Party Defense | 16 | 95% | ランダムな生存敵 | 4.50倍Damage。使用後、自身に最大HP50%Barrier、Barrier/最大HP比最低の味方へ最大HP20%Barrier。発動前から自身にBarrierがある場合、Damage5.50倍 + 自身の現在Barrier20%分を追加Barrierとして獲得。 |
| 010 | **ビーフウェリントン** | パン | 高Lv | **WELLINGTON** | 恩恵 | Barrier / 肉＋パン超Leader | — | — | Battle開始時 | partyAura：パン系統Barrier獲得量+30%、肉系統Damage+20%・HP吸収量+20%、Barrierを持つ味方全員Damage+15%・Damage Reduction+10%。Barrier Break時、Break量30%を1秒後に再展開 + 攻撃者へ1.50倍必中Counter。TargetごとICD4秒。 |
| 024 | **特上握り寿司** | ご飯 | Lv1 | **大将おまかせ！** | 技 | 超Utility / Smart Random | 15 | 効果による | 状況依存 | 以下7種から重複なしで4つ発動：味方全体HP35%回復、SP20%回復、最大HP20%Barrier、10秒Damage+20%、10秒Defense+20%、敵全体2.50倍Damage、敵全体10秒Attack/Defense-15%。Battle状況に応じて抽選Weightを動的変更。individual CD8秒。 |
| 024 | **特上握り寿司** | ご飯 | 高Lv | **特上握り寿司** | 恩恵 | Party Course Engine | — | — | Battle開始時 | 味方全体のActionを累計し3Actionごとに順番発動：①まぐろ=ランダム敵1.20倍必中Damage、②たまご=HP最低味方10%Heal、③いくら=SP最低味方最大SP8%回復、④和牛=味方全体6秒Damage+10%、⑤松茸=Barrier最低味方最大HP12%Barrier。5品完走で味方全体技Gauge+25%、その後最初から。 |
| 035 | **フカヒレあんかけ麺** | 麺 | Lv1 | **黄金あんかけ** | 技 | AoE Control / SP | 14 | 90% / Target | 敵全体 | 敵全体へ2.60倍Damage + 10秒通常攻撃CT+0.15秒 + 技CT+0.25秒 + Defense-12%。命中敵1体につき自身SP+3。3体命中ならさらに味方全体SP最大値8%回復。 |
| 035 | **フカヒレあんかけ麺** | 麺 | 高Lv | **龍王降臨** | 恩恵 | SP使い切り / Skill Rush | — | — | Battle開始時 | 自身のSkill使用でSPが0になった時、最大SP50%回復 + 技Gauge100% + 10秒Damage+30% + 技CT-0.30秒 + 通常攻撃CT-0.15秒。Trigger CD12秒。効果中、actualSpSpent>0になるたび敵全体へ0.25倍必中Secondary Damage。 |
| 048 | **ビーフストロガノフ** | 肉 | Lv1 | **ストロガノフ** | 技 | Ultimate Drain | 15 | 90% | HP割合最低の敵を優先 | 5.20倍Damage + 60%Drain。自身HP50%以下なら6.50倍 + 100%Drain。このDrainのOverhealは100%Barrierへ変換。 |
| 048 | **ビーフストロガノフ** | 肉 | 高Lv | **ビーフストロガノフ** | 恩恵 | Drain完全Engine | — | — | Battle開始時 | partyAura：味方全員与Damage10%Drain、肉系統20%。Drain Overhealは100%Barrier化。味方がDrainでactualHeal>0になるたび8秒Damage+5% + SP+1（同Target SP Trigger ICD0.5秒）。自身HP30%以下ではHP吸収量さらに+50%。 |
| 063 | **アクアパッツァ** | 魚介 | Lv1 | **地中海の恵み** | 技 | Ultimate Party Sustain | 16 | 100% | 味方全体 / HPまたはSP減少者がいる時 | 味方全体HP35%回復 + SP20%回復 + Debuff2つ解除 + 10秒Damage+15% + Defense+15%。魚介系統はさらに技Gauge+20%。 |
| 063 | **アクアパッツァ** | 魚介 | 高Lv | **アクアパッツァ** | 恩恵 | Temperature Shock Rule Change | — | — | Battle開始時 | ruleOverride：味方が起こすTemperature Shock必要相殺量を3→2。最も強い同種Overrideのみ有効。さらにShock発生時Shock Damage+30% + HP最低味方8%回復 + 発生者SP+3 + 技Gauge+10%（ICD0.5秒）。魚介がShock発生時、Shock後TargetへHeatまたはColdを1追加。 |
| 081 | **野菜のテリーヌ** | 野菜 | Lv1 | **野菜の宝石箱** | 技 | Seed / Party Buff | 14 | 95% / Enemy Target | 敵全体＋味方全体 | 敵全体へ1.20倍Damage + Seed3。味方全体へ以下から異なる3つを発動：Attack+12%/10秒、Defense+12%/10秒、通常攻撃CT-0.10秒/10秒、技CT-0.15秒/10秒、HP15%回復、最大HP12%Barrier。 |
| 081 | **野菜のテリーヌ** | 野菜 | 高Lv | **VEGETABLE EDEN** | 恩恵 | Seed Rule Change / Ultimate Harvest Engine | — | — | Battle開始時 | ruleOverride：味方が付与するSeed最大Stackを5→7。最も強い同種Overrideのみ有効。Seedを1つ消費するたび味方全体HP1.5%回復 + Barrier最大HP1% + 技Gauge+1%。Seed累計7個消費ごとに全生存敵へSeed+1。Battle中Seed累計20個消費ごとに味方全体へBattle終了までBuff効果量+5%、上限なし。Harvestは開始時Snapshot Seedのみ消費。 |
| 094 | **クレームブリュレ** | 乳製品 | Lv1 | **灼熱カラメリゼ** | 技 | Heat / Debuff / Overheal | 14 | 90% | Coldが最も深い敵を優先 | 3.80倍Damage + Heat3 + 12秒Defense-18%。Temperature Shock発生時Shock Damage+50%。さらにHP割合最低の味方を最大HP20%回復し、このHealのOverhealは100%Barrier化。 |
| 094 | **クレームブリュレ** | 乳製品 | 高Lv | **Crème de la Crème** | 恩恵 | Dairy＋Sweets Ultimate Leader | — | — | Battle開始時 | partyAura：乳製品Debuff効果量+20%・duration+20%、スイーツHeal量+20%・Buff効果量+20%、味方全員Overheal100%Barrier化。Barrierが最大HP100%以上の味方はDamage+20%・SP回復量+20%。そのBarrierがBreakすると攻撃者へHeat2 + 10秒Damage Taken+10%。 |
| 108 | **エッグロワイヤル** | タマゴ | Lv1 | **ロイヤルエッグ** | 技 | Ultimate Skill Support | 14 | 100% | 味方全体 | 味方全員技Gauge+35% + 次に使用する技1回のSP Cost-50% + 次に使用する技1回のDamage/Heal/Barrier量+25%。タマゴ系統はさらに技Gauge+15%。individual CD10秒。 |
| 108 | **エッグロワイヤル** | タマゴ | 高Lv | **エッグロワイヤル** | 恩恵 | Skill Chain / Repeat | — | — | Battle開始時 | 味方全体でSkillを累計6回使用するたび、6回目に使用された技を50% potencyでRepeat。RepeatはSecondary executionでSP/Gauge消費なし・使用回数に数えない。partyAura：タマゴ系統技CT-0.15秒、Skill使用時技Gauge+5%。 |
| 120 | **燕の巣の氷砂糖煮** | スイーツ | Lv1 | **氷砂糖の雫** | 技 | Ultimate Heal / Revive | 16 | 100% | 味方全体 / 負傷または気絶味方がいる時 | 生存味方HP50%回復 + Debuffすべて解除 + 8秒Regen（最大HP5%/秒）。気絶味方がいる場合、1体をHP50%で復活し同Regenを付与。 |
| 120 | **燕の巣の氷砂糖煮** | スイーツ | 高Lv | **天上甘露・鳳凰天来** | 恩恵 | Defeat Interception / Ultimate Revive | — | — | Battle開始時 | Battle中1回。本来味方全員気絶で敗北が確定するAction Set終了時、敗北判定を阻止し、味方全員をHP100%・SP100%で復活、Debuff全解除、最大HP50%Barrier、通常攻撃Gauge50%、技Gauge50%、12秒Damage+25%、Damage Reduction+25%。 |

## 3.5 黄金上層

| Food ID | Food | 系統 | 習得 | Skill | 種別 | 大分類 | SP | 命中 | Target / Auto-use | Realtime Effect |
|---:|---|---|---|---|---|---|---:|---:|---|---|
| 121 | **金卵** | タマゴ | Lv1 | **黄金卵** | 技 | 全面支援 | 12 | 100% | 味方全体 | 味方全体HP100%回復 + 最大HP50%Barrier + SP25%回復 + Debuff全解除 + 12秒Damage+25% + Defense+25% + 通常攻撃Gauge+25% + 技Gauge+25%。Overhealは100%Barrierへ追加変換。individual CD10秒。 |
| 121 | **金卵** | タマゴ | 高Lv | **THE GOLDEN EGG** | 技 | Everything | 25 | 100% / Enemy Target | 敵全体＋味方全体 | 敵全体へ7.00倍Damage。各TargetへHeat+3→Cold+3を連続適用しTemperature Shock判定。このSkill由来Shockは1Targetにつき最大1回。さらに敵全体Attack/Defense-20%/12秒 + 技Gauge-30%。味方全体HP100%回復 + SP50%回復 + 最大HP50%Barrier + Debuff全解除 + 12秒Damage+30% + Defense+30% + 技CT-0.25秒 + 技Gauge+30%。気絶味方1体をHP100%で復活。individual CD15秒。 |
| 122 | **キングオブフード** | なし | Lv1 | **KING OF FOOD** | 恩恵 | 最上位Leader | — | — | Battle開始時 | partyAura：味方全員最大HP+20%、Damage+20%、Defense+20%、Heal量+20%、Barrier獲得量+20%、SP回復量+20%、通常攻撃Damage+15%、技Damage+15%。Party3体がすべて異なる料理系統なら通常攻撃CT-0.10秒、技CT-0.20秒、Buff duration+20%、Debuff duration+20%。味方全体で6ActionごとにHP最低味方10%Heal + SP最低味方10%SP回復 + Barrier最低味方10%Barrierを全部発動。 |
| 122 | **キングオブフード** | なし | 高Lv | **究極のフルコース** | 技 | Ultimate All-out Attack | 25 | 95% / Hit / Target | 敵全体 | 7皿7Hit：前菜0.80倍+Defense-10%、スープ0.80倍+Cold1、魚料理1.00倍+技Gauge-10%、肉料理1.50倍+Heat1、主食1.00倍+自身通常攻撃Gauge+20%、チーズ0.80倍+味方全体HP10%回復、デザート1.10倍+味方全体SP10%回復。7Hitすべて命中したTargetには追加2.00倍必中Damage。 |
| 123 | **ニンゲン** | なし | Lv1 | **いただきます** | 技 | Ultimate Single Target | 18 | 95% | HP割合最高の敵を優先 | 発動前にTargetのBarrierをすべて破壊し、一時Buffをすべて解除（恩恵、partyAura、Battle-start永続効果、Food固有Rule、Boss Phase能力は解除しない）。その後9.00倍Damage + Defense Ignore60%。破壊Barrier・解除一時Buff・Targetが持つDebuff/Temperature/Seedの合計種類数1つにつき+0.40倍、最大+4.00倍。Targetを気絶させると自身HP/SP全回復。 |
| 123 | **ニンゲン** | なし | 高Lv | **頂点** | 技 | Ultimate AoE / Execute | 30 | 90% / Target | 敵全体 | 敵全体へ8.00倍Damage。Defense50%無視、Damage Reduction30%無視、Barrier Damage+100%。Target HP30%以下なら12.00倍。このSkillで敵を1体気絶させるごとに、固定Target順で残りHit対象へのDamage+1.00倍。 |

---

# 4. 役割カバレッジ

| Archetype / Mechanic | 状態 | 代表例 |
|---|---|---|
| Counter / Evasion | 十分 | アルデンテ、エビ反り、butterダンス、エビージョ |
| On-SP-Spend | 十分 | 業火の中華鍋、秘伝のスープ、にんにくマシマシ、背徳のソース |
| Barrier Break / Destroy | 十分 | こんがりアタック、ポークチョップ、パールショット、ロブスターテルミドール |
| SP使い切り | 十分 | 格さんうどん、レンチン大爆発！、龍王降臨 |
| 純粋Regen | 十分 | リコピンパワー、おハーブですわ～、ミルクごくごく |
| Revive / Death Prevention | 十分 | 氷砂糖の雫、パンナコッタ、ハッピーバースデー！ |
| Defeat Interception | 黄金限定 | 天上甘露・鳳凰天来 |
| Enemy Buff Dispel | 専門枠あり | 意外とぬるい、いただきます |
| Debuff Reversal | 専門枠あり | レボリューション |
| Mixed Party Leader | 十分 | オイルスプラッシュ、フルーツバスケット、ハムエッグモーニング |
| Temperature Shock | 十分 | チーズ＆スパイス！、アクアパッツァ、灼熱カラメリゼ |
| Seed / Harvest | 十分 | 大猿化、ベジタブルインパクト、VEGETABLE EDEN |

---

# 5. 実装用推奨データ項目

```text
foodId
skillId
name
learnTiming
skillType
foodGroup
categories[]
spCost / spCostMode
accuracy
targetRule
targetPriority
autoUseCondition
individualCooldownSeconds
effects[]
passiveNodes[]  // partyAura | ownerEffect | ownerTrigger | ruleOverride
repeatRule
resourceConsumption
specialFlags
```

Skill IDは既存実装側の命名規約がある場合、それを正とする。本書ではFood ID＋習得枠で一意に識別可能。

---

# 6. Balance方針

- 本MasterはUniqueの役割・条件・相互作用・Party内の立ち位置を正式化する。
- Damage倍率、SP、duration、確率、ICD等はBattle Lab / Batch Simulationで後から調整可能。
- 基本・人気・高級では、数値調整後も完全上位互換を新たに作らない。
- 条件付き最強は積極的に許容し、Party枠・Skill枠・SP・HP帯・敵特性・Setup時間を成立コストとする。
- 黄金は完全上位互換・Rule Change・多Mechanic統合を許容。
- SnowballはHard Capより到達難度で抑える。

---

# 7. 監査後の主要修正

- `こんがりアタック` を固定割合Barrier直接焼却へ変更。
- `超速トレイン` を全生存味方が1Action Setずつ行う周回方式へ変更。
- `意外とぬるい` にHeal/Regen/Defense系一時Buff1つ解除を追加。
- `ハッピーバースデー！` は強さを維持し、各味方1回のDeath Preventionのまま。
- same-ID partyAura非重複、異なるLeader重複可を正式化。
- Seed Harvest Snapshot、actualHeal/overheal/actualSpSpent、Barrier Event分離を正式化。
- Revive / Death Prevention / Defeat Interceptionの処理順を正式化。
- `THE GOLDEN EGG` はHeat+3→Cold+3でShock判定し、Skill由来Shockは1Target1回まで。
- `いただきます` のBuff解除対象は一時Buffのみ。
