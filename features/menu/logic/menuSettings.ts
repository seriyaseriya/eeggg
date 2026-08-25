export type TextSpeedSetting = "slow" | "normal" | "fast" | "instant";

export type MenuPresentationSettings = {
  textSpeed: TextSpeedSetting;
  screenShake: boolean;
  simplifiedEffects: boolean;
  operationGuide: boolean;
};

export const MENU_SETTINGS_STORAGE_KEY = "tamagou.menu-settings";

export const defaultMenuPresentationSettings: MenuPresentationSettings = {
  textSpeed: "normal",
  screenShake: true,
  simplifiedEffects: false,
  operationGuide: true,
};

const textSpeedValues = ["slow", "normal", "fast", "instant"] as const satisfies readonly TextSpeedSetting[];

const sanitizeBoolean = (value: unknown, fallback: boolean): boolean =>
  typeof value === "boolean" ? value : fallback;

export const sanitizeMenuPresentationSettings = (value: Partial<MenuPresentationSettings> | null | undefined): MenuPresentationSettings => ({
  textSpeed:
    value?.textSpeed && (textSpeedValues as readonly string[]).includes(value.textSpeed)
      ? value.textSpeed
      : defaultMenuPresentationSettings.textSpeed,
  screenShake: sanitizeBoolean(value?.screenShake, defaultMenuPresentationSettings.screenShake),
  simplifiedEffects: sanitizeBoolean(value?.simplifiedEffects, defaultMenuPresentationSettings.simplifiedEffects),
  operationGuide: sanitizeBoolean(value?.operationGuide, defaultMenuPresentationSettings.operationGuide),
});

export const readMenuPresentationSettings = (): MenuPresentationSettings => {
  if (typeof window === "undefined") return defaultMenuPresentationSettings;
  try {
    const raw = window.localStorage.getItem(MENU_SETTINGS_STORAGE_KEY);
    if (!raw) return defaultMenuPresentationSettings;
    return sanitizeMenuPresentationSettings(JSON.parse(raw));
  } catch {
    return defaultMenuPresentationSettings;
  }
};

export const saveMenuPresentationSettings = (settings: MenuPresentationSettings): MenuPresentationSettings => {
  const sanitized = sanitizeMenuPresentationSettings(settings);
  if (typeof window !== "undefined") {
    window.localStorage.setItem(MENU_SETTINGS_STORAGE_KEY, JSON.stringify(sanitized));
    window.dispatchEvent(new Event("tamagou-menu-settings-change"));
  }
  return sanitized;
};
