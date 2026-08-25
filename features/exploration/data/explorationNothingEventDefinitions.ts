import type { RandomExplorationEventDefinition, ExplorationEventPoolDefinition } from "@/features/exploration/logic/explorationTypes";

const nothingChoice = {
  id: "continue",
  label: "先へ進む",
  resultText: "タマゴゥたちは、またゆっくり歩き始めた。",
} as const;

export const NOTHING_EXPLORATION_EVENT_DEFINITIONS = [
  { id: "area1-nothing-01", title: "草原を風が通り抜けた", description: "心地よい風が草を揺らしていった。" },
  { id: "area1-nothing-02", title: "道端の花を見つけた", description: "色とりどりの花が静かに咲いている。" },
  { id: "area1-nothing-03", title: "潮の香りが風に乗ってきた", description: "港が少し近づいてきたようだ。" },
  { id: "area1-nothing-04", title: "鳥のさえずりが聞こえた", description: "どこからか楽しそうな鳴き声が響いている。" },
  { id: "area1-nothing-05", title: "雲がゆっくり流れていく", description: "今日はいい天気になりそうだ。" },
  { id: "area1-nothing-06", title: "桜の花びらが舞っている", description: "淡い花びらが風に乗って流れていく。" },
  { id: "area1-nothing-07", title: "木漏れ日が差し込んだ", description: "森の中が優しい光に包まれた。" },
  { id: "area1-nothing-08", title: "小川のせせらぎが聞こえる", description: "透き通った水が静かに流れていた。" },
  { id: "area1-nothing-09", title: "遠くで波の音が聞こえた", description: "海が近いのかもしれない。" },
  { id: "area1-nothing-10", title: "どこからか甘い香りが漂ってきた", description: "お腹が少し空いてきた。" },
  { id: "area1-nothing-11", title: "大きな木を見上げた", description: "長い年月を見守ってきた木のようだ。" },
  { id: "area1-nothing-12", title: "風鈴の音が聞こえた", description: "涼しげな音色が風に乗って届いた。" },
  { id: "area1-nothing-13", title: "蝶がひらひら飛んでいる", description: "しばらく眺めていると空へ消えていった。" },
  { id: "area1-nothing-14", title: "足元にどんぐりが落ちていた", description: "秋が近づいているのかもしれない。" },
  { id: "area1-nothing-15", title: "遠くの山がよく見える", description: "空気が澄んでいて景色がきれいだ。" },
  { id: "area1-nothing-16", title: "小さな虹を見つけた", description: "ほんの一瞬だけ空に虹がかかった。" },
  { id: "area1-nothing-17", title: "木の葉が風に舞った", description: "季節の移ろいを感じる。" },
  { id: "area1-nothing-18", title: "遠くに港が見えた", description: "船がゆっくりと行き来している。" },
  { id: "area1-nothing-19", title: "草むらが揺れた", description: "小さな生き物が隠れていたようだ。" },
  { id: "area1-nothing-20", title: "石畳の道が続いている", description: "歩きやすい道がどこまでも伸びている。" },
  { id: "area1-nothing-21", title: "空を見上げた", description: "白い雲がゆっくり流れていく。" },
  { id: "area1-nothing-22", title: "遠くで鐘の音が鳴った", description: "どこかの町が近いのだろう。" },
  { id: "area1-nothing-23", title: "旅人とすれ違った", description: "軽く会釈を交わし、それぞれの道を歩いていく。" },
  { id: "area1-nothing-24", title: "少し休憩した", description: "ゆっくり深呼吸をして、また歩き始めた。" },
].map((event) => ({
  ...event,
  source: "random",
  type: "nothing",
  iconKey: "scene",
  choices: [nothingChoice],
})) as readonly RandomExplorationEventDefinition[];

export const EXPLORATION_EVENT_POOLS = [
  {
    id: "area1-nothing-events",
    eventIds: NOTHING_EXPLORATION_EVENT_DEFINITIONS.map((event) => event.id),
  },
] as const satisfies readonly ExplorationEventPoolDefinition[];
