import type { FixedExplorationEventDefinition } from "@/features/exploration/logic/explorationTypes";

export const FIXED_EXPLORATION_EVENT_DEFINITIONS = [
  {
    id: "area1-arrive-sakura-branch",
    source: "fixed",
    type: "fixed-arrival",
    title: "分かれ道",
    description: "この先にはサクラ街道があるようだ。\n\nどうする？",
    iconKey: "branch",
    choices: [
      {
        id: "return-food-town",
        label: "フードタウンへ戻る",
        resultText: "タマゴゥたちは、フードタウンへ戻ることにした。",
        action: "start-food-town-return",
      },
      {
        id: "go-sakura-road",
        label: "サクラ街道へ入る",
        resultText: "タマゴゥたちは、サクラ街道へ向かうことにした。",
        action: "start-sakura-road",
      },
      {
        id: "go-sakura-town",
        label: "サクラの町へ進む",
        resultText: "タマゴゥたちは、サクラの町方面へ進むことにした。",
        action: "start-sakura-town-route",
      },
    ],
  },
  {
    id: "area1-main-route-end",
    source: "fixed",
    type: "fixed-arrival",
    title: "探索終了",
    description: "道の先を確認した。\nいったんレシピマップへ戻ろう。",
    iconKey: "branch",
    choices: [
      {
        id: "return-recipe-map",
        label: "レシピマップへ戻る",
        resultText: "タマゴゥたちはレシピマップへ戻ることにした。",
        action: "continue",
      },
    ],
  },
  {
    id: "area1-food-town-return-end",
    source: "fixed",
    type: "fixed-arrival",
    title: "フードタウンに到着",
    description: "フードタウンの入口が見えてきた。",
    iconKey: "branch",
    choices: [
      {
        id: "enter-food-town",
        label: "フードタウンへ入る",
        resultText: "タマゴゥたちはフードタウンへ戻った。",
        action: "return-food-town",
      },
    ],
  },
  {
    id: "area2-main-route-end",
    source: "fixed",
    type: "fixed-arrival",
    title: "サクラの町方面",
    description: "サクラの町へ続く道が、もう少し先まで伸びている。",
    iconKey: "branch",
    choices: [
      {
        id: "continue",
        label: "探索を終える",
        resultText: "タマゴゥたちは、いったん進む先を確認した。",
        action: "continue",
      },
    ],
  },
] as const satisfies readonly FixedExplorationEventDefinition[];
