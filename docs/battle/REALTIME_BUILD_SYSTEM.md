# タマゴゥ！ Realtime Battle
# Skill / Build System 実装引き継ぎ仕様

**Document:** `REALTIME_BUILD_SYSTEM.md`  
**Status:** Realtime Battle Build System 現行仕様  
**Purpose:** 実装チャット・Skill再設計チャット間の共通参照用  
**Scope:** Skill / Build / Attribute / Status / Synergy / Battle Engine前提

---

# 1. 目的

「タマゴゥ！」のバトルは、旧ターン制コマンドバトルから、

**リアルタイム・セミオート・編成重視型バトル**

へ移行する。

戦闘中に正しいコマンドを選ぶことではなく、

- Foodを集める
- Skillを取得する
- ミラクル調理でSkillを継承する
- 0～4枠のSkillを装備する
- Party 3体を編成する
- Food系統・Skill・状態・ResourceのSynergyを組む
- Auto BattleでBuildが回る様子を見る
- 新しい組み合わせを発見する

ことを主な面白さとする。

最重要方針は、

> **Buildを考えている時間そのものを楽しくすること**

である。

---

# 2. Battle基本仕様

## 2.1 基本形式

- 味方：最大3体
- 敵：複数体対応
- 戦闘中のPlayer操作：原則「降参」のみ
- Skill選択：自動
- Target選択：自動
- キャラ交代：なし
- 手動通常攻撃：なし

---

## 2.2 通常攻撃

全Combatant共通で、

**基本CT：1秒**

とする。

通常攻撃Gaugeは `0.0 ～ 1.0` で進行する。

基本式：

```text
gauge += deltaTime / effectiveCooldown
```

`1.0` に到達すると通常攻撃を行う。

基本Target：

**生存している敵からランダム**

仲間割れは発生しない。

---

## 2.3 技

各Combatantは通常攻撃Gaugeとは別に、

**技Gaugeを1本**

持つ。

基本CT：

**3秒**

技Gaugeが満タンになると、装備中の「技」のうち、

- 現在SPで使用可能
- 有効Targetが存在する
- 発動条件を満たす
- individual cooldown等の制約を満たす

ものだけを候補にし、その中からランダムで1つ使用する。

候補が0件の場合：

- 何も発動しない
- 技Gaugeの1cycleは消費
- Gaugeをリセット
- 次のCTへ移行

---

## 2.4 Skill

旧「技」の上位概念として、

**Skill**

を使用する。

Skillは以下の2種類。

### 技

Battle中に技Gaugeから自動発動するActive Skill。

### 恩恵

装備していることで効果を発揮するPassive Skill。

---

## 2.5 Skill装備

1Foodにつき、

**0～4個**

までSkillを装備可能。

技と恩恵の割合は自由。

例：

- 技4 / 恩恵0
- 技3 / 恩恵1
- 技2 / 恩恵2
- 技1 / 恩恵3
- 技0 / 恩恵4
- Skill 0

同一Food内で同じSkillの重複装備は禁止。

取得済みSkillの所持数自体は無制限。

---

# 3. Battle開始

Battle開始前に、

- 戦闘開始
- 降参

の二択を表示する。

「戦闘開始」選択後、

1. Battle開始処理
2. 装備中の恩恵を一斉適用
3. 恩恵Effectを連続表示
4. 通常攻撃Gauge / 技Gaugeの初期値を設定
5. Realtime Battle開始

とする。

恩恵演出中はBattle Clockを進めない。

---

## 3.1 Battle開始時Gauge

各Combatantの、

- 通常攻撃Gauge
- 技Gauge

は、

**0～99%**

のランダムな進行状態から開始する。

目的：

全キャラクターが完全に同じリズムで行動することを防ぐ。

---

## 3.2 SP初期値

Battle開始時のSPは、

**Max SP**

から開始する。

SP自然回復は存在しない。

---

# 4. SP Economy

SPはActive Skill使用時に消費する。

**SP自然回復なし。**

SPの回復・維持は、

- SP回復技
- SP吸収
- 通常攻撃時SP回復
- Skill発動時SP還元
- 恩恵
- その他特殊Effect

などによって行う。

SP economyそのものをBuild要素として扱う。

---

# 5. Realtime処理ルール

## 5.1 通常攻撃と技が同時Readyの場合

同一Foodの、

- 通常攻撃
- 技

が同一simulation timestampでReadyになった場合、

**1つのAction Set**

として処理する。

基本順：

```text
通常攻撃
↓
技
↓
Action Set終了
↓
勝敗判定
```

両方とも発動し、片方をキャンセルしない。

---

## 5.2 複数Foodが同一timestampでReadyの場合

固定優先順位を使用する。

```text
味方1
↓
敵1
↓
味方2
↓
敵2
↓
味方3
↓
敵3
```

同一Food内では前述のAction Setルールを適用する。

---

## 5.3 Effect処理

Damage / Heal / SP / Buff / Debuff / Revive等のGameplay Effectは、

**発動時に即時処理**

する。

Animation / VFX / Motion / SEはPresentationとして扱う。

Animation中もBattle Logic上の時間は進行する。

---

## 5.4 勝敗判定

Action Set終了後に勝敗を判定する。

勝敗が確定した時点で、

- 後続Action Set
- 未処理Action
- 予約済み行動

はキャンセルする。

---

# 6. Cooldown

基本値：

- 通常攻撃CT：1.0秒
- 技CT：3.0秒

Cooldown変更は、

**加算方式**

で扱う。

最低CT：

- 通常攻撃CT：0.1秒
- 技CT：0.1秒

0.1秒未満にはならない。

Build完成時に0.1秒へ到達すること自体は許容する。

---

# 7. 気絶 / 復活

HPが0になると、

**気絶**

する。

気絶中：

- 通常攻撃不可
- 技使用不可
- 通常攻撃Gauge停止
- 技Gauge停止
- 通常Target外
- 通常回復Target外
- 自動復活なし

一時Buff / Debuffは気絶時にすべて解除する。

Battle開始時に適用された恩恵は、原則として所有者が気絶してもBattle終了まで残る。

Skill個別に、

「自身が生存している間」

等の条件を設定することは可能。

---

## 7.1 復活

Revive Skill / 特殊Effectによってのみ復活可能。

復活時：

```text
通常攻撃Gauge = 0%
技Gauge = 0%
```

から再開する。

旧仕様の自動復活は廃止。

---

# 8. Buff / Debuff

旧Turn制のdurationは廃止し、

**秒数**

で管理する。

旧仕様からの目安：

- 旧1Turn ≒ 3秒
- 旧3Turn ≒ 10秒

ただし個別SkillはRealtime向けに自由に再調整してよい。

---

## 8.1 Stackルール

### 同じSkill由来

同じSkillから同じEffectを再度受けた場合：

- 効果量はStackしない
- 加算 / 乗算しない
- durationを延長する

### 別Skill由来

別Skillからの同種Effectは、

**原則Stack可能**

とする。

---

## 8.2 duration上限

**同一Skill由来のBuff / Debuff durationに最大上限を設けない。**

繰り返し再付与することで、

- 30秒
- 60秒
- 100秒
- 実質Battle終了まで

と延長されてもよい。

これはBuff BuildにおけるSnowball成功報酬として扱う。

---

# 9. Barrier

BarrierはHPとは別の耐久Resourceとして扱う。

重要：

**BarrierにはGlobal上限を設けない。**

Barrierは無限に蓄積可能。

例：

```text
Barrier生成
↓
Barrier生成量増加
↓
大量Barrier蓄積
↓
Barrier量を参照して攻撃強化
↓
Barrierを消費して大Damage
```

のようなSnowball Buildを正式に許容する。

---

# 10. Overheal

Overhealは独立した保存Resourceにはしない。

例：

```text
HP 70 / 100
Heal 60
```

の場合、

```text
実回復量 = 30
OverhealEvent.value = 30
```

とする。

余剰回復量は、

**イベント値**

として取得する。

通常は保存しない。

恩恵等が存在する場合のみ、

- Barrierへ変換
- SPへ変換
- Damageへ変換
- Buffへ変換

等に使用する。

例：

```text
Overhealの100%をBarrierへ変換
```

を装備している場合、

```text
Barrier +30
```

となる。

---

# 11. Snowball設計方針

Buildによるインフレ・Snowballは、

**基本的に歓迎する。**

完成したBuildが、

- Barrierを大量蓄積
- Buff durationを大量貯金
- 通常攻撃CT 0.1秒
- Skillを高速回転
- Bossをほぼ永久Freeze
- 攻撃力が大幅上昇

などの状態へ到達してよい。

ただし、

**簡単には成立させない。**

Hard Capで抑えるのではなく、

- Skill 4枠
- Party 3体
- SP
- Setup時間
- 状態維持
- Food系統
- 特定Skill
- individual cooldown
- 条件
- 気絶による一時Buff消滅
- 敵の妨害
- 習得 / 継承難度

等によって成立難度を持たせる。

設計思想：

> **上限で抑えるのではなく、到達難度で抑える。**

---

# 12. Periodic Effect

Periodic Effectは、

**各Effectが付与された時点から独立してTick**

する。

Battle全体の共通Tickには同期させない。

例：

```text
Regen A
3.2秒に付与
→ 4.2
→ 5.2
→ 6.2
```

```text
Heat B
3.7秒に付与
→ 4.7
→ 5.7
→ 6.7
```

---

# 13. Attribute / Stack System

現在の主要候補：

- Temperature
- Seed
- Mark（採用保留）
- Buff / Debuff
- Regen
- Barrier

---

# 14. Temperature System

Heat / ColdをRealtime Buildの中核Attribute Mechanicとする方向。

Temperatureは1本の状態として扱う案を基本とする。

```text
Cold ← -5 -4 -3 -2 -1  0  +1 +2 +3 +4 +5 → Heat
```

---

## 14.1 Heat

Heat方向へTemperatureを進める。

主な役割候補：

- Slip Damage
- Heat Stack参照Damage
- Heat維持による強化
- Heat消費Heavy / Finisher
- Heat状態Targetへの特効

Heat最大状態を自動消費する必要はない。

Heatを維持してSlip Damageを稼ぐBuildと、

Heatを消費して大Damageへ変えるBuildの両立を目指す。

---

## 14.2 Cold

Cold方向へTemperatureを進める。

主な役割候補：

- 通常攻撃CT延長
- 技CT延長
- Freeze
- Gauge停止
- Freeze Targetへの特効

Coldを深く積むほどControl性能が上昇する方向を想定。

---

## 14.3 Freeze

Cold系の強力Control。

通常敵よりBossはFreeze等のControl Durationを軽減する。

ただし、

**究極にFreezeへ振り切ったBuildならBossを永久停止できる余地を残す。**

Bossを完全Control Immuneにはしない。

---

## 14.4 Temperature Shock

Heat / Coldの混成Buildとして、

急激なTemperature変化による特殊Damage / Burstを検討する。

例：

```text
Heat状態
↓
Coldを大量付与
↓
急激な温度変化
↓
Temperature Shock
```

詳細数値・発生条件は別途決定。

---

# 15. Seed / Harvest

Grass / 野菜系の中核候補。

SeedをTargetへ蓄積し、

**Harvest**

によって消費・利用する。

主な利用先：

- Damage
- HP Heal
- SP Heal
- Barrier
- Buff

単なる状態付与ではなく、

**育てる → 収穫する**

という料理・植物らしいMechanicにする。

---

# 16. 状態の自然消滅

現在の方針：

- Temperature
- Seed
- Mark（採用する場合）

は、

**10秒間追加付与・更新がなければ消滅**

する。

新たに付与・更新された場合、消滅Timerを再び10秒へ戻す。

---

# 17. Poison

食べ物ゲームの世界観との相性を考慮し、

**Poison / 毒状態は不採用。**

同等のSlip Damage系Mechanicが必要になった場合は、

- 辛味
- 刺激
- 焦げ
- その他料理世界観に合う状態

等を別途検討する。

現時点では新状態を無理に追加しない。

---

# 18. Combo

厳密な、

```text
A → B → C → D
```

を要求するCombo Systemは、

**Battleの必須Core Mechanicにはしない。**

重要なのは、

「コンボを決めること」

ではなく、

**Buildが回り始めること**

である。

Auto-use conditionを利用した自然な連携は歓迎するが、複雑なCombo入力・Combo順序を前提にしない。

---

# 19. Auto-use Condition

Auto BattleではPlayerがSkillを手動選択しない。

そのためSkill自身に、

- Target条件
- 発動条件
- Auto-use condition

を持たせる。

例：

### Heal

HPが減っている味方が存在する時だけ候補。

### Revive

気絶している味方が存在する時だけ候補。

### Finish Skill

HP30%以下の敵が存在する時だけ候補。

### Stack Finisher

Heat 4以上の敵がいる時だけ候補。

---

## 19.1 Skill格によるAuto-use性能差

すべてのFinisherを効率よく動かす必要はない。

下位Skillには、

**効率的には動かないFinisher**

も必要。

例：

### 下位Finisher

```text
Heatを全消費してDamage
Auto-use条件なし
```

Heat 1でも使用する可能性がある。

### 上位Finisher

```text
Heat 4以上の敵がいる時のみ候補
Heatを全消費して大Damage
```

Skillの完成度差を、

- Damage倍率
- SP
- 追加Effect

だけでなく、

**Auto-use条件の賢さ**

でも表現する。

---

# 20. Individual Cooldown

基本技Gaugeは3秒だが、

強力なSkillには、

**individual cooldownSeconds**

を積極的に使用してよい。

例：

```text
技Gauge = 3秒
このSkill自身のCooldown = 12秒
```

これにより、

- 軽量技
- Engine
- Finisher
- 超大型技

を同一技Gauge内で共存させる。

---

# 21. Overtime

長期戦の無限化対策としてOvertimeを導入する。

開始時間：

- 通常戦闘：150秒
- Boss戦：300秒

Overtime開始後、

**全CombatantのDamage Takenを徐々に増加**

させる。

Healing Reductionは現時点では採用しない。

目的：

Heal / Barrier / Drain Build自体は活かしながら、Battleを最終的に決着へ向かわせる。

具体的な増加率はSimulationで調整する。

---

# 22. Skill大分類

料理系統の得意Skill割当に使用する大分類。

1. 攻撃
2. 通常攻撃
3. 技回転
4. 回復
5. SP
6. Buff
7. Debuff
8. Barrier・防御
9. 吸収・自己維持
10. 状態・属性
11. Utility
12. Risk / Condition
13. Heavy / Finisher

※ 「状態・属性」は、状態付与・属性利用・Temperature / Seed等を包括する大分類として扱う。

---

# 23. 料理系統ごとの得意Skill分類

重要：

**得意に指定されていないSkill分類も、各料理系統が原則まんべんなく平等に獲得する。**

得意分類は、

- 数が多い
- 特徴的なSkillを持つ
- 高性能なSkillが入りやすい
- Buildの中核を作りやすい

という「傾向」を示す。

得意ではない分類を習得禁止にはしない。

正式な得意分類：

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

---

# 24. 料理系統Synergy設計

料理系統による自動Set Bonusを大量に作ることは避ける。

代わりに、

**Skill側がFood系統Tagを参照**

する方式を基本とする。

例：

```text
寿司系味方の通常攻撃CT -0.1秒
```

```text
肉系味方のDrain量 +20%
```

```text
Party内のFood系統が全て異なる場合、技CT短縮
```

同系統Partyだけが常に正解にならないよう、

- 同系統Synergy
- 混成Party Synergy

の両方を作る。

---

# 25. Build Archetype

366Skillの個別設計へ入る前に、以下の方向を主要Build候補として扱う。

- Heat
- Cold
- Temperature Shock
- Seed / Harvest
- Rapid Hit
- Pure Normal Attack
- Skill Rush
- Heavy Hit
- Burst
- SP回復
- SP循環
- SP吸収
- SP高維持
- SP使い切り
- Heal
- Overheal
- Regen
- Revive
- Barrier
- Tank
- Damage Reduction
- Drain
- Buff
- Debuff
- Evasion
- Counter
- Low HP
- High HP
- Scaling / Snowball
- Gauge操作
- CT操作
- On-Hit
- On-Heal
- On-SP-Spend
- Barrier Break
- MultiHit
- Defense Ignore
- Recoil / 自傷
- Cleanse
- Buff Steal / Buff Copy
- 特定料理系統Synergy
- 混成料理系統Synergy
- 技0 / 恩恵4
- 技4 / 恩恵0

これらは「すべて独立カテゴリ」とは限らない。

複数Buildを混ぜて成立させることを歓迎する。

---

# 26. Build設計思想

各Buildは必ずしも厳密なCombo構造を必要としない。

重要なのは、

- 何を増やすか
- 何を維持するか
- 何を消費するか
- 何を参照して強くなるか
- どうSnowballするか

が明確であること。

例：

```text
Heat付与
↓
Heat維持
↓
Heat Damage上昇
↓
Heat参照Skill強化
↓
必要ならFinisherで消費
```

---

# 27. 恩恵設計

恩恵は単純なStat Bonusだけにしない。

Battle開始時に、

**Battle中のRule / Triggerを有効化するSkill**

としても扱う。

例：

```text
通常攻撃3回ごとにSP+1
```

```text
回復を受けるたび技Gauge+10%
```

```text
SPを消費するたびBarrier獲得
```

```text
敵にDebuffを付与するたび攻撃力上昇
```

```text
Barrierが破壊されるたびSP回復
```

恩恵によってGameplayそのものが変化する設計を積極的に使用する。

---

# 28. Common Skill設計方針

Common SkillはUnique Skillの単純下位互換にしない。

Commonは、

- Build Starter
- Build Engine
- SP安定化
- 状態付与
- 汎用Buff
- 汎用Debuff
- Barrier生成
- Utility
- 不完全Finisher

等として長く使用できるようにする。

---

# 29. Unique Skill設計方針

Unique SkillはFoodの個性を強く表現する。

単なる、

「Commonより倍率が高い」

ではなく、

- 独自Rule
- Build Engine
- Buildの中核
- Party全体を変えるEffect
- 強烈なFinisher
- 特殊なSnowball
- 特殊Target Rule

等を優先する。

---

# 30. Skill格設計

既存の旧 D / C / B / A / S 格付けは、新Skill設計ではそのまま使用しない方向。

Skill完成度の大きな段階として、

- 基本級
- 人気級
- 高級級
- 黄金級

を使用する。

重要：

**Skill格は「そのランクのFoodしか覚えられない」という制限ではない。**

例：

人気級Skillを、

- 基本Food
- 人気Food
- 高級Food
- 黄金Food

が習得してよい。

Skill格は、

- 完成度
- 複雑さ
- 強さ
- Auto-use性能
- Buildへの寄与度

を示す。

---

## 30.1 基本級Skill

方向性：

- かなり不完全
- 単純
- 小規模
- Buildの入口
- 小規模％恩恵
- 効率の悪いFinisherも存在

例：

- Heat 1付与
- 少量Barrier
- 小回復
- 少量SP回復
- 小Buff
- 単純攻撃
- Auto-use条件のないStack消費技

---

## 30.2 人気級Skill

方向性：

- 最低限の役割をこなせる
- Synergyが見え始める
- 中規模％恩恵
- 複合Effectが出始める
- 時間経過Snowball恩恵が登場
- Build Engineが出始める

---

## 30.3 高級級Skill

方向性：

- 完成度が高い
- 大規模Effect
- 複合Effect
- Build完成度を一気に上げる
- 高性能Auto-use条件
- 強力なEngine

---

## 30.4 黄金級Skill

方向性：

- 1～2Skillで非常に強いSynergyを成立可能
- 少しやりすぎなくらいの恩恵
- Rule Change
- 強烈なSnowball
- 高性能Finisher
- 独自Engine

完成Buildが大きくインフレしてもよい。

---

# 31. Common Skill格配分

Common Skillは合計231件。

現時点では、Foodランク構成比を参考に以下の配分案が提示されている。

| Skill格 | 暫定個数 |
|---|---:|
| 基本級 | 61 |
| 人気級 | 102 |
| 高級級 | 52 |
| 黄金級 | 16 |
| 合計 | 231 |

**注意：この個数配分は現時点では設計案。正式確定前に再確認すること。**

---

# 32. Skill再設計対象

現在存在するSkill：

- Common：231
- Unique：135
- 合計：366

名称・料理モチーフ・Foodとの関係は可能な限り活かす。

ただし以下は全面変更可：

- Skill種別（技 / 恩恵）
- SP cost
- Damage
- Heal
- Target
- Auto-use condition
- Duration
- individual cooldown
- Status
- Stack
- Synergy
- 追加Effect
- 発動条件

目的は旧仕様との数値互換ではなく、

**Realtime Build Systemとして面白くすること。**

---

# 33. Skill設計時の最低記録項目

各Skillについて最低限以下を持つ。

- Skill ID
- Skill名
- Skill種別
  - 技
  - 恩恵
- Skill格
  - 基本級
  - 人気級
  - 高級級
  - 黄金級
- 対応Build
- Skill大分類
- SP cost
- Target
- Target Filter
- Auto-use condition
- Damage / Heal等
- Duration
- individual cooldown
- Status / Stack
- 特殊Effect
- Synergy
- 想定用途
- Balance上の注意

---

# 34. Damage Reduction

複数sourceのDamage Reductionは、

**乗算**

で処理する。

例：

```text
50%軽減
+
50%軽減
=
75%軽減
```

現時点ではこの方式を維持する。

---

# 35. ミラクル調理

Skill継承あり。

- 技
- 恩恵

どちらも継承可能。

Skill所持数は無制限。

装備のみ0～4枠。

以下は追加しない：

- Skill Lv
- Additional Effect Lv
- Level継承
- 修飾詞継承
- FE消費
- Recipe解放

---

# 36. Boss特殊Rule

通常敵はPlayer側と原則同じルール。

- 通常攻撃CT 1秒
- 技CT 3秒
- SP制
- Skillランダム抽選
- Auto Target

Bossのみ個別特殊仕様を持てる。

例：

- 第二形態
- 特殊行動
- 技Gauge 2本
- 特殊Gauge
- HP条件行動
- Control Duration軽減
- 独自Rule

---

# 37. 今後の実装・設計順序

## Step 1

Core MechanicをEngine上で正式化。

- Temperature
- Heat
- Cold
- Freeze
- Temperature Shock
- Seed
- Harvest
- Barrier
- Overheal Event
- Regen
- Gauge操作
- SP economy

## Step 2

主要Build Archetypeを整理。

## Step 3

料理系統ごとの得意Skill分類を反映したCommon Skill配分を決定。

## Step 4

Common Skill 231件を全面再設計。

## Step 5

Unique Skill 135件をFood個性・Build中核として全面再設計。

## Step 6

Battle Lab / Override / Batch Simulation等で数値Balanceを調整。

---

# 38. 現時点で未確定・保留

以下はまだ正式確定していないため、実装時に固定値として決め打ちしない。

- Temperature各Stackの具体的効果量
- Heat Tick Damage
- Heat Tick interval
- ColdによるCT延長量
- Freeze基本duration
- Temperature Shock発生条件・Damage
- Seed最大Stack
- Harvest具体効果
- Markの採用可否
- Overtime Damage Taken増加曲線
- Common Skill格別の最終個数
- 個別Skillの具体的Balance

---

# 39. 最重要設計原則まとめ

1. Battle中の手動操作ではなく、Battle前のBuild構築を主役にする。
2. Skillは0～4枠。所持数は無制限。
3. 技と恩恵を自由に組み合わせる。
4. SP自然回復なし。SP EconomyをBuildにする。
5. 得意Skill分類以外も各料理系統が平等に獲得可能。
6. Food系統の得意分類は「禁止」ではなく「得意傾向」。
7. Snowball・インフレは成功報酬として歓迎する。
8. Barrierは無限蓄積可能。
9. Buff durationは無限延長可能。
10. Hard Capより成立難度でBalanceを取る。
11. Poisonは不採用。
12. 厳密なCombo Systemは必須にしない。
13. Auto-use conditionをSkill性能・Skill格の一部として扱う。
14. 下位Skillには効率の悪いFinisherも残す。
15. Common SkillもBuildの重要部品として最後まで使えるようにする。
16. Unique SkillはFoodの個性・Rule Change・Build中核を担当する。
17. Realtime Battleで面白くなるなら旧Skill性能は大幅変更してよい。

