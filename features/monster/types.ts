export type MonsterId = string;

export type MonsterElement = "neutral";

export type Monster = {
  id: MonsterId;
  name: string;
  element: MonsterElement;
  level: number;
};
