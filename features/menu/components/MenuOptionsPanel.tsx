"use client";

import { useState } from "react";
import { AudioOptionsPanel } from "@/features/audio/components/AudioOptionsPanel";
import {
  readMenuPresentationSettings,
  saveMenuPresentationSettings,
  type MenuPresentationSettings,
  type TextSpeedSetting,
} from "@/features/menu/logic/menuSettings";

const textSpeedOptions = [
  { value: "slow", label: "遅い" },
  { value: "normal", label: "普通" },
  { value: "fast", label: "速い" },
  { value: "instant", label: "一瞬" },
] as const satisfies readonly { value: TextSpeedSetting; label: string }[];

const ToggleRow = ({
  checked,
  label,
  onChange,
}: {
  checked: boolean;
  label: string;
  onChange: (checked: boolean) => void;
}) => (
  <label className="flex min-h-11 items-center justify-between gap-3 rounded-[14px] border-2 border-[#d0a263] bg-[#fff4d4] px-4 text-sm font-black">
    <span>{label}</span>
    <input
      type="checkbox"
      checked={checked}
      onChange={(event) => onChange(event.currentTarget.checked)}
      className="h-5 w-5 accent-[#4f8d55]"
    />
  </label>
);

export const MenuOptionsPanel = () => {
  const [settings, setSettings] = useState<MenuPresentationSettings>(() => readMenuPresentationSettings());

  const updateSettings = (patch: Partial<MenuPresentationSettings>) => {
    setSettings((current) => saveMenuPresentationSettings({ ...current, ...patch }));
  };

  return (
    <div className="grid min-h-0 gap-5 overflow-y-auto pr-1">
      <section className="rounded-[18px] border-2 border-[#d0a263] bg-[#fff9e6] p-4">
        <h3 className="text-lg font-black">音量</h3>
        <div className="mt-4">
          <AudioOptionsPanel />
        </div>
      </section>

      <section className="rounded-[18px] border-2 border-[#d0a263] bg-[#fff9e6] p-4">
        <h3 className="text-lg font-black">表示と演出</h3>
        <div className="mt-4 grid gap-3">
          <label className="grid gap-2 rounded-[14px] border-2 border-[#d0a263] bg-[#fff4d4] p-4 text-sm font-black">
            <span>テキスト表示速度</span>
            <select
              value={settings.textSpeed}
              onChange={(event) => updateSettings({ textSpeed: event.currentTarget.value as TextSpeedSetting })}
              className="min-h-10 rounded-[12px] border-2 border-[#d0a263] bg-[#fff9e6] px-3 font-bold"
            >
              {textSpeedOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
          <ToggleRow label="画面揺れ" checked={settings.screenShake} onChange={(screenShake) => updateSettings({ screenShake })} />
          <ToggleRow label="演出簡略化" checked={settings.simplifiedEffects} onChange={(simplifiedEffects) => updateSettings({ simplifiedEffects })} />
          <ToggleRow label="操作ガイド表示" checked={settings.operationGuide} onChange={(operationGuide) => updateSettings({ operationGuide })} />
        </div>
      </section>
    </div>
  );
};
