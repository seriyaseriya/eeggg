# タマゴゥ！ Common Skill Master

**Document:** `COMMON_SKILL_MASTER.md`  
**Version:** 1.1  
**Status:** 正式Master / Realtime Battle用  
**Scope:** Common Skill 231件  

---

# 1. Master方針

- Common Skill総数は **231件**。
- Skill種別は **技（Active）** と **恩恵（Passive）**。
- 1Foodの装備枠は0～4枠。同一Skillの重複装備は禁止。
- Skill所持数は無制限。ミラクル調理で技・恩恵とも継承可能。
- Skill格はFoodランクの習得制限ではなく、Skill単体の完成度・複雑さ・強さを表す。
- 基本級：不完全・単純・小規模。Buildの入口。
- 人気級：最低限の役割をこなし、2～3枠でBuildが回り始める。
- 高級級：1枠でBuildの動きを明確に変える完成度の高いSkill。
- 黄金級：1～2枠で強いSynergyやSnowballを成立させる、やりすぎ気味のSkill。

## 1.1 Skill格別個数

| 格 | 個数 |
|---|---:|
| 基本級 | 61 |
| 人気級 | 102 |
| 高級級 | 52 |
| 黄金級 | 16 |
| **合計** | **231** |

## 1.2 Skill種別

- 技：**162件**
- 恩恵：**69件**

## 1.3 系統別Common数

| 系統 | Common数 |
|---|---:|
| パン | 20 |
| ご飯 | 27 |
| 麺 | 22 |
| 肉 | 25 |
| 魚介 | 29 |
| 野菜 | 34 |
| 乳製品 | 25 |
| タマゴ | 27 |
| スイーツ | 22 |

---

# 2. Realtime共通処理ルール

## 2.1 Cooldown

- 通常攻撃基本CT：1.0秒
- 技基本CT：3.0秒
- CT変更は加算方式。
- 通常攻撃CT / 技CTとも最低0.1秒。

## 2.2 Skill抽選

技Gauge満タン時、装備中の技から以下を満たすものだけを候補にする。

- SPが足りる
- 有効Targetが存在する
- Auto-use conditionを満たす
- individual cooldown等の制約を満たす

候補0件なら何も発動せず、技Gauge 1cycleを消費する。

## 2.3 命中

- 基本範囲：75～100%。
- 自身・味方へのHeal / Buff / Barrier / Utilityは原則100%。
- MultiHitはHitごとに命中判定。
- 全体攻撃は敵Targetごとに命中判定。
- 攻撃がMissしても「使用後」に発生する自身・味方へのEffectは原則発動する。
- 「命中時」と明記されたEffectだけは命中が必要。
- 恩恵には命中率を設定しない。

## 2.4 Buff / Debuff

- durationは秒数管理。
- 同じSkill由来の同Effect再付与：効果量はStackせずduration延長。
- 別Skill由来：原則Stack可能。
- durationの最大上限は設けない。
- 気絶時、一時Buff / Debuffはすべて解除。

## 2.5 Barrier

- BarrierにGlobal上限は設けない。
- 無限蓄積を許可する。

## 2.6 Overheal

- Overhealは保存ResourceではなくEvent値。
- `overheal = max(0, healAmount - missingHP)`。
- Skill / 恩恵が参照する場合のみBarrier / SP / Buff等へ変換する。
- 同一のOverheal Eventを参照する複数のSkill / 恩恵が存在する場合、**各Effectは独立Triggerとしてすべて発動する**。
- Overheal→Barrier変換率は排他的に上書きせず、各Triggerが元の `OverhealEvent.value` をそれぞれ参照して加算的に処理する。
- 例：`無限生クリーム`（100% Barrier化）+ `デザートビュッフェ`（50% Barrier化）+ `夢のスイーツバイキング`（このSkill由来Overhealを100% Barrier化）が同時に有効で、`OverhealEvent.value = 30` の場合、それぞれ `30 + 15 + 30` のBarrierを独立して生成し、合計 `75` Barrierを得る。
- 変換によって生成されたBarrier等を新たなOverhealとして再解釈せず、同一Overheal Eventから派生する独立Secondary Effectとして扱う。

## 2.7 Reward恩恵

- `豊作祈願`：獲得FE+15%。Party内重複は加算。
- `ご褒美タイム`：獲得経験値+15%。Party内重複は加算。
- `大漁祭り`：ランダムレシピDrop倍率は `1 + 0.25 × 装備数`。固定・確定レシピ報酬には無効。

---

# 3. Core Mechanic 暫定正式値

数値はBattle Lab / Simulationで後から調整可能だが、Engine実装上は以下を基準とする。

## 3.1 Temperature

- 整数 `-5 ～ +5`。
- 正方向：Heat、負方向：Cold。
- Heat / Coldは算術的に相殺する。
- 最終更新から10秒で0へ消滅。

### Heat

- Heat > 0で1秒ごとにSlip Damage。
- 暫定式：`latestHeatApplier.attack × 0.10 × HeatLevel`。
- 必中。Defense / Damage Reductionの影響を受ける。

### Cold

- Cold 1段階につき通常攻撃CT +0.05秒。
- Cold 1段階につき技CT +0.15秒。

### Freeze

- Temperatureが-5へ到達するとFreeze。
- 基本duration 1.5秒。
- Freeze中は通常攻撃Gauge / 技Gauge停止、行動不能。
- Freeze開始時Temperatureを-2へ戻す。
- Freeze中もCold付与可能。解除時に再び-5なら再Freeze可能。
- Boss標準Control Duration倍率：×0.5。完全耐性は持たない。

### Temperature Shock

- 反対Temperatureを1Effectで付与し、3段階以上を一気に相殺した時に発生。
- 暫定Damage：`0.60倍 + 相殺Stack × 0.35倍`。
- 必中Secondary Damage。

## 3.2 Seed

- Targetごと最大5Stack。
- Seed単体にはDamage / Debuff等の固有効果なし。Harvest用Resource。
- 最終付与・更新・消費から10秒で全消滅。
- 最大5Stack時にSeed付与を受けても維持Timerは更新するが、`actualAdded=0`。
- Source ownershipを保持し、消費は古いStackから。

## 3.3 Regen

- 各Effect独立Tick。
- 標準Tick interval：1秒。
- 同一Skill再付与は回復量Stackせずduration延長。

## 3.4 Overtime

- 通常戦：150秒から開始。
- Boss戦：300秒から開始。
- 開始後10秒ごとに全CombatantのDamage Taken +10%。
- 加算・上限なし。

---

# 4. Engine Guard / Trigger Rule

## 4.1 Effect Chain

- 各Root Actionに `effectChainId` を付与。
- Secondary Eventは因果祖先に同じPassive instanceが既に存在する場合、その枝では同Passiveを再発火させない。
- これにより `A → B → A` 型0秒Loopを防ぐ。
- MultiHitの別Branchでは同Passiveの正常な再発火を許可。
- Safety Guard：Effect chain depth 32、1 Root ActionあたりSecondary Event 512件。

## 4.2 RepeatMove

RepeatMoveは原則Secondary execution。

- 追加SP消費なし
- 追加Gauge cycle消費なし
- Skill使用回数・usageScalingに数えない
- Repeatを発生させたEffect自身を再Triggerしない
- Repeat内のHit / Heal / Debuff / Heat / Seed等は通常Eventを発生し、他Passiveは発火可能

## 4.3 Gauge再Ready

- 技使用時、まず技Gaugeを0%へResetし、その後「使用後Gauge増加」を適用。
- Gauge Effectで同一timestamp中に再Readyした場合、元からReadyだったCombatantの後ろへ決定論的に追加。
- 同じGaugeは1 simulation timestampにつきGauge操作による再Readyは1回まで。
- 2回目以降の100%到達は次のsimulation advanceへ持ち越す。

## 4.4 通常攻撃ActionとHit

- 通常攻撃Action数とHit数は別カウント。
- 追加Hitが発生しても通常攻撃Action数は1。
- 「通常攻撃○回」はAction数、「Hitするたび」はHit数を見る。

## 4.5 Action直前再評価

- SP / Target / 気絶 / HP条件 / Stack / cooldown等は、実際のAction Set処理直前に再評価する。

---

# 5. Common Skill Master

## 5.1 基本級

| ID | Skill ID | 系統 | Skill名 | 種別 | 大分類 | SP | 命中 | Target / Auto-use | Realtime Effect |
|---:|---|---|---|---|---|---:|---:|---|---|
| 001 | `common_001` | パン | **パンチ** | 技 | 攻撃 | 2 | 100% | ランダムな生存敵 | 1.20倍Damage。 |
| 002 | `common_002` | パン | **ふくらむ** | 技 | Barrier・防御 | 4 | 100% | 自身 | 最大HPの12%分Barrier獲得。 |
| 003 | `common_003` | パン | **カチカチパン** | 技 | Barrier・防御 | 4 | 100% | 自身 | 6秒間Damage Taken -12%。 |
| 004 | `common_004` | パン | **パン食い競走** | 技 | Utility | 3 | 100% | 自身 | 6秒間Evasion +8%。 |
| 005 | `common_005` | パン | **ふっくらボディ** | 恩恵 | Barrier・防御 | — | — | Battle開始時 | 自身のBarrier獲得量+8%。 |
| 006 | `common_006` | パン | **発酵パワー** | 恩恵 | Utility | — | — | Battle開始時 | 自身が付与する有利Buffの基本duration+8%。 |
| 007 | `common_007` | ご飯 | **米粒ショット** | 技 | 通常攻撃 | 2 | 100% | ランダムな生存敵 | 1.00倍Damage。使用後、自身の通常攻撃Gauge+15%。 |
| 008 | `common_008` | ご飯 | **米粒マシンガン** | 技 | 通常攻撃 | 4 | 100% | 自身 | 5秒間、通常攻撃に0.20倍の追加Hitを1回付与。 |
| 009 | `common_009` | ご飯 | **おかわりアタック** | 技 | 通常攻撃 | 3 | 100% | 自身 | 6秒間、通常攻撃Damage+15%。 |
| 010 | `common_010` | ご飯 | **米俵プレス** | 技 | Heavy / Finisher | 8 | 90% | ランダムな生存敵 | 2.40倍Damage。individual CD 9秒。賢い発動条件を持たない不完全Heavy。 |
| 011 | `common_011` | ご飯 | **米どころ** | 恩恵 | 通常攻撃 | — | — | Battle開始時 | 通常攻撃Damage+8%。 |
| 012 | `common_012` | ご飯 | **釜炊き音頭** | 恩恵 | 通常攻撃 | — | — | Battle開始時 | 通常攻撃CT -0.05秒。 |
| 013 | `common_013` | 麺 | **麺ビンタ** | 技 | SP | 2 | 100% | ランダムな生存敵 | 1.10倍Damage。命中時、自身SP+1。 |
| 014 | `common_014` | 麺 | **麺つゆショット** | 技 | SP | 3 | 100% | ランダムな生存敵 | 1.20倍Damage。自身の最大SPの5%回復。 |
| 015 | `common_015` | 麺 | **流し麺** | 技 | SP | 5 | 95% | 敵全体 | 敵全体へ0.70倍Damage。使用後、自身SP+2。 |
| 016 | `common_016` | 麺 | **ちゅるちゅるラッシュ** | 技 | 通常攻撃 | 4 | 100% | 自身 | 6秒間、通常攻撃CT -0.10秒。 |
| 017 | `common_017` | 麺 | **湯切りの達人** | 恩恵 | 通常攻撃 | — | — | Battle開始時 | 通常攻撃Damage+8%。 |
| 018 | `common_018` | 麺 | **一本麺** | 恩恵 | SP | — | — | Battle開始時 | 最大SP+8%。 |
| 019 | `common_019` | 肉 | **骨付きスマッシュ** | 技 | 攻撃 | 2 | 100% | ランダムな生存敵 | 1.25倍Damage。 |
| 020 | `common_020` | 肉 | **鉄板焼き** | 技 | 攻撃 | 4 | 100% | ランダムな生存敵 | 1.40倍Damage。 |
| 021 | `common_021` | 肉 | **炭火焼き** | 技 | 状態・属性 | 3 | 95% | ランダムな生存敵 | 1.10倍Damage + Heat 1。 |
| 022 | `common_022` | 肉 | **肉巻き** | 技 | 吸収・自己維持 | 4 | 100% | ランダムな生存敵 | 1.15倍Damage。与Damageの10%をHP吸収。 |
| 023 | `common_023` | 肉 | **燻製サウナ** | 恩恵 | 吸収・自己維持 | — | — | Battle開始時 | 自身によるHP吸収・自己回復量+8%。 |
| 024 | `common_024` | 肉 | **脂身バリア** | 恩恵 | Barrier・防御 | — | — | Battle開始時 | Damage Taken -5%。 |
| 025 | `common_025` | 魚介 | **一本釣り** | 技 | 攻撃 | 2 | 100% | ランダムな生存敵 | 1.20倍Damage。 |
| 026 | `common_026` | 魚介 | **水しぶき** | 技 | 状態・属性 | 3 | 95% | ランダムな生存敵 | 1.00倍Damage + Cold 1。 |
| 027 | `common_027` | 魚介 | **激流ショット** | 技 | 攻撃 | 4 | 100% | ランダムな生存敵 | 1.35倍Damage。 |
| 028 | `common_028` | 魚介 | **活け締め** | 技 | Risk / Condition | 5 | 95% | ランダムな生存敵 | 通常1.35倍。Target HP50%以下なら1.80倍。ただし低HP Targetを優先しない。 |
| 029 | `common_029` | 魚介 | **漁師魂** | 恩恵 | Risk / Condition | — | — | Battle開始時 | 自身HP50%以下の間、Damage+10%。 |
| 030 | `common_030` | 魚介 | **順風満帆** | 恩恵 | Risk / Condition | — | — | Battle開始時 | 自身HP80%以上の間、Damage+6%。 |
| 031 | `common_031` | 野菜 | **根っこパンチ** | 技 | 攻撃 | 2 | 100% | ランダムな生存敵 | 1.15倍Damage。 |
| 032 | `common_032` | 野菜 | **青汁ショット** | 技 | Debuff | 3 | 95% | ランダムな生存敵 | 0.95倍Damage + 6秒間Attack -8%。 |
| 033 | `common_033` | 野菜 | **野菜スティック** | 技 | 状態・属性 | 3 | 95% | ランダムな生存敵 | 1.00倍Damage + Seed 1。 |
| 034 | `common_034` | 野菜 | **千切り** | 技 | Debuff | 3 | 95% | ランダムな生存敵 | 1.10倍Damage + 6秒間Defense -6%。 |
| 035 | `common_035` | 野菜 | **みじん切り** | 技 | 攻撃 | 4 | 95% / Hit | ランダムな生存敵 | 0.60倍×2Hit。 |
| 036 | `common_036` | 野菜 | **種まき** | 技 | 状態・属性 | 4 | 95% | ランダムな生存敵 | Damageなし。Seed +2。現在Seed量を考慮せず使用する不完全Starter。 |
| 037 | `common_037` | 野菜 | **野菜炒め** | 技 | 状態・属性 | 5 | 95% / Target | 敵全体 | 敵全体へ0.65倍Damage + Heat 1。 |
| 038 | `common_038` | 野菜 | **泥つきタックル** | 技 | Buff | 4 | 95% | ランダムな生存敵 + 自身 | 敵へ1.15倍Damage。自身へ6秒間Defense +6%。 |
| 039 | `common_039` | 野菜 | **食物繊維** | 恩恵 | Buff | — | — | Battle開始時 | 自身が付与するBuff duration+8%。 |
| 040 | `common_040` | 野菜 | **光合成** | 恩恵 | 回復 | — | — | Battle開始時 | 自身が受けるRegen回復量+10%。 |
| 041 | `common_041` | 野菜 | **ビタミン補給** | 恩恵 | Buff | — | — | Battle開始時 | 自身が付与するBuff効果量+5%。 |
| 042 | `common_042` | 乳製品 | **ミルクショット** | 技 | 状態・属性 | 2 | 95% | ランダムな生存敵 | 0.95倍Damage + Cold 1。 |
| 043 | `common_043` | 乳製品 | **ミルクスプラッシュ** | 技 | 回復 | 4 | 100% | ランダムな負傷味方 / 負傷味方がいる時のみ | 最大HPの18%回復。 |
| 044 | `common_044` | 乳製品 | **牛乳ビンタ** | 技 | Debuff | 3 | 95% | ランダムな生存敵 | 1.05倍Damage + 6秒間Attack -8%。 |
| 045 | `common_045` | 乳製品 | **乳酸菌アタック** | 技 | Debuff | 4 | 95% | ランダムな生存敵 | 1.10倍Damage + 6秒間Defense -8%。 |
| 046 | `common_046` | 乳製品 | **クリームパンチ** | 技 | 回復 | 4 | 100% | ランダムな生存敵 | 1.15倍Damage。与Damageの10%を自身HP回復。 |
| 047 | `common_047` | 乳製品 | **搾りたて** | 技 | 回復 | 5 | 100% | ランダムな負傷味方 / 負傷味方がいる時のみ | 最大HPの25%回復。 |
| 048 | `common_048` | 乳製品 | **乳酸菌パワー** | 恩恵 | 回復 | — | — | Battle開始時 | 自身が行うHP回復量+8%。 |
| 049 | `common_049` | 乳製品 | **低脂肪パワー** | 恩恵 | Debuff | — | — | Battle開始時 | 自身が付与するDebuff duration+8%。 |
| 050 | `common_050` | タマゴ | **たまご投げ** | 技 | 攻撃 | 2 | 100% | ランダムな生存敵 | 1.20倍Damage。 |
| 051 | `common_051` | タマゴ | **エッグショット** | 技 | 技回転 | 3 | 100% | ランダムな生存敵 | 1.10倍Damage。使用後、自身の技Gauge+8%。 |
| 052 | `common_052` | タマゴ | **黄身ショット** | 技 | 攻撃 | 3 | 100% | ランダムな生存敵 | 1.35倍Damage。 |
| 053 | `common_053` | タマゴ | **白身スプラッシュ** | 技 | 技回転 | 4 | 95% / Hit | ランダムな生存敵 | 0.60倍×2Hit。使用後、自身の技Gauge+5%。 |
| 054 | `common_054` | タマゴ | **たまごビンタ** | 技 | 技回転 | 4 | 100% | ランダムな生存敵 | 1.25倍Damage。使用後、自身の技Gauge+12%。 |
| 055 | `common_055` | タマゴ | **半熟** | 恩恵 | 技回転 | — | — | Battle開始時 | 技CT -0.10秒。 |
| 056 | `common_056` | スイーツ | **糖分補給** | 技 | 回復 | 3 | 100% | 自身 / HPが最大未満の時のみ | 最大HPの20%回復。 |
| 057 | `common_057` | スイーツ | **甘いひととき** | 技 | 回復 | 4 | 100% | ランダムな負傷味方 / 負傷味方がいる時のみ | 最大HPの25%回復。 |
| 058 | `common_058` | スイーツ | **甘い誘惑** | 技 | Debuff | 3 | 95% | ランダムな生存敵 | 6秒間Attack -8%。 |
| 059 | `common_059` | スイーツ | **糖分ブースト** | 技 | Buff | 4 | 100% | ランダムな生存味方 | 6秒間Attack +10%。 |
| 060 | `common_060` | スイーツ | **3時のおやつ** | 恩恵 | 回復 | — | — | Battle開始時 | 自身が行うHP回復量+8%。 |
| 061 | `common_061` | スイーツ | **ご褒美効果** | 恩恵 | Buff | — | — | Battle開始時 | 自身が付与するBuff duration+8%。 |

## 5.2 人気級

| ID | Skill ID | 系統 | Skill名 | 種別 | 大分類 | SP | 命中 | Target / Auto-use | Realtime Effect |
|---:|---|---|---|---|---|---:|---:|---|---|
| 062 | `common_062` | パン | **ワンツーパン** | 技 | Barrier・防御 | 4 | 95% / Hit | ランダムな生存敵 | 0.75倍×2Hit。2Hitとも命中すると自身に最大HP8%Barrier。 |
| 063 | `common_063` | 肉 | **レア焼き** | 技 | Risk / Condition | 4 | 100% | 自身 / HP25%超 | 自身の最大HP10%を失う（1HP未満にはならない）。10秒間Damage+18%、HP吸収量+10%。 |
| 064 | `common_064` | 肉 | **脂を燃やす** | 技 | SP / Risk | 0 | 100% | 自身 / SP60%以下かつHP20%超 | 最大HP8%を失い、最大SP18%回復。individual CD 8秒。 |
| 065 | `common_065` | 肉 | **脂の壁** | 技 | Barrier・防御 | 5 | 100% | Barrier/最大HP比が最も低い生存味方 | 最大HP14%Barrier + 8秒間Damage Reduction 6%。 |
| 066 | `common_066` | パン | **パン投げ** | 技 | Barrier・防御 | 4 | 95% | ランダムな生存敵 | 1.20倍Damage。使用後、Barrier/最大HP比が最も低い味方へ最大HP6%Barrier。 |
| 067 | `common_067` | 肉 | **肉の号令** | 技 | Buff | 6 | 100% | ランダムな生存味方 | 10秒間Damage+12%。対象が肉系統ならDamage+18%。 |
| 068 | `common_068` | パン | **小麦粉爆弾** | 技 | Utility / Debuff | 7 | 90% / Target | 敵全体 | 敵全体へ0.75倍Damage + 8秒間Accuracy -10%。 |
| 069 | `common_069` | パン | **パンの耳ブレード** | 技 | Utility / Buff | 6 | 100% | 自身 | 8秒間Damage+15% + Guaranteed Hit。 |
| 070 | `common_070` | パン | **モーニングサービス** | 技 | 回復 / Barrier | 8 | 100% | HP70%未満の味方がいる時、HP割合最低の味方 | 最大HP25%回復 + 最大HP10%Barrier。 |
| 071 | `common_071` | 肉 | **脂身砕き** | 技 | Barrier消費 / Heavy | 7 | 90% | ランダムな生存敵 / 自身Barrierが最大HP10%以上 | 自身Barrierを最大HP20%分まで消費。1.50倍 + 最大HP5%分のBarrier消費ごとに+0.35倍Damage。 |
| 072 | `common_072` | パン | **強力粉** | 恩恵 | Barrier・防御 | — | — | Battle開始時 | Barrier獲得量+18%。 |
| 073 | `common_073` | パン | **天然酵母** | 恩恵 | 回復 / Utility | — | — | Battle開始時 | 15秒ごとにHP割合最低の生存味方へ6秒Regenを付与。Regenは1秒ごとに最大HP3%回復。 |
| 074 | `common_074` | ご飯 | **お弁当** | 恩恵 | Utility | — | — | Battle開始時 | Battle中1回、自身HPが初めて40%未満になった時、最大HP15%回復 + Debuff1つ解除。 |
| 075 | `common_075` | パン | **焼きたて一番** | 恩恵 | Barrier・防御 / Buff | — | — | Battle開始時 | 自身がBarrierを新たに獲得するたび6秒間Damage+4%。再発動は効果量Stackせずduration延長。 |
| 076 | `common_076` | ご飯 | **しゃりしゃりラッシュ** | 技 | 通常攻撃 | 5 | 95% / Hit | ランダムな生存敵 | 0.55倍×3Hit。使用後、通常攻撃Gauge+20%。 |
| 077 | `common_077` | ご飯 | **米俵タックル** | 技 | Heavy / Finisher | 7 | 90% | ランダムな生存敵 | 2.10倍Damage。individual CD 8秒。 |
| 078 | `common_078` | ご飯 | **銀シャリショット** | 技 | 通常攻撃 | 5 | 95% | ランダムな生存敵 | 1.45倍Damage。次の通常攻撃Damage+40%。 |
| 079 | `common_079` | ご飯 | **ひとめぼれ** | 技 | Risk / Condition | 6 | 95% | ランダムな生存敵 | 1.55倍Damage。自身HP80%以上なら2.00倍。 |
| 080 | `common_080` | ご飯 | **炊飯ジャー** | 技 | Heavy / Finisher | 9 | 90% | ランダムな生存敵 | 2.20倍Damage。前回使用後の通常攻撃1回につき+0.15倍、最大5回分。使用時にカウントReset。 |
| 081 | `common_081` | ご飯 | **おむすびころりん** | 技 | 通常攻撃 | 6 | 95% | ランダムな生存敵 | 1.50倍Damage + 自身の通常攻撃Gauge+30%。 |
| 082 | `common_082` | ご飯 | **米粒乱舞** | 技 | 通常攻撃 | 6 | 100% | 自身 | 8秒間、通常攻撃に0.25倍の追加Hitを1回付与。 |
| 083 | `common_083` | ご飯 | **冷や飯** | 技 | 状態・属性 / Debuff | 5 | 95% | ランダムな生存敵 | 1.10倍Damage + Cold 1 + 8秒間Attack -6%。 |
| 084 | `common_084` | ご飯 | **炊き出し** | 恩恵 | 回復 / 通常攻撃 | — | — | Battle開始時 | 自身の通常攻撃10Actionごとに、HP割合最低の生存味方を最大HP8%回復。 |
| 085 | `common_085` | ご飯 | **同じ釜の飯** | 恩恵 | 通常攻撃 / Party | — | — | Battle開始時 | 味方全員の通常攻撃Damage+6%。 |
| 086 | `common_086` | ご飯 | **豊作祈願** | 恩恵 | 報酬 / Utility | — | — | Battle開始時 | 戦闘勝利時の獲得FE+15%。Party内重複可、加算。 |
| 087 | `common_087` | ご飯 | **古米** | 恩恵 | Debuff / 通常攻撃 | — | — | Battle開始時 | 通常攻撃命中時15%でTargetへ6秒間Defense -5%。 |
| 088 | `common_088` | 麺 | **麺棒アタック** | 技 | SP | 4 | 100% | ランダムな生存敵 | 1.35倍Damage。命中時、自身SP+2。 |
| 089 | `common_089` | 魚介 | **潮返し** | 技 | Counter / Utility | 5 | 100% | 自身 | 8秒間、回避成功時に攻撃者へ1.20倍反撃 + SP2回復。Trigger ICD 1秒。 |
| 090 | `common_090` | 麺 | **麺しばり** | 技 | Debuff | 5 | 95% | ランダムな生存敵 | 1.10倍Damage + 8秒間通常攻撃CT+0.12秒。 |
| 091 | `common_091` | 魚介 | **潮の恵み** | 技 | 回復 | 6 | 100% | HP80%未満の味方がいる時、HP割合最低の味方 | 最大HP25%回復。 |
| 092 | `common_092` | 魚介 | **回遊** | 技 | SP / 通常攻撃 | 0 | 100% | 自身 / SP70%以下 | 最大SP15%回復 + 通常攻撃Gauge+25%。individual CD 9秒。 |
| 093 | `common_093` | 麺 | **湯切りシャワー** | 技 | SP | 7 | 95% / Target | 敵全体 | 敵全体へ0.85倍Damage。命中した敵1体につきSP+1。 |
| 094 | `common_094` | 麺 | **麺乱舞** | 技 | SP / MultiHit | 6 | 90% / Hit | ランダムな生存敵 | 0.55倍×3Hit。各Hit命中時20%でSP+1。 |
| 095 | `common_095` | 麺 | **替え玉** | 技 | SP | 0 | 100% | 自身 / SP75%以下 | 最大SP20%回復。individual CD 10秒。 |
| 096 | `common_096` | 麺 | **バリカタ** | 恩恵 | SP / Barrier・防御 | — | — | Battle開始時 | 最大SP+12%、Damage Reduction+5%。 |
| 097 | `common_097` | 麺 | **無限つるつる** | 恩恵 | 通常攻撃 / Snowball | — | — | Battle開始時 | 通常攻撃20ActionごとにBattle終了まで通常攻撃CT -0.01秒。上限なし、最低CT0.1秒。 |
| 098 | `common_098` | 麺 | **長いものには巻かれろ** | 恩恵 | Utility | — | — | Battle開始時 | 敵がBuffを得た時20%で、そのBuffの50%の効果量・同durationを自身にも付与。 |
| 099 | `common_099` | 肉 | **サイの目切り** | 技 | 攻撃 / Debuff | 4 | 95% / Hit | ランダムな生存敵 | 0.65倍×2Hit + 8秒間Defense -6%。 |
| 100 | `common_100` | 肉 | **網焼きラッシュ** | 技 | 攻撃 / 状態・属性 | 6 | 95% / Hit | ランダムな生存敵 | 0.55倍×3Hit。TargetがHeat状態なら最終Hit+0.40倍。 |
| 101 | `common_101` | 肉 | **直火あぶり** | 技 | 状態・属性 | 5 | 95% | ランダムな生存敵 | 1.45倍Damage + Heat 2。 |
| 102 | `common_102` | 肉 | **BBQ** | 技 | 状態・属性 / 攻撃 | 8 | 95% | Heat状態の敵を優先 | 1.75倍Damage + TargetのHeat 1につき+0.12倍。Heatは消費しない。 |
| 103 | `common_103` | 肉 | **肉汁シャワー** | 技 | 吸収・自己維持 | 7 | 90% / Target | 敵全体 | 敵全体へ0.80倍Damage。与えた総Damageの8%を自身HP回復。 |
| 104 | `common_104` | 肉 | **骨抜き** | 技 | Debuff | 6 | 90% | ランダムな生存敵 | Damageなし。10秒間Attack -15%、Defense -8%。 |
| 105 | `common_105` | 肉 | **焼肉定食** | 恩恵 | 吸収・自己維持 / Buff | — | — | Battle開始時 | HP吸収によって実際にHPを回復するたび6秒間Damage+5%。再発動はduration延長。 |
| 106 | `common_106` | 肉 | **肉弾戦** | 恩恵 | 吸収・自己維持 / Risk | — | — | Battle開始時 | Damageを受けるたび8秒間HP吸収量+5%。再発動はduration延長。 |
| 107 | `common_107` | 魚介 | **投網** | 技 | Utility / Debuff | 5 | 95% / Target | 敵全体 | 敵全体へ0.65倍Damage + 8秒間Evasion -8%。 |
| 108 | `common_108` | 魚介 | **三枚おろし** | 技 | 攻撃 / 状態・属性 | 5 | 95% / Hit | ランダムな生存敵 | 0.60倍×3Hit。TargetにTemperatureがある場合、各Hit+0.10倍。 |
| 109 | `common_109` | 魚介 | **魚群アタック** | 技 | Risk / Condition | 6 | 90% / Hit | ランダムな生存敵 | 0.45倍×4Hit。自身HP50%以下なら5Hit。 |
| 110 | `common_110` | 魚介 | **真珠砲** | 技 | Risk / Condition | 7 | 90% | ランダムな生存敵 | 1.80倍Damage。自身HP80%以上なら2.15倍。 |
| 111 | `common_111` | 魚介 | **出汁シャワー** | 技 | 状態・属性 | 7 | 95% / Target | 敵全体 | 敵全体へ0.80倍Damage + Cold 1。 |
| 112 | `common_112` | 魚介 | **高波** | 技 | 状態・属性 | 7 | 95% | Cold状態の敵を優先 | 1.60倍Damage + Cold 1。発動前Cold 3以上なら追加0.35倍Damage。 |
| 113 | `common_113` | 魚介 | **波乱万丈** | 技 | Risk / Condition | 6 | 90% | ランダムな生存敵 | 0.80～2.40倍のランダムDamage。最低倍率は自身の失HP率に応じ0.80～1.60倍まで線形上昇。 |
| 114 | `common_114` | 魚介 | **タコ足乱舞** | 技 | 状態・属性 / MultiHit | 8 | 90% / Hit | ランダムな生存敵 | 0.35倍×6Hit。各Hit命中時10%でTemperatureを1変化（Heat 1 / Cold 1を50:50で抽選）。 |
| 115 | `common_115` | 魚介 | **大漁祭り** | 恩恵 | 報酬 / Utility | — | — | Battle開始時 | ランダムレシピドロップ率×1.25相当。Party内重複は倍率加算式：最終倍率=1+0.25×装備数。固定・確定報酬には無効。 |
| 116 | `common_116` | 魚介 | **黒潮** | 恩恵 | 状態・属性 / 技回転 | — | — | Battle開始時 | 自身がTemperatureを実際に変化させるたび技Gauge+4%。 |
| 117 | `common_117` | 魚介 | **海千山千** | 恩恵 | Risk / Condition | — | — | Battle開始時 | 自身HP50%以下ではDamage+15%。自身HP80%以上では技CT -0.12秒。 |
| 118 | `common_118` | 野菜 | **ベジタブルアタック** | 技 | 状態・属性 | 5 | 95% | ランダムな生存敵 | 1.40倍Damage + Seed 1。 |
| 119 | `common_119` | 野菜 | **菜っ葉ビンタ** | 技 | 状態・属性 | 5 | 95% | ランダムな生存敵 | 1.35倍Damage + Cold 1。 |
| 120 | `common_120` | 野菜 | **ガーリック砲** | 技 | Debuff | 7 | 90% | ランダムな生存敵 | 1.70倍Damage + 8秒間Defense -10%。 |
| 121 | `common_121` | 野菜 | **葉っぱ乱舞** | 技 | 状態・属性 | 7 | 95% / Target | 敵全体 | 敵全体へ0.75倍Damage + Seed 1。 |
| 122 | `common_122` | 野菜 | **豊作** | 技 | 状態・属性 / Harvest | 7 | 95% | Seed 3以上の敵 | Seedを最大3消費。0.90倍 + 1Seedにつき0.25倍Damage。1Seedにつき自身HP6%回復。 |
| 123 | `common_123` | 野菜 | **畑荒らし** | 技 | 状態・属性 / Debuff | 7 | 95% | Seed状態の敵を優先 | 1.45倍Damage。Seedがある場合Seed 1消費 + 10秒間Defense -15%。 |
| 124 | `common_124` | 野菜 | **無農薬の祈り** | 技 | Utility / 回復 | 8 | 100% | Debuffを持つ味方がいる時、Debuff数最多の味方 | Debuffを2つ解除 + 最大HP15%回復。 |
| 125 | `common_125` | 野菜 | **産地偽装** | 恩恵 | 状態・属性 | — | — | Battle開始時 | Heat / Cold / Seedから1種類をランダム選択。Battle中、自身のその状態付与量+1。 |
| 126 | `common_126` | 野菜 | **ヴィーガンマシンガン** | 恩恵 | Buff / 通常攻撃 | — | — | Battle開始時 | 自身がBuffを受けるたび6秒間通常攻撃Damage+4%。再発動はduration延長。 |
| 127 | `common_127` | 野菜 | **緑黄色砲** | 恩恵 | 状態・属性 / 技回転 | — | — | Battle開始時 | 自身が付与したSeedを味方が消費するたび自身の技Gauge+8%。 |
| 128 | `common_128` | 野菜 | **地産地消** | 恩恵 | Buff / Party | — | — | Battle開始時 | 自身が付与したBuffの対象が野菜系統なら効果量+15%。それ以外ならduration+10%。 |
| 129 | `common_129` | 乳製品 | **チーズカッター** | 技 | Debuff | 5 | 95% | ランダムな生存敵 | 1.40倍Damage + 8秒間Defense -10%。 |
| 130 | `common_130` | 魚介 | **貝殻ガード** | 技 | Barrier・防御 / Evasion | 5 | 100% | Barrier/最大HP比が最も低い生存味方 | 最大HP12%Barrier + 8秒間Evasion+6%。 |
| 131 | `common_131` | 乳製品 | **カルシウムパンチ** | 技 | Barrier・防御 | 6 | 95% | ランダムな生存敵 | 1.55倍Damage。自身に最大HP8%Barrier。 |
| 132 | `common_132` | 乳製品 | **ミルクキャノン** | 技 | 状態・属性 | 7 | 90% | ランダムな生存敵 | 1.70倍Damage + Cold 2。 |
| 133 | `common_133` | 乳製品 | **チーズ投げ** | 技 | Debuff | 6 | 90% | ランダムな生存敵 | 1.45倍Damage + 10秒間技CT+0.12秒。 |
| 134 | `common_134` | 乳製品 | **ミルクシャワー** | 技 | 回復 / 攻撃 | 8 | 95% / Enemy Target | 敵全体 + 味方全体 | 敵全体へ0.65倍Damage。味方全員HP8%回復。味方側効果は必中。 |
| 135 | `common_135` | 乳製品 | **チーズフォンデュ** | 技 | 回復 / Buff | 8 | 100% | HP70%未満の味方がいる時、HP割合最低の味方 | HP22%回復 + 10秒間Defense+12%。 |
| 136 | `common_136` | 乳製品 | **ホッとミルク** | 技 | 回復 / SP | 8 | 100% | HPまたはSPが減った味方 / HP割合最低を優先 | HP18%回復 + 最大SP10%回復。 |
| 137 | `common_137` | 乳製品 | **カルシウム補給** | 恩恵 | 回復 / Buff | — | — | Battle開始時 | 自身が味方を回復した時、そのTargetへ6秒間Defense+6%。 |
| 138 | `common_138` | 乳製品 | **中身、骨太** | 恩恵 | Debuff Payoff | — | — | Battle開始時 | Targetに存在する異なるDebuff1種類につき、そのTargetへのDamage+4%。最大5種類=+20%。 |
| 139 | `common_139` | 乳製品 | **乳酸菌祭り** | 恩恵 | Debuff / 回復 | — | — | Battle開始時 | 自身が敵へDebuffを付与するたび、HP割合最低の味方を最大HP3%回復。ICD 1秒。 |
| 140 | `common_140` | タマゴ | **karaza** | 技 | 技回転 | 4 | 95% | ランダムな生存敵 | 1.35倍Damage + 自身の技Gauge+15%。 |
| 141 | `common_141` | タマゴ | **エッグボム** | 技 | 攻撃 / 状態・属性 | 5 | 95% | ランダムな生存敵 | 1.55倍Damage + Heat 1。 |
| 142 | `common_142` | 野菜 | **芽吹き** | 技 | Revive / Utility | 10 | 100% | ランダムな気絶味方 / 気絶味方がいる時のみ | HP25%で即時復活。復活時通常攻撃Gauge=0%、技Gauge=0%。individual CD 18秒。 |
| 143 | `common_143` | タマゴ | **黄身キャノン** | 技 | 攻撃 / 技回転 | 6 | 95% | ランダムな生存敵 | 1.75倍Damage。使用後、技Gauge+10%。 |
| 144 | `common_144` | タマゴ | **白身ビーム** | 技 | 攻撃 / 技回転 | 6 | 90% | ランダムな生存敵 | 1.55倍Damage。発動時のeffective技CTが3.0秒未満なら1.90倍。 |
| 145 | `common_145` | タマゴ | **たまご乱舞** | 技 | 技回転 / MultiHit | 7 | 90% / Hit | ランダムな生存敵 | 0.45倍×4Hit。使用後、技Gauge+12%。 |
| 146 | `common_146` | タマゴ | **黄身の大洪水** | 技 | 状態・属性 / 技回転 | 8 | 90% / Target | 敵全体 | 敵全体へ0.80倍Damage + Heat 1。命中した敵1体につき技Gauge+3%、最大24%。 |
| 147 | `common_147` | タマゴ | **孵化** | 技 | 回復 / Buff | 8 | 100% | 自身 / HP70%以下 | HP30%回復 + 8秒間Damage+15%。 |
| 148 | `common_148` | タマゴ | **固ゆで** | 技 | Barrier・防御 / 技回転 | 5 | 100% | 自身 | 8秒間Damage Reduction+15%。使用後、技Gauge+10%。 |
| 149 | `common_149` | タマゴ | **卵が先か鶏が先か** | 技 | Risk / Utility | 6 | 100% | 自身 | 10秒間Attack+18% または 技CT-0.25秒を50:50でランダム付与。 |
| 150 | `common_150` | タマゴ | **産みたてホヤホヤ** | 恩恵 | 技回転 | — | — | Battle開始時 | Battle開始から10秒間、技CT -0.25秒。 |
| 151 | `common_151` | タマゴ | **たまご祭り** | 恩恵 | 技回転 / Snowball | — | — | Battle開始時 | 技を5回使用するたびBattle終了まで技Damage+3%。上限なし。 |
| 152 | `common_152` | タマゴ | **味たま天国** | 恩恵 | SP / 技回転 | — | — | Battle開始時 | 技使用時20%で、その技の消費SPの30%を還元。 |
| 153 | `common_153` | スイーツ | **至福のモグモグ** | 技 | 回復 | 7 | 100% | HP60%未満の味方がいる時、HP割合最低の味方 | 最大HP35%回復。 |
| 154 | `common_154` | スイーツ | **ひとくちどうぞ** | 技 | 回復 / Utility | 6 | 100% | 負傷またはDebuffを持つ味方 | HP20%回復 + Debuff1つ解除。 |
| 155 | `common_155` | スイーツ | **おすそわけ** | 技 | 回復 / Buff | 7 | 100% | HP70%未満の味方がいる時、HP割合最低の味方 | HP25%回復 + 8秒間Attack+8%。 |
| 156 | `common_156` | スイーツ | **スイーツパーティー** | 技 | 回復 | 10 | 100% | 味方2体以上が負傷している時 | 味方全体HP18%回復。 |
| 157 | `common_157` | スイーツ | **ティータイム** | 技 | 回復 / SP | 9 | 100% | 味方にHPまたはSP減少者がいる時 | 味方全体HP10%回復 + 最大SP6%回復。 |
| 158 | `common_158` | スイーツ | **キャンディボム** | 技 | 攻撃 / Debuff | 5 | 95% | ランダムな生存敵 | 1.25倍Damage + 8秒間Defense -8%。 |
| 159 | `common_159` | スイーツ | **ホイップパンチ** | 技 | 攻撃 / 回復 | 5 | 95% | ランダムな生存敵 | 1.35倍Damage + HP割合最低の味方を最大HP8%回復。 |
| 160 | `common_160` | スイーツ | **ご褒美タイム** | 恩恵 | 報酬 / Utility | — | — | Battle開始時 | 戦闘勝利時の獲得経験値+15%。Party内重複可、加算。 |
| 161 | `common_161` | スイーツ | **食後のデザート** | 恩恵 | Overheal | — | — | Battle開始時 | 自身がHP100%の味方へ行う回復で発生するOverheal Event量+20%。 |
| 162 | `common_162` | スイーツ | **別腹** | 恩恵 | Overheal / 技回転 | — | — | Battle開始時 | 自身がOverhealを発生させるたび技Gauge+8%。 |
| 163 | `common_163` | スイーツ | **ほっぺが落ちる** | 恩恵 | Buff | — | — | Battle開始時 | 自身がBuffを付与した味方がHP80%以上なら、そのBuff効果量+12%。 |

## 5.3 高級級

| ID | Skill ID | 系統 | Skill名 | 種別 | 大分類 | SP | 命中 | Target / Auto-use | Realtime Effect |
|---:|---|---|---|---|---|---:|---:|---|---|
| 164 | `common_164` | パン | **パンチライン** | 技 | Barrier・防御 / 攻撃 | 7 | 95% | ランダムな生存敵 | 1.80倍Damage。自身にBarrierがある場合、追加0.45倍Damage + Barrier/最大HP比が最も低い味方へ最大HP8%Barrier。 |
| 165 | `common_165` | パン | **オーブン直送** | 技 | Barrier・防御 / 攻撃 | 8 | 90% | ランダムな生存敵 | 2.10倍Damage。与Damageの15%分を自身のBarrierとして獲得。 |
| 166 | `common_166` | パン | **パン祭り** | 技 | Barrier・防御 / Party | 10 | 100% | 味方2体以上のBarrierが各最大HP20%未満の時 | 味方全体へ最大HP14%Barrier + 10秒間Damage Reduction 8%。 |
| 167 | `common_167` | パン | **パンパカパーン！** | 恩恵 | Barrier・防御 / Buff | — | — | Battle開始時 | 自身が味方へBarrierを与えるたび、その味方へ10秒間Damage+8%。再付与はduration延長。 |
| 168 | `common_168` | ご飯 | **かき御飯** | 技 | Heavy / Finisher | 9 | 90% | ランダムな生存敵 | 2.50倍Damage。前回この技を使用してから行った通常攻撃1Actionにつき+0.12倍、最大8回分。 |
| 169 | `common_169` | ご飯 | **米騒動** | 技 | 通常攻撃 | 9 | 90% / Target | 敵全体 | 敵全体へ1.20倍Damage。命中した敵1体につき自身の通常攻撃Gauge+10%。 |
| 170 | `common_170` | ご飯 | **米雪崩** | 技 | Heavy / Finisher | 11 | 85% | 前回Reset後に通常攻撃5Action以上行った時、ランダムな生存敵 | 3.20倍Damage。発動後、条件用通常攻撃カウントをReset。 |
| 171 | `common_171` | ご飯 | **銀シャリ一閃** | 技 | Heavy / Finisher | 12 | 85% | 前回Reset後に通常攻撃8Action以上行った時、HP割合最低の生存敵 | 3.80倍Damage。条件を満たすまで抽選Pool外。発動後、条件用通常攻撃カウントをReset。 |
| 172 | `common_172` | ご飯 | **米一粒の恩** | 恩恵 | 通常攻撃 / Heavy | — | — | Battle開始時 | 通常攻撃10Actionごとに、次に使用するHeavy / FinisherのSP cost -50%。1回消費。 |
| 173 | `common_173` | ご飯 | **大豊作** | 恩恵 | 通常攻撃 / Snowball | — | — | Battle開始時 | 通常攻撃15ActionごとにBattle終了まで通常攻撃Damage+5%、Heavy / Finisher Damage+3%。上限なし。 |
| 174 | `common_174` | 麺 | **やばいクレーマーアタック** | 技 | SP / 攻撃 | 7 | 90% | SPを持つ敵を優先 | 1.60倍Damage + Targetの現在SP10%吸収。吸収成功時、技Gauge+15%。 |
| 175 | `common_175` | 麺 | **豪快湯切り** | 技 | SP | 8 | 95% | 自身SP70%以下の時のみ、ランダムな生存敵 | 1.90倍Damage + 最大SP15%回復。 |
| 176 | `common_176` | 麺 | **天空落とし** | 技 | SP / Heavy | 10 | 85% | 自身SP60%以上、ランダムな生存敵 | 2.80倍Damage。自身SP80%以上なら3.60倍。 |
| 177 | `common_177` | 麺 | **麺圧プレス** | 技 | 通常攻撃 / Heavy | 9 | 90% | ランダムな生存敵 | 2.20倍Damage + 自身へ8秒間通常攻撃CT -0.20秒。 |
| 178 | `common_178` | 麺 | **超極太麺** | 恩恵 | 通常攻撃 / SP | — | — | Battle開始時 | 通常攻撃Damage+20%、通常攻撃CT+0.10秒。通常攻撃命中時SP+2。 |
| 179 | `common_179` | 麺 | **熱湯注意** | 恩恵 | 状態・属性 / SP | — | — | Battle開始時 | 通常攻撃命中時15%でHeat 1付与。自身がHeatを実際に付与した時SP+1。SP回復側ICD 0.5秒。 |
| 180 | `common_180` | 肉 | **肉塊プレス** | 技 | 攻撃 / 吸収 | 10 | 90% | ランダムな生存敵 | 2.80倍Damage。自身HP50%以下なら25%Drain、それ以外は10%Drain。 |
| 181 | `common_181` | 肉 | **丸焼き** | 技 | 状態・属性 / 吸収 | 12 | 85% | Heat 3以上の敵を優先 | 3.00倍Damage + Heat 2。発動前Heat 3以上なら3.80倍 + 15%Drain。 |
| 182 | `common_182` | 肉 | **弱肉強食** | 技 | Risk / Finisher | 11 | 90% | HP40%以下の敵がいる時のみ、HP割合最低の敵 | 3.20倍Damage + 20%Drain。 |
| 183 | `common_183` | 肉 | **酒池肉林** | 恩恵 | 吸収・自己維持 / Barrier | — | — | Battle開始時 | HP吸収で実際に回復するたび、その実回復量20%分Barrier獲得 + 8秒間Damage+8%。 |
| 184 | `common_184` | 魚介 | **津波** | 技 | 状態・属性 | 10 | 90% / Target | 敵全体 | 敵全体へ1.15倍Damage + Cold 2。 |
| 185 | `common_185` | 魚介 | **職人の一太刀** | 技 | Temperature Shock / 攻撃 | 9 | 95% | \|Temperature\|が最大の生存敵を優先 | 2.40倍Damage。Heat側TargetにはCold 2、Cold側TargetにはHeat 2を付与し、反対Temperatureによる相殺・Shockを狙う。 |
| 186 | `common_186` | 魚介 | **漁船突撃** | 技 | Risk / Condition | 10 | 90% | HP割合が最も高い生存敵 | 2.70倍Damage。自身HP50%以下なら3.40倍 + 技Gauge+20%。 |
| 187 | `common_187` | 魚介 | **ポセイドンハンマー** | 技 | 状態・属性 / Heavy | 12 | 85% | Freeze中または\|Temperature\|4以上の敵がいる時のみ、その条件Target | 3.80倍Damage。 |
| 188 | `common_188` | 魚介 | **潮目読み** | 恩恵 | 状態・属性 / Risk | — | — | Battle開始時 | 自身HP80%以上ではTemperature付与量+1。自身HP50%以下ではTemperature状態の敵へのDamage+20%。 |
| 189 | `common_189` | 魚介 | **荒波の覚悟** | 恩恵 | Risk / Condition / 状態・属性 | — | — | Battle開始時 | Damageを受けるたび10秒間Damage+6%、Temperature付与量+1。再発動はduration延長。 |
| 190 | `common_190` | 野菜 | **収穫祭** | 技 | 状態・属性 / Harvest | 8 | 95% | Seed 3以上の敵がいる時、そのTarget | Seedをすべて消費。0.90倍 + 1Seedにつき0.45倍Damage。消費1SeedにつきHP割合最低の味方を最大HP4%回復。 |
| 191 | `common_191` | 野菜 | **大地の恵み** | 技 | 回復 / Buff | 9 | 100% | HP70%以下の味方がいる時、HP割合最低の味方 | 最大HP30%回復 + 10秒間Attack+10%、Defense+10%。 |
| 192 | `common_192` | 野菜 | **産地直送** | 技 | 状態・属性 / 攻撃 | 9 | 90% | ランダムな生存敵 | 2.30倍Damage + Seed 2。発動前からSeed状態ならさらにSeed+1。 |
| 193 | `common_193` | 野菜 | **ベジタブルシャワー** | 技 | 状態・属性 | 9 | 90% / Target | 敵全体 | 敵全体へ0.90倍Damage + Seed 1 + Cold 1。 |
| 194 | `common_194` | 野菜 | **大収穫** | 技 | 状態・属性 / Harvest | 10 | 90% / Target | 敵全体のSeed総数6以上の時 | 各敵からSeedを最大2消費。敵全体へ0.60倍 + 総消費Seed1つにつき0.15倍Damage。味方全体を総消費Seed1つにつき最大HP3%回復。 |
| 195 | `common_195` | 野菜 | **野菜盛り** | 技 | Buff / Regen | 10 | 100% | 味方全体 | 10秒間Attack+12%、Defense+12% + 6秒Regen（1秒ごとに最大HP3%回復）。 |
| 196 | `common_196` | 野菜 | **野菜は美味しいから食べるんだよ** | 恩恵 | Buff / 回復 | — | — | Battle開始時 | 自身が味方へBuffを付与するたび、そのTargetを最大HP5%回復。 |
| 197 | `common_197` | 野菜 | **畑の底力** | 恩恵 | 状態・属性 / Snowball | — | — | Battle開始時 | 自身が付与したSeedが誰かに消費されるたび、Battle終了まで自身のBuff効果量+1%。上限なし。 |
| 198 | `common_198` | 野菜 | **旬の恵み** | 恩恵 | Buff / Party | — | — | Battle開始時 | 12秒ごとにランダムな生存味方へ10秒間Attack+6%、Defense+6%。 |
| 199 | `common_199` | 乳製品 | **牛乳瓶バズーカ** | 技 | Debuff / 状態・属性 | 9 | 90% | ランダムな生存敵 | 2.40倍Damage + Cold 2 + 10秒間Attack -10%。 |
| 200 | `common_200` | 乳製品 | **チーズプレス** | 技 | Debuff / 状態・属性 | 9 | 90% | Cold状態の敵を優先 | 2.20倍Damage + 10秒間Defense -15%。発動前Cold 2以上ならさらに10秒間技CT+0.15秒。 |
| 201 | `common_201` | 乳製品 | **バタースコール** | 技 | Debuff / 状態・属性 | 10 | 90% / Target | 敵全体 | 敵全体へ0.95倍Damage + Cold 1 + 10秒間Damage Taken+8%。 |
| 202 | `common_202` | 乳製品 | **濃厚ミルク砲** | 技 | Debuff Payoff / 回復 | 10 | 90% | 異なるDebuff種類数が最も多い敵を優先。Debuff2種類以上なら優先度上昇 | 2.10倍 + 異なるDebuff1種類につき+0.25倍、最大6種類=3.60倍。Debuff1種類につきHP割合最低の味方を最大HP3%回復。 |
| 203 | `common_203` | 乳製品 | **無限生クリーム** | 恩恵 | 回復 / Overheal / Barrier | — | — | Battle開始時 | 自身のHeal量+10%。自身が発生させたOverheal量の100%をBarrierへ変換。 |
| 204 | `common_204` | 乳製品 | **ミルクフェスティバル** | 恩恵 | Debuff / 状態・属性 | — | — | Battle開始時 | 自身が敵へDebuffを新規付与した時、その敵へCold 1。TargetごとICD 3秒。 |
| 205 | `common_205` | タマゴ | **エッグバズーカ** | 技 | 攻撃 / 技回転 | 9 | 90% | ランダムな生存敵 | 2.50倍Damage + 使用後技Gauge+20%。 |
| 206 | `common_206` | タマゴ | **黄身爆弾** | 技 | 状態・属性 / 技回転 | 9 | 90% | ランダムな生存敵 | 2.20倍Damage + Heat 2。発動前Heat 3以上なら使用後技Gauge+25%。 |
| 207 | `common_207` | タマゴ | **白身の大波** | 技 | 技回転 / 全体 | 10 | 90% / Target | 敵全体 | 敵全体へ1.00倍Damage。命中Target1体につき技Gauge+8%、最大24%。 |
| 208 | `common_208` | タマゴ | **産卵ラッシュ** | 技 | 技回転 / MultiHit | 10 | 90% / Hit | ランダムな生存敵 | 0.40倍×6Hit。命中1Hitごとに技Gauge+3%。 |
| 209 | `common_209` | タマゴ | **殻ごとプレス** | 技 | 攻撃 / 技回転 | 11 | 85% | ランダムな生存敵 | 3.20倍Damage。使用後、技Gaugeを30%まで即時回復。 |
| 210 | `common_210` | タマゴ | **完全栄養** | 恩恵 | 技回転 / Snowball | — | — | Battle開始時 | 技を6回使用するたびBattle終了まで技CT -0.03秒。上限なし、最低CT0.1秒。 |
| 211 | `common_211` | タマゴ | **エッグストーム** | 恩恵 | Repeat / 技回転 | — | — | Battle開始時 | 技使用時20%で、その技をSP消費なし・35% potencyで1回Repeat。RepeatはSecondary executionとして扱い、自身を再Triggerしない。 |
| 212 | `common_212` | スイーツ | **キャラメルキャノン** | 技 | 攻撃 / 回復 / Buff | 8 | 95% | ランダムな生存敵 | 1.80倍Damage + HP割合最低の味方を最大HP15%回復 + 8秒間Attack+8%。 |
| 213 | `common_213` | スイーツ | **シュガー連打** | 技 | MultiHit / 回復 | 8 | 90% / Hit | ランダムな生存敵 | 0.50倍×4Hit。命中1HitごとにHP割合最低の味方を最大HP2.5%回復。 |
| 214 | `common_214` | スイーツ | **虫歯注意！** | 技 | Debuff / Heavy | 10 | 85% | Debuff状態の敵を優先 | 2.80倍Damage + 10秒間Defense -18%。発動前からDebuffがある場合3.20倍。 |
| 215 | `common_215` | スイーツ | **デザートビュッフェ** | 恩恵 | Overheal / Barrier / Buff | — | — | Battle開始時 | 自身が発生させたOverheal量50%をBarrier化し、その味方へ10秒間Attack+10%、Defense+10%。 |

## 5.4 黄金級

| ID | Skill ID | 系統 | Skill名 | 種別 | 大分類 | SP | 命中 | Target / Auto-use | Realtime Effect |
|---:|---|---|---|---|---|---:|---:|---|---|
| 216 | `common_216` | パン | **パンデミック** | 技 | Barrier・防御 / Snowball | 12 | 100% | 味方全体 | 味方全体に最大HP20%Barrierを付与。**その20%Barrier付与後の現在Barrier**が最大HP50%以上なら、そのTargetはさらに、その時点の現在Barrierの10%分Barrierを獲得。12秒間Damage Reduction+10%。individual CD 6秒。 |
| 217 | `common_217` | パン | **一斤入魂** | 恩恵 | Barrier・防御 / Snowball | — | — | Battle開始時 | Barrier獲得量+40%。さらに自身Barrierが最大HP以上ならDamage+25%。 |
| 218 | `common_218` | ご飯 | **一粒万倍** | 技 | Heavy / Finisher | 14 | 85% | 前回使用後に通常攻撃10Action以上 / HP割合最低の敵 | 2.50倍 + 前回使用後の通常攻撃1Actionにつき+0.25倍Damage。上限なし。発動後カウントReset。 |
| 219 | `common_219` | ご飯 | **銀シャリ魂** | 恩恵 | 通常攻撃 / Heavy / Snowball | — | — | Battle開始時 | 通常攻撃10ActionごとにBattle終了まで通常攻撃CT -0.02秒 + Heavy / Finisher Damage+5%。上限なし。 |
| 220 | `common_220` | 麺 | **替え玉ラッシュ** | 技 | SP / 技回転 | 0 | 100% | 自身 / SP80%以下 | 最大SP35%回復 + 通常攻撃Gauge+50% + 技Gauge+35%。individual CD 12秒。 |
| 221 | `common_221` | 麺 | **無限替え玉** | 恩恵 | SP / 技回転 | — | — | Battle開始時 | SPを1以上回復するたび技Gauge+10%。回復直前SP30%以下なら+20%。ICD 0.5秒。 |
| 222 | `common_222` | 肉 | **ミートハンマー** | 技 | 状態・属性 / 吸収 / Heavy | 14 | 85% | Heat 3以上の敵のみ / Heat最大の敵 | 4.20倍Damage。Heatを最大3消費し、1Heatにつき+0.40倍。与Damage30%Drain。 |
| 223 | `common_223` | 肉 | **デミグラス砲** | 技 | Risk / Finisher / 吸収 | 18 | 75% | 敵HP50%以下または自身HP40%以下 / HP割合最低の敵 | 基本5.50倍Damage。自身HP40%以下なら7.00倍。与Damage35%Drain。Targetを気絶させた場合、最大SP25%回復。 |
| 224 | `common_224` | 魚介 | **ロブスターキャノン** | 技 | Temperature Shock / Heavy | 14 | 85% | \|Temperature\|4以上の敵のみ | 4.20倍Damage。Heat側ならCold 4、Cold側ならHeat 4を1Effectで付与し、Temperature Shockを狙う。 |
| 225 | `common_225` | 魚介 | **一刀両断** | 技 | Risk / Finisher | 16 | 80% | HP35%以下またはFreeze中の敵のみ / HP割合最低を優先 | 6.00倍Damage。Freeze中なら7.00倍。Targetを気絶させた場合、自身の技Gaugeを100%まで進める。 |
| 226 | `common_226` | 野菜 | **実り尽くし** | 技 | 状態・属性 / Harvest / 回復 | 12 | 95% / Target | 敵全体のSeed合計8以上 | 全敵のSeedをすべてHarvest。各敵は自身から消費されたSeed1つにつき0.35倍Damage。味方全体は総消費Seed1つにつき最大HP3%回復。 |
| 227 | `common_227` | 野菜 | **豊穣の連鎖** | 恩恵 | 状態・属性 / Buff / Snowball | — | — | Battle開始時 | Seedを消費するたび40%で同じ敵へSeed 1を再付与。Seed累計5個消費ごとにBattle終了まで自身のBuff効果量+2%。上限なし。 |
| 228 | `common_228` | 乳製品 | **カルシウムクラッシャー** | 技 | Debuff / Cold / Control | 13 | 85% | ColdまたはDebuff状態の敵を優先 | 3.80倍Damage + Cold 2 + 12秒間Defense -20% + 技CT+0.20秒。Freeze中なら現在Freeze duration+0.5秒（Boss Control倍率適用）。 |
| 229 | `common_229` | タマゴ | **完全栄養砲** | 技 | 攻撃 / 技回転 / Scaling | 14 | 85% | ランダムな生存敵 | 4.00倍Damage + このBattle中の自身の技使用累計1回につき+0.15倍。上限なし。使用後技Gauge+50%。 |
| 230 | `common_230` | タマゴ | **無限たまご機関** | 恩恵 | 技回転 / Snowball | — | — | Battle開始時 | 技使用時に技Gauge+8%。さらに技10回使用ごとにBattle終了まで技CT -0.03秒 + 技Damage+3%。上限なし、最低CT0.1秒。 |
| 231 | `common_231` | スイーツ | **夢のスイーツバイキング** | 技 | 回復 / Buff / Overheal | 15 | 100% | 味方1体以上がHP70%以下、または味方に有効なBuffが2個未満 | 味方全体を最大HP35%回復 + 12秒間Attack+15%、Defense+15%。このSkillで発生したOverhealは100%Barrierへ変換。 |

---

# 6. 実装時のデータ項目

最低限、各Skill Masterは以下を保持する。

```text
id
name
tier
skillType            // active | passive
foodGroup
primaryCategory
spCost
accuracy
targetRule
targetFilter
autoUseCondition
damage / heal
durationSeconds
individualCooldownSeconds
status / stack
gaugeEffect
passiveTrigger
specialEffect
```

必要に応じて、1Skill内に複数Effectを配列として保持する。

---

# 7. Balance方針

- 本MasterはBuild構造とSkill役割を正式化するもの。
- Damage倍率、SP、duration、CT、確率等はBattle Lab / Batch Simulationで調整可能。
- 調整時もSkillの役割・Auto-use思想・Build上の立ち位置は原則維持する。
- Snowballによる大幅なインフレは成功報酬として許容する。
- Hard Capより、4Skill枠・SP・Setup時間・条件・気絶Risk・Party構成で成立難度を作る。

---

# 8. 現行得意Skill分類

| 料理系統 | 得意Skill分類 |
|---|---|
| タマゴ | 攻撃 / 技回転 |
| 肉 | 攻撃 / 状態・属性 / 吸収・自己維持 |
| 魚介 | 攻撃 / 状態・属性 / Risk / Condition |
| スイーツ | 回復 / Buff |
| パン | Barrier・防御 / Utility |
| ご飯 | 通常攻撃 / Heavy / Finisher |
| 麺 | 通常攻撃 / SP |
| 野菜 | Buff / 状態・属性 |
| 乳製品 | Debuff / 回復 / 状態・属性 |

得意以外の分類も取得可能であり、非得意分類については系統間で極端な偏りを作らない。

---

# 9. Version 1.0での重要な修正点

- 人気級102件をFood数比に合わせて再配分。
- Common Revive `芽吹き` を追加。
- Common Counter `潮返し` を追加。
- 自傷 / HP→SP変換 `レア焼き` / `脂を燃やす` を追加。
- Barrier消費Payoff `脂身砕き` を追加。
- Debuff数Payoffを `中身、骨太` / `濃厚ミルク砲` に実装。
- `ご褒美効果` と `ご褒美タイム` の名称衝突を解消。
- `クリムパンチ` を `ホイップパンチ` へ改名。
- Reward系恩恵3種を正式採用。
- Poison / MarkはCommon Core Mechanicとして不採用。

# 10. Version 1.1での重要な修正点

- `パンデミック` の追加Barrier判定順を明確化。
  - まず味方全体へ最大HP20%Barrierを付与する。
  - その**付与後の現在Barrier**が最大HP50%以上なら、付与後Barrier量の10%を追加Barrierとして獲得する。
- Overhealを参照する複数Skill / 恩恵は、同一Overheal Eventに対して**独立Triggerとしてすべて発動**する。
- Overheal→Barrier変換は排他的に上書きせず、元の `OverhealEvent.value` を各Triggerが個別参照し、結果を加算する。
- `無限生クリーム` + `デザートビュッフェ` + `夢のスイーツバイキング` の同時成立を正式に許容する。
