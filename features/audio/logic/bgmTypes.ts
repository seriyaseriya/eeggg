export type BgmId =
  | "title"
  | "opening"
  | "foodTown"
  | "worldMap"
  | "miracleCooking"
  | "sakuraRoad"
  | "sakuraTown"
  | "battle";

export type BgmDefinition = {
  id: BgmId;
  src: string;
  loop: boolean;
  volume: number;
};
