import type { PlayerSaveData } from "@/features/save/types";
import {
  createInitialPlayerSaveData,
  type CreateInitialPlayerSaveDataInput,
} from "@/features/save/logic/createInitialPlayerSaveData";
import type { StorageAdapter } from "@/features/save/storage/types";
import {
  loadPlayerSaveData,
  PLAYER_SAVE_STORAGE_KEY,
  savePlayerSaveData,
} from "@/features/save/storage/playerSaveStorage";

export type LoadOrCreatePlayerSaveDataInput = {
  storage: StorageAdapter;
  createInitialSaveInput: () => CreateInitialPlayerSaveDataInput;
  key?: string;
};

export type LoadOrCreatePlayerSaveDataResult = {
  saveData: PlayerSaveData;
  source: "loaded" | "created";
};

export const loadOrCreatePlayerSaveData = ({
  storage,
  createInitialSaveInput,
  key = PLAYER_SAVE_STORAGE_KEY,
}: LoadOrCreatePlayerSaveDataInput): LoadOrCreatePlayerSaveDataResult => {
  const loadedSaveData = loadPlayerSaveData({
    storage,
    key,
  });

  if (loadedSaveData !== null) {
    return {
      saveData: loadedSaveData,
      source: "loaded",
    };
  }

  const initialSaveData = createInitialPlayerSaveData(createInitialSaveInput());
  const savedInitialSaveData = savePlayerSaveData({
    saveData: initialSaveData,
    updatedAt: initialSaveData.updatedAt,
    storage,
    key,
  });

  return {
    saveData: savedInitialSaveData,
    source: "created",
  };
};
