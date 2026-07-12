import type { PlayerSaveData } from "@/features/save/types";
import { finalizePlayerSaveData } from "@/features/save/logic/finalizePlayerSaveData";
import {
  deserializePlayerSaveData,
  serializePlayerSaveData,
} from "@/features/save/logic/playerSaveSerialization";
import type { StorageAdapter } from "@/features/save/storage/types";

export const PLAYER_SAVE_STORAGE_KEY = "tamago-player-save";

export type SavePlayerSaveDataInput = {
  saveData: PlayerSaveData;
  updatedAt: PlayerSaveData["updatedAt"];
  storage: StorageAdapter;
  key?: string;
};

export type LoadPlayerSaveDataInput = {
  storage: StorageAdapter;
  key?: string;
};

export type RemovePlayerSaveDataInput = {
  storage: StorageAdapter;
  key?: string;
};

export const savePlayerSaveData = ({
  saveData,
  updatedAt,
  storage,
  key = PLAYER_SAVE_STORAGE_KEY,
}: SavePlayerSaveDataInput): PlayerSaveData => {
  const finalizedSaveData = finalizePlayerSaveData({
    saveData,
    updatedAt,
  });
  const serializedSaveData = serializePlayerSaveData(finalizedSaveData);

  storage.setItem(key, serializedSaveData);

  return finalizedSaveData;
};

export const loadPlayerSaveData = ({
  storage,
  key = PLAYER_SAVE_STORAGE_KEY,
}: LoadPlayerSaveDataInput): PlayerSaveData | null => {
  const serializedSaveData = storage.getItem(key);

  if (serializedSaveData === null) return null;

  return deserializePlayerSaveData(serializedSaveData);
};

export const removePlayerSaveData = ({
  storage,
  key = PLAYER_SAVE_STORAGE_KEY,
}: RemovePlayerSaveDataInput): void => {
  storage.removeItem(key);
};
