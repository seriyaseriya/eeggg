export type EggId = string;

export type EggState = "idle" | "incubating" | "readyToHatch";

export type Egg = {
  id: EggId;
  state: EggState;
};
