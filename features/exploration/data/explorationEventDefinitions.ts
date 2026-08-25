import type { RandomExplorationEventDefinition } from "@/features/exploration/logic/explorationTypes";

const zeroStats = { hp: 0, attack: 0, defense: 0, sp: 0 } as const;
const enemyPaceStats = {
  tutorial: zeroStats,
  normal: { hp: 220, attack: -3, defense: 4, sp: 0 },
  rare: { hp: 420, attack: -6, defense: 8, sp: 0 },
  strongLead: { hp: 40, attack: -10, defense: 0, sp: 0 },
  strongSupport: { hp: 20, attack: -8, defense: 0, sp: 0 },
} as const;

const area1BasicEnemies = [
  { foodId: "food_white_rice", level: 1, inheritedStatBonuses: enemyPaceStats.normal },
  { foodId: "food_fish", level: 1, inheritedStatBonuses: enemyPaceStats.normal },
  { foodId: "food_udon", level: 1, inheritedStatBonuses: enemyPaceStats.normal },
  { foodId: "food_vegetables", level: 1, inheritedStatBonuses: enemyPaceStats.normal },
] as const;

const area1RareEnemies = [
  { foodId: "food_white_rice", level: 1, inheritedStatBonuses: enemyPaceStats.rare },
  { foodId: "food_fish", level: 1, inheritedStatBonuses: enemyPaceStats.rare },
  { foodId: "food_udon", level: 1, inheritedStatBonuses: enemyPaceStats.rare },
  { foodId: "food_vegetables", level: 1, inheritedStatBonuses: enemyPaceStats.rare },
] as const;

const area1TutorialEnemies = [
  { foodId: "food_fish", level: 1, inheritedStatBonuses: enemyPaceStats.tutorial },
  { foodId: "food_udon", level: 1, inheritedStatBonuses: enemyPaceStats.tutorial },
  { foodId: "food_vegetables", level: 1, inheritedStatBonuses: enemyPaceStats.tutorial },
] as const;

export const RANDOM_EXPLORATION_EVENT_DEFINITIONS = [
  {
    id: "area1-tutorial-battle",
    source: "random",
    type: "normal-battle",
    title: "敵が現れた！",
    description: "草むらの向こうから、料理が飛び出してきた。",
    iconKey: "battle",
    battle: {
      areaBand: "food-town-to-sakura-road",
      enemyCandidates: area1TutorialEnemies,
      maxEnemyCount: 1,
      reward: {
        experiencePerEnemy: 50,
        fePerEnemy: 20,
        recipeDropRate: 1,
      },
      startsBattle: true,
    },
    choices: [
      {
        id: "start-battle",
        label: "戦闘へ",
        resultText: "BattleSceneへ移動します。",
        action: "start-battle",
      },
    ],
  },
  {
    id: "area1-normal-battle",
    source: "random",
    type: "normal-battle",
    title: "敵が現れた！",
    description: "草むらの向こうから、料理たちが飛び出してきた。",
    iconKey: "battle",
    battle: {
      areaBand: "food-town-to-sakura-road",
      enemyCandidates: area1BasicEnemies,
      maxEnemyCount: 1,
      reward: {
        experiencePerEnemy: 50,
        fePerEnemy: 20,
        recipeDropRate: 0.3,
      },
      startsBattle: true,
    },
    choices: [
      {
        id: "start-battle",
        label: "戦闘へ",
        resultText: "BattleSceneへの接続口を呼び出した。実際の戦闘接続は次の段階で行う。",
        action: "start-battle",
      },
    ],
  },
  {
    id: "area1-rare-battle",
    source: "random",
    type: "rare-battle",
    title: "ボーナスエネミーが現れた！",
    description: "めったに出会えない料理が、こちらを見ている。仲間にはならないが、貴重な報酬を持っているようだ。",
    iconKey: "rare",
    battle: {
      areaBand: "food-town-to-sakura-road",
      enemyPartyCandidates: area1RareEnemies.map((enemy, index) => [
        enemy,
        area1RareEnemies[(index + 1) % area1RareEnemies.length],
      ]),
      maxEnemyCount: 2,
      reward: {
        experiencePerBattle: 250,
        fePerBattle: 100,
        recipeDropRate: 0.5,
      },
      startsBattle: true,
    },
    choices: [
      {
        id: "start-battle",
        label: "戦闘へ",
        resultText: "ボーナスエネミーとのBattleScene接続口を呼び出した。",
        action: "start-battle",
      },
    ],
  },
  {
    id: "area1-strong-battle",
    source: "random",
    type: "strong-battle",
    title: "強そうな料理が立ちはだかっている……",
    description: "かなり手強そうだ。今は戦わずに進むこともできる。",
    iconKey: "strong",
    battle: {
      areaBand: "food-town-to-sakura-road",
      enemyPartyCandidates: [
        [
          { foodId: "food_chikuzenni", level: 5, inheritedStatBonuses: enemyPaceStats.strongLead },
          { foodId: "food_fish", level: 3, inheritedStatBonuses: enemyPaceStats.strongSupport },
        ],
      ],
      maxEnemyCount: 3,
      reward: {
        experiencePerBattle: 120,
        fePerBattle: 50,
        recipeDropRate: 0.3,
        recipeDropRatesByFoodId: {
          food_chikuzenni: 0.3,
          food_fish: 0.5,
        },
      },
      startsBattle: true,
    },
    choices: [
      {
        id: "fight",
        label: "戦う",
        resultText: "強敵とのBattleScene接続口を呼び出した。",
        action: "start-battle",
      },
      {
        id: "avoid",
        label: "戦わない",
        resultText: "タマゴゥたちは、静かにその場を離れた。",
        action: "continue",
      },
    ],
  },
  {
    id: "area1-friend",
    source: "random",
    type: "friend",
    title: "旅をしている料理と出会った！",
    description: "その料理は、タマゴゥたちに興味を持っているようだ。",
    iconKey: "friend",
    friendCandidates: area1BasicEnemies,
    choices: [
      {
        id: "invite",
        label: "仲間にする",
        resultText: "料理と少し話をした。仲間加入処理は、今後ここから接続される。",
        action: "continue",
      },
      {
        id: "leave",
        label: "仲間にしない",
        resultText: "料理に手を振って、また旅を続けることにした。",
        action: "continue",
      },
    ],
  },
  {
    id: "area1-fe",
    source: "random",
    type: "fe",
    title: "FEを見つけた！",
    description: "道ばたで、きらきら光るFEを見つけた。",
    iconKey: "fe",
    feRewards: [
      { id: "large", label: "大", amount: 100, weight: 10 },
      { id: "medium", label: "中", amount: 75, weight: 30 },
      { id: "small", label: "小", amount: 50, weight: 60 },
    ],
    choices: [
      {
        id: "pick-up",
        label: "ひろう",
        resultText: "きらきらしたFEを大切にしまった気がする。FE加算は、今後ここから接続される。",
        action: "continue",
      },
    ],
  },
] as const satisfies readonly RandomExplorationEventDefinition[];
