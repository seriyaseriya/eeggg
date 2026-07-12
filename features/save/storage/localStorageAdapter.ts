import type { StorageAdapter } from "@/features/save/storage/types";

const getBrowserLocalStorage = () => {
  if (typeof window === "undefined" || !window.localStorage) {
    throw new Error("localStorage is not available in this environment.");
  }

  return window.localStorage;
};

/**
 * Browser-only StorageAdapter. Importing this module is SSR-safe, but calling
 * its methods requires a browser environment.
 */
export const localStorageAdapter: StorageAdapter = {
  getItem(key) {
    return getBrowserLocalStorage().getItem(key);
  },
  setItem(key, value) {
    getBrowserLocalStorage().setItem(key, value);
  },
  removeItem(key) {
    getBrowserLocalStorage().removeItem(key);
  },
};
