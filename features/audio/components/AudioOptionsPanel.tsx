"use client";

import {
  AUDIO_SETTINGS_MAX_PERCENT,
  AUDIO_SETTINGS_MIN_PERCENT,
  AUDIO_SETTINGS_STEP_PERCENT,
  type AudioSettings,
} from "@/features/audio/logic/audioSettings";
import { updateAudioSettings, useAudioSettings } from "@/features/audio/hooks/useAudioSettings";

const audioOptionRows = [
  { key: "bgmVolumePercent", label: "BGM" },
  { key: "seVolumePercent", label: "SE" },
  { key: "voiceVolumePercent", label: "ボイス" },
] as const satisfies readonly { key: keyof AudioSettings; label: string }[];

export const AudioOptionsPanel = () => {
  const settings = useAudioSettings();

  return (
    <dl className="grid gap-5">
      {audioOptionRows.map((row) => {
        const value = settings[row.key];
        return (
          <div key={row.key} className="grid grid-cols-[4.5rem_1fr_4rem] items-center gap-3 text-sm font-black text-[#4f2c17]">
            <dt>{row.label}</dt>
            <dd>
              <input
                aria-label={`${row.label} 音量`}
                type="range"
                min={AUDIO_SETTINGS_MIN_PERCENT}
                max={AUDIO_SETTINGS_MAX_PERCENT}
                step={AUDIO_SETTINGS_STEP_PERCENT}
                value={value}
                onChange={(event) => updateAudioSettings({ [row.key]: Number(event.currentTarget.value) })}
                className="h-3 w-full accent-[#4f8d55]"
              />
            </dd>
            <dd className="text-right tabular-nums">{value}%</dd>
          </div>
        );
      })}
    </dl>
  );
};
