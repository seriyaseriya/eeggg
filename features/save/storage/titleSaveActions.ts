import {
  createInitialPlayerSaveData,
  type CreateInitialPlayerSaveDataInput,
} from "@/features/save/logic/createInitialPlayerSaveData";
import type { PlayerSaveData } from "@/features/save/types";
import {
  loadPlayerSaveData,
  savePlayerSaveData,
} from "@/features/save/storage/playerSaveStorage";
import type { StorageAdapter } from "@/features/save/storage/types";

export type HasLoadablePlayerSaveInput = {
  storage: StorageAdapter;
};

export type ContinuePlayerSaveInput = {
  storage: StorageAdapter;
};

export type StartNewPlayerSaveInput = {
  storage: StorageAdapter;
  createInitialSaveInput: () => CreateInitialPlayerSaveDataInput;
};

export const hasLoadablePlayerSave = ({
  storage,
}: HasLoadablePlayerSaveInput): boolean => loadPlayerSaveData({ storage }) !== null;

export const continuePlayerSave = ({
  storage,
}: ContinuePlayerSaveInput): PlayerSaveData | null => loadPlayerSaveData({ storage });

export const startNewPlayerSave = ({
  storage,
  createInitialSaveInput,
}: StartNewPlayerSaveInput): PlayerSaveData => {
  const existingSaveData = loadPlayerSaveData({ storage });

  if (existingSaveData !== null) {
    throw new Error("A player save already exists.");
  }

  const initialSaveData = createInitialPlayerSaveData(createInitialSaveInput());

  return savePlayerSaveData({
    saveData: initialSaveData,
    updatedAt: initialSaveData.updatedAt,
    storage,
  });
};
